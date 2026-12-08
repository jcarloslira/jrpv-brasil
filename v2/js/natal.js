/* ------------------------------------------------------------------
   A camada de Natal.

   Uma tela fixa por cima do site, que nao recebe clique, onde de vez
   em quando acontece uma cena curta e some. Tudo desenhado em pixel
   art no proprio canvas: zero imagem, zero download, alguns kB.

   Para DESLIGAR em janeiro: tire o atributo data-natal do <html> no
   _gerar.mjs e no index.html. Nada mais precisa ser tocado — sem o
   atributo este arquivo nem chega a ser carregado.

   As cores sao todas tokens que o site ja usa. Nenhuma cor nova.
------------------------------------------------------------------ */

const C = {
  vermelho: '#FF5A3C',   /* --alerta  */
  dourado:  '#FFB300',   /* --ambar   */
  branco:   '#FFFFFF',   /* --papel   */
  creme:    '#F9FAFB',   /* --neve    */
  marrom:   '#A16207',
  galho:    '#CA8A04',
  pinho:    '#15803D',
  azul:     '#0052CC',   /* --azul    */
  azulClaro:'#4D94FF',   /* --azul-claro */
  escuro:   '#001433',   /* --azul-noite */
};

/* mapa de letra -> cor, usado por todos os desenhos */
const TINTA = {
  v: C.vermelho, d: C.dourado, b: C.branco, c: C.creme,
  m: C.marrom,   a: C.galho,   g: C.pinho,  p: C.azul,
  l: C.azulClaro, e: C.escuro,
};

/* ------------------------------------------------------------------
   Os desenhos. Cada linha e uma fileira de pixels; ponto e vazio.
------------------------------------------------------------------ */

const RENA = [
  '..............a.',
  '...........a.a..',
  '............aa..',
  '..........mmmm..',
  '.........mmmmmv.',
  '....mmmmmmmmm...',
  '..mmmmmmmmmmm...',
  '..mmmmmmmmmmm...',
  '..m.mm...mm.m...',
  '..m.mm...mm.m...',
  '..m.mm...mm.m...',
  '..e.ee...ee.e...',
];

/* a rena com as patas na outra posicao: alternando as duas, ela trota */
const RENA_2 = [
  '..............a.',
  '...........a.a..',
  '............aa..',
  '..........mmmm..',
  '.........mmmmmv.',
  '....mmmmmmmmm...',
  '..mmmmmmmmmmm...',
  '..mmmmmmmmmmm...',
  '...mm.m.mm..m...',
  '...mm.m.mm..m...',
  '..mm..m..mm.m...',
  '..ee..e..ee.e...',
];

/* O Noel sentado no treno, de perfil, olhando para onde vai (direita).
   O gorro cai para tras, o braco vai para a frente segurando a redea —
   a redea em si e uma linha desenhada na cena, ligando a mao as renas. */
const TRENO = [
  '..bb................',
  '..bvv...............',
  '...vvv..............',
  '...vvvv.............',
  '...bbbbb............',
  '...ccecc............',
  '..cccccc............',
  '..ccccccc...........',
  '..vvvvvvvvb.........',
  '.vvvvvvvvv..........',
  '.vvvvvvvvv..........',
  '.dddddddddd.........',
  'dddddddddddddddd....',
  'dd............dd....',
  'dd.pp....gg...dd....',
  'ddpppp..gggg..dd....',
  'dddddddddddddddd....',
  '.d............d.d...',
  'ddd............ddd..',
];

const NOEL = [
  '.....b......',
  '....vvv.....',
  '...vvvvv....',
  '...bbbbb....',
  '...cccc.....',
  '...cccc.....',
  '..ccccc.....',
  '..vvvvv.....',
  '.vvvvvvv....',
  '.bvvvvvb....',
  '..vvvvv.....',
  '..ddddd.....',
  '..vvvvv.....',
  '..vv.vv.....',
  '..ee.ee.....',
  '..ee.ee.....',
];

/* o mesmo Noel com o braco subindo ate a boca: o "shhh" */
const NOEL_SHHH = [
  '.....b......',
  '....vvv.....',
  '...vvvvv....',
  '...bbbbb....',
  '...cccc.....',
  '...cbcc.....',
  '..cccbc.....',
  '..vvvvb.....',
  '.vvvvvb.....',
  '.bvvvvv.....',
  '..vvvvv.....',
  '..ddddd.....',
  '..vvvvv.....',
  '..vv.vv.....',
  '..ee.ee.....',
  '..ee.ee.....',
];

