/* ------------------------------------------------------------------
   O VIDRO EMBAÇADO — a primeira tela inteira vira uma janela

   O heroi inteiro (texto, botoes, quadro, tudo) passa a estar atras
   de um vidro frio. Vem o bafo, o vidro embaça de verdade, e um dedo
   escreve JRPV no embaçado. Depois o gelo volta devagar, as letras
   somem e a tela fica limpa de novo.

   Por que o bafo e as letras sao codigo e nao video: letra em video
   de IA sai torta, sai com o R ao contrario, sai JPRV. Aqui o J, o R,
   o P e o V sao tracados desenhados ponto a ponto, na ordem em que a
   mao escreveria — saem certos nas duas mil vezes que a pagina abrir.
   E o vidro e o melhor disfarce que existe para o que vier filmado
   atras dele: o embaçado perdoa o defeito que a IA deixa no rosto.

   O que "otimizado" quis dizer aqui, ponto a ponto:

     - a camada nunca rouba clique. E pointer-events: none o tempo
       todo, e o dedo que limpa o vidro e lido na janela, nao nela.
       O botao de cotacao continua clicavel com a tela embaçada.
     - a textura do gelo e desenhada uma vez, em 480 px de largura, e
       esticada. Gelo e borrado: ninguem ve a diferenca, e sao dezenas
       de milhares de pontinhos a menos numa tela de 1440.
     - o canvas e no maximo 1,5x, nao 2x: numa tela inteira isso e
       quase metade dos pixels, e de novo, gelo e borrado.
     - o gelo volta a cada terceiro quadro, com o triplo da forca. Dar
       um drawImage de tela cheia 60 vezes por segundo e o tipo de
       coisa que faz celular velho engasgar.
     - fora da tela, com a aba escondida ou em prefers-reduced-motion,
       nao roda nada — nem o relogio.
     - a cena dura 12 segundos e volta a cada 2 ou 3 minutos. Vidro
       embaçado e graca; vidro embaçado o tempo todo e um site que
       nao deixa ler.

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

const PALAVRA = ['J', 'R', 'P', 'V'];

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

/* Ponto a uma fracao do traco, de 0 a 1. */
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

/* Os tempos da cena, em segundos. A ordem e a que o Jean descreveu:
   o bafo, a pausa de quem olha o que fez, a escrita, o orgulho, e o
   gelo tomando tudo de volta. */
const T_ESPERA  = 1.0;
const T_BAFO    = 1.4;
const T_PAUSA   = 0.4;
const T_ESCRITA = 2.4;
const T_ORGULHO = 2.6;
const T_VOLTA   = 4.5;
const T_FIM = T_ESPERA + T_BAFO + T_PAUSA + T_ESCRITA + T_ORGULHO + T_VOLTA;

/* a textura e desenhada neste tamanho e esticada para a tela */
const TEX_L = 480;

