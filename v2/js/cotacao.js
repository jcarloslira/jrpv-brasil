/* ==========================================================================
   JRPV BRASIL — cotação
   Formulário em três passos, com marca / ano / modelo vindos do Power CRM.
   Se o CRM estiver fora do ar ou sem token, o formulário vira campos livres
   e o pedido vai pelo WhatsApp: nenhum interessado se perde.
   ========================================================================== */

const WHATSAPP = '5579999999999';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const estado = {
  passo: 0,
  crmLigado: true,
  dados: {}
};

/* ---------------------------------------------------------- máscaras */

const soDigitos = (v) => String(v || '').replace(/\D/g, '');

function mascaraTelefone(v) {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2)  return d.length ? `(${d}` : '';
  if (d.length <= 6)  return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function mascaraCpf(v) {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function cpfValido(v) {
  const c = soDigitos(v);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  let s = 0;
  for (let i = 0; i < 9; i++) s += +c[i] * (10 - i);
  let d1 = (s * 10) % 11; if (d1 === 10) d1 = 0;
  if (d1 !== +c[9]) return false;
  s = 0;
  for (let i = 0; i < 10; i++) s += +c[i] * (11 - i);
  let d2 = (s * 10) % 11; if (d2 === 10) d2 = 0;
  return d2 === +c[10];
}

const mascaraPlaca = (v) =>
  String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7).replace(/^([A-Z]{3})(\d)/, '$1-$2');

/* ------------------------------------------------------------- rede */

async function pegar(rota) {
  const r = await fetch(rota, { headers: { Accept: 'application/json' } });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.ok) {
    const e = new Error(j?.erro || 'falhou');
    e.semToken = Boolean(j?.semToken);
    throw e;
  }
  return j.dados;
}

/* ---------------------------------------------------- listas suspensas */

function encher(sel, itens, rotulo) {
  sel.innerHTML = `<option value="">${rotulo}</option>` +
    itens.map(i => `<option value="${i.id}">${i.nome}</option>`).join('');
  sel.disabled = false;
}

function esvaziar(sel, rotulo) {
  sel.innerHTML = `<option value="">${rotulo}</option>`;
  sel.disabled = true;
}

function carregando(sel, texto = 'Carregando…') {
  sel.innerHTML = `<option value="">${texto}</option>`;
  sel.disabled = true;
}

/* --------------------------------- troca selects por campos de texto */

function viraTextoLivre() {
  if (!estado.crmLigado) return;
  estado.crmLigado = false;

  $$('[data-crm]').forEach((sel) => {
    const campo = sel.closest('.campo');
    const input = document.createElement('input');
    input.type = 'text';
    input.name = sel.name;
    input.id = sel.id;
    input.className = sel.className;
    input.placeholder = sel.dataset.livre || 'Digite aqui';
    input.autocomplete = 'off';
    if (sel.required) input.required = true;
    sel.replaceWith(input);
    campo?.classList.add('campo--livre');
  });

  const aviso = $('[data-aviso-crm]');
  if (aviso) aviso.hidden = false;
}

/* ----------------------------------------------------------- catálogo */

async function montarCatalogo() {
  const marca  = $('#marca');
  const ano    = $('#ano');
  const modelo = $('#modelo');
  const uf     = $('#uf');
  const cidade = $('#cidade');
  const tipos  = $$('[name="tipo"]');

  if (!marca) return;

  const carregarMarcas = async (tipo) => {
    carregando(marca, 'Carregando marcas…');
    esvaziar(ano, 'Escolha a marca primeiro');
    esvaziar(modelo, 'Escolha o ano primeiro');
    try {
      encher(marca, await pegar(`/api/jrpv/cotacao/marcas?tipo=${tipo}`), 'Selecione a marca');
    } catch (e) {
      viraTextoLivre();
    }
  };

  try {
    const cat = await pegar('/api/jrpv/cotacao/catalogo');
    encher(marca, cat.marcas || [], 'Selecione a marca');
    if (uf) encher(uf, cat.estados || [], 'Selecione o estado');
  } catch (e) {
    viraTextoLivre();
    return;
  }

  tipos.forEach(t => t.addEventListener('change', () => carregarMarcas(t.value)));

  marca.addEventListener('change', async () => {
    esvaziar(modelo, 'Escolha o ano primeiro');
    if (!marca.value) return esvaziar(ano, 'Escolha a marca primeiro');
    carregando(ano, 'Carregando anos…');
    try {
      encher(ano, await pegar(`/api/jrpv/cotacao/anos?marca=${encodeURIComponent(marca.value)}`), 'Selecione o ano');
    } catch { viraTextoLivre(); }
  });

  ano.addEventListener('change', async () => {
    if (!ano.value) return esvaziar(modelo, 'Escolha o ano primeiro');
    carregando(modelo, 'Carregando modelos…');
    try {
      encher(modelo, await pegar(
        `/api/jrpv/cotacao/modelos?marca=${encodeURIComponent(marca.value)}&ano=${encodeURIComponent(ano.value)}`
      ), 'Selecione o modelo');
    } catch { viraTextoLivre(); }
  });

  if (uf && cidade) {
    uf.addEventListener('change', async () => {
      if (!uf.value) return esvaziar(cidade, 'Escolha o estado primeiro');
      carregando(cidade, 'Carregando cidades…');
      try {
        encher(cidade, await pegar(`/api/jrpv/cotacao/cidades?uf=${encodeURIComponent(uf.value)}`), 'Selecione a cidade');
      } catch { viraTextoLivre(); }
    });
  }
}

