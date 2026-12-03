/* ==========================================================================
   JRPV BRASIL — consulta de boletos
   Fala com /api/jrpv/boletos/consultar, que por sua vez fala com o SGA.
   Serve tanto a consulta rápida da home quanto a página inteira.
   ========================================================================== */

/* ----------------------------------------------------------------- CPF */

export function mascaraCpf(v) {
  const d = String(v).replace(/\D/g, '').slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function cpfValido(v) {
  const c = String(v).replace(/\D/g, '');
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

/* ------------------------------------------------------------ formatos */

const brl = (n) => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function paraData(txt) {
  if (!txt) return null;
  const s = String(txt).trim();
  let m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(s);
  return isNaN(d) ? null : d;
}

const dataBr = (txt) => {
  const d = paraData(txt);
  return d ? d.toLocaleDateString('pt-BR') : (txt || '—');
};

/** pago / vencido / a vencer, a partir do que o SGA devolve */
function situacao(b) {
  const bruta = String(b.situacao_boleto || b.situacao || '').toLowerCase();
  if (/pago|baixad|liquidad|quitad/.test(bruta)) return { chave: 'pago', texto: 'Pago' };
  if (/cancelad/.test(bruta)) return { chave: 'cancelado', texto: 'Cancelado' };

  const venc = paraData(b.data_vencimento);
  if (venc) {
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    if (venc < hoje) {
      const dias = Math.round((hoje - venc) / 86400000);
      return { chave: 'vencido', texto: dias === 1 ? 'Venceu ontem' : `Venceu há ${dias} dias` };
    }
    const dias = Math.round((venc - hoje) / 86400000);
    if (dias === 0) return { chave: 'hoje', texto: 'Vence hoje' };
    if (dias === 1) return { chave: 'hoje', texto: 'Vence amanhã' };
    if (dias <= 7) return { chave: 'perto', texto: `Vence em ${dias} dias` };
  }
  return { chave: 'aberto', texto: 'A vencer' };
}

const linhaDigitavel = (b) =>
  b.linha_digitavel || b.linhaDigitavel || b.codigo_barras || b.codigoBarras || '';

/* ------------------------------------------------------------- consulta */

const cache = new Map();

export async function consultar(cpf) {
  const limpo = String(cpf).replace(/\D/g, '');
  if (cache.has(limpo)) return cache.get(limpo);

  const r = await fetch('/api/jrpv/boletos/consultar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cpf: limpo })
  });

  let dados;
  try { dados = await r.json(); }
  catch { throw new Error('Não consegui ler a resposta do sistema. Tente de novo em instantes.'); }

  if (!r.ok && !dados) throw new Error('O sistema não respondeu. Tente de novo em instantes.');
  if (dados && dados.success === false) throw new Error(dados.error || 'Não foi possível consultar agora.');

  const lista = Array.isArray(dados) ? dados
    : (dados.boletos || dados.data || dados.resultado || []);
  const resultado = Array.isArray(lista) ? lista : [];
  cache.set(limpo, resultado);
  return resultado;
}

/* -------------------------------------------------------------- desenho */

function cartao(b, i) {
  const s = situacao(b);
  const linha = linhaDigitavel(b);
  const valor = b.valor ?? b.valor_boleto ?? b.valorBoleto ?? 0;
  const ref = b.referencia || b.competencia || b.mes_referente || '';
  const pagavel = s.chave !== 'pago' && s.chave !== 'cancelado';
  // o pix copia e cola e o PDF vem da propria Hinova quando existem
  const pix = b.pix && b.pix.copia_cola ? b.pix.copia_cola : null;
  const pdf = b.link_boleto || null;

  const el = document.createElement('article');
  el.className = `bol bol--${s.chave}`;
  el.style.setProperty('--i', i);
  el.innerHTML = `
    <div class="bol__topo">
      <div>
        <p class="bol__rot">Vencimento</p>
        <p class="bol__venc">${dataBr(b.data_vencimento)}</p>
        ${ref ? `<p class="bol__ref">${ref}</p>` : ''}
      </div>
      <span class="bol__sit">${s.texto}</span>
    </div>
    <p class="bol__valor">${brl(valor)}</p>
    ${linha && s.chave !== 'pago' && s.chave !== 'cancelado' ? `
      <div class="bol__codigo">
        <code>${linha}</code>
        <button class="bol__copiar" type="button" data-copiar="${linha.replace(/\D/g, '')}">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 3.5h-7a1 1 0 0 0-1 1v7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
          Copiar linha digitável
        </button>
      </div>` : ''}
    ${pagavel && pix ? `
      <div class="bol__codigo bol__codigo--pix">
        <code>${pix.slice(0, 42)}…</code>
        <button class="bol__copiar" type="button" data-copiar="${pix}">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.8 14.2 8 8 14.2 1.8 8 8 1.8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
          Copiar código Pix
        </button>
      </div>` : ''}
    ${pdf ? `
      <a class="bol__pdf" href="${pdf}" target="_blank" rel="noopener">
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9 1.8H4.2a1.4 1.4 0 0 0-1.4 1.4v9.6a1.4 1.4 0 0 0 1.4 1.4h7.6a1.4 1.4 0 0 0 1.4-1.4V5.8L9 1.8Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 1.8v4h4.2" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
        ${pagavel ? 'Abrir boleto em PDF' : 'Ver boleto em PDF'}
      </a>` : ''}
  `;
  return el;
}

function montarResultado(caixa, lista, cpf) {
  caixa.innerHTML = '';

  if (!lista.length) {
    caixa.innerHTML = `
      <div class="aviso aviso--vazio">
        <p><b>Nenhum boleto em aberto.</b></p>
        <p>Não encontramos cobranças para este CPF. Se você acha que deveria ter alguma,
        fale com a central no <a href="tel:08008782311">0800 878 2311</a>.</p>
      </div>`;
    return;
  }

  const aberto = lista.filter(b => !['pago', 'cancelado'].includes(situacao(b).chave));
  const total = aberto.reduce((s, b) => s + Number(b.valor ?? b.valor_boleto ?? 0), 0);
  // o PDF do proximo boleto a vencer e o que quase todo mundo veio buscar aqui
  const pdfEmAberto = (aberto[0] && aberto[0].link_boleto) || null;

  const topo = document.createElement('div');
  topo.className = 'bol-resumo';
  topo.innerHTML = `
    <div>
      <p class="bol-resumo__rot">${lista.length} ${lista.length === 1 ? 'boleto encontrado' : 'boletos encontrados'}</p>
      ${aberto.length ? `<p class="bol-resumo__tot">${aberto.length} em aberto · <b>${brl(total)}</b></p>`
                      : `<p class="bol-resumo__tot bol-resumo__tot--ok">Tudo em dia. Nada em aberto.</p>`}
    </div>
    ${pdfEmAberto
      ? `<a class="btn btn--primario" href="${pdfEmAberto}" target="_blank" rel="noopener">Abrir boleto em PDF</a>`
      : `<a class="btn btn--vazado-tinta" href="https://wa.me/5579999999999?text=${encodeURIComponent('Olá! Preciso da segunda via do meu boleto em PDF.')}" target="_blank" rel="noopener">Pedir o PDF no WhatsApp</a>`}`;
  caixa.appendChild(topo);

  const grade = document.createElement('div');
  grade.className = 'bol-grade';
  lista.forEach((b, i) => grade.appendChild(cartao(b, i)));
  caixa.appendChild(grade);

  caixa.querySelectorAll('[data-copiar]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copiar);
        const antes = btn.innerHTML;
        btn.classList.add('copiado');
        btn.textContent = 'Copiado!';
        setTimeout(() => { btn.innerHTML = antes; btn.classList.remove('copiado'); }, 2200);
      } catch {
        btn.textContent = 'Copie manualmente acima';
      }
    });
  });
}

