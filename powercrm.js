/**
 * Ponte com a Power API (Power CRM).
 *
 * O site nunca fala direto com o Power: o token fica aqui no servidor.
 * As rotas de catálogo (marcas, anos, modelos, estados, cidades) alimentam
 * o formulário em cascata; a de cadastro cria a cotação de verdade no funil.
 *
 * Variável de ambiente: POWERCRM_TOKEN
 */

const BASE = 'https://api.powercrm.com.br';
const TOKEN = process.env.POWERCRM_TOKEN || '';

export const temToken = () => Boolean(TOKEN);

class ErroPower extends Error {
  constructor(msg, status) { super(msg); this.status = status; }
}

async function power(metodo, rota, { query, corpo } = {}, tentativa = 0) {
  if (!TOKEN) throw new ErroPower('POWERCRM_TOKEN não configurado no servidor.', 503);

  const url = new URL(BASE + '/' + String(rota).replace(/^\/+/, ''));
  for (const [k, v] of Object.entries(query || {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }

  const headers = { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' };
  let body;
  if (corpo !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(corpo);
  }

  const controlador = new AbortController();
  const corta = setTimeout(() => controlador.abort(), 20000);

  let r, texto;
  try {
    r = await fetch(url, { method: metodo, headers, body, signal: controlador.signal });
    texto = await r.text();
  } catch (e) {
    clearTimeout(corta);
    // leitura pode tentar de novo; gravação nunca, para não duplicar cotação
    if (metodo === 'GET' && tentativa < 2) {
      await new Promise(ok => setTimeout(ok, 1200 * (tentativa + 1)));
      return power(metodo, rota, { query, corpo }, tentativa + 1);
    }
    throw new ErroPower('O Power CRM não respondeu a tempo.', 504);
  }
  clearTimeout(corta);

  // o Power devolve 5xx com frequência; só repetimos leitura
  if (!r.ok && r.status >= 500 && metodo === 'GET' && tentativa < 2) {
    await new Promise(ok => setTimeout(ok, 1500 * (tentativa + 1)));
    return power(metodo, rota, { query, corpo }, tentativa + 1);
  }

  if (!r.ok) {
    let msg = (texto || '').slice(0, 400);
    try {
      const j = JSON.parse(texto);
      msg = (j.errors || j.errorVO?.errors || [j.message || j.error]).filter(Boolean).join(' — ') || msg;
    } catch { /* texto cru */ }
    throw new ErroPower(msg || `Power CRM respondeu ${r.status}`, r.status);
  }

  if (!texto || !texto.trim()) return {};
  try { return JSON.parse(texto); } catch { return { texto }; }
}

/* ---------------------------------------------------------- catálogo */

/** devolve sempre [{ id, nome }], qualquer que seja o formato de origem */
function normalizar(lista) {
  if (!Array.isArray(lista)) {
    if (lista && Array.isArray(lista.data)) lista = lista.data;
    else return [];
  }
  return lista
    .map((x) => {
      if (x == null) return null;
      if (typeof x === 'string' || typeof x === 'number') return { id: String(x), nome: String(x) };
      const id = x.id ?? x.codigo ?? x.value ?? x.key ?? x.cb ?? x.cy;
      const nome = x.nome ?? x.name ?? x.descricao ?? x.description ?? x.label ?? x.text ?? x.value;
      if (id === undefined || nome === undefined) return null;
      return { id: String(id), nome: String(nome) };
    })
    .filter(Boolean);
}

export const marcas  = async (tipo = 1) => normalizar(await power('GET', '/api/quotation/cb',   { query: { type: tipo } }));
export const anos    = async (marca)    => normalizar(await power('GET', '/api/quotation/bmy',  { query: { cb: marca } }));
export const modelos = async (marca, ano) => normalizar(await power('GET', '/api/quotation/cmby', { query: { cb: marca, cy: ano } }));
export const estados = async ()         => normalizar(await power('GET', '/api/quotation/stt'));
export const cidades = async (uf)       => normalizar(await power('GET', '/api/quotation/ct',   { query: { st: uf } }));

/* ----------------------------------------------------------- cadastro */

const soDigitos = (v) => String(v || '').replace(/\D/g, '');

/**
 * Cria a cotação no Power CRM.
 * Só `name` é obrigatório do lado deles; aqui exigimos nome e telefone,
 * porque sem telefone o consultor não consegue retornar.
 */
export async function criarCotacao(dados) {
  const corpo = {
    name: String(dados.nome || '').trim().slice(0, 120),
    phone: soDigitos(dados.telefone).slice(0, 13),
    leadSource: 1,
    origemId: 1
  };

  if (dados.email)    corpo.email = String(dados.email).trim().slice(0, 120);
  if (dados.cpf)      corpo.registration = soDigitos(dados.cpf);
  if (dados.placa)    corpo.plts = String(dados.placa).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (dados.chassi)   corpo.chassi = String(dados.chassi).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 21);
  if (dados.cidade)   corpo.city = Number(dados.cidade);
  if (dados.modelo)   corpo.mdl = Number(dados.modelo);
  if (dados.anoModelo) corpo.mdlYr = Number(dados.anoModelo);
  if (dados.trabalho !== undefined) corpo.workVehicle = Boolean(dados.trabalho);

  const r = await power('POST', '/api/quotation/add', { corpo });

  const ok = r?.sucess ?? r?.success ?? true;
  const codigo = r?.quotationResponse?.code
    ?? r?.quotationResponse?.quotationCode
    ?? r?.code
    ?? null;

  if (ok === false) {
    const erros = r?.errorVO?.errors || r?.errors || [];
    throw new ErroPower(erros.join(' — ') || 'O Power CRM recusou a cotação.', 422);
  }

  // uma observação com o que o cliente escreveu, para o consultor ver no card
  if (codigo && dados.observacao) {
    try {
      await power('POST', '/api/quotation/send-observation', {
        query: { quotationCode: codigo, observation: String(dados.observacao).slice(0, 900) }
      });
    } catch { /* a cotação já existe; a observação é um extra */ }
  }

  return { codigo, bruto: r };
}

/* -------------------------------------------------------------- rotas */

export function montarRotas(app) {
  const responder = (fn) => async (req, res) => {
    try {
      res.json({ ok: true, dados: await fn(req) });
    } catch (e) {
      const status = e.status === 503 ? 503 : 502;
      console.error('[powercrm]', req.path, e.status || '', e.message);
      res.status(status).json({ ok: false, erro: e.message, semToken: e.status === 503 });
    }
  };

  app.get('/api/jrpv/cotacao/catalogo', responder(async () => {
    // o que o formulário precisa já na abertura
    const [tiposMarcas, uf] = await Promise.all([marcas(1), estados()]);
    return { marcas: tiposMarcas, estados: uf };
  }));

  app.get('/api/jrpv/cotacao/marcas',  responder((req) => marcas(Number(req.query.tipo) || 1)));
  app.get('/api/jrpv/cotacao/anos',    responder((req) => anos(req.query.marca)));
  app.get('/api/jrpv/cotacao/modelos', responder((req) => modelos(req.query.marca, req.query.ano)));
  app.get('/api/jrpv/cotacao/estados', responder(() => estados()));
  app.get('/api/jrpv/cotacao/cidades', responder((req) => cidades(req.query.uf)));

  app.post('/api/jrpv/cotacao', async (req, res) => {
    const d = req.body || {};
    const nome = String(d.nome || '').trim();
    const tel = soDigitos(d.telefone);

    if (nome.length < 3)  return res.status(400).json({ ok: false, erro: 'Informe o nome completo.' });
    if (tel.length < 10)  return res.status(400).json({ ok: false, erro: 'Informe um telefone com DDD.' });
    if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(d.email))) {
      return res.status(400).json({ ok: false, erro: 'Esse e-mail não parece válido.' });
    }

    if (!temToken()) {
      // sem token, nada se perde: o site cai no WhatsApp e o pedido fica no log
      console.warn('[powercrm] cotação recebida sem POWERCRM_TOKEN:', JSON.stringify({ nome, tel: tel.slice(-4) }));
      return res.status(503).json({
        ok: false, semToken: true,
        erro: 'A integração com o CRM ainda não está ligada neste servidor.'
      });
    }

    try {
      const { codigo } = await criarCotacao(d);
      res.status(201).json({ ok: true, codigo });
    } catch (e) {
      console.error('[powercrm] falha ao criar cotação:', e.message);
      res.status(e.status === 422 ? 422 : 502).json({ ok: false, erro: e.message });
    }
  });
}