const PRESENTE = [
  '..d..d..',
  '...dd...',
  'pppddppp',
  'pppddppp',
  'dddddddd',
  'pppddppp',
  'pppddppp',
  'pppddppp',
];

const ARVORE = [
  '....d....',
  '....g....',
  '...ggg...',
  '..ggggg..',
  '...ggg...',
  '..ggggg..',
  '.ggggggg.',
  '..ggggg..',
  '.ggggggg.',
  '....m....',
  '...mmm...',
];

/* ------------------------------------------------------------------ */

const cheio = (arte, lin, col) => {
  const f = arte[lin];
  if (!f) return false;
  const ch = f[col];
  return !!ch && ch !== '.';
};

/* Desenha o bicho. `contorno` pinta antes uma borda escura de um pixel
   em volta de tudo: sem ela o Noel vermelho sobre o texto branco das
   paginas internas vira uma mancha, e sobre o azul do heroi some. */
function pintar(ctx, arte, x, y, p, espelhado, contorno) {
  const larg = arte[0].length;
  const px = (col) => Math.round(x + (espelhado ? larg - 1 - col : col) * p);

  if (contorno) {
    ctx.fillStyle = C.escuro;
    for (let lin = -1; lin <= arte.length; lin++) {
      for (let col = -1; col <= larg; col++) {
        if (cheio(arte, lin, col)) continue;
        if (cheio(arte, lin - 1, col) || cheio(arte, lin + 1, col) ||
            cheio(arte, lin, col - 1) || cheio(arte, lin, col + 1)) {
          ctx.fillRect(px(col), Math.round(y + lin * p), p, p);
        }
      }
    }
  }

  for (let lin = 0; lin < arte.length; lin++) {
    const fila = arte[lin];
    for (let col = 0; col < larg; col++) {
      const ch = fila[col];
      if (ch === '.' || ch === undefined) continue;
      const cor = TINTA[ch];
      if (!cor) continue;
      ctx.fillStyle = cor;
      ctx.fillRect(px(col), Math.round(y + lin * p), p, p);
    }
  }
}

const suave = (t) => t * t * (3 - 2 * t);
const entreSai = (t) => (t < 0.15 ? t / 0.15 : t > 0.85 ? (1 - t) / 0.15 : 1);

/* ------------------------------------------------------------------
   As cenas. Cada uma recebe o tempo de 0 a 1 e se desenha.
   `dura` e em milissegundos.
------------------------------------------------------------------ */