export function iniciarVidro(hospede, opcoes = {}) {
  const reduzido = opcoes.reduzido === true;
  if (reduzido || !hospede) return { abrir() {}, desligar() {} };

  /* ---------------- o filme do Papai Noel ----------------

     Quando ele esta na pagina, o relogio da cena passa a ser o dele.
     O take tem 10 s e e um so, sem corte: ele sobe, olha para os
     lados, percebe que foi visto, se esconde, volta, cola a cara no
     vidro e da o bafo por volta dos 6,6 s. E por isso que a espera
     vira 6,6 s aqui — o embaçado do codigo tem que comecar no sopro
     dele, nao antes. Sem filme, a cena e so o vidro e a espera volta
     a ser 1 s, como era.

     O arquivo so e baixado na primeira passada: enquanto a cena nao
     chega, o video fica sem src. */
  const noel = opcoes.noel || null;
  const filme = noel ? noel.querySelector('video') : null;
  const ESPERA = filme ? 6.6 : T_ESPERA;
  const FIM = ESPERA + T_BAFO + T_PAUSA + T_ESCRITA + T_ORGULHO + T_VOLTA;
  let saiu = false;
  let afundou = false;
  let inicio = 0;

  /* ---------------- o DOM ---------------- */

  const camada = document.createElement('div');
  camada.className = 'vidro';
  camada.setAttribute('aria-hidden', 'true');

  const turvo = document.createElement('div');
  turvo.className = 'vidro__turvo';

  const tela = document.createElement('canvas');
  tela.className = 'vidro__gelo';

  camada.append(turvo, tela);
  hospede.appendChild(camada);

  const ctx = tela.getContext('2d');
  let L = 0, A = 0;

  const textura = document.createElement('canvas');
  const tctx = textura.getContext('2d');

  function montarTextura() {
    const h = Math.max(60, Math.round(TEX_L * (A / Math.max(1, L))));
    textura.width = TEX_L; textura.height = h;
    tctx.clearRect(0, 0, TEX_L, h);

    /* base: branco azulado, mais denso nas bordas, como vidro de
       verdade — o centro sempre embaça menos */
    const g = tctx.createRadialGradient(TEX_L / 2, h / 2, Math.min(TEX_L, h) * 0.1,
                                        TEX_L / 2, h / 2, Math.max(TEX_L, h) * 0.75);
    g.addColorStop(0, 'rgba(226,238,255,.50)');
    g.addColorStop(1, 'rgba(206,226,255,.86)');
    tctx.fillStyle = g;
    tctx.fillRect(0, 0, TEX_L, h);

    /* granulado: o gelo nao e uma chapa lisa de tinta */
    const pontos = Math.round(TEX_L * h * 0.035);
    for (let i = 0; i < pontos; i++) {
      tctx.fillStyle = Math.random() < 0.5
        ? 'rgba(255,255,255,.5)' : 'rgba(176,200,230,.4)';
      tctx.beginPath();
      tctx.arc(Math.random() * TEX_L, Math.random() * h, Math.random() * 1.6 + 0.35, 0, Math.PI * 2);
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
    g.addColorStop(0.6, `rgba(222,237,255,${forca * 0.7})`);
    g.addColorStop(1, 'rgba(222,237,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.fill();
  }

  /* o gelo voltando: a textura inteira de novo, bem fraquinha */
  function rebater(alfa) {
    ctx.globalAlpha = alfa;
    ctx.drawImage(textura, 0, 0, L, A);
    ctx.globalAlpha = 1;
  }

  /* ---------------- onde cabe a palavra ----------------

     Na tela inteira a palavra nao pode ser medida so pela altura: num
     celular em pe ela sairia pelos dois lados. O menor dos dois
     limites manda. */
  function caixaDaPalavra() {
    const alt = Math.min(A * 0.22, L * 0.135);
    const larg = alt * 0.78;
    const vao = larg * 0.26;
    const total = larg * 4 + vao * 3;
    /* no celular a tela e alta e estreita: no meio exato a palavra cai
       em cima dos dois botoes. Sobe um pouco e fica sobre o texto. */
    const meio = L < 760 ? 0.42 : 0.52;
    return { x0: (L - total) / 2, y0: A * meio - alt * 0.5, larg, alt, vao, total };
  }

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
    return { partes, total: partes.reduce((s, p) => s + p.comp, 0) };
  }

  let roteiro = montarRoteiro();

  function pontoDaPalavra(f) {
    let alvo = roteiro.total * Math.max(0, Math.min(1, f));
    for (const parte of roteiro.partes) {
      if (alvo <= parte.comp) return noTraco(parte.pts, parte.comp ? alvo / parte.comp : 0);
      alvo -= parte.comp;
    }
    return null;
  }

  /* ---------------- estado ---------------- */

  let t = 0;
  let escrito = 0;
  let rodando = false;
  let ultimo = 0;
  let aVista = false;
  let quadros = 0;
  let proxima = 6;

  function zerar() {
    t = 0;
    escrito = 0;
    quadros = 0;
    ctx.clearRect(0, 0, L, A);
    rebater(0.42);
  }

  function medir() {
    const r = hospede.getBoundingClientRect();
    /* 1,5x e o teto: numa tela inteira, 2x e quase o dobro de pixels
       para desenhar um borrao que ninguem examina de perto */
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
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

  /* o relogio da cena e o relogio de parede, nao a soma dos quadros:
     num celular que engasga, ou com o navegador segurando o rAF, a
     soma atrasa e a cena desencontra do filme — o bafo do Papai Noel
     acontecia antes do embaçado chegar. */
  function passo(dt, tAgora) {
    t = tAgora;
    quadros++;

    /* 1. o bafo, abrindo do centro */
    if (t > ESPERA && t < ESPERA + T_BAFO) {
      const k = (t - ESPERA) / T_BAFO;
      const cx = caixaDaPalavra();
      const raio = Math.max(cx.total * 0.62, Math.min(L, A) * 0.34) * (0.5 + k * 0.8);
      embacar(L / 2, cx.y0 + cx.alt * 0.5, raio, 0.032 * (1 - k * 0.3) * (dt * 60));
    }

    /* 2. o dedo escrevendo */
    const t0 = ESPERA + T_BAFO + T_PAUSA;
    if (t > t0 && escrito < 1) {
      const alvo = Math.min(1, (t - t0) / T_ESCRITA);
      /* anda do ponto anterior ate o novo em passos pequenos: pular
         direto deixaria buracos entre um quadro e outro */
      const passos = Math.max(1, Math.ceil((alvo - escrito) * roteiro.total / 2));
      const raio = Math.max(7, caixaDaPalavra().alt * 0.12);
      for (let i = 1; i <= passos; i++) {
        const p = pontoDaPalavra(escrito + (alvo - escrito) * (i / passos));
        if (p) limpar(p[0], p[1], raio, 0.98);
      }
      escrito = alvo;
    }

    /* 3. o gelo voltando e tomando as letras.
       A cada terceiro quadro, com o triplo da forca: o olho nao ve a
       diferenca e o celular agradece. */
    if (t > FIM - T_VOLTA && quadros % 3 === 0) rebater(0.019);

    /* acabado o bafo, ele afunda no embaçado e vira sombra. Nao e
       so estetica: a camada dele passa por cima do gelo, entao se
       ele ficasse com a mesma forca as letras que o dedo limpa nao
       apareceriam. O dedo que escreve e o dele. */
    if (!afundou && noel && t > ESPERA + T_BAFO) {
      afundou = true;
      noel.classList.add('hero__noel--sumindo');
    }

    /* ele sai junto com o gelo que volta: quando o vidro fecha, ja
       nao ha mais ninguem do outro lado */
    if (!saiu && noel && t > FIM - T_VOLTA) {
      saiu = true;
      noel.classList.remove('hero__noel--esta');
    }

    if (t > FIM) {
      parar();
      proxima = 110 + Math.random() * 70;
    }
  }

  /* ---------------- o laço ---------------- */

  function laco(agora) {
    if (!rodando) return;
    const dt = Math.min(0.05, (agora - ultimo) / 1000) || 0.016;
    ultimo = agora;
    passo(dt, (agora - inicio) / 1000);
    requestAnimationFrame(laco);
  }

  function parar() {
    rodando = false;
    camada.classList.remove('vidro--esta');
    if (noel) {
      noel.classList.remove('hero__noel--esta');
      noel.classList.remove('hero__noel--sumindo');
      if (filme) filme.pause();
    }
  }

  function abrir() {
    if (rodando) return;
    rodando = true;
    saiu = false;
    afundou = false;
    zerar();
    camada.classList.add('vidro--esta');
    if (filme) {
      /* primeira passada: so agora o arquivo e pedido */
      if (!filme.getAttribute('src')) filme.setAttribute('src', filme.dataset.src);
      try { filme.currentTime = 0; } catch (e) {}
      noel.classList.remove('hero__noel--sumindo');
      noel.classList.add('hero__noel--esta');
      const p = filme.play();
      if (p && p.catch) p.catch(() => {});
    }
    ultimo = performance.now();
    inicio = ultimo;
    requestAnimationFrame(laco);
  }

  /* o relogio entre uma passada e outra fica fora do rAF: enquanto a
     janela esta parada, nao se gasta um quadro sequer */
  const tique = setInterval(() => {
    if (!aVista || document.hidden || rodando) return;
    proxima -= 1;
    if (proxima <= 0) abrir();
  }, 1000);

  /* ---------------- a mao da pessoa ----------------

     Lido na janela e nao na camada: a camada e pointer-events: none,
     entao o botao de cotacao continua clicavel com a tela embaçada.
     Quem passa o dedo por cima limpa o vidro de verdade. */
  function passar(e) {
    if (!rodando) return;
    const r = tela.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > L || y > A) return;
    limpar(x, y, Math.max(26, Math.min(L, A) * 0.07), 0.45);
  }
  window.addEventListener('pointermove', passar, { passive: true });

  /* ---------------- quando rodar ---------------- */

  const olho = new IntersectionObserver(([e]) => {
    aVista = e.isIntersecting;
    if (!aVista && rodando) parar();
  }, { threshold: 0.25 });
  olho.observe(hospede);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) parar();
    else ultimo = performance.now();
  });

  let redimensiona;
  window.addEventListener('resize', () => {
    clearTimeout(redimensiona);
    redimensiona = setTimeout(medir, 200);
  });

  medir();

  return {
    abrir,
    desligar() {
      parar();
      clearInterval(tique);
      olho.disconnect();
      window.removeEventListener('pointermove', passar);
      camada.remove();
    },
  };
}
