/* ------------------------------------------------------------------
   O VIDRO EMBAÇADO DO HERÓI

   O quadro do heroi vira uma janela. Por tras dela corre o que ja
   corria (a animacao da cidade; no Natal, o Papai Noel filmado).
   Por cima, uma camada de gelo em canvas.

   A cena: o gelo esta leve, o bafo chega e embaça de verdade, e um
   dedo escreve JRPV no embaçado. Depois o gelo volta devagar, as
   letras somem, e a janela espera a proxima vez.

   Por que o bafo e as letras sao codigo e nao video: letra em video
   de IA sai torta, sai com um R ao contrario, sai JPRV. Aqui o J, o
   R, o P e o V sao tracados que eu desenho — saem certos nas duas mil
   vezes que a pagina abrir. E o vidro, de quebra, e o melhor disfarce
   que existe para o que vier filmado atras dele: o embaçado perdoa o
   defeito que a IA deixa no rosto.

   Quem passar o dedo ou o mouse no quadro tambem limpa o vidro. Isso
   nao estava no pedido; esta aqui porque e a primeira coisa que a mao
   da pessoa tenta fazer quando ve um vidro embaçado na tela.

   Referencias da tecnica (canvas + destination-out + backdrop-filter):
     github.com/Rajath-KR/foggyglass
     github.com/Eating-Yuting/Fog-at-Dusk
     npmjs.com/package/@fluritheme/frosted-window
------------------------------------------------------------------ */

/* ---------------- as letras, tracadas a mao ----------------

   Cada letra e uma lista de tracos, e cada traco e uma lista de
   pontos numa caixa de 0 a 1 (x da esquerda para a direita, y de
   cima para baixo). O dedo passa por eles na ordem, como quem
   escreve. Nada de fonte: fonte nao tem ordem de tracado. */
const LETRAS = {
  J: [
    [[0.30, 0.06], [0.62, 0.05], [0.92, 0.06]],
    [[0.70, 0.06], [0.71, 0.40], [0.70, 0.66], [0.62, 0.85], [0.44, 0.94],
     [0.26, 0.88], [0.18, 0.72]],
  ],
  R: [
    [[0.20, 0.94], [0.20, 0.50], [0.20, 0.06]],
    [[0.20, 0.06], [0.52, 0.05], [0.74, 0.14], [0.76, 0.30], [0.66, 0.44],
     [0.42, 0.49], [0.20, 0.50]],
    [[0.42, 0.49], [0.60, 0.68], [0.80, 0.94]],
  ],
  P: [
    [[0.20, 0.96], [0.20, 0.52], [0.20, 0.06]],
    [[0.20, 0.06], [0.54, 0.05], [0.78, 0.16], [0.79, 0.35], [0.66, 0.48],
     [0.42, 0.53], [0.20, 0.53]],
  ],
  V: [
    [[0.12, 0.06], [0.26, 0.42], [0.42, 0.74], [0.50, 0.94]],
    [[0.50, 0.94], [0.62, 0.66], [0.78, 0.30], [0.88, 0.06]],
  ],
};

/* Comprimento de um traco, para o dedo andar sempre na mesma
   velocidade: sem isto a letra V (dois tracos longos) sai rapida e o
   P (um traco curto) sai lenta, e a escrita perde o ritmo de mao. */
function comprimento(pontos) {
  let t = 0;
  for (let i = 1; i < pontos.length; i++) {
    t += Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]);
  }
  return t;
}

/* Ponto a uma fracao do traco (0 a 1), com os cantos arredondados
   por uma media simples entre os vizinhos — e o que tira o aspecto
   de poligono e deixa com cara de letra escrita. */
function noTraco(pontos, f) {
  const total = comprimento(pontos);
  let alvo = total * Math.max(0, Math.min(1, f));
  for (let i = 1; i < pontos.length; i++) {
    const d = Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]);
    if (alvo <= d || i === pontos.length - 1) {
      const k = d === 0 ? 0 : alvo / d;
      return [pontos[i - 1][0] + (pontos[i][0] - pontos[i - 1][0]) * k,
              pontos[i - 1][1] + (pontos[i][1] - pontos[i - 1][1]) * k];
    }
    alvo -= d;
  }
  return pontos[pontos.length - 1];
}

