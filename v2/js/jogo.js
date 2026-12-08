/* ============================================================
   JRPV RUSH — o heroi da home, que se joga

   A animacao da cidade em pixel art nao saiu: ela virou o cenario.
   A rua passa no meio, a cidade rola dos dois lados, e no meio da rua
   tem um carro azul desviando do transito.

   Por que jogo e nao enfeite: a mecanica E o produto. Pelo caminho
   caem escudos — cada escudo e uma batida que voce sobrevive. Sem
   escudo, bateu, acabou. Quando acaba, a tela para e diz o obvio:
   e disso que a JRPV serve. A pessoa nao leu o argumento, ela sentiu.

   Nada aqui carrega arquivo: tudo e desenhado em fillRect. O peso do
   heroi inteiro e este arquivo.

   Tres estados:
     'ambiente' a rua vista de lado, com a sede da JRPV e as cenas
               acontecendo sozinhas. E o que todo mundo ve.
     'virando'  a camera girando da lateral para a vista de cima.
     'jogando' a pessoa assumiu o volante.
     'fim'     bateu sem escudo. Entra o painel com a cotacao.
   ============================================================ */

/* Resolucao logica. Pequena de proposito: e pixel art, entao os
   pixels tem que ser grandes e inteiros, nao suavizados. O CSS
   estica com image-rendering: pixelated. */
const L = 256;
const A = 144;

/* A rua no meio, a cidade nas beiradas. */
const RUA_X = 80;
const RUA_W = 96;
const N_FAIXAS = 3;
const FAIXA_W = RUA_W / N_FAIXAS;              // 36
const FAIXAS = [0, 1, 2].map(i => RUA_X + FAIXA_W * i + FAIXA_W / 2);

const CARRO_W = 18;
const CARRO_H = 28;
const CARRO_Y = 104;

const V_INICIAL = 62;     // pixels logicos por segundo
const V_MAXIMA = 190;
/* A rampa de dificuldade. A conta antiga somava 55 px/s a cada 100 m:
   em quatro segundos de jogo a pessoa ja estava a 127 de 190, com o
   transito nascendo colado. Dificuldade que chega antes de a pessoa
   entender o controle nao e desafio, e porta fechada. Agora a
   velocidade maxima chega em 900 m — por volta de um minuto. */
const RAMPA = 900;        // metros ate a velocidade maxima
const ABERTURA = 200;     // metros de respiro: um carro por vez, sem caminhao
const METRO = 3.2;        // pixels logicos por metro rodado

const CORES = {
  azul: '#0052CC',
  azulVivo: '#0066FF',
  azulClaro: '#4D94FF',
  azulNoite: '#001433',
  escudo: '#99C2FF',
  /* A vista de cima e a mesma hora do dia da cena lateral. Enquanto o
     jogo era noite e a cena era dia, a virada da camera trocava de
     mundo no meio do caminho — era disso que vinha a sensacao de que
     as cores nao se casam. */
  asfalto: '#454F5F',
  asfaltoEsc: '#39424F',
  faixa: '#E8ECF2',
  calcada: '#9AA4B5',
  grama: '#2F6B45',
  alerta: '#FF5A3C',
  ambar: '#FFB300',
};

/* Paleta dos carros do transito. Nenhum deles e azul da marca:
   o azul e so do carro da pessoa, para o olho nunca se perder.
   O roxo (#7E22CE) saiu: era a unica cor da tela que nao existe em
   lugar nenhum da marca, e era ela que fazia o quadro parecer de
   outro site. A lista agora e a mesma do ambiente.js. */
const CORES_TRANSITO = ['#C2410C', '#A16207', '#15803D', '#BE123C', '#0F766E', '#B91C1C', '#CA8A04', '#9A3412'];

const aleatorio = (a, b) => a + Math.random() * (b - a);
const inteiro = (a, b) => Math.floor(aleatorio(a, b + 1));
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);

/* ------------------------------------------------------------
   A cidade das beiradas: predios que rolam junto com a rua.
   Um deles e a sede da JRPV, com o letreiro aceso.
   ------------------------------------------------------------ */
