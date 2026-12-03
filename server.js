import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { montarRotas as montarPowerCrm, temToken as temTokenPowerCrm } from './powercrm.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// API Hinova - Consulta de Boletos com autenticação em 2 etapas
app.post('/api/jrpv/boletos/consultar', async (req, res) => {
  try {
    // Accept both 'cpf' and 'cpf_associado' formats
    const cpf = req.body.cpf || req.body.cpf_associado;

    if (!cpf) {
      return res.status(400).json({
        success: false,
        error: 'CPF é obrigatório'
      });
    }

    const cleanCpf = cpf.replace(/\D/g, '');
    const HINOVA_BASE_URL = process.env.HINOVA_BASE_URL || 'https://api.hinova.com.br/api/sga/v2';
    const ASSOCIATION_TOKEN = process.env.HINOVA_TOKEN_API || 'ab48ad7f43d5faba65b5d6780d975c528afb96cf80af4f1b4933d76df265ca8e8e0ee0022169db20384dd85438aa3d995d938883ce5c59867385c27227f33233c3965090a4ce014ab299762e7c01ad1d31a77540544dbd98ab4373617f510c56';
    const USER_LOGIN = process.env.HINOVA_USUARIO || 'jean';
    const USER_PASSWORD = process.env.HINOVA_SENHA || 'Naej159';

    // Step 1: Authenticate user to get user token
    const authResponse = await fetch(`${HINOVA_BASE_URL}/usuario/autenticar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${ASSOCIATION_TOKEN}`
      },
      body: JSON.stringify({
        usuario: USER_LOGIN,
        senha: USER_PASSWORD
      })
    });

    if (!authResponse.ok) {
      throw new Error('Falha na autenticação do usuário');
    }

    const authData = await authResponse.json();
    const userToken = authData.token_usuario;

    // Step 2: Get boletos using user token
    const formatDate = (date) => {
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    };

    // Parse date from dd/mm/yyyy format
    const parseDate = (str) => {
      const parts = str.split('/');
      return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
    };

    // Janela padrao: 3 meses para tras (pegar atrasado) e o resto para frente.
    // Fica em 360 dias porque 365 encosta no teto da Hinova.
    const hoje = new Date();
    const janelaPadrao = () => {
      const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - 3, hoje.getDate());
      return {
        de: formatDate(inicio),
        ate: formatDate(new Date(inicio.getTime() + 360 * 86400000))
      };
    };

    let startDate, endDate;

    if (req.body.data_vencimento_inicial && req.body.data_vencimento_final) {
      const reqStart = parseDate(req.body.data_vencimento_inicial);
      const reqEnd = parseDate(req.body.data_vencimento_final);
      const diffDays = Math.floor((reqEnd - reqStart) / 86400000);

      if (diffDays > 360) {
        // O site manda uma janela fixa de 2 anos, escrita na mao. Recortar 360
        // dias a partir do inicio dela deixaria a ponta final no passado — o
        // certo e recentrar em volta de hoje, que e o que o associado precisa.
        const padrao = janelaPadrao();
        startDate = padrao.de;
        endDate = padrao.ate;
      } else {
        startDate = req.body.data_vencimento_inicial;
        endDate = req.body.data_vencimento_final;
      }
    } else {
      const padrao = janelaPadrao();
      startDate = padrao.de;
      endDate = padrao.ate;
    }

    // Cada rota de boleto tem um teto de intervalo diferente, e a Hinova so
    // conta isso depois que a requisicao ja falhou:
    //   /listar/boleto/periodo            aceita ~1 ano  (a boa para consulta por CPF)
    //   /listar/boleto-associado/periodo  "O intervalo de tempo maximo e de 90 dias"
    // A segunda fica como reserva, com a janela encolhida para o teto dela.
    const ROTAS_BOLETO = [
      { caminho: '/listar/boleto/periodo', dias: null },
      { caminho: '/listar/boleto-associado/periodo', dias: 89 }
    ];

    // A Hinova responde 406 para tudo: parametro errado, periodo sem registro
    // e CPF que nao existe. Sem separar os tres, associado em dia levava a
    // mesma tela de erro de quem digitou o CPF errado.
    const mensagemDe = (texto) => {
      try {
        const j = JSON.parse(texto);
        return [j.mensagem, j.message, j.error, j.erro].flat().filter(Boolean).join(' | ');
      } catch { return ''; }
    };
    const semRegistros = (t) => /n[ãa]o (foram|foi) encontrad|nenhum registro|sem registros/i.test(mensagemDe(t));
    const cpfNaoExiste = (t) => /dados do associado inv[áa]lido|associado n[ãa]o encontrado/i.test(mensagemDe(t));

    let boletosData = null;
    let ultimoErro = null;

    for (const { caminho, dias } of ROTAS_BOLETO) {
      // se a rota tem teto proprio, encolhe a janela a partir da data inicial
      const fim = dias
        ? formatDate(new Date(parseDate(startDate).getTime() + dias * 86400000))
        : endDate;

      const resposta = await fetch(`${HINOVA_BASE_URL}${caminho}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${userToken}`
        },
        body: JSON.stringify({
          cpf_associado: cleanCpf,
          data_vencimento_inicial: startDate,
          data_vencimento_final: fim
        })
      });

      const texto = await resposta.text();

      if (resposta.ok) {
        boletosData = texto.trim() ? JSON.parse(texto) : [];
        break;
      }

      // Periodo vazio nao e erro: o associado simplesmente nao tem boleto aqui.
      if (semRegistros(texto)) {
        boletosData = [];
        break;
      }

      (ultimoErro = ultimoErro || []).push({ rota: caminho, status: resposta.status, corpo: texto.slice(0, 300) });
      console.error('Hinova API Error:', caminho, resposta.status, texto.slice(0, 300));

      // CPF que nao existe e resposta definitiva — tentar a outra rota so
      // faria o associado esperar o dobro para ver o mesmo aviso.
      // Volta 200 de proposito: o site so mostra a mensagem quando a resposta
      // e ok. Com 500 o associado le "Erro HTTP: 500" e nao entende nada.
      if (cpfNaoExiste(texto)) {
        return res.json({
          success: false,
          error: 'CPF não encontrado. Confira o número e tente novamente.',
          detalhe: ultimoErro
        });
      }
    }

    if (boletosData === null) {
      const e = new Error('Não foi possível consultar seus boletos agora. Tente novamente em alguns minutos.');
      e.detalhe = ultimoErro;
      throw e;
    }

    // As listagens da Hinova vem embrulhadas: {boletos: [...]}.
    if (boletosData && !Array.isArray(boletosData)) {
      boletosData = boletosData.boletos || boletosData.resultado || boletosData.data || [];
    }

    // Boleto CANCELADO nao e cobranca: e um boleto anulado, sem linha
    // digitavel. Mandando ele para a tela, o associado ve varias cobrancas
    // com "Nao foi possivel disponibilizar esta informacao" e acha que o site
    // quebrou — foi exatamente esse o sintoma relatado.
    const cancelado = (b) => /cancelad/i.test(String(b.situacao_boleto || ''));

    const emOrdem = Array.isArray(boletosData)
      ? boletosData
          .filter(b => !cancelado(b))
          .sort((a, b) => new Date(a.data_vencimento || 0) - new Date(b.data_vencimento || 0))
      : boletosData;

    // A Hinova devolve o cadastro inteiro junto do boleto: nome, CPF, e-mail,
    // telefone, celular, cidade, data de expedicao do RG. Esta rota nao pede
    // senha — basta um CPF — entao mandar isso para o navegador entrega os
    // dados do associado a qualquer um que digite o numero. Aqui so sai o que
    // a tela precisa para a pessoa pagar.
    const transformedData = Array.isArray(emOrdem) ? emOrdem.map(boleto => {
      // "Nao foi possivel disponibilizar esta informacao pois o prazo..." vem
      // no lugar da linha nos boletos ja baixados: isso nao e linha digitavel.
      const linhaDigitavelValida = boleto.linha_digitavel &&
        !boleto.linha_digitavel.includes('Não foi possível') &&
        !boleto.linha_digitavel.includes('Nao foi possivel');

      const linha = linhaDigitavelValida ? boleto.linha_digitavel : null;

      // o pix vem com as duas chaves presentes e nulas quando nao ha pix
      const pixCola = boleto.pix?.copia_cola || null;
      const pix = pixCola ? { copia_cola: pixCola, qrcode: boleto.pix?.qrcode || null } : null;

      return {
        _id: boleto.codigo_boleto || boleto.nosso_numero,
        nosso_numero: boleto.nosso_numero,
        codigo_boleto: boleto.codigo_boleto,
        data_vencimento: boleto.data_vencimento,
        data_vencimento_original: boleto.data_vencimento_original,
        data_pagamento: boleto.data_pagamento,
        valor_boleto: boleto.valor_boleto,
        valor_pagamento: boleto.valor_pagamento,
        situacao_boleto: boleto.situacao_boleto,
        tipo_boleto: boleto.tipo_boleto,
        mes_referente: boleto.mes_referente || '',
        parcela_paga: boleto.parcela_paga,
        pago: boleto.situacao_boleto === 'BAIXADO' ? 'S' : 'N',
        referente: boleto.mes_referente || '',
        linha_digitavel: linha,
        // PDF pronto da propria Hinova: evita mandar o associado pedir no WhatsApp
        link_boleto: boleto.link_boleto || null,
        pix,
        dados_pagamento: { linha_digitavel: linha, codigo_barras: null },
        veiculo: boleto.veiculo || []
      };
    }) : emOrdem;

    res.json({
      success: true,
      data: transformedData
    });

  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Erro ao consultar boletos',
      // o que a Hinova respondeu de fato — sem isso todo problema vira
      // "CPF nao encontrado" e nao da pra saber o que aconteceu
      detalhe: error.detalhe || null
    });
  }
});

montarPowerCrm(app);

// Site novo (v2), em avaliacao. Fica em /v2 ate substituir a home.
// Vem antes do static do public para que /v2 nunca caia no SPA.
app.use('/v2', express.static(path.join(__dirname, 'v2'), {
  extensions: ['html'],
  setHeaders(res, caminho) {
    // a sequencia de quadros da animacao nunca muda: cache longo
    if (caminho.includes(`${path.sep}seq${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }
}));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Clube de Benefícios - página estática, servida fora do SPA
app.get('/parceiros', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'parceiros.html'));
});

// Arquivo que nao existe tem que responder 404, e nao a home do SPA.
// Sem isso, uma imagem faltando volta index.html com status 200 e o
// navegador nunca dispara o onerror que faz a pagina cair no fallback.
app.use((req, res, next) => {
  if (path.extname(req.path)) {
    return res.status(404).type('txt').send('Not found');
  }
  next();
});

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 JRPV Brasil server running on http://localhost:${PORT}/`);
  console.log(`   Power CRM: ${temTokenPowerCrm() ? "ligado" : "SEM TOKEN (defina POWERCRM_TOKEN)"}`);
});
