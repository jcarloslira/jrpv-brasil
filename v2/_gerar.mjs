/**
 * Monta as páginas internas do site novo a partir de um molde só.
 * O cabeçalho, o menu e o rodapé ficam aqui: mudou num lugar, mudou em todos.
 *
 *   node v2/_gerar.mjs
 *
 * A home (index.html) é escrita à mão e não passa por aqui.
 */

import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const AQUI = dirname(fileURLToPath(import.meta.url));

const FONE = '0800 878 2311';
const FONE_LINK = 'tel:08008782311';
const ZAP = 'https://wa.me/5579999999999';
const ENDERECO = 'Rua Padre Sebastião Pedrosa de Góis, 99';

const MENU = [
  ['Sobre', '/v2/sobre.html', 'sobre'],
  ['Serviços', '/v2/servicos.html', 'servicos'],
  ['Contatos', '/v2/contatos.html', 'contatos'],
  ['Clube de Benefícios', '/parceiros', 'parceiros'],
  ['Seja Nosso Parceiro', '/v2/seja-nosso-parceiro.html', 'parceiro']
];

const seta = `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const topo = (atual) => `
<header class="topo">
  <div class="wrap topo__barra">
    <a class="marca" href="/v2/">
      <img src="/v2/img/logo.png" alt="" width="38" height="38">
      <span class="marca__txt">
        <span class="marca__nome">JRPV <b>BRASIL</b></span>
        <span class="marca__sub">Proteção Patrimonial</span>
      </span>
    </a>
    <nav class="menu" aria-label="Principal">
      ${MENU.map(([t, h, k]) => `<a href="${h}"${k === atual ? ' aria-current="page"' : ''}>${t}</a>`).join('\n      ')}
    </nav>
    <div class="topo__acoes">
      <a class="topo__link" href="/v2/consulta-boletos.html">2ª via de boleto</a>
      <a class="topo__btn" href="/v2/cotacao.html">Faça uma cotação</a>
      <button class="hamb" type="button" aria-expanded="false" aria-label="Abrir menu" aria-controls="gaveta"><span></span></button>
    </div>
  </div>
</header>

<nav class="gaveta" id="gaveta" aria-label="Menu">
  <a href="/v2/">Início</a>
  ${MENU.map(([t, h]) => `<a href="${h}">${t}</a>`).join('\n  ')}
  <a href="/v2/consulta-boletos.html">2ª via de boleto</a>
  <a href="/assets/regulamento-interno.pdf">Regulamento</a>
  <div class="gaveta__pe">
    <a class="btn btn--primario" href="/v2/cotacao.html">Faça uma cotação</a>
    <a class="btn btn--vazado" href="${FONE_LINK}">Ligar ${FONE}</a>
  </div>
</nav>`;

const rodape = () => `
<footer class="rodape">
  <div class="wrap">
    <div class="rodape__topo">
      <div>
        <a class="marca" href="/v2/">
          <img src="/v2/img/logo.png" alt="" width="38" height="38">
          <span class="marca__txt">
            <span class="marca__nome" style="color:#fff">JRPV <b style="color:#4D94FF">BRASIL</b></span>
            <span class="marca__sub" style="color:rgba(255,255,255,.55)">Proteção Patrimonial</span>
          </span>
        </a>
        <p class="rodape__lede">
          Associação de socorro mútuo fundada em 2019, em Itabaiana, Sergipe.
          Cadastrada na SUSEP.
        </p>
      </div>
      <div>
        <h4>A associação</h4>
        <ul>
          <li><a href="/v2/sobre.html">Sobre a JRPV</a></li>
          <li><a href="/v2/servicos.html">Serviços</a></li>
          <li><a href="/parceiros">Clube de Benefícios</a></li>
          <li><a href="/v2/seja-nosso-parceiro.html">Seja nosso parceiro</a></li>
          <li><a href="/assets/regulamento-interno.pdf">Regulamento interno</a></li>
        </ul>
      </div>
      <div>
        <h4>Associado</h4>
        <ul>
          <li><a href="/v2/consulta-boletos.html">Segunda via de boleto</a></li>
          <li><a href="/v2/cotacao.html">Fazer uma cotação</a></li>
          <li><a href="/v2/contatos.html">Falar com a gente</a></li>
        </ul>
      </div>
      <div>
        <h4>Assistência 24 horas</h4>
        <a class="rodape__fone" href="${FONE_LINK}">
          <span><small>Ligação gratuita</small>${FONE}</span>
        </a>
        <ul style="margin-top:1.2rem">
          <li><span>${ENDERECO}</span></li>
          <li><span>Itabaiana — Sergipe</span></li>
          <li><span>Escritório: seg a sex, 8h às 18h</span></li>
          <li><a href="mailto:contato@jrpvbrasil.com">contato@jrpvbrasil.com</a></li>
        </ul>
      </div>
    </div>
    <div class="rodape__legal">
      <span>© 2026 JRPV BRASIL Proteção Patrimonial</span>
      <span>A JRPV é uma associação de socorro mútuo, não é seguradora.</span>
    </div>
  </div>
