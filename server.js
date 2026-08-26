import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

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
    const HINOVA_BASE_URL = 'https://api.hinova.com.br/api/sga/v2';
    const ASSOCIATION_TOKEN = 'ab48ad7f43d5faba65b5d6780d975c528afb96cf80af4f1b4933d76df265ca8e8e0ee0022169db20384dd85438aa3d995d938883ce5c59867385c27227f33233c3965090a4ce014ab299762e7c01ad1d31a77540544dbd98ab4373617f510c56';
    const USER_LOGIN = 'jean';
    const USER_PASSWORD = 'Naej159';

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
    // Always enforce max 365 days interval (Hinova API limit)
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

    let startDate, endDate;
    
    if (req.body.data_vencimento_inicial && req.body.data_vencimento_final) {
      // Validate that interval doesn't exceed 365 days
      const reqStart = parseDate(req.body.data_vencimento_inicial);
      const reqEnd = parseDate(req.body.data_vencimento_final);
      const diffDays = Math.floor((reqEnd - reqStart) / (1000 * 60 * 60 * 24));
      
      if (diffDays > 365) {
        // Clamp to 365 days from start date
        startDate = req.body.data_vencimento_inicial;
        const clampedEnd = new Date(reqStart.getTime() + 364 * 24 * 60 * 60 * 1000);
        endDate = formatDate(clampedEnd);
      } else {
        startDate = req.body.data_vencimento_inicial;
        endDate = req.body.data_vencimento_final;
      }
    } else {
      const now = new Date();
      const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      const elevenMonthsLater = new Date(now.getFullYear(), now.getMonth() + 11, now.getDate());

      startDate = formatDate(oneMonthAgo);
      endDate = formatDate(elevenMonthsLater);
    }

    const boletosResponse = await fetch(`${HINOVA_BASE_URL}/listar/boleto/periodo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({
        cpf_associado: cleanCpf,
        data_vencimento_inicial: startDate,
        data_vencimento_final: endDate
      })
    });

    if (!boletosResponse.ok) {
      const errorText = await boletosResponse.text();
      console.error('Hinova API Error:', errorText);
      throw new Error('CPF não encontrado ou erro ao consultar boletos');
    }

    const boletosData = await boletosResponse.json();

    // Transform data to match frontend expected format
    const transformedData = Array.isArray(boletosData) ? boletosData.map(boleto => {
      // Determine if boleto is paid
      const isPago = boleto.situacao_boleto === 'BAIXADO' ? 'S' : 'N';
      
      // Check if linha_digitavel is valid (not an error message)
      const linhaDigitavelValida = boleto.linha_digitavel && 
        !boleto.linha_digitavel.includes('Não foi possível') &&
        !boleto.linha_digitavel.includes('Nao foi possivel');
      
      // Build dados_pagamento object for the frontend
      const dados_pagamento = {
        linha_digitavel: linhaDigitavelValida ? boleto.linha_digitavel : null,
        codigo_barras: null
      };

      return {
        ...boleto,
        _id: boleto.codigo_boleto || boleto.nosso_numero,
        pago: isPago,
        referente: boleto.mes_referente || '',
        dados_pagamento: dados_pagamento,
        // Keep original fields as well
        linha_digitavel: boleto.linha_digitavel,
        pix: boleto.pix || null,
        veiculo: boleto.veiculo || []
      };
    }) : boletosData;

    res.json({
      success: true,
      data: transformedData
    });

  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Erro ao consultar boletos'
    });
  }
});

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
});