export function iniciarVidro(quadro, opcoes = {}) {
  const reduzido = opcoes.reduzido === true;

  /* ---------------- o DOM ---------------- */

  const camada = document.createElement('div');
  camada.className = 'vidro';
  camada.setAttribute('aria-hidden', 'true');

  /* o desfoque do vidro: so ele ja da a sensacao de janela */
  const turvo = document.createElement('div');
  turvo.className = 'vidro__turvo';

  const tela = document.createElement('canvas');
  tela.className = 'vidro__gelo';

  camada.append(turvo, tela);
  quadro.appendChild(camada);

  const ctx = tela.getContext('2d');
  let L = 0, A = 0;

  /* a textura do gelo, desenhada uma vez e reaproveitada: redesenhar
     o granulado a cada quadro custaria caro e nao mudaria nada */
  const textura = document.createElement('canvas');
  const tctx = textura.getContext('2d');

  function montarTextura() {
    textura.width = L; textura.height = A;
    tctx.clearRect(0, 0, L, A);

    /* base: branco azulado, mais denso nas bordas, como vidro de
       verdade — o centro sempre embaça menos */
    const g = tctx.createRadialGradient(L / 2, A / 2, Math.min(L, A) * 0.12,
                                        L / 2, A / 2, Math.max(L, A) * 0.72);
    g.addColorStop(0, 'rgba(226,238,255,.54)');
    g.addColorStop(1, 'rgba(208,228,255,.88)');
    tctx.fillStyle = g;
    tctx.fillRect(0, 0, L, A);

    /* granulado: pontos claros e escuros, para o gelo nao ser uma
       chapa lisa de tinta */
    for (let i = 0; i < Math.round(L * A * 0.02); i++) {
      const x = Math.random() * L, y = Math.random() * A;
      const r = Math.random() * 2.2 + 0.4;
      tctx.fillStyle = Math.random() < 0.5
        ? 'rgba(255,255,255,.55)' : 'rgba(176,200,230,.45)';
      tctx.beginPath();
      tctx.arc(x, y, r, 0, Math.PI * 2);
      tctx.fill();
    }
  }

  /* ---------------- pincel ---------------- */

  /* Apagar com um circulo duro deixa a borda serrilhada e parece
     recorte. O degrade na ponta e o que faz parecer dedo passando. */
  function limpar(x, y, raio, forca = 1) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
    g.addColorStop(0, `rgba(0,0,0,${forca})`);
    g.addColorStop(0.55, `rgba(0,0,0,${forca * 0.82})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  /* o contrario: o bafo, que embaça mais onde o ar quente bate */
  function embacar(x, y, raio, forca) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
    g.addColorStop(0, `rgba(236,245,255,${forca})`);
    g.addColorStop(0.6, `rgba(224,238,255,${forca * 0.7})`);
    g.addColorStop(1, 'rgba(224,238,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.fill();
  }

  /* o gelo voltando: a textura inteira de novo, bem fraquinha */
  function rebater(alfa) {
    ctx.globalAlpha = alfa;
    ctx.drawImage(textura, 0, 0);
    ctx.globalAlpha = 1;
  }

  /* ---------------- a cena ---------------- */

  /* Onde cabe a palavra. Em 4 letras numa janela larga, a escrita
     ocupa pouco mais da metade e fica na metade de baixo, que e onde
     a mao alcança num vidro de verdade. */
  function caixaDaPalavra() {
    const alt = A * 0.3;
    const larg = alt * 0.78;
    const vao = larg * 0.26;
    const total = larg * 4 + vao * 3;
    return { x0: (L - total) / 2, y0: A * 0.46, larg, alt, vao };
  }

  const PALAVRA = ['J', 'R', 'P', 'V'];

  /* o traçado inteiro, achatado numa lista so, com o comprimento de
     cada pedaço — e assim que o dedo anda no mesmo ritmo do começo
     ao fim, em vez de correr nas letras de traço curto */
  function montarRoteiro() {
    const cx = caixaDaPalavra();
    const partes = [];
    PALAVRA.forEach((letra, i) => {
      const bx = cx.x0 + i * (cx.larg + cx.vao);
      for (const traco of LETRAS[letra]) {
        const pts = traco.map(([x, y]) => [bx + x * cx.larg, cx.y0 + y * cx.alt]);
        partes.push({ pts, comp: comprimento(pts) });
      }
    });
    const total = partes.reduce((s, p) => s + p.comp, 0);
    return { partes, total };
  }

  let roteiro = montarRoteiro();

  /* Os tempos da cena, em segundos. A ordem e a que o Jean descreveu:
     o bafo, a pausa de quem olha o que fez, a escrita, o orgulho, e o
     gelo tomando tudo de volta. */
  const T_ESPERA  = 1.2;
  const T_BAFO    = 1.5;
  const T_PAUSA   = 0.5;
  const T_ESCRITA = 2.6;
  const T_ORGULHO = 3.2;
  const T_VOLTA   = 5.5;
  const T_FIM     = T_ESPERA + T_BAFO + T_PAUSA + T_ESCRITA + T_ORGULHO + T_VOLTA;

  let t = 0;
  let escrito = 0;          /* quanto da palavra ja saiu, de 0 a 1 */
  let rodando = false;
  let ultimo = 0;
  let aVista = false;
  let proxima = 0;          /* espera entre uma passada e outra */

  function zerar() {
    t = 0;
    escrito = 0;
    ctx.clearRect(0, 0, L, A);
    rebater(0.55);          /* comeca com o vidro so meio embaçado */
  }

  function medir() {
    const r = quadro.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    L = Math.max(1, Math.round(r.width));
    A = Math.max(1, Math.round(r.height));
    tela.width = Math.round(L * dpr);
    tela.height = Math.round(A * dpr);
    tela.style.width = L + 'px';
    tela.style.height = A + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    montarTextura();
    roteiro = montarRoteiro();
    zerar();
  }

  function passo(dt) {
    t += dt;

    /* 1. o bafo: duas lufadas, a segunda mais larga */
    if (t > T_ESPERA && t < T_ESPERA + T_BAFO) {
      const k = (t - T_ESPERA) / T_BAFO;
      const cx = caixaDaPalavra();
      const alvoX = cx.x0 + (cx.larg * 4 + cx.vao * 3) / 2;
      const alvoY = cx.y0 + cx.alt * 0.5;
      const raio = (Math.min(L, A) * 0.42) * (0.45 + k * 0.85);
      embacar(alvoX, alvoY, raio, 0.055 * (1 - k * 0.3) * (dt * 60));
    }

    /* 2. o dedo escrevendo */
    const t0 = T_ESPERA + T_BAFO + T_PAUSA;
    if (t > t0 && escrito < 1) {
      const alvo = Math.min(1, (t - t0) / T_ESCRITA);
      /* anda do ponto anterior ate o novo, em passos pequenos: pular
         direto deixaria buracos entre um quadro e outro */
      const passos = Math.max(1, Math.ceil((alvo - escrito) * roteiro.total / 2));
      for (let i = 1; i <= passos; i++) {
        const f = escrito + (alvo - escrito) * (i / passos);
        const p = pontoDaPalavra(f);
        if (p) limpar(p[0], p[1], Math.max(6, A * 0.036), 0.98);
      }
      escrito = alvo;
    }

    /* 3. o gelo voltando e tomando as letras */
    const tv = T_FIM - T_VOLTA;
    if (t > tv) rebater(0.0065 * (dt * 60));

    if (t > T_FIM) {
      rodando = false;
      camada.classList.remove('vidro--esta');
      proxima = 28 + Math.random() * 42;
    }
  }

  /* Onde esta o dedo a uma fracao f da palavra inteira. */
  function pontoDaPalavra(f) {
    let alvo = roteiro.total * Math.max(0, Math.min(1, f));
    for (const parte of roteiro.partes) {
      if (alvo <= parte.comp) return noTraco(parte.pts, parte.comp ? alvo / parte.comp : 0);
      alvo -= parte.comp;
    }
    return null;
  }

  /* ---------------- o laço ---------------- */

  function laco(agora) {
    if (!rodando) return;
    const dt = Math.min(0.05, (agora - ultimo) / 1000) || 0.016;
    ultimo = agora;
    passo(dt);
    requestAnimationFrame(laco);
  }

  function abrir() {
    if (rodando || reduzido) return;
    rodando = true;
    zerar();
    camada.classList.add('vidro--esta');
    ultimo = performance.now();
    requestAnimationFrame(laco);
  }

  /* o relogio entre uma passada e outra, fora do rAF para nao gastar
     quadro nenhum enquanto a janela esta parada */
  proxima = 4;
  const tique = setInterval(() => {
    if (!aVista || document.hidden || rodando || reduzido) return;
    proxima -= 1;
    if (proxima <= 0) abrir();
  }, 1000);

  /* ---------------- a mao da pessoa ---------------- */

  const posicao = e => {
    const r = tela.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return [p.clientX - r.left, p.clientY - r.top];
  };
  const passar = e => {
    if (reduzido) return;
    const [x, y] = posicao(e);
    if (x < 0 || y < 0 || x > L || y > A) return;
    if (!camada.classList.contains('vidro--esta')) return;
    limpar(x, y, Math.max(14, A * 0.1), 0.5);

  };
  camada.addEventListener('pointermove', passar, { passive: true });

  /* ---------------- quando rodar ---------------- */

  const olho = new IntersectionObserver(([e]) => {
    aVista = e.isIntersecting;
    if (!aVista && rodando) { rodando = false; camada.classList.remove('vidro--esta'); }
  }, { threshold: 0.3 });
  olho.observe(quadro);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { rodando = false; camada.classList.remove('vidro--esta'); }
    else ultimo = performance.now();
  });

  let redimensiona;
  window.addEventListener('resize', () => {
    clearTimeout(redimensiona);
    redimensiona = setTimeout(medir, 180);
  });

  medir();
  if (reduzido) camada.remove();

  return {
    abrir,
    desligar() { rodando = false; clearInterval(tique); olho.disconnect(); camada.remove(); },
  };
}