</footer>

<a class="zap" href="${ZAP}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp">
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1-.3-.1-.5-.2-.7.1-.2.3-.7 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5 0-.2 0-.4 0-.5 0-.2-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1.1 2.8 1.2 3c.2.2 2.1 3.2 5 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3Z"/><path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.4A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .9.9-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>
</a>`;

const molde = ({ arquivo, titulo, descricao, atual, css = [], js = [], conteudo }) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<meta name="description" content="${descricao}">
<meta name="theme-color" content="#0052CC">
<link rel="icon" href="/v2/img/logo.png">
<meta property="og:type" content="website">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${descricao}">
<meta property="og:locale" content="pt_BR">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/v2/css/site.css">
<link rel="stylesheet" href="/v2/css/paginas.css">
${css.map(c => `<link rel="stylesheet" href="${c}">`).join('\n')}
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js" defer></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js" defer></script>
<script type="module" src="/v2/js/site.js"></script>
${js.map(j => `<script type="module" src="${j}"></script>`).join('\n')}
</head>
<body>
<a class="pular" href="#principal">Pular para o conteúdo</a>
${topo(atual)}
<main id="principal">
${conteudo}
</main>
${rodape()}
</body>
</html>
`;

const ONDA = 'M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z';

const capa = (rotulo, h1, sub, migalha) => `
<section class="capa">
  <div class="wrap">
    <p class="migalhas"><a href="/v2/">Início</a> <span>/</span> ${migalha}</p>
    <span class="rotulo">${rotulo}</span>
    <h1>${h1}</h1>
    <p class="sub" style="margin-top:1.2rem">${sub}</p>
  </div>
  <div class="capa__onda" aria-hidden="true">
    <svg viewBox="0 0 1200 120" preserveAspectRatio="none"><path d="${ONDA}"/></svg>
  </div>
</section>`;

const fecho = (titulo, texto) => `
<section class="secao">
  <div class="wrap">
    <div class="fecho" data-entra>
      <h2>${titulo}</h2>
      <p>${texto}</p>
      <div class="fecho__acoes">
        <a class="btn btn--claro btn--g" href="/v2/cotacao.html">Faça uma cotação ${seta}</a>
        <a class="btn btn--vazado btn--g" href="${FONE_LINK}">Ligar ${FONE}</a>
      </div>
    </div>
  </div>
</section>`;

/* ====================================================== as páginas */

const paginas = [];