/* -------------------------------------------------------------- passos */

function irPara(n) {
  const passos = $$('.passo');
  const total = passos.length;
  n = Math.max(0, Math.min(total - 1, n));
  estado.passo = n;

  passos.forEach((p, i) => {
    const ativo = i === n;
    p.hidden = !ativo;
    p.classList.toggle('passo--ativo', ativo);
  });

  $$('.trilha__item').forEach((t, i) => {
    t.classList.toggle('feito', i < n);
    t.classList.toggle('agora', i === n);
  });

  const barra = $('.trilha__barra i');
  if (barra) barra.style.width = `${(n / (total - 1)) * 100}%`;

  const topo = $('.cotacao-caixa');
  if (topo && n > 0) topo.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const primeiro = passos[n]?.querySelector('input:not([type=hidden]), select');
  setTimeout(() => primeiro?.focus({ preventScroll: true }), 420);
}

function validarPasso(n) {
  const passo = $$('.passo')[n];
  if (!passo) return true;
  let ok = true;

  passo.querySelectorAll('[required]').forEach((c) => {
    const vazio = !String(c.value || '').trim();
    let invalido = vazio;

    if (!vazio && c.dataset.valida === 'telefone' && soDigitos(c.value).length < 10) invalido = true;
    if (!vazio && c.dataset.valida === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(c.value)) invalido = true;

    c.toggleAttribute('aria-invalid', invalido);
    c.closest('.campo')?.classList.toggle('campo--erro', invalido);
    if (invalido && ok) { c.focus(); ok = false; }
  });

  // CPF é opcional, mas se foi preenchido tem que estar certo
  const cpf = passo.querySelector('[data-valida="cpf"]');
  if (cpf && String(cpf.value).trim() && !cpfValido(cpf.value)) {
    cpf.setAttribute('aria-invalid', 'true');
    cpf.closest('.campo')?.classList.add('campo--erro');
    if (ok) { cpf.focus(); ok = false; }
  }

  return ok;
}

/* -------------------------------------------------------------- envio */

function textoDoTexto(sel) {
  const el = $(sel);
  if (!el) return '';
  if (el.tagName === 'SELECT') return el.options[el.selectedIndex]?.text || '';
  return el.value || '';
}