function erro(caixa, msg) {
  caixa.innerHTML = `
    <div class="aviso aviso--erro">
      <p><b>${msg}</b></p>
      <p>Se precisar, a central atende no <a href="tel:08008782311">0800 878 2311</a>, 24 horas.</p>
    </div>`;
}

function carregando(caixa) {
  caixa.innerHTML = `
    <div class="bol-carregando" role="status" aria-live="polite">
      <span class="bol-carregando__barra"></span>
      <p>Consultando no sistema da associação…</p>
    </div>`;
}

/* ------------------------------------------------------------- ligações */

function ligarCampo(input) {
  input.addEventListener('input', () => {
    const pos = input.selectionStart;
    const antes = input.value.length;
    input.value = mascaraCpf(input.value);
    const depois = input.value.length;
    if (pos !== null) input.setSelectionRange(pos + (depois - antes), pos + (depois - antes));
  });
}

function ligarFormulario(form, caixa, { aoAchar } = {}) {
  const input = form.querySelector('[data-cpf]');
  const botao = form.querySelector('button[type="submit"]');
  if (!input) return;
  ligarCampo(input);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cpf = input.value.replace(/\D/g, '');

    if (!cpfValido(cpf)) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      if (caixa) erro(caixa, cpf.length < 11 ? 'CPF incompleto.' : 'Esse CPF não parece válido. Confira os números.');
      return;
    }
    input.removeAttribute('aria-invalid');

    if (caixa) carregando(caixa);
    botao && (botao.disabled = true);

    try {
      const lista = await consultar(cpf);
      if (caixa) montarResultado(caixa, lista, cpf);
      aoAchar && aoAchar(lista, cpf);
    } catch (err) {
      if (caixa) erro(caixa, err.message);
    } finally {
      botao && (botao.disabled = false);
    }
  });
}

/* -------------------------------------------------------------- arranque */

function iniciar() {
  // página inteira de consulta
  const pagina = document.querySelector('[data-consulta-pagina]');
  if (pagina) {
    const caixa = document.querySelector('[data-resultado]');
    ligarFormulario(pagina, caixa, {
      aoAchar: () => caixa?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    });

    // se vier da home com o CPF já digitado, consulta sozinho
    const guardado = sessionStorage.getItem('jrpv:cpf');
    if (guardado) {
      sessionStorage.removeItem('jrpv:cpf');
      const input = pagina.querySelector('[data-cpf]');
      if (input) { input.value = mascaraCpf(guardado); pagina.requestSubmit(); }
    }
  }

  // consulta rápida da home: leva o CPF para a página completa
  const rapida = document.querySelector('[data-consulta-rapida]');
  if (rapida) {
    const input = rapida.querySelector('[data-cpf]');
    if (input) ligarCampo(input);
    rapida.addEventListener('submit', (e) => {
      e.preventDefault();
      const cpf = input.value.replace(/\D/g, '');
      if (!cpfValido(cpf)) {
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      sessionStorage.setItem('jrpv:cpf', cpf);
      location.href = '/v2/consulta-boletos.html';
    });
  }

  // as barrinhas do boleto decorativo da home
  const barras = document.querySelector('.boleto-carta__barras');
  if (barras && !barras.children.length) {
    let s = 7391;
    const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    let html = '';
    for (let i = 0; i < 58; i++) html += `<i style="width:${(r() > .62 ? 3 : 1.4).toFixed(1)}px"></i>`;
    barras.innerHTML = html;
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