/* ----------------------------------------------------------- cotação */
paginas.push({
  arquivo: 'cotacao.html',
  titulo: 'Faça uma cotação — JRPV BRASIL',
  descricao: 'Diga qual é o seu veículo e a JRPV volta com o valor da proteção. Leva dois minutos e não tem compromisso.',
  atual: null,
  css: ['/v2/css/home.css'],
  js: ['/v2/js/cotacao.js'],
  conteudo: `
${capa('Cotação', 'Quanto custa proteger<br>o seu veículo?', 'Três passos, dois minutos. Um consultor retorna com o valor — sem compromisso e sem cobrança para consultar.', 'Cotação')}

<section class="secao">
  <div class="wrap cotacao-grade">

    <div class="cotacao-caixa">
      <div class="trilha" aria-hidden="true">
        <div class="trilha__itens">
          <div class="trilha__item agora"><i><span>1</span></i><span class="rot">O veículo</span></div>
          <div class="trilha__item"><i><span>2</span></i><span class="rot">Onde você está</span></div>
          <div class="trilha__item"><i><span>3</span></i><span class="rot">Seus dados</span></div>
        </div>
        <div class="trilha__barra"><i></i></div>
      </div>

      <form data-cotacao novalidate>

        <!-- 1 -->
        <section class="passo" aria-label="O veículo">
          <h2>Qual é o veículo?</h2>
          <p class="passo__dica">Se não souber algum campo, pode deixar em branco.</p>

          <div class="campo">
            <span class="campo__rot">Tipo</span>
            <div class="escolhas">
              <label class="escolha">
                <input type="radio" name="tipo" value="1" checked>
                <span>
                  <svg viewBox="0 0 24 24" fill="none"><path d="M3 13.5h18M5.5 13.5 7 7.5a2 2 0 0 1 1.9-1.5h6.2A2 2 0 0 1 17 7.5l1.5 6M3 13.5V18h3v-1.5h12V18h3v-4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  Carro
                </span>
              </label>
              <label class="escolha">
                <input type="radio" name="tipo" value="2">
                <span>
                  <svg viewBox="0 0 24 24" fill="none"><circle cx="5" cy="17" r="3" stroke="currentColor" stroke-width="1.6"/><circle cx="19" cy="17" r="3" stroke="currentColor" stroke-width="1.6"/><path d="M8 17h5l3.5-6H13m-5 0h3l2 4M9 7h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  Moto
                </span>
              </label>
              <label class="escolha">
                <input type="radio" name="tipo" value="3">
                <span>
                  <svg viewBox="0 0 24 24" fill="none"><path d="M2 15.5h1.5m0 0a2 2 0 1 0 4 0m-4 0a2 2 0 1 1 4 0m0 0h7m0 0a2 2 0 1 0 4 0m-4 0a2 2 0 1 1 4 0m0 0H22v-4l-3-1-2-3.5h-3.5v8.5M2 7h11v8.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  Caminhonete
                </span>
              </label>
            </div>
          </div>

          <div class="aviso-crm" data-aviso-crm hidden>
            <svg viewBox="0 0 20 20" fill="none"><path d="M10 7v4m0 3h.01M10 2.5 1.8 16.5h16.4L10 2.5Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <span>A lista de modelos não respondeu agora. Pode digitar à mão — a gente confere no retorno.</span>
          </div>

          <div class="linha-campos--3 linha-campos">
            <div class="campo">
              <label for="marca">Marca</label>
              <select id="marca" name="marca" data-crm data-livre="Ex.: Fiat"><option value="">Carregando…</option></select>
            </div>
            <div class="campo">
              <label for="ano">Ano do modelo</label>
              <select id="ano" name="ano" data-crm data-livre="Ex.: 2019" disabled><option value="">Escolha a marca primeiro</option></select>
            </div>
            <div class="campo">
              <label for="modelo">Modelo</label>
              <select id="modelo" name="modelo" data-crm data-livre="Ex.: Argo Drive 1.0" disabled><option value="">Escolha o ano primeiro</option></select>
            </div>
          </div>

          <div class="linha-campos">
            <div class="campo">
              <label for="placa">Placa <span class="campo__dica">(se já tiver)</span></label>
              <input type="text" id="placa" name="placa" placeholder="ABC-1D23" autocomplete="off">
            </div>
            <div class="campo" style="align-self:end;padding-bottom:.7rem">
              <label class="marcar">
                <input type="checkbox" name="trabalho">
                <span>Uso o veículo para trabalhar (app, entrega, frete)</span>
              </label>
            </div>
          </div>

          <div class="passo__acoes">
            <button class="btn btn--primario btn--g" type="button" data-vai="1">Continuar ${seta}</button>
          </div>
        </section>

        <!-- 2 -->
        <section class="passo" aria-label="Onde você está" hidden>
          <h2>Onde você está?</h2>
          <p class="passo__dica">Serve para te ligar o consultor da sua região.</p>

          <div class="linha-campos">
            <div class="campo">
              <label for="uf">Estado</label>
              <select id="uf" name="uf" data-crm data-livre="Ex.: Sergipe"><option value="">Carregando…</option></select>
            </div>
            <div class="campo">
              <label for="cidade">Cidade</label>
              <select id="cidade" name="cidade" data-crm data-livre="Ex.: Itabaiana" disabled><option value="">Escolha o estado primeiro</option></select>
            </div>
          </div>

          <div class="campo">
            <label for="observacao">Quer dizer mais alguma coisa? <span class="campo__dica">(opcional)</span></label>
            <textarea id="observacao" name="observacao" placeholder="Ex.: já tenho proteção em outra associação e quero comparar o valor."></textarea>
          </div>

          <div class="passo__acoes">
            <button class="btn btn--primario btn--g" type="button" data-vai="1">Continuar ${seta}</button>
            <button class="voltar" type="button" data-vai="-1">Voltar</button>
          </div>
        </section>

        <!-- 3 -->
        <section class="passo" aria-label="Seus dados" hidden>
          <h2>Para onde mandamos o valor?</h2>
          <p class="passo__dica">Um consultor liga em até um dia útil. Nada de robô.</p>

          <div class="campo">
            <label for="nome">Nome completo</label>
            <input type="text" id="nome" name="nome" required autocomplete="name" placeholder="Como está no documento">
          </div>

          <div class="linha-campos">
            <div class="campo">
              <label for="telefone">Telefone com DDD</label>
              <input type="tel" id="telefone" name="telefone" required data-valida="telefone"
                     autocomplete="tel" inputmode="numeric" placeholder="(79) 99999-9999">
            </div>
            <div class="campo">
              <label for="email">E-mail <span class="campo__dica">(opcional)</span></label>
              <input type="email" id="email" name="email" data-valida="email" autocomplete="email" placeholder="voce@email.com">
            </div>
          </div>

          <div class="campo">
            <label for="cpf">CPF <span class="campo__dica">(opcional, adianta o cadastro)</span></label>
            <input type="text" id="cpf" name="cpf" data-valida="cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00">
          </div>

          <p class="erro-envio" data-erro hidden></p>

          <div class="passo__acoes">
            <button class="btn btn--primario btn--g" type="submit" data-enviar>Enviar e receber o valor</button>
            <button class="voltar" type="button" data-vai="-1">Voltar</button>
          </div>

          <p style="font-size:.82rem;color:var(--cinza);line-height:1.5">
            Seus dados vão direto para o sistema de atendimento da JRPV e servem só para
            esta cotação.
          </p>
        </section>

      </form>
    </div>

    <aside class="lado">
      <div class="lado__bloco">
        <h3>O que acontece depois</h3>
        <ul class="lado__lista">
          <li><svg viewBox="0 0 20 20" fill="none"><path d="m4 10.5 4 4 8-8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>O pedido entra na fila do <b>consultor da sua região</b>.</span></li>
          <li><svg viewBox="0 0 20 20" fill="none"><path d="m4 10.5 4 4 8-8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Ele liga em <b>até um dia útil</b> com o valor do plano.</span></li>
          <li><svg viewBox="0 0 20 20" fill="none"><path d="m4 10.5 4 4 8-8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Se fechar, marca a <b>vistoria</b> perto de você.</span></li>
          <li><svg viewBox="0 0 20 20" fill="none"><path d="m4 10.5 4 4 8-8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Consultar <b>não custa nada</b> e não obriga a nada.</span></li>
        </ul>
      </div>

      <a class="lado__fone" href="${FONE_LINK}">
        <small>Prefere falar agora?</small>
        <b>${FONE}</b>
        <p>Central 24 horas, ligação gratuita.</p>
      </a>

      <div class="lado__bloco">
        <h3>Por que a JRPV</h3>
        <ul class="lado__lista">
          <li><span><b>30 mil associados</b> em 210 municípios de três estados.</span></li>
          <li><span><b>R$ 30 milhões</b> já devolvidos a quem precisou.</span></li>
          <li><span>Associação <b>cadastrada na SUSEP</b>, desde 2019 na estrada.</span></li>
        </ul>
      </div>
    </aside>

  </div>
</section>`
});