function novoPredio(lado, y, sedeForcada) {
  const sede = sedeForcada === undefined ? Math.random() < 0.16 : sedeForcada;
  const larg = sede ? inteiro(46, 56) : inteiro(26, 52);
  const alt = sede ? inteiro(54, 64) : inteiro(30, 72);
  /* de dia os telhados sao de telha e as fachadas sao claras, as
     mesmas da cena lateral: e a mesma cidade vista de outro angulo */
  const tons = ['#C9D2E0', '#DDE3EC', '#B8C3D4', '#E7EBF2', '#CBB9A8', '#D7CBBC'];
  const telhas = ['#B04A2F', '#8C3B26', '#A85C3A'];
  return {
    lado,
    y,
    larg,
    alt,
    sede,
    cor: sede ? '#6E7A8E' : tons[inteiro(0, tons.length - 1)],
    topo: sede ? CORES.azul : telhas[inteiro(0, telhas.length - 1)],
    /* as janelas sao sorteadas uma vez e ficam: predio nao pisca sozinho */
    janelas: Array.from({ length: 40 }, () => Math.random() < (sede ? 0.5 : 0.24)),
  };
}

import { criarAmbiente } from './ambiente.js';

export function iniciarJogo(raiz, opcoes = {}) {
  const reduzido = opcoes.reduzido === true;

  /* ---------- montagem do DOM ---------- */
  raiz.innerHTML = `
    <canvas class="jogo__tela" width="${L}" height="${A}" aria-hidden="true"></canvas>

    <div class="jogo__hud" data-hud hidden>
      <span class="jogo__km"><b data-km>0</b> m</span>
      <span class="jogo__escudos" data-escudos aria-label="escudos"></span>
    </div>

    <div class="jogo__convite" data-convite>
      <button class="jogo__botao" type="button" data-jogar>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>
        <span data-rotulo>Jogar</span>
      </button>
      <p class="jogo__dica" data-dica>setas ou A e D para desviar</p>
    </div>

    <div class="jogo__fim" data-fim hidden>
      <p class="jogo__fim-olho">Bateu.</p>
      <p class="jogo__fim-texto">Na rua nem sempre dá pra desviar.<br>Com a JRPV, você não paga essa conta sozinho.</p>
      <p class="jogo__fim-placar"><b data-placar>0</b> m percorridos<span data-recorde></span></p>
      <div class="jogo__fim-acoes">
        <a class="btn btn--claro" href="/v2/cotacao.html">Fazer uma cotação</a>
        <button class="btn btn--vazado" type="button" data-denovo>Jogar de novo</button>
      </div>
    </div>
  `;

  const tela = raiz.querySelector('.jogo__tela');
  const ctx = tela.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  const elHud = raiz.querySelector('[data-hud]');
  const elKm = raiz.querySelector('[data-km]');
  const elEscudos = raiz.querySelector('[data-escudos]');
  const elConvite = raiz.querySelector('[data-convite]');
  const elRotulo = raiz.querySelector('[data-rotulo]');
  const elDica = raiz.querySelector('[data-dica]');
  const elFim = raiz.querySelector('[data-fim]');
  const elPlacar = raiz.querySelector('[data-placar]');
  const elRecorde = raiz.querySelector('[data-recorde]');
  const btJogar = raiz.querySelector('[data-jogar]');
  const btDenovo = raiz.querySelector('[data-denovo]');

  const toque = window.matchMedia('(hover: none)').matches;
  elDica.textContent = toque ? 'arraste para os lados para desviar' : 'setas ou A e D para desviar';

  /* ---------- estado ---------- */
  /* 'ambiente' = a rua vista de lado, rodando sozinha com as cenas;
     'virando'  = a camera girando para a vista de cima;
     'jogando'  = o jogo;  'fim' = o painel do fim. */
  let modo = 'ambiente';
  let ambiente = null;
  let virando = 0;          /* 0 a 1 enquanto a camera gira */
  let fotoAmbiente = null;  /* o ultimo quadro da cena lateral, congelado */
  let v, dist, escudos, piscaEscudo, invulnAte, tremor, parando, congelado;
  let carro, obstaculos, itens, predios, particulas, marcas, postes;
  let proximoSpawn, proximoItem;
  let ultimo = 0, rodando = false, quadro = 0;

  let recorde = 0;
  try { recorde = parseInt(localStorage.getItem('jrpv-rush') || '0', 10) || 0; } catch (e) { /* sem storage, sem recorde */ }

  function zerar() {
    v = V_INICIAL;
    dist = 0;
    escudos = 0;
    piscaEscudo = 0;
    invulnAte = 0;
    tremor = 0;
    parando = 0;
    congelado = false;
    carro = { faixa: 1, x: FAIXAS[1], alvo: FAIXAS[1], inclina: 0 };
    obstaculos = [];
    itens = [];
    particulas = [];
    marcas = [];
    proximoSpawn = 150;
    proximoItem = 190;

    /* A largada. A pista comeca povoada — heroi vazio parece site
       quebrado — mas os dois primeiros carros estao longe, em faixas
       diferentes, e nenhum deles na faixa do meio, que e onde a pessoa
       nasce. Os primeiros segundos sao de aprender o controle, nao de
       morrer. Antes eram tres carros em faixa sorteada a 46 px um do
       outro: dava parede na largada. */
    const faixasAbertura = Math.random() < 0.5 ? [0, 2] : [2, 0];
    faixasAbertura.forEach((f, i) => {
      obstaculos.push({
        faixa: f, x: FAIXAS[f], y: -70 - i * 110,
        w: 18, h: 28,
        cor: CORES_TRANSITO[inteiro(0, CORES_TRANSITO.length - 1)],
        caminhao: false, fator: 0.24, girando: 0, vx: 0,
      });
    });

    postes = [];
    for (let y = -20; y < A + 20; y += 32) postes.push({ y, arvore: Math.random() < 0.55 });

    /* A largada e na porta da sede: ela nao e sorteada, e colocada
       na direita na altura do carro da pessoa. Os outros predios da
       largada nascem sem letreiro para a sede ser a unica. */
    predios = [];
    for (let y = -80; y < A + 80; y += inteiro(24, 44)) {
      predios.push(novoPredio(0, y, false));
      predios.push(novoPredio(1, y + inteiro(-18, 18), false));
    }
    /* p.y e o topo do predio e alt cresce para baixo: para o letreiro
       (que fica no pe da fachada) chegar na altura do carro, o topo
       sobe uma altura menos um pouco. */
    const sede = novoPredio(1, 0, true);
    sede.y = CARRO_Y + 18 - sede.alt;
    predios = predios.filter(p => p.lado !== 1 ||
      p.y + p.alt < sede.y - 8 || p.y > sede.y + sede.alt + 8);
    predios.push(sede);
    for (let y = 0; y < A + 40; y += 24) marcas.push(y);
    pintarHud();
  }

  function pintarHud() {
    elKm.textContent = Math.floor(dist);
    let s = '';
    for (let i = 0; i < 3; i++) {
      s += `<i class="jogo__escudo${i < escudos ? ' esta' : ''}"></i>`;
    }
    elEscudos.innerHTML = s;
  }

  /* ------------------------------------------------------------
     Nascimento de obstaculos.
     Regra que nao se quebra: nunca fechar as tres faixas. Um jogo
     que mata sem saida nao e dificil, e injusto — e a pessoa fecha
     a aba em vez de clicar na cotacao.
     ------------------------------------------------------------ */
  /* Quais faixas estao ocupadas num trecho da pista. E com isto que a
     regra das tres faixas e cumprida de verdade: nao basta a onda nova
     deixar uma faixa livre, ela tem que deixar uma faixa livre contando
     os carros que ja estao ali. */
  function faixasOcupadas(de, ate) {
    const ocupadas = new Set();
    for (const o of obstaculos) {
      if (o.girando) continue;
      if (o.y + o.h / 2 > de && o.y - o.h / 2 < ate) ocupadas.add(o.faixa);
    }
    return ocupadas;
  }

  function nascerObstaculos() {
    const dificuldade = limitar(dist / RAMPA, 0, 1);
    const abertura = dist < ABERTURA;

    /* o trecho em que a onda nova vai conviver com quem ja esta na pista */
    const ocupadas = faixasOcupadas(-150, 30);
    let candidatas = [0, 1, 2].filter(f => !ocupadas.has(f));

    /* o teto: depois de nascer a onda, uma faixa do trecho continua
       livre. Com duas faixas ja ocupadas nasce um carro e pronto; com
       as tres ocupadas nao nasce nada — a onda espera. */
    const teto = candidatas.length - 1;
    if (teto < 1) { proximoSpawn = 70; return; }

    const quantas = (!abertura && teto >= 2 && Math.random() < 0.18 + dificuldade * 0.34) ? 2 : 1;

    /* o transito anda no mesmo sentido, so que mais devagar: a diferenca
       de velocidade e o que cria a ultrapassagem. A onda toda anda junto
       — carros da mesma onda com velocidades diferentes se fechavam uns
       nos outros e viravam parede alguns segundos depois. */
    const fator = aleatorio(0.14, 0.32);

    for (let i = 0; i < quantas; i++) {
      const f = candidatas.splice(inteiro(0, candidatas.length - 1), 1)[0];
      const caminhao = !abertura && Math.random() < 0.18;
      obstaculos.push({
        faixa: f,
        x: FAIXAS[f],
        y: -40,
        w: caminhao ? 22 : 18,
        h: caminhao ? 38 : 28,
        cor: CORES_TRANSITO[inteiro(0, CORES_TRANSITO.length - 1)],
        caminhao,
        fator,
        girando: 0,
        vx: 0,
      });
    }

    /* quanto mais rapido, mais perto um do outro — mas nunca a ponto
       de nao dar tempo de ler a faixa livre */
    proximoSpawn = abertura ? aleatorio(150, 210)
                            : aleatorio(104, 150) - dificuldade * 32;
  }

  /* A rede de seguranca do fim: se mesmo assim as tres faixas fecharem
     na mesma altura (duas ondas de velocidades diferentes se alcancando),
     o carro do meio da parede acelera e abre a brecha. A pessoa ve um
     carro arrancando, nao um bug — e nunca morre sem ter tido saida. */
  function abrirBrecha() {
    const perto = obstaculos.filter(o => !o.girando && o.y > -60 && o.y < CARRO_Y + 10);
    for (const o of perto) {
      const juntos = perto.filter(b => Math.abs(b.y - o.y) < 30);
      if (new Set(juntos.map(b => b.faixa)).size < N_FAIXAS) continue;
      const vitima = juntos.reduce((a, b) => (Math.abs(b.faixa - 1) < Math.abs(a.faixa - 1) ? b : a));
      vitima.fator = Math.min(0.62, vitima.fator + 0.3);
      break;
    }
  }

  function nascerItem() {
    const f = inteiro(0, 2);
    itens.push({ x: FAIXAS[f], y: -20, pego: 0 });
    proximoItem = aleatorio(340, 620);
  }

  /* ------------------------------------------------------------
     O piloto automatico do modo demo.
     Ele erra de proposito? Nao. Mas escolhe tarde, para a cena ter
     tensao em vez de parecer trilho.
     ------------------------------------------------------------ */
  /* O piloto automatico saiu: enquanto ninguem joga, quem roda e a
     cena lateral do ambiente.js, nao o carro andando sozinho. */


  /* ---------- passo de simulacao ---------- */
  function passo(dt) {
    quadro++;

    /* A cena lateral tem vida propria e nao sabe nada do jogo. */
    if (modo === 'ambiente') { ambiente.passo(dt); return; }

    if (modo === 'virando') {
      virando = Math.min(1, virando + dt / 0.75);
      if (virando >= 1) { modo = 'jogando'; fotoAmbiente = null; }
      /* o jogo ja corre por baixo durante a virada, para a pista
         estar viva quando a camera chegar em cima */
    }

    if (parando > 0) {
      /* a batida nao corta seco: o mundo desacelera em meio segundo.
         E o tempo de a pessoa entender o que aconteceu. */
      parando -= dt;
      v *= Math.pow(0.02, dt);
      if (parando <= 0) v = 0;
    } else if (modo === 'jogando' || modo === 'virando') {
      /* a curva e levemente aberta no comeco (expoente < 1 seria o
         contrario): a pessoa ganha velocidade devagar nos primeiros
         metros e so sente a pressao depois de dominar o controle */
      const t = limitar(dist / RAMPA, 0, 1);
      v = V_INICIAL + (V_MAXIMA - V_INICIAL) * Math.pow(t, 1.35);
    }

    const avanco = v * dt;
    /* no instante da batida a conta para: o numero do painel tem que ser
       o mesmo que a pessoa viu no placar, nao o que correu na frenagem */
    if (!congelado) dist += avanco / METRO;

    /* cidade e marcas da rua */
    for (const p of predios) {
      p.y += avanco * 0.92;
      if (p.y > A + 90) { Object.assign(p, novoPredio(p.lado, -p.alt - inteiro(2, 16))); }
    }
    for (const p of postes) {
      p.y += avanco;
      if (p.y > A + 20) { p.y -= A + 40; p.arvore = Math.random() < 0.55; }
    }
    for (let i = 0; i < marcas.length; i++) {
      marcas[i] += avanco;
      if (marcas[i] > A + 12) marcas[i] -= A + 36;
    }


    /* o carro desliza entre faixas, nao teleporta; a inclinacao e o
       que da peso ao movimento */
    carro.alvo = FAIXAS[carro.faixa];
    const dx = carro.alvo - carro.x;
    carro.x += dx * Math.min(1, dt * 13);
    carro.inclina += (limitar(dx * 0.1, -1, 1) - carro.inclina) * Math.min(1, dt * 9);

    /* obstaculos */
    if (parando <= 0 && modo !== 'fim') {
      proximoSpawn -= avanco;
      if (proximoSpawn <= 0) nascerObstaculos();
      proximoItem -= avanco;
      if (proximoItem <= 0) nascerItem();
    }

    for (const o of obstaculos) {
      if (o.girando) {
        o.girando += dt * 7;
        o.y += avanco * 1.4;
        o.x += o.vx * dt;
      } else {
        o.y += avanco * (1 - o.fator);
      }
    }
    obstaculos = obstaculos.filter(o => o.y < A + 60 && o.x > -60 && o.x < L + 60);
    if (quadro % 12 === 0) abrirBrecha();

    for (const it of itens) it.y += avanco;
    itens = itens.filter(it => it.y < A + 30 && !it.pego);

    /* particulas da batida */
    for (const p of particulas) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; p.vida -= dt;
    }
    particulas = particulas.filter(p => p.vida > 0);

    if (tremor > 0) tremor = Math.max(0, tremor - dt * 2.2);
    if (piscaEscudo > 0) piscaEscudo = Math.max(0, piscaEscudo - dt * 1.6);

    if (modo !== 'fim') colisoes();
    if (modo === 'jogando' && quadro % 6 === 0) pintarHud();
  }

  function colisoes() {
    /* folga de 3px de cada lado: um jogo justo perdoa o encostar */
    const cx = carro.x, cy = CARRO_Y;
    const cw = CARRO_W - 6, ch = CARRO_H - 6;

    for (const it of itens) {
      if (it.pego) continue;
      if (Math.abs(it.x - cx) < 14 && Math.abs(it.y - cy) < 20) {
        it.pego = 1;
        escudos = Math.min(3, escudos + 1);
        piscaEscudo = 1;
        pintarHud();
      }
    }

    if (performance.now() < invulnAte) return;

    for (const o of obstaculos) {
      if (o.girando) continue;
      if (Math.abs(o.x - cx) < (o.w + cw) / 2 && Math.abs(o.y - cy) < (o.h + ch) / 2) {
        if (escudos > 0) {
          /* o escudo nao e so um numero: o carro que vinha e jogado
             pra fora da pista. A pessoa ve o escudo trabalhar. */
          escudos--;
          piscaEscudo = 1;
          invulnAte = performance.now() + 1100;
          tremor = 0.5;
          o.girando = 0.01;
          o.vx = (o.x < cx ? -1 : 1) * 110;
          estilhacos(o.x, o.y, CORES.escudo, 10);
          pintarHud();
        } else {
          bater(o);
        }
        return;
      }
    }
  }

  function estilhacos(x, y, cor, n) {
    for (let i = 0; i < n; i++) {
      particulas.push({
        x, y,
        vx: aleatorio(-70, 70), vy: aleatorio(-90, 10),
        vida: aleatorio(0.4, 0.9), cor,
        t: inteiro(1, 2),
      });
    }
  }

  function bater(o) {
    congelado = true;
    tremor = 1;
    parando = 0.55;
    estilhacos(carro.x, CARRO_Y - 8, '#E5E7EB', 14);
    estilhacos(o.x, o.y + 8, o.cor, 10);
    o.girando = 0.01;
    o.vx = (o.x < carro.x ? -1 : 1) * 60;

    const final = Math.floor(dist);
    const recordeNovo = final > recorde;
    if (recordeNovo) {
      recorde = final;
      try { localStorage.setItem('jrpv-rush', String(recorde)); } catch (e) { /* sem storage, sem recorde */ }
    }

    /* o painel entra depois da desaceleracao, nunca em cima da batida */
    setTimeout(() => {
      if (modo !== 'jogando') return;
      modo = 'fim';
      elPlacar.textContent = final.toLocaleString('pt-BR');
      elRecorde.textContent = recordeNovo && final > 0 ? ' · seu novo recorde' : (recorde ? ` · recorde ${recorde.toLocaleString('pt-BR')} m` : '');
      elHud.hidden = true;
      elFim.hidden = false;
      elFim.classList.add('esta');
      raiz.classList.add('jogo--fim');
    }, 620);
  }

  /* ------------------------------------------------------------
     Desenho. Tudo fillRect: nenhum arquivo, nenhuma fonte, nenhuma
     imagem. O heroi inteiro cabe neste arquivo.
     ------------------------------------------------------------ */
  function px(x, y, w, h, cor) {
    ctx.fillStyle = cor;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function desenharCarro(x, y, w, h, cor, inclina, farol) {
    const ix = Math.round(inclina * 1.6);
    /* sombra no chao */
    px(x - w / 2 + 1, y - h / 2 + 3, w, h, 'rgba(0,0,0,.28)');
    /* corpo */
    px(x - w / 2 + ix, y - h / 2, w, h, cor);
    /* teto mais escuro, visto de cima */
    px(x - w / 2 + 3 + ix, y - h / 2 + 7, w - 6, h - 15, 'rgba(0,0,0,.30)');
    /* para-brisa e vidro traseiro */
    px(x - w / 2 + 3 + ix, y - h / 2 + 5, w - 6, 3, '#9FB4CC');
    px(x - w / 2 + 3 + ix, y + h / 2 - 7, w - 6, 3, '#7E90A6');
    /* faixa de luz no capo */
    px(x - w / 2 + ix, y - h / 2, w, 1, 'rgba(255,255,255,.35)');
    if (farol) {
      px(x - w / 2 + 2 + ix, y - h / 2, 3, 2, '#FFF3C4');
      px(x + w / 2 - 5 + ix, y - h / 2, 3, 2, '#FFF3C4');
      px(x - w / 2 + 2 + ix, y + h / 2 - 2, 3, 2, '#FF6B5A');
      px(x + w / 2 - 5 + ix, y + h / 2 - 2, 3, 2, '#FF6B5A');
    }
  }

  function desenharPredio(p) {
    const x = p.lado === 0 ? RUA_X - 8 - p.larg : RUA_X + RUA_W + 8;
    px(x, p.y, p.larg, p.alt, p.cor);
    px(x, p.y, p.larg, 2, p.topo);
    /* janelas */
    const cols = Math.max(2, Math.floor((p.larg - 6) / 7));
    const rows = Math.max(2, Math.floor((p.alt - 8) / 8));
    let k = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const acesa = p.janelas[k++ % p.janelas.length];
        px(x + 4 + c * 7, p.y + 5 + r * 8, 4, 4, acesa ? (p.sede ? CORES.azulClaro : '#FFE8A3') : '#5C6B82');
      }
    }
    if (p.sede) {
      /* o letreiro da JRPV: tres barras azuis acesas */
      const ly = p.y + p.alt - 14;
      px(x + 6, ly, p.larg - 12, 9, CORES.azulNoite);
      px(x + 9, ly + 3, 7, 3, '#FFFFFF');
      px(x + 18, ly + 3, 3, 3, CORES.azulClaro);
      px(x + 23, ly + 3, 10, 3, '#FFFFFF');
    }
  }

  function desenhar() {
    if (modo === 'ambiente') { ambiente.desenhar(); return; }

    const tx = tremor > 0 ? Math.round(aleatorio(-2, 2) * tremor) : 0;
    const ty = tremor > 0 ? Math.round(aleatorio(-2, 2) * tremor) : 0;
    ctx.save();
    ctx.translate(tx, ty);

    /* chao da cidade */
    px(-4, -4, L + 8, A + 8, CORES.grama);

    /* calcadas */
    px(RUA_X - 8, -4, 8, A + 8, CORES.calcada);
    px(RUA_X + RUA_W, -4, 8, A + 8, CORES.calcada);

    for (const p of predios) desenharPredio(p);

    /* postes e arvores na calcada */
    for (const p of postes) {
      for (const lado of [RUA_X - 6, RUA_X + RUA_W + 2]) {
        if (p.arvore) {
          px(lado, p.y, 4, 4, '#14532D');
          px(lado - 1, p.y + 2, 6, 5, '#166534');
          px(lado + 1, p.y + 7, 2, 3, '#3F2A14');
        } else {
          px(lado + 1, p.y, 2, 9, '#6B7280');
          px(lado, p.y, 4, 2, '#FFE8A3');
        }
      }
    }

    /* asfalto */
    px(RUA_X, -4, RUA_W, A + 8, CORES.asfalto);
    px(RUA_X, -4, 2, A + 8, CORES.asfaltoEsc);
    px(RUA_X + RUA_W - 2, -4, 2, A + 8, CORES.asfaltoEsc);

    /* faixas tracejadas entre as pistas */
    for (const y of marcas) {
      for (let i = 1; i < N_FAIXAS; i++) {
        px(RUA_X + FAIXA_W * i - 1, y, 2, 12, CORES.faixa);
      }
    }

    /* escudos no chao */
    for (const it of itens) {
      const pulso = 1 + Math.sin(quadro * 0.16) * 0.12;
      const w = Math.round(11 * pulso), h = Math.round(13 * pulso);
      px(it.x - w / 2, it.y - h / 2, w, h, CORES.azul);
      px(it.x - w / 2 + 1, it.y - h / 2 + 1, w - 2, h - 4, CORES.azulVivo);
      px(it.x - 2, it.y - 3, 4, 6, '#FFFFFF');
      px(it.x - w / 2, it.y + h / 2 - 3, w, 3, CORES.azul);
    }

    /* transito */
    for (const o of obstaculos) {
      if (o.girando) {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.girando * 1.7);
        desenharCarro(0, 0, o.w, o.h, o.cor, 0, false);
        ctx.restore();
      } else {
        desenharCarro(o.x, o.y, o.w, o.h, o.cor, 0, false);
      }
    }

    /* o carro da pessoa — o unico azul da marca na tela */
    const invuln = performance.now() < invulnAte;
    if (!invuln || quadro % 8 < 5) {
      desenharCarro(carro.x, CARRO_Y, CARRO_W, CARRO_H, CORES.azul, carro.inclina, true);
    }
    if (escudos > 0 || piscaEscudo > 0) {
      /* a bolha de protecao: so aparece quando ha escudo */
      ctx.globalAlpha = 0.25 + piscaEscudo * 0.5;
      ctx.strokeStyle = CORES.escudo;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(Math.round(carro.x), CARRO_Y, 17 + piscaEscudo * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (const p of particulas) px(p.x, p.y, p.t, p.t, p.cor);

    /* vinheta: segura o olho no meio da tela */
    const g = ctx.createLinearGradient(0, A * 0.45, 0, A);
    g.addColorStop(0, 'rgba(0,20,51,0)');
    g.addColorStop(1, 'rgba(0,20,51,.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L, A);

    ctx.restore();

    if (modo === 'virando') desenharVirada();
  }

  /* A virada de camera. O ultimo quadro da cena lateral e desenhado
     por cima, esmagado contra o horizonte e sumindo — como se a
     camera subisse e se deitasse sobre a rua. A vista de cima ja
     corre por baixo, entao quando a lateral some a pista ja esta
     viva, sem corte seco. */
  function desenharVirada() {
    if (!fotoAmbiente) return;
    const altura = A * (1 - Math.pow(virando, 0.85) * 0.94);
    const topo = (A - altura) * 0.62;

    ctx.save();
    ctx.globalAlpha = 1 - Math.pow(virando, 1.7);
    ctx.drawImage(fotoAmbiente, 0, 0, L, A, 0, topo, L, altura);
    ctx.restore();

    /* um claro curto no meio da virada, que esconde a costura */
    const flash = Math.sin(Math.min(1, virando / 0.55) * Math.PI);
    if (flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = flash * 0.28;
      ctx.fillStyle = '#DCE7FF';
      ctx.fillRect(0, 0, L, A);
      ctx.restore();
    }
  }

  /* ---------- laco ---------- */
  function laco(t) {
    if (!rodando) return;
    /* teto de 50 ms: se a aba ficou parada, o jogo nao da um salto
       gigante e mata a pessoa sem ela ver */
    const dt = Math.min(0.05, (t - ultimo) / 1000) || 0.016;
    ultimo = t;
    passo(dt);
    desenhar();
    requestAnimationFrame(laco);
  }

  ambiente = criarAmbiente(ctx, L, A, CORES);

  /* ?cena=batida|acostamento|guincho|transito abre a cena na hora, para
     dar para conferir uma delas sem ficar esperando o diretor sortear.
     Sem o parametro, nada muda para quem chega no site. */
  try {
    const pedida = new URLSearchParams(location.search).get('cena');
    if (pedida) ambiente.abrirCena(pedida);
  } catch (e) { /* URL estranha: segue a vida */ }

  function ligar() {
    if (rodando) return;
    rodando = true;
    ultimo = performance.now();
    requestAnimationFrame(laco);
  }
  function desligar() { rodando = false; }

  /* ---------- controles ---------- */
  function mover(d) {
    if (modo !== 'jogando') return;
    carro.faixa = limitar(carro.faixa + d, 0, N_FAIXAS - 1);
  }

  function jogar() {
    /* Guarda o ultimo quadro da cena lateral: e ele que vai ser
       achatado contra o horizonte enquanto a vista de cima entra.
       A camera "sobe" — nao ha corte seco. */
    if (modo === 'ambiente') {
      fotoAmbiente = fotoAmbiente || document.createElement('canvas');
      fotoAmbiente.width = L; fotoAmbiente.height = A;
      fotoAmbiente.getContext('2d').drawImage(tela, 0, 0);
      virando = 0;
    }
    zerar();
    modo = fotoAmbiente ? 'virando' : 'jogando';
    elConvite.hidden = true;
    elFim.hidden = true;
    elFim.classList.remove('esta');
    elHud.hidden = false;
    raiz.classList.remove('jogo--fim');
    raiz.classList.add('jogo--ativo');
    tela.focus?.();
    ligar();
  }

  function voltarAmbiente() {
    zerar();
    modo = 'ambiente';
    virando = 0; fotoAmbiente = null;
    ambiente.abrirCena('transito');
    elConvite.hidden = false;
    elFim.hidden = true;
    elHud.hidden = true;
    raiz.classList.remove('jogo--ativo', 'jogo--fim');
    if (!reduzido) ligar();
  }

  btJogar.addEventListener('click', jogar);
  btDenovo.addEventListener('click', jogar);

  /* O teclado so e sequestrado enquanto a pessoa esta jogando — fora
     disso as setas tem que continuar rolando a pagina. */
  window.addEventListener('keydown', e => {
    if (modo !== 'jogando') return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { mover(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { mover(1); e.preventDefault(); }
    else if (e.key === 'Escape') voltarAmbiente();
  });

  /* No celular: arrastar para o lado desvia, arrastar para cima e
     para baixo continua rolando a pagina. A pagina vem primeiro. */
  let tx0 = 0, ty0 = 0, usado = false;
  tela.addEventListener('touchstart', e => {
    tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; usado = false;
  }, { passive: true });

  tela.addEventListener('touchmove', e => {
    if (modo !== 'jogando' || usado) return;
    const dx = e.touches[0].clientX - tx0;
    const dy = e.touches[0].clientY - ty0;
    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      mover(dx > 0 ? 1 : -1);
      usado = true;
      tx0 = e.touches[0].clientX;
    }
  }, { passive: true });

  /* Toque simples na metade esquerda ou direita tambem desvia:
     arrastar com o polegar e desconfortavel em tela pequena. */
  tela.addEventListener('click', e => {
    if (modo !== 'jogando') return;
    const r = tela.getBoundingClientRect();
    mover(e.clientX - r.left < r.width / 2 ? -1 : 1);
  });

  /* ------------------------------------------------------------
     Economia: o jogo so roda quando esta na tela e com a aba a vista.
     Sem isso ele queima bateria no celular rolando sozinho la em
     cima enquanto a pessoa le o rodape.
     ------------------------------------------------------------ */
  let aVista = true;
  const obs = new IntersectionObserver(([ent]) => {
    aVista = ent.isIntersecting;
    if (aVista && !document.hidden && (modo !== 'ambiente' || !reduzido)) ligar();
    else desligar();
  }, { threshold: 0.12 });
  obs.observe(raiz);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) desligar();
    else if (aVista && (modo !== 'ambiente' || !reduzido)) { ultimo = performance.now(); ligar(); }
  });

  /* ---------- arranque ---------- */
  zerar();
  if (reduzido) {
    /* movimento reduzido: desenha um quadro parado e espera o convite.
       Quem clicar em Jogar escolheu o movimento, entao pode rodar. */
    desenhar();
    elRotulo.textContent = 'Jogar';
  } else {
    ligar();
  }

  return { jogar, voltarAmbiente, desligar };
}