function juntarDados(form) {
  const f = new FormData(form);
  const d = Object.fromEntries(f.entries());
  return {
    nome: (d.nome || '').trim(),
    telefone: soDigitos(d.telefone),
    email: (d.email || '').trim(),
    cpf: soDigitos(d.cpf),
    placa: (d.placa || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase(),
    tipo: d.tipo || '1',
    marca: d.marca || '',
    anoModelo: d.ano || '',
    modelo: d.modelo || '',
    cidade: d.cidade || '',
    trabalho: d.trabalho === 'on',
    observacao: (d.observacao || '').trim(),
    // rótulos legíveis, para o WhatsApp e para a tela de confirmação
    _marca: textoDoTexto('#marca'),
    _ano: textoDoTexto('#ano'),
    _modelo: textoDoTexto('#modelo'),
    _uf: textoDoTexto('#uf'),
    _cidade: textoDoTexto('#cidade'),
    _tipo: ({ '1': 'Carro', '2': 'Moto', '3': 'Caminhonete' })[d.tipo] || 'Carro'
  };
}

function textoWhatsapp(d) {
  const linhas = [
    'Olá! Quero uma cotação de proteção veicular.',
    '',
    `Nome: ${d.nome}`,
    `Telefone: ${mascaraTelefone(d.telefone)}`
  ];
  if (d.email)  linhas.push(`E-mail: ${d.email}`);
  if (d._cidade && !/selecione/i.test(d._cidade)) linhas.push(`Cidade: ${d._cidade}${d._uf && !/selecione/i.test(d._uf) ? ' / ' + d._uf : ''}`);
  linhas.push('', `Veículo: ${d._tipo}`);
  if (d._marca && !/selecione/i.test(d._marca))   linhas.push(`Marca: ${d._marca}`);
  if (d._modelo && !/selecione/i.test(d._modelo)) linhas.push(`Modelo: ${d._modelo}`);
  if (d._ano && !/selecione/i.test(d._ano))       linhas.push(`Ano: ${d._ano}`);
  if (d.placa) linhas.push(`Placa: ${d.placa}`);
  if (d.trabalho) linhas.push('Uso: veículo de trabalho');
  if (d.observacao) linhas.push('', d.observacao);
  return linhas.join('\n');
}

function mostrarFim(d, { codigo, porWhatsapp }) {
  const caixa = $('.cotacao-caixa');
  if (!caixa) return;
  const zap = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(textoWhatsapp(d))}`;

  caixa.innerHTML = `
    <div class="fim">
      <span class="fim__marca" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="22" stroke="currentColor" stroke-width="2.5" opacity=".25"/><path d="m15 24.5 6.2 6.2L33.5 18.5" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </span>
      <h2>Pedido recebido, ${d.nome.split(' ')[0]}.</h2>
      <p>
        ${porWhatsapp
          ? 'Para adiantar, mande a mensagem pronta no WhatsApp — já está escrita com os seus dados.'
          : `Um consultor da JRPV vai te ligar no ${mascaraTelefone(d.telefone)} em até um dia útil.`}
      </p>
      ${codigo ? `<p class="fim__codigo">Protocolo <b>${codigo}</b></p>` : ''}
      <div class="fim__acoes">
        <a class="btn btn--primario btn--g" href="${zap}" target="_blank" rel="noopener">
          ${porWhatsapp ? 'Enviar no WhatsApp' : 'Falar agora no WhatsApp'}
        </a>
        <a class="btn btn--vazado-tinta btn--g" href="/v2/">Voltar ao início</a>
      </div>
      <p class="fim__pe">Precisa de assistência agora? <a href="tel:08008782311">0800 878 2311</a>, 24 horas.</p>
    </div>`;
  caixa.scrollIntoView({ behavior: 'smooth', block: 'center' });

  if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.from('.fim > *', { y: 20, opacity: 0, duration: .8, stagger: .07, ease: 'expo.out' });
    gsap.from('.fim__marca svg', { scale: .6, opacity: 0, duration: .7, ease: 'back.out(2)' });
  }
}

/* ----------------------------------------------------------- arranque */

function iniciar() {
  const form = $('[data-cotacao]');
  if (!form) return;

  montarCatalogo();

  // máscaras
  const liga = (sel, fn) => {
    const el = $(sel);
    if (el) el.addEventListener('input', () => { el.value = fn(el.value); });
  };
  liga('#telefone', mascaraTelefone);
  liga('#cpf', mascaraCpf);
  liga('#placa', mascaraPlaca);

  // limpa o erro assim que a pessoa corrige
  form.addEventListener('input', (e) => {
    const c = e.target;
    if (c.hasAttribute('aria-invalid')) {
      c.removeAttribute('aria-invalid');
      c.closest('.campo')?.classList.remove('campo--erro');
    }
  });

  $$('[data-vai]').forEach(b => b.addEventListener('click', () => {
    const salto = Number(b.dataset.vai);
    // voltar nunca cobra campo: quem volta e porque quer corrigir algo
    if (salto < 0 || validarPasso(estado.passo)) irPara(estado.passo + salto);
  }));

  // Enter avança em vez de enviar, menos no último passo
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.tagName === 'TEXTAREA') return;
    if (estado.passo < $$('.passo').length - 1) {
      e.preventDefault();
      if (validarPasso(estado.passo)) irPara(estado.passo + 1);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validarPasso(estado.passo)) return;

    const botao = $('[data-enviar]');
    const dados = juntarDados(form);
    botao.disabled = true;
    botao.dataset.textoAntes = botao.textContent;
    botao.textContent = 'Enviando…';

    try {
      const r = await fetch('/api/jrpv/cotacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
      });
      const j = await r.json().catch(() => ({}));

      if (r.ok && j.ok) {
        mostrarFim(dados, { codigo: j.codigo, porWhatsapp: false });
      } else if (r.status === 400 || r.status === 422) {
        // o servidor recusou o que foi digitado: so a pessoa pode corrigir
        const erro = $('[data-erro]');
        if (erro) { erro.textContent = j.erro || 'Confira os dados e tente de novo.'; erro.hidden = false; }
        botao.disabled = false;
        botao.textContent = botao.dataset.textoAntes;
      } else {
        // Qualquer outra falha (CRM fora, rota ausente, 500, proxy) e problema
        // nosso, nao da pessoa: ninguem digita tudo de novo e nenhum pedido se
        // perde — a tela de fim abre com a mensagem pronta no WhatsApp.
        mostrarFim(dados, { porWhatsapp: true });
      }
    } catch {
      mostrarFim(dados, { porWhatsapp: true });
    }
  });

  irPara(0);
}


/* ====================================================== SEJA PARCEIRO
   Mesma pagina de script, outro formulario. O pedido entra no mesmo
   funil do Power CRM com a observacao marcada como PARCERIA, para a
   equipe comercial achar. Se o CRM estiver fora, cai no WhatsApp.      */

function textoParceria(d) {
  return [
    'Olá! Quero ser parceiro da JRPV.',
    '',
    `Nome: ${d.nome}`,
    `Negócio: ${d.empresa}`,
    `Telefone: ${mascaraTelefone(d.telefone)}`,
    `Cidade: ${d.cidade}`,
    d.email ? `E-mail: ${d.email}` : '',
    '',
    `O que faz: ${d.ramo}`
  ].filter(Boolean).join('\n');
}

function fimParceria(d, porWhatsapp) {
  const caixa = $('.cotacao-caixa');
  if (!caixa) return;
  const zap = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(textoParceria(d))}`;
  caixa.innerHTML = `
    <div class="fim">
      <span class="fim__marca" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="22" stroke="currentColor" stroke-width="2.5" opacity=".25"/><path d="m15 24.5 6.2 6.2L33.5 18.5" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </span>
      <h2>Recebido, ${d.nome.split(' ')[0]}.</h2>
      <p>${porWhatsapp
        ? 'Para adiantar, mande a mensagem pronta no WhatsApp — já está escrita com os dados do seu negócio.'
        : `A equipe comercial da JRPV vai falar com você no ${mascaraTelefone(d.telefone)}.`}</p>
      <div class="fim__acoes">
        <a class="btn btn--primario btn--g" href="${zap}" target="_blank" rel="noopener">
          ${porWhatsapp ? 'Enviar no WhatsApp' : 'Falar agora no WhatsApp'}
        </a>
        <a class="btn btn--vazado-tinta btn--g" href="/v2/">Voltar ao início</a>
      </div>
    </div>`;
  caixa.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.from('.fim > *', { y: 20, opacity: 0, duration: .8, stagger: .07, ease: 'expo.out' });
  }
}