/* ---------------------------------------------------------- boletos */
paginas.push({
  arquivo: 'consulta-boletos.html',
  titulo: '2ª via de boleto — JRPV BRASIL',
  descricao: 'Consulte seus boletos da JRPV pelo CPF e copie a linha digitável para pagar no aplicativo do banco.',
  atual: null,
  js: ['/v2/js/boletos.js'],
  conteudo: `
${capa('Segunda via', 'Seu boleto em<br>dez segundos.', 'Digite o CPF e a linha digitável aparece na tela, pronta para colar no aplicativo do banco.', '2ª via de boleto')}

<section class="secao">
  <div class="wrap">
    <div class="consulta-caixa">
      <h2>Consultar meus boletos</h2>
      <p>A consulta é feita direto no sistema da associação, em tempo real.</p>
      <form data-consulta-pagina novalidate>
        <label class="campo-cpf">
          <span class="so-leitor">CPF do associado</span>
          <input type="text" inputmode="numeric" autocomplete="off" placeholder="Digite seu CPF" data-cpf maxlength="14" required>
        </label>
        <button class="btn btn--primario" type="submit">Consultar ${seta}</button>
      </form>
    </div>

    <div class="bol-area" data-resultado></div>
  </div>
</section>

<section class="secao neve">
  <div class="wrap wrap--estreito">
    <span class="rotulo" data-entra>Dúvidas</span>
    <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>Como pagar</h2>
    <div class="perguntas">
      <details class="pergunta">
        <summary>Como pago pelo aplicativo do banco?</summary>
        <div class="pergunta__corpo">Copie a linha digitável aqui na tela, abra o aplicativo do seu banco, escolha pagar boleto e cole o número no lugar de ler o código de barras.</div>
      </details>
      <details class="pergunta">
        <summary>Preciso do boleto em PDF. Como consigo?</summary>
        <div class="pergunta__corpo">Clique em “Boleto completo em PDF” depois da consulta: abre o WhatsApp da associação já com a mensagem pronta, e a equipe envia o arquivo.</div>
      </details>
      <details class="pergunta">
        <summary>Meu boleto está vencido. Posso pagar?</summary>
        <div class="pergunta__corpo">Boleto vencido pode não ser aceito pelo banco. Fale com a central no ${FONE} para gerar um novo com a data atualizada.</div>
      </details>
      <details class="pergunta">
        <summary>Não apareceu nenhum boleto no meu CPF.</summary>
        <div class="pergunta__corpo">Confira se digitou o CPF do titular da proteção — às vezes o cadastro está no nome de outra pessoa da família. Se estiver certo, ligue para a central.</div>
      </details>
    </div>
  </div>
</section>`
});