const CENAS = {

  /* 1. O treno cruza o alto da tela, puxado por duas renas, deixando
        um rastro de luz que se apaga atras. */
  treno: {
    dura: 9000,
    escala: 2.2,
    desenhar(ctx, t, W, H, p) {
      const margem = 30 * p;
      const x = -margem * 3 + t * (W + margem * 6);
      const y = H * 0.14 + Math.sin(t * Math.PI * 3) * (6 * p);

      /* rastro: pontinhos dourados que somem */
      const base = ctx.globalAlpha;
      for (let i = 1; i <= 16; i++) {
        const tt = t - i * 0.006;
        if (tt < 0) break;
        const rx = -margem * 3 + tt * (W + margem * 6);
        const ry = H * 0.14 + Math.sin(tt * Math.PI * 3) * (6 * p);
        ctx.globalAlpha = base * (1 - i / 16) * 0.55;
        ctx.fillStyle = C.dourado;
        const s = Math.max(2, p - 1);
        ctx.fillRect(Math.round(rx - 4 * p), Math.round(ry + 7 * p), s, s);
      }
      ctx.globalAlpha = base;

      /* as renas vao na frente, trotando no ar */
      const trote = Math.floor(t * 40) % 2 === 0;
      const r1x = x + 15 * p, r1y = y + 4 * p;
      const r2x = x + 31 * p, r2y = y + 2 * p;

      /* a redea: sai da mao do Noel e passa pelas duas renas. Sem ela as
         renas parecem tres desenhos soltos atravessando a tela. */
      ctx.strokeStyle = C.creme;
      ctx.lineWidth = Math.max(1.5, p * 0.35);
      ctx.beginPath();
      ctx.moveTo(x + 4 * p, y + 8.5 * p);
      ctx.lineTo(r1x + 3 * p, r1y + 6 * p);
      ctx.lineTo(r2x + 3 * p, r2y + 6 * p);
      ctx.stroke();

      pintar(ctx, trote ? RENA : RENA_2, r2x, r2y, p, false, true);
      pintar(ctx, trote ? RENA_2 : RENA, r1x, r1y, p, false, true);
      pintar(ctx, TRENO, x - 10 * p, y, p, false, true);
    },
  },

  /* 2. O Noel entra na ponta dos pes, pede silencio, deixa o presente
        debaixo da arvore e sai de fininho. */
  shhh: {
    dura: 11000,
    escala: 1.9,
    desenhar(ctx, t, W, H, p) {
      const base = ctx.globalAlpha;
      const chao = H - 16 * p - 10;
      const arvX = W * 0.72;
      const pa = p * 0.82;                       /* a arvore, menor que ele */

      pintar(ctx, ARVORE, arvX, chao + 16 * p - 11 * pa, pa, false, true);

      /* entra (0-.3) | shhh (.3-.55) | larga o presente (.55-.7) | sai (.7-1) */
      const partida = -14 * p;
      const parada = arvX - 16 * p;
      let x, arte = NOEL, espelhado = false, pulinho = 0;

      if (t < 0.3) {
        const k = suave(t / 0.3);
        x = partida + (parada - partida) * k;
        pulinho = Math.abs(Math.sin(t * Math.PI * 14)) * 2 * p;
      } else if (t < 0.7) {
        x = parada;
        arte = t < 0.58 ? NOEL_SHHH : NOEL;
      } else {
        const k = suave((t - 0.7) / 0.3);
        x = parada + (partida - parada) * k;
        espelhado = true;
        pulinho = Math.abs(Math.sin(t * Math.PI * 14)) * 2 * p;
      }

      /* o presente aparece embaixo da arvore depois que ele larga */
      if (t > 0.6) {
        ctx.globalAlpha = base * Math.min(1, (t - 0.6) / 0.08);
        pintar(ctx, PRESENTE, arvX + 1 * pa, chao + 16 * p - 8 * pa, pa, false, true);
        ctx.globalAlpha = base;
      }

      pintar(ctx, arte, x, chao - pulinho, p, espelhado, true);

      /* o shhh sai da boca dele, nao do nada */
      if (t > 0.33 && t < 0.56) {
        ctx.globalAlpha = base * Math.min(1, (t - 0.33) / 0.06);
        ctx.font = `800 ${Math.round(p * 2.4)}px Inter, sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'right';
        const tx = x - 1.5 * p, ty = chao + 3.5 * p;
        ctx.strokeStyle = C.branco;
        ctx.lineWidth = Math.max(3, p * 0.7);
        ctx.lineJoin = 'round';
        ctx.strokeText('shhh...', tx, ty);
        ctx.fillStyle = C.escuro;
        ctx.fillText('shhh...', tx, ty);
        ctx.textAlign = 'left';
        ctx.globalAlpha = base;
      }
    },
  },

  /* 3. Uma rena solta atravessa o rodape, para, olha pra quem esta
        lendo, e segue. */
  rena: {
    dura: 8000,
    escala: 2.2,
    desenhar(ctx, t, W, H, p) {
      const base = ctx.globalAlpha;
      const chao = H - 12 * p - 14;
      const fim = W + 20 * p;
      let x;
      if (t < 0.42) x = -20 * p + (W * 0.42 + 20 * p) * suave(t / 0.42);
      else if (t < 0.62) x = W * 0.42;
      else x = W * 0.42 + (fim - W * 0.42) * suave((t - 0.62) / 0.38);

      const parada = t >= 0.42 && t < 0.62;
      const trote = Math.floor(t * 34) % 2 === 0;
      const sobe = parada ? 0 : Math.abs(Math.sin(t * Math.PI * 30)) * p;
      pintar(ctx, parada ? RENA : (trote ? RENA : RENA_2), x, chao - sobe, p, false, true);

      /* parada, o nariz pisca */
      if (parada && Math.floor(t * 12) % 2 === 0) {
        ctx.fillStyle = C.dourado;
        ctx.globalAlpha = base * 0.5;
        ctx.fillRect(Math.round(x + 14 * p - p), Math.round(chao + 4 * p - p), p * 3, p * 3);
        ctx.globalAlpha = base;
      }
    },
  },

  /* 4. Um presente desce de paraquedas e pousa. */
  presente: {
    dura: 7000,
    escala: 2.4,
    desenhar(ctx, t, W, H, p) {
      const x = W * 0.18 + Math.sin(t * Math.PI * 2.2) * (10 * p);
      const y = -14 * p + suave(Math.min(1, t / 0.86)) * (H * 0.62);

      /* o paraquedas */
      ctx.fillStyle = C.vermelho;
      const r = 9 * p;
      ctx.beginPath();
      ctx.arc(x + 4 * p, y - 2 * p, r, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = C.branco;
      ctx.fillRect(Math.round(x + 2 * p), Math.round(y - 2 * p - r), p * 2, r);
      ctx.strokeStyle = C.creme;
      ctx.lineWidth = Math.max(1, p / 2);
      ctx.beginPath();
      ctx.moveTo(x + 4 * p - r, y - 2 * p); ctx.lineTo(x + 2 * p, y + 6 * p);
      ctx.moveTo(x + 4 * p + r, y - 2 * p); ctx.lineTo(x + 6 * p, y + 6 * p);
      ctx.stroke();

      pintar(ctx, PRESENTE, x, y + 5 * p, p, false, true);
    },
  },
};

/* ------------------------------------------------------------------ */

export function iniciarNatal(opcoes = {}) {
  const reduzido = !!opcoes.reduzido;
  if (reduzido) return;              /* quem pediu menos movimento nao ve nada */

  const tela = document.createElement('canvas');
  tela.className = 'natal';
  tela.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tela);
  const ctx = tela.getContext('2d');

  let W = 0, H = 0, p = 4, dpr = 1;

  function medir() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    tela.width = Math.round(W * dpr);
    tela.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    /* o pixel cresce um pouco em tela grande, para a cena nao sumir */
    p = W < 560 ? 3 : W < 1100 ? 4 : 5;
  }
  medir();
  addEventListener('resize', medir, { passive: true });

  /* quais cenas esta pagina pode mostrar; o padrao sao todas */
  const pedidas = (document.documentElement.dataset.natalCenas || '')
    .split(',').map(s => s.trim()).filter(Boolean);
  let nomes = pedidas.length
    ? pedidas.filter(n => CENAS[n])
    : Object.keys(CENAS);

  /* Atalho para ver: ?natal=treno roda so aquela cena, em seguida, sem
     esperar o sorteio. ?natal=tudo embaralha as quatro sem pausa.
     Serve para conferir; no site normal nao muda nada. */
  const pedido = new URLSearchParams(location.search).get('natal');
  const ensaio = !!pedido;
  if (pedido && pedido !== 'tudo' && CENAS[pedido]) nomes = [pedido];
  if (!nomes.length) return;

  let cena = null, comecou = 0, proxima = performance.now() + (ensaio ? 400 : 6000);
  let ultima = '';
  let rodando = true, quadro = 0;

  function sortear() {
    /* nunca repete a mesma cena duas vezes seguidas */
    const possiveis = nomes.length > 1 ? nomes.filter(n => n !== ultima) : nomes;
    return possiveis[Math.floor(Math.random() * possiveis.length)];
  }

  function laco(agora) {
    quadro = 0;
    if (!rodando) return;

    if (!cena && agora >= proxima) {
      ultima = sortear();
      cena = CENAS[ultima];
      comecou = agora;
      tela.classList.add('natal--ativa');
    }

    ctx.clearRect(0, 0, W, H);

    if (cena) {
      const t = (agora - comecou) / cena.dura;
      if (t >= 1) {
        cena = null;
        tela.classList.remove('natal--ativa');
        /* o intervalo e longo de proposito: a graca e ser inesperado */
        proxima = agora + (ensaio ? 700 : 40000 + Math.random() * 50000);
      } else {
        ctx.save();
        ctx.globalAlpha = entreSai(t);
        cena.desenhar(ctx, t, W, H, p * (cena.escala || 1));
        ctx.restore();
      }
    }

    quadro = requestAnimationFrame(laco);
  }
  quadro = requestAnimationFrame(laco);

  /* com a aba no fundo o relogio congela e a cena ficaria parada na
     tela ate a pessoa voltar; melhor dormir e marcar outra hora. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      rodando = false;
      cancelAnimationFrame(quadro);
      ctx.clearRect(0, 0, W, H);
      cena = null;
      tela.classList.remove('natal--ativa');
    } else if (!rodando) {
      rodando = true;
      proxima = performance.now() + 8000;
      quadro = requestAnimationFrame(laco);
    }
  });
}