function iniciarParceiro() {
  const form = $('[data-parceiro]');
  if (!form) return;

  const tel = $('#p-telefone');
  if (tel) tel.addEventListener('input', () => { tel.value = mascaraTelefone(tel.value); });

  form.addEventListener('input', (e) => {
    const c = e.target;
    if (c.hasAttribute('aria-invalid')) {
      c.removeAttribute('aria-invalid');
      c.closest('.campo')?.classList.remove('campo--erro');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    let ok = true;
    form.querySelectorAll('[required]').forEach((c) => {
      const vazio = !String(c.value || '').trim();
      const telRuim = !vazio && c.dataset.valida === 'telefone' && soDigitos(c.value).length < 10;
      const mailRuim = !vazio && c.dataset.valida === 'email'
        && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(c.value);
      if (vazio || telRuim || mailRuim) {
        ok = false;
        c.setAttribute('aria-invalid', 'true');
        c.closest('.campo')?.classList.add('campo--erro');
      }
    });
    if (!ok) { form.querySelector('[aria-invalid]')?.focus(); return; }

    const f = new FormData(form);
    const d = {
      nome: String(f.get('nome') || '').trim(),
      empresa: String(f.get('empresa') || '').trim(),
      telefone: soDigitos(f.get('telefone')),
      cidade: String(f.get('cidade') || '').trim(),
      email: String(f.get('email') || '').trim(),
      ramo: String(f.get('ramo') || '').trim()
    };

    const botao = form.querySelector('[type=submit]');
    botao.disabled = true;
    const antes = botao.textContent;
    botao.textContent = 'Enviando…';

    try {
      const r = await fetch('/api/jrpv/cotacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: d.nome,
          telefone: d.telefone,
          email: d.email,
          observacao: `PARCERIA — ${d.empresa} (${d.cidade}). ${d.ramo}`
        })
      });
      const jj = await r.json().catch(() => ({}));
      if (r.ok && jj.ok) fimParceria(d, false);
      else fimParceria(d, true);
    } catch {
      fimParceria(d, true);
    }
    botao.disabled = false;
    botao.textContent = antes;
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { iniciar(); iniciarParceiro(); });
} else { iniciar(); iniciarParceiro(); }