/* ------------------------------------------------------------ sobre */
paginas.push({
  arquivo: 'sobre.html',
  titulo: 'Sobre a JRPV BRASIL — Proteção Patrimonial',
  descricao: 'Fundada em 2019 em Itabaiana, Sergipe. Hoje são mais de 30 mil associados em 210 municípios de três estados do Nordeste.',
  atual: 'sobre',
  conteudo: `
${capa('A associação', 'Começou numa sala<br>de esquina em Itabaiana.', 'Sete anos depois, são 30 mil motoristas protegendo uns aos outros em três estados do Nordeste.', 'Sobre')}

<section class="secao">
  <div class="wrap duas">
    <div class="moldura" data-entra>
      <img src="/v2/img/sede-atual.webp" alt="Fachada da sede da JRPV BRASIL em Itabaiana, Sergipe" loading="lazy" data-paralaxe="9">
    </div>
    <div class="corpo">
      <span class="rotulo" data-entra>Nossa história</span>
      <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>Verdade, trabalho<br>e a força do Nordeste.</h2>
      <div data-entra style="margin-top:1.4rem">
        <p>A JRPV BRASIL nasceu em 2019, em Itabaiana, Sergipe, com um propósito simples: oferecer proteção de verdade, transparente e ao alcance de quem conquistou o veículo com esforço.</p>
        <p>O que era um projeto regional, movido pela confiança do povo sergipano, virou referência no Nordeste. Evoluímos devagar e com o pé no chão, sustentados pelo compromisso com cada associado.</p>
        <p>Hoje são mais de <b>30 mil associados</b> em <b>210 municípios</b> de três estados. E mais de <b>R$ 30 milhões</b> já devolvidos a quem precisou — cada valor pago é a prova de que o combinado foi cumprido.</p>
      </div>
    </div>
  </div>
</section>

<section class="secao neve">
  <div class="wrap">
    <span class="rotulo" data-entra>A linha do tempo</span>
    <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>Sete anos, passo a passo.</h2>
    <div class="tempo" data-entra data-entra-filhos>
      <div class="tempo__item">
        <span class="tempo__ano">2019</span>
        <div><h3>JR Prevenções</h3><p>Tudo começou numa lojinha de porta azul, na esquina, em Itabaiana. Os primeiros associados eram conhecidos da cidade.</p></div>
      </div>
      <div class="tempo__item">
        <span class="tempo__ano">2022</span>
        <div><h3>Sai de Sergipe</h3><p>O atendimento passa a alcançar o interior de Alagoas e da Bahia, onde quase nenhuma proteção veicular chegava.</p></div>
      </div>
      <div class="tempo__item">
        <span class="tempo__ano">2025</span>
        <div><h3>Sede própria</h3><p>A associação muda para a Rua Padre Sebastião Pedrosa de Góis, com equipe fixa e central de atendimento 24 horas.</p></div>
      </div>
      <div class="tempo__item">
        <span class="tempo__ano">2026</span>
        <div><h3>30 mil associados</h3><p>Sete anos comemorados com os associados em Lagarto, Aracaju e Itabaiana. Mais de 20 consultores entram na equipe em dezembro.</p></div>
      </div>
    </div>
  </div>
</section>

<section class="secao escuro">
  <div class="wrap">
    <span class="rotulo" data-entra>Em números</span>
    <h2 class="chamada" style="font-size:var(--t-xl);margin-bottom:2.5rem" data-entra>A JRPV hoje.</h2>
    <div class="numeros" data-entra data-entra-filhos>
      <div class="numero"><b><span data-conta="30000">30.000</span><small>+</small></b><span>Associados</span></div>
      <div class="numero"><b><span data-conta="210">210</span></b><span>Municípios atendidos</span></div>
      <div class="numero"><b><small>R$</small> <span data-conta="30">30</span><small>M+</small></b><span>Já ressarcidos</span></div>
      <div class="numero"><b><span data-conta="3">3</span></b><span>Estados do Nordeste</span></div>
      <div class="numero"><b><span data-conta="7">7</span></b><span>Anos de estrada</span></div>
    </div>
  </div>
</section>

<section class="secao">
  <div class="wrap">
    <span class="rotulo" data-entra>Nossos pilares</span>
    <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>O que nos guia.</h2>
    <div class="cards">
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">01</span>
        <h3>Missão</h3>
        <p class="card__txt">Proteger o patrimônio do associado e garantir a melhor experiência possível em cada atendimento.</p>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">02</span>
        <h3>Visão</h3>
        <p class="card__txt">Ser uma entidade que busca renovação e evolução constantemente, sem perder o jeito de tratar as pessoas.</p>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">03</span>
        <h3>Valores</h3>
        <p class="card__txt">Honestidade, transparência, dedicação e compromisso. Nessa ordem, todo dia.</p>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">04</span>
        <h3>Cultura</h3>
        <p class="card__txt">Não temos braço curto e não deixamos nada para depois. Problema de associado se resolve na hora.</p>
      </article>
    </div>
  </div>
</section>

${fecho('Faça parte da nossa família.', 'Descubra quanto custa proteger o seu veículo. A cotação leva dois minutos e não tem compromisso.')}`
});

/* --------------------------------------------------------- serviços */
paginas.push({
  arquivo: 'servicos.html',
  titulo: 'Serviços — JRPV BRASIL Proteção Patrimonial',
  descricao: 'Roubo e furto, colisão, incêndio, guincho 24 horas, rastreamento e carro reserva para carro, moto e caminhonete.',
  atual: 'servicos',
  conteudo: `
${capa('Serviços', 'Tudo o que você precisa<br>para rodar tranquilo.', 'Cobertura para carro, moto e caminhonete, com assistência que atende de madrugada, em feriado e na estrada.', 'Serviços')}

<section class="secao">
  <div class="wrap">
    <span class="rotulo" data-entra>O que oferecemos</span>
    <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>A proteção, item por item.</h2>
    <div class="cards">
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">01</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5 4 6v6c0 4.8 3.3 8.7 8 9.5 4.7-.8 8-4.7 8-9.5V6l-8-3.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
        <h3>Roubo e furto</h3>
        <p class="card__txt">Levaram o carro, a JRPV devolve o valor. Sem letra miúda e sem empurrar com a barriga.</p>
        <ul class="card__itens"><li>Até 100% do valor do veículo</li><li>Carro reserva por até 30 dias</li></ul>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">02</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M3 13.5h18M5.5 13.5 7 7.5a2 2 0 0 1 1.9-1.5h6.2A2 2 0 0 1 17 7.5l1.5 6M3 13.5V18h3v-1.5h12V18h3v-4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <h3>Colisão e incêndio</h3>
        <p class="card__txt">Danos parciais ou perda total, e incêndio derivado de colisão entre veículos.</p>
        <ul class="card__itens"><li>Danos parciais e totais</li><li>Oficina credenciada</li></ul>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">03</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M2.5 16.5h2m0 0a2.5 2.5 0 0 0 5 0m-5 0a2.5 2.5 0 0 1 5 0m0 0h6m0 0a2.5 2.5 0 0 0 5 0m-5 0a2.5 2.5 0 0 1 5 0m0 0h1.5v-4l-3-1-2.5-4h-4v9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.5 7.5h-7v9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <h3>Guincho e assistência</h3>
        <p class="card__txt">Reboque, pane seca, bateria e troca de pneu, onde quer que o carro tenha parado.</p>
        <ul class="card__itens"><li>Reboque 24 horas</li><li>Pane seca e chaveiro</li></ul>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">04</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="10.5" r="2.6" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5c4 0 7.2 3.2 7.2 7.2 0 5-7.2 11.8-7.2 11.8S4.8 14.7 4.8 9.7c0-4 3.2-7.2 7.2-7.2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
        <h3>Rastreamento</h3>
        <p class="card__txt">Veja onde o carro está em tempo real, pelo celular, a qualquer hora do dia.</p>
        <ul class="card__itens"><li>Localização em tempo real</li><li>Alertas de movimentação</li></ul>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">05</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 21.5a9.5 9.5 0 1 0 0-19 9.5 9.5 0 0 0 0 19Z" stroke="currentColor" stroke-width="1.6"/><path d="M12 6.5V12l3.5 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <h3>Central 24 horas</h3>
        <p class="card__txt">Gente de verdade atendendo de madrugada, no domingo e no feriado. ${FONE}, ligação gratuita.</p>
        <ul class="card__itens"><li>Atendimento imediato</li><li>Acionamento na hora</li></ul>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">06</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" stroke="currentColor" stroke-width="1.6"/><path d="M10.5 18.5h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>
        <h3>App JR</h3>
        <p class="card__txt">Pague a mensalidade, acompanhe o veículo e acione a assistência pelo celular.</p>
        <ul class="card__itens"><li>Boleto na palma da mão</li><li>Acompanhamento do veículo</li></ul>
      </article>
    </div>
  </div>
</section>

<section class="secao neve">
  <div class="wrap">
    <span class="rotulo" data-entra>Veículos atendidos</span>
    <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>Carro, moto e caminhonete.</h2>
    <div class="numeros" style="margin-top:2.5rem" data-entra data-entra-filhos>
      <div class="numero"><b>Automóveis</b><span>Carros de passeio e utilitários pequenos</span></div>
      <div class="numero"><b>Motocicletas</b><span>Motos e scooters de qualquer cilindrada</span></div>
      <div class="numero"><b>Caminhonetes</b><span>Veículos utilitários e comerciais</span></div>
    </div>
  </div>
</section>

<section class="secao">
  <div class="wrap wrap--estreito">
    <span class="rotulo" data-entra>Perguntas que todo mundo faz</span>
    <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>Antes de decidir.</h2>
    <div class="perguntas">
      <details class="pergunta">
        <summary>Proteção veicular é a mesma coisa que seguro?</summary>
        <div class="pergunta__corpo">Não. A JRPV é uma associação de socorro mútuo: os associados dividem entre si o custo dos prejuízos, em vez de pagar um prêmio a uma seguradora. É outro modelo, regulado pela Lei Complementar 213/2025, e a JRPV é cadastrada na SUSEP.</div>
      </details>
      <details class="pergunta">
        <summary>Tem análise de perfil como no seguro?</summary>
        <div class="pergunta__corpo">Não há cálculo de perfil por idade, sexo ou histórico de condutor. O valor é definido pelo veículo e pela cobertura escolhida, o que costuma abrir a porta para quem ouviu “não” da seguradora.</div>
      </details>
      <details class="pergunta">
        <summary>Precisa fazer vistoria?</summary>
        <div class="pergunta__corpo">Sim. Depois de aceitar a cotação, marcamos a vistoria num ponto perto de você. É rápida e serve para registrar o estado do veículo na entrada.</div>
      </details>
      <details class="pergunta">
        <summary>E se eu bater fora da área de atendimento?</summary>
        <div class="pergunta__corpo">A assistência 24 horas atende em viagem. Ligue para ${FONE} assim que puder: a central aciona o guincho até onde você estiver.</div>
      </details>
      <details class="pergunta">
        <summary>Quanto tempo leva para receber o ressarcimento?</summary>
        <div class="pergunta__corpo">Depende da documentação e do tipo de evento. A central informa o prazo na abertura do processo e acompanha até o pagamento. Já são mais de R$ 30 milhões pagos desde 2019.</div>
      </details>
    </div>
  </div>
</section>

${fecho('Pronto para proteger seu veículo?', 'Diga qual é o carro e a gente volta com o valor. Leva dois minutos e não tem compromisso.')}`
});

/* --------------------------------------------------------- contatos */
paginas.push({
  arquivo: 'contatos.html',
  titulo: 'Contatos — JRPV BRASIL',
  descricao: `Central 24 horas ${FONE}, e-mail contato@jrpvbrasil.com e a sede em Itabaiana, Sergipe.`,
  atual: 'contatos',
  conteudo: `
${capa('Contatos', 'Fale com a gente.', 'A central de assistência atende 24 horas, todos os dias. O escritório atende de segunda a sexta, das 8h às 18h.', 'Contatos')}

<section class="secao">
  <div class="wrap">
    <div class="contatos" data-entra data-entra-filhos>
      <a class="contato" href="${FONE_LINK}">
        <span class="contato__ic"><svg viewBox="0 0 24 24" fill="none"><path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
        <h3>Central 24 horas</h3>
        <b>${FONE}</b>
        <span>Assistência e emergência, ligação gratuita</span>
      </a>
      <a class="contato" href="${ZAP}" target="_blank" rel="noopener">
        <span class="contato__ic"><svg viewBox="0 0 24 24" fill="none"><path d="M3.5 20.5 5 16.4A8.5 8.5 0 1 1 8.1 19.3L3.5 20.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
        <h3>WhatsApp</h3>
        <b>Mandar mensagem</b>
        <span>Dúvidas, boleto e atendimento comercial</span>
      </a>
      <a class="contato" href="mailto:contato@jrpvbrasil.com">
        <span class="contato__ic"><svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="m3.5 7 8.5 6 8.5-6" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
        <h3>E-mail</h3>
        <b>contato@jrpvbrasil.com</b>
        <span>Resposta em até 24h úteis</span>
      </a>
      <a class="contato" href="/v2/cotacao.html">
        <span class="contato__ic"><svg viewBox="0 0 24 24" fill="none"><path d="M5.5 3.5h13v17l-6.5-3.5L5.5 20.5v-17Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
        <h3>Cotação</h3>
        <b>Pedir o valor</b>
        <span>Formulário rápido, retorno em um dia útil</span>
      </a>
    </div>
  </div>
</section>

<section class="secao neve">
  <div class="wrap duas duas--texto-dir">
    <div class="corpo">
      <span class="rotulo" data-entra>A sede</span>
      <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>Itabaiana, Sergipe.</h2>
      <div data-entra style="margin-top:1.4rem">
        <p><b>${ENDERECO}</b><br>Itabaiana — Sergipe · CEP 49500-000</p>
        <p>Escritório: segunda a sexta, das 8h às 18h.<br>Assistência: 24 horas, todos os dias, pelo ${FONE}.</p>
      </div>
      <div style="display:flex;gap:.7rem;flex-wrap:wrap;margin-top:1.8rem" data-entra>
        <a class="btn btn--primario" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ENDERECO + ', Itabaiana, Sergipe')}" target="_blank" rel="noopener">Ver no mapa ${seta}</a>
        <a class="btn btn--vazado-tinta" href="${FONE_LINK}">Ligar agora</a>
      </div>
    </div>
    <div class="moldura" data-entra>
      <img src="/v2/img/sede.webp" alt="Sede da JRPV BRASIL em Itabaiana, Sergipe" loading="lazy" data-paralaxe="9">
    </div>
  </div>
</section>

${fecho('Quer saber quanto custa?', 'Peça a cotação e um consultor da sua região retorna com o valor em até um dia útil.')}`
});

/* -------------------------------------------------- seja nosso parceiro */
paginas.push({
  arquivo: 'seja-nosso-parceiro.html',
  titulo: 'Seja nosso parceiro — JRPV BRASIL',
  descricao: 'Entre para a rede de parceiros da JRPV BRASIL e cresça junto com a maior proteção veicular do interior do Nordeste.',
  atual: 'parceiro',
  js: ['/v2/js/cotacao.js'],
  conteudo: `
${capa('Parcerias', 'Cresça junto<br>com a JRPV.', 'Oficinas, autopeças, academias, lojas e prestadores: entre para a rede que atende 30 mil associados em 210 municípios.', 'Seja nosso parceiro')}

<section class="secao">
  <div class="wrap">
    <span class="rotulo" data-entra>Por que ser parceiro</span>
    <h2 class="chamada" style="font-size:var(--t-xl)" data-entra>O que você ganha.</h2>
    <div class="cards">
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">01</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.2" stroke="currentColor" stroke-width="1.7"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M16.5 5.2a3.2 3.2 0 0 1 0 5.6M18 14.9c1.9.7 3 2.6 3 5.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>
        <h3>30 mil clientes em potencial</h3>
        <p class="card__txt">Seu negócio entra no Clube de Benefícios e aparece para os associados da sua cidade.</p>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">02</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5 4 6v6c0 4.8 3.3 8.7 8 9.5 4.7-.8 8-4.7 8-9.5V6l-8-3.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
        <h3>Suporte dedicado</h3>
        <p class="card__txt">Atendimento comercial exclusivo para parceiros, com uma pessoa de referência.</p>
      </article>
      <article class="card" data-entra>
        <span class="card__num" aria-hidden="true">03</span>
        <span class="card__icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="10.5" r="2.6" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5c4 0 7.2 3.2 7.2 7.2 0 5-7.2 11.8-7.2 11.8S4.8 14.7 4.8 9.7c0-4 3.2-7.2 7.2-7.2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
        <h3>Atuação regional</h3>
        <p class="card__txt">A JRPV chega ao interior onde quase ninguém chega. Sua marca vai junto.</p>
      </article>
    </div>
  </div>
</section>

<section class="secao neve">
  <div class="wrap cotacao-grade">
    <div class="cotacao-caixa">
      <h2 style="font-size:1.45rem;letter-spacing:-.035em;margin-bottom:.5rem">Quero ser parceiro</h2>
      <p style="color:var(--cinza);font-size:.95rem;margin-bottom:1.6rem">Preencha e a equipe comercial entra em contato.</p>
      <form data-parceiro novalidate style="display:grid;gap:1.1rem">
        <div class="campo">
          <label for="p-nome">Nome do responsável</label>
          <input type="text" id="p-nome" name="nome" required autocomplete="name" placeholder="Seu nome">
        </div>
        <div class="campo">
          <label for="p-empresa">Nome do negócio</label>
          <input type="text" id="p-empresa" name="empresa" required placeholder="Ex.: Auto Center Silva">
        </div>
        <div class="linha-campos">
          <div class="campo">
            <label for="p-telefone">Telefone com DDD</label>
            <input type="tel" id="p-telefone" name="telefone" required data-valida="telefone" inputmode="numeric" placeholder="(79) 99999-9999">
          </div>
          <div class="campo">
            <label for="p-cidade">Cidade</label>
            <input type="text" id="p-cidade" name="cidade" required placeholder="Ex.: Itabaiana">
          </div>
        </div>
        <div class="campo">
          <label for="p-email">E-mail <span class="campo__dica">(opcional)</span></label>
          <input type="email" id="p-email" name="email" data-valida="email" placeholder="voce@email.com">
        </div>
        <div class="campo">
          <label for="p-ramo">O que o seu negócio faz</label>
          <textarea id="p-ramo" name="ramo" required placeholder="Ex.: oficina mecânica e funilaria, atendo carro e caminhonete."></textarea>
        </div>
        <div>
          <button class="btn btn--primario btn--g" type="submit">Enviar pedido de parceria ${seta}</button>
        </div>
      </form>
    </div>

    <aside class="lado">
      <a class="lado__fone" href="${FONE_LINK}">
        <small>Prefere falar agora?</small>
        <b>${FONE}</b>
        <p>Central 24 horas, ligação gratuita.</p>
      </a>
      <div class="lado__bloco">
        <h3>Quem já está dentro</h3>
        <ul class="lado__lista">
          <li><span>Oficinas, autopeças, autoelétricas e funilarias.</span></li>
          <li><span>Academias, óticas, farmácias e lojas da cidade.</span></li>
          <li><span>Prestadores de serviço do interior de SE, AL e BA.</span></li>
        </ul>
        <a class="btn btn--vazado-tinta" href="/parceiros" style="margin-top:1.2rem">Ver o Clube de Benefícios</a>
      </div>
    </aside>
  </div>
</section>`
});

/* ------------------------------------------------------------ escreve */

let n = 0;
for (const p of paginas) {
  writeFileSync(join(AQUI, p.arquivo), molde(p), 'utf8');
  console.log('  ✓', p.arquivo);
  n++;
}
console.log(`\n${n} páginas geradas.`);
