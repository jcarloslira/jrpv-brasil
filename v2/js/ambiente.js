/* ------------------------------------------------------------------
   A cena ambiente do heroi: a rua vista de lado, com a sede da JRPV
   ali do lado, rodando o tempo todo enquanto ninguem esta jogando.

   Nao e so carro passando. Um diretor sorteia pequenas cenas:

     - acostamento : um carro encosta na beira da estrada, pisca o
                     alerta, o motorista desce e fica esperando;
     - batida      : dois carros batem, os dois bonecos descem e
                     ficam discutindo. Um deles e associado — o
                     guincho da JRPV chega, leva o carro dele, e o
                     outro fica na rua;
     - guincho     : o guincho passa levando um carro na prancha.

   Entre uma cena e outra, transito normal.

   Tudo em retangulos, no mesmo tamanho logico do jogo (256x144), com
   as cores da marca. Quando a pessoa clica em Jogar, a camera gira
   para a vista de cima e quem assume e o jogo.
------------------------------------------------------------------ */

/* alturas da cena */
const HORIZONTE = 70;
const CALCADA = 88;
const RUA_TOPO = 94;
const RUA_BASE = 132;
const PISTA_LONGE = 104;     /* vai para a esquerda */
const PISTA_PERTO = 121;     /* vai para a direita  */
const ACOSTAMENTO = 131;

const SEDE_X = 150;
const SEDE_W = 62;
const SEDE_TOPO = 40;

const aleatorio = (a, b) => a + Math.random() * (b - a);
const inteiro = (a, b) => Math.floor(aleatorio(a, b + 1));
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);

/* nenhum carro do transito usa o azul da marca: o azul e da JRPV */
const CORES_CARRO = ['#C2410C', '#A16207', '#15803D', '#BE123C', '#0F766E', '#B91C1C', '#CA8A04', '#9A3412'];

export function criarAmbiente(ctx, L, A, CORES) {

  const px = (x, y, w, h, cor) => {
    ctx.fillStyle = cor;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  /* ---------------- cenario fixo, sorteado uma vez ---------------- */

  const predios = [];
  for (let x = -6; x < L + 10; x += inteiro(16, 26)) {
    if (x > SEDE_X - 26 && x < SEDE_X + SEDE_W + 4) continue;
    const larg = inteiro(14, 24);
    const alt = inteiro(16, 44);
    predios.push({
      x, larg, alt,
      y: CALCADA - alt,
      /* Dia, nao noite. A animacao que o cliente ja tem e uma rua
         clara de ceu azul, e o azul e a marca: uma cidade noturna
         aqui era a cor que nao se casava com o resto do site. */
      cor: ['#C9D2E0', '#DDE3EC', '#B8C3D4', '#E7EBF2', '#CBB9A8'][inteiro(0, 4)],
      telhado: ['#B04A2F', '#8C3B26', '#A85C3A'][inteiro(0, 2)],
      janelas: Array.from({ length: 40 }, () => Math.random() < 0.22),
    });
  }

  const postes = [];
  for (let x = 14; x < L; x += 58) postes.push({ x });

  /* nuvens de pixel, bem devagar, no lugar das estrelas */
  const nuvens = Array.from({ length: 5 }, (_, i) => ({
    x: aleatorio(-20, L), y: aleatorio(8, HORIZONTE - 34),
    e: aleatorio(0.8, 1.5), v: aleatorio(1.4, 3.2) * (i % 2 ? 1 : 0.7),
  }));

  /* ---------------- estado vivo ---------------- */

  let carros = [];
  let bonecos = [];
  let faiscas = [];
  let guincho = null;
  let tremor = 0;
  let relogio = 0;

  let cena = 'transito';
  let tc = 0;                                  /* tempo dentro da cena */
  let duraCena = aleatorio(6, 9);
  let roteiro = null;

  function novoCarro(paraDireita, x) {
    const vel = aleatorio(26, 44);
    return {
      x: x !== undefined ? x : (paraDireita ? -34 : L + 34),
      y: paraDireita ? PISTA_PERTO : PISTA_LONGE,
      dir: paraDireita ? 1 : -1,
      v: vel, vAlvo: vel,
      cor: CORES_CARRO[inteiro(0, CORES_CARRO.length - 1)],
      larg: paraDireita ? 30 : 26,
      alt: paraDireita ? 13 : 11,
      alerta: 0, associado: false, parado: false, naPrancha: false,
    };
  }

  /* comeca com a rua ja povoada: uma rua vazia parece site quebrado */
  for (let i = 0; i < 3; i++) carros.push(novoCarro(true, aleatorio(-30, L)));
  for (let i = 0; i < 2; i++) carros.push(novoCarro(false, aleatorio(0, L + 30)));

  /* ---------------- as cenas ---------------- */

  function abrirCena(nome) {
    cena = nome;
    tc = 0;
    roteiro = null;
    bonecos = [];
    guincho = null;

    /* Limpeza entre cenas. Sem isto, um carro que ficou parado no
       acostamento, ou a batida que nao teve tempo de terminar, viram
       sucata eterna na tela — o defeito classico de cena encadeada. */
    carros = carros.filter(c => !c.parado && !c.naPrancha);
    for (const c of carros) { c.associado = false; c.alerta = 0; }

    if (nome === 'transito') {
      duraCena = aleatorio(7, 11);
      return;
    }

    if (nome === 'acostamento') {
      duraCena = 13;
      /* o carro que vai quebrar entra pela esquerda */
      const c = novoCarro(true, -34);
      c.cor = CORES_CARRO[inteiro(0, CORES_CARRO.length - 1)];
      carros.push(c);
      roteiro = { carro: c, parou: false, desceu: false };
      return;
    }

    if (nome === 'batida') {
      duraCena = 22;
      /* o da frente vai mais devagar; o de tras alcanca */
      const frente = novoCarro(true, -20);
      frente.v = frente.vAlvo = 30;
      frente.associado = true;              /* esse e o da JRPV */
      frente.cor = CORES.azul;
      const tras = novoCarro(true, -58);
      tras.v = tras.vAlvo = 52;
      carros.push(frente, tras);
      roteiro = { frente, tras, bateu: false, desceram: false, chamou: false, carregou: false };
      return;
    }

    if (nome === 'guincho') {
      duraCena = 11;
      guincho = {
        x: -46, y: PISTA_PERTO - 1, v: 34, dir: 1,
        carga: CORES_CARRO[inteiro(0, CORES_CARRO.length - 1)],
        levantando: 1,
      };
      return;
    }
  }

  function sortearProxima() {
    /* transito sempre entre as cenas, para a rua respirar */
    if (cena !== 'transito') return abrirCena('transito');
    const r = Math.random();
    if (r < 0.42) return abrirCena('batida');
    if (r < 0.74) return abrirCena('acostamento');
    return abrirCena('guincho');
  }

  function novoBoneco(x, y, cor, olhandoDireita) {
    return { x, y, cor, dir: olhandoDireita ? 1 : -1, fase: Math.random() * 6, bravo: false };
  }

  function faiscar(x, y, n, cor) {
    for (let i = 0; i < n; i++) {
      faiscas.push({
        x, y,
        vx: aleatorio(-34, 34), vy: aleatorio(-40, -6),
        vida: aleatorio(0.3, 0.8), cor,
      });
    }
  }

  /* ---------------- passo ---------------- */

  function passo(dt) {
    relogio += dt;
    tc += dt;
    if (tremor > 0) tremor = Math.max(0, tremor - dt * 2.4);

    /* as nuvens andam bem devagar: e o que diz que a cena esta viva
       mesmo nos segundos em que nenhum carro passa */
    for (const n of nuvens) {
      n.x += n.v * dt;
      if (n.x > L + 24) { n.x = -26; n.y = aleatorio(8, HORIZONTE - 34); }
    }

    /* o diretor */
    if (tc >= duraCena) sortearProxima();

    if (cena === 'transito' && Math.random() < dt * 0.55) {
      const paraDireita = Math.random() < 0.55;
      const livre = carros.every(c => c.dir === (paraDireita ? 1 : -1)
        ? (paraDireita ? c.x > 46 : c.x < L - 46) : true);
      if (livre && carros.length < 7) carros.push(novoCarro(paraDireita));
    }

    rodarRoteiro(dt);

    /* carros */
    for (const c of carros) {
      if (c.naPrancha) continue;
      c.v += (c.vAlvo - c.v) * Math.min(1, dt * 2.2);
      if (!c.parado) c.x += c.v * c.dir * dt;
      if (c.alerta > 0) c.alerta += dt;
    }
    carros = carros.filter(c => c.naPrancha || (c.x > -60 && c.x < L + 60));

    /* guincho */
    if (guincho) {
      guincho.x += guincho.v * guincho.dir * dt;
      if (guincho.x > L + 70 || guincho.x < -80) guincho = null;
    }

    /* faiscas */
    for (const f of faiscas) {
      f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; f.vida -= dt;
    }
    faiscas = faiscas.filter(f => f.vida > 0);

    /* bonecos discutindo: balancam na direcao um do outro */
    for (const b of bonecos) b.fase += dt * (b.bravo ? 9 : 3);
  }

  function rodarRoteiro(dt) {
    if (!roteiro) return;

    if (cena === 'acostamento') {
      const c = roteiro.carro;
      if (!c) return;
      /* desacelera ao chegar no meio e encosta na beira */
      if (!roteiro.parou && c.x > 92) {
        c.vAlvo = 0;
        c.y += (ACOSTAMENTO - c.y) * Math.min(1, dt * 1.6);
        if (c.v < 3) {
          roteiro.parou = true;
          c.parado = true;
          c.alerta = 0.01;                 /* liga o pisca-alerta */
        }
      }
      if (roteiro.parou && !roteiro.desceu && tc > 6) {
        roteiro.desceu = true;
        bonecos.push(novoBoneco(c.x - c.larg / 2 - 6, ACOSTAMENTO, '#E5E7EB', true));
      }
      return;
    }

    if (cena === 'batida') {
      const { frente, tras } = roteiro;

      if (!roteiro.bateu) {
        /* o da frente freia no meio da tela; o de tras nao ve */
        if (frente.x > 96) { frente.vAlvo = 6; }
        const traseiraDaFrente = frente.x - frente.larg / 2;
        const frenteDoTras = tras.x + tras.larg / 2;
        if (frenteDoTras >= traseiraDaFrente - 1 && frente.x > 80) {
          roteiro.bateu = true;
          roteiro.tBatida = tc;
          frente.parado = true; tras.parado = true;
          frente.vAlvo = tras.vAlvo = 0; frente.v = tras.v = 0;
          frente.alerta = 0.01; tras.alerta = 0.01;
          tremor = 1;
          faiscar(traseiraDaFrente, PISTA_PERTO - 2, 14, CORES.ambar);
        }
      }

      /* os dois descem e comecam a discutir */
      if (roteiro.bateu && !roteiro.desceram && tc > roteiro.tBatida + 1.4) {
        roteiro.desceram = true;
        bonecos.push(novoBoneco(frente.x - frente.larg / 2 - 7, PISTA_PERTO + 5, CORES.azulClaro, false));
        bonecos.push(novoBoneco(tras.x + tras.larg / 2 + 5, PISTA_PERTO + 5, '#E5E7EB', true));
        /* viram um para o outro, bravos */
        bonecos[0].dir = -1; bonecos[1].dir = 1;
        bonecos[0].bravo = true; bonecos[1].bravo = true;
      }

      /* o guincho da JRPV e chamado e chega */
      if (roteiro.desceram && !roteiro.chamou && tc > roteiro.tBatida + 5) {
        roteiro.chamou = true;
        guincho = { x: -50, y: PISTA_PERTO - 1, v: 40, dir: 1, carga: null, levantando: 0 };
      }

      /* encosta atras do carro do associado e para */
      if (guincho && roteiro.chamou && !roteiro.carregou) {
        const alvo = frente.x + frente.larg / 2 + 30;
        if (guincho.x >= alvo) {
          guincho.x = alvo;
          guincho.v = 0;
          roteiro.carregou = true;
          roteiro.tCarga = tc;
        }
      }

      /* levanta o carro do associado para a prancha e parte.
         O guincho pode ja ter saido de cena (o diretor trocou de cena
         no meio do carregamento): sem esta guarda o roteiro continuava
         escrevendo num guincho que nao existe mais e quebrava o laco. */
      if (roteiro.carregou && guincho && frente) {
        const k = limitar((tc - roteiro.tCarga) / 2.4, 0, 1);
        guincho.levantando = k;
        frente.naPrancha = true;
        frente.x = guincho.x - 16 + k * 2;
        frente.y = PISTA_PERTO - k * 9;
        frente.alerta = 0;
        if (k >= 1 && tc > roteiro.tCarga + 3.2) {
          guincho.v = 42;
          guincho.carga = frente.cor;
          frente.naPrancha = false;
          carros = carros.filter(c => c !== frente);
          /* o associado vai junto; o outro fica na rua */
          bonecos = bonecos.filter(b => b.cor !== CORES.azulClaro);
          bonecos.forEach(b => { b.bravo = false; b.dir = 1; });
        }
      }
    }
  }

  /* ---------------- desenho ---------------- */

  function desenharCarroLado(c) {
    const x = c.x, y = c.y, w = c.larg, h = c.alt;
    const esq = x - w / 2, topo = y - h;

    /* sombra no asfalto */
    px(esq + 1, y - 1, w, 2, 'rgba(0,0,0,.35)');
    /* corpo */
    px(esq, topo + 4, w, h - 4, c.cor);
    /* cabine */
    const cw = w * 0.5;
    const cx = c.dir > 0 ? esq + w * 0.18 : esq + w * 0.32;
    px(cx, topo, cw, 5, c.cor);
    /* vidros */
    px(cx + 1, topo + 1, cw - 2, 3, '#9FB4CC');
    /* friso claro */
    px(esq, topo + 4, w, 1, 'rgba(255,255,255,.22)');
    /* rodas */
    px(esq + 3, y - 3, 5, 4, '#15181F');
    px(esq + w - 8, y - 3, 5, 4, '#15181F');

    /* farol na frente, lanterna atras */
    if (c.dir > 0) {
      px(esq + w - 2, topo + 6, 2, 2, '#FFF3C4');
      px(esq, topo + 6, 2, 2, '#FF6B5A');
    } else {
      px(esq, topo + 6, 2, 2, '#FFF3C4');
      px(esq + w - 2, topo + 6, 2, 2, '#FF6B5A');
    }

    /* o associado leva o escudo da JRPV na lateral */
    if (c.associado) {
      px(esq + w / 2 - 2, topo + 6, 4, 4, '#FFFFFF');
      px(esq + w / 2 - 1, topo + 7, 2, 2, CORES.azulNoite);
    }

    /* pisca-alerta */
    if (c.alerta > 0 && Math.floor(c.alerta * 3) % 2 === 0) {
      px(esq - 1, topo + 5, 2, 3, CORES.ambar);
      px(esq + w - 1, topo + 5, 2, 3, CORES.ambar);
    }
  }

  function desenharGuincho(g) {
    const w = 40, h = 15, esq = g.x - w / 2, topo = g.y - h;

    px(esq + 1, g.y - 1, w, 2, 'rgba(0,0,0,.35)');
    /* prancha */
    px(esq, topo + 8, w - 11, h - 8, CORES.azul);
    /* cabine */
    px(esq + w - 13, topo + 2, 13, h - 2, CORES.azul);
    px(esq + w - 11, topo + 4, 9, 4, '#9FB4CC');
    /* o bracinho do guincho, que sobe junto com a carga */
    const bh = 4 + g.levantando * 5;
    px(esq + w - 16, topo + 8 - bh, 3, bh, '#334155');
    /* faixa branca com o escudo */
    px(esq + 3, topo + 10, 10, 4, '#FFFFFF');
    px(esq + 6, topo + 11, 4, 2, CORES.azul);
    /* rodas */
    px(esq + 4, g.y - 3, 5, 4, '#15181F');
    px(esq + 14, g.y - 3, 5, 4, '#15181F');
    px(esq + w - 9, g.y - 3, 5, 4, '#15181F');
    /* giroflex */
    if (Math.floor(relogio * 5) % 2 === 0) px(esq + w - 8, topo, 4, 2, CORES.ambar);

    /* carga ja embarcada */
    if (g.carga) {
      px(esq + 4, topo + 1, 20, 7, g.carga);
      px(esq + 7, topo - 2, 11, 3, g.carga);
      px(esq + 8, topo - 1, 9, 2, '#9FB4CC');
      px(esq + 6, topo + 7, 4, 3, '#15181F');
      px(esq + 17, topo + 7, 4, 3, '#15181F');
    }
  }

  function desenharBoneco(b) {
    const bal = Math.sin(b.fase) * (b.bravo ? 1.6 : 0.5);
    const x = b.x, y = b.y;
    /* pernas */
    px(x, y - 4, 1, 4, '#1F2937');
    px(x + 3, y - 4, 1, 4, '#1F2937');
    /* corpo */
    px(x, y - 9, 4, 5, b.cor);
    /* braco que gesticula quando esta bravo */
    px(x + (b.dir > 0 ? 4 : -1), y - 9 + Math.round(bal), 1, 3, b.cor);
    /* cabeca */
    px(x + 1, y - 12, 3, 3, '#D8C0A6');
  }

  function desenhar() {
    const tx = tremor > 0 ? Math.round(aleatorio(-2, 2) * tremor) : 0;
    const ty = tremor > 0 ? Math.round(aleatorio(-1, 1) * tremor) : 0;
    ctx.save();
    ctx.translate(tx, ty);

    /* ceu de dia, em tres faixas do azul da marca clareando ate o
       horizonte — o mesmo degrade que o cabecalho do site faz */
    px(-4, -4, L + 8, 30, '#2E7BE0');
    px(-4, 26, L + 8, 22, '#4D94FF');
    px(-4, 48, L + 8, HORIZONTE - 48 + 4, '#8FC0FF');

    for (const n of nuvens) {
      const w = Math.round(14 * n.e), h = Math.round(4 * n.e);
      px(n.x, n.y + h, w, h, '#FFFFFF');
      px(n.x + w * 0.22, n.y, w * 0.5, h, '#FFFFFF');
      px(n.x + w * 0.1, n.y + h * 2, w * 0.8, 1, 'rgba(255,255,255,.55)');
    }

    /* predios do fundo, com telhado de telha como as casas da rua */
    for (const p of predios) {
      px(p.x, p.y, p.larg, p.alt, p.cor);
      px(p.x, p.y - 3, p.larg, 3, p.telhado);
      px(p.x - 1, p.y, p.larg + 2, 1, p.telhado);
      const cols = Math.max(1, Math.floor((p.larg - 4) / 6));
      const rows = Math.max(1, Math.floor((p.alt - 6) / 7));
      let k = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          /* de dia a janela e vidro escuro; so uma ou outra acesa */
          px(p.x + 3 + c * 6, p.y + 4 + r * 7, 3, 3,
            p.janelas[k++ % p.janelas.length] ? '#FFE8A3' : '#5C6B82');
        }
      }
      px(p.x, p.y, 1, p.alt, 'rgba(255,255,255,.35)');
      px(p.x + p.larg - 1, p.y, 1, p.alt, 'rgba(0,20,51,.18)');
    }

    desenharSede();

    /* calcada e meio-fio, no cinza claro de dia. A sombra rente as
       fachadas e o que separa predio de chao: sem ela, o quadro
       inteiro virava uma mancha clara so. */
    px(-4, CALCADA, L + 8, RUA_TOPO - CALCADA, '#9AA4B5');
    px(-4, CALCADA, L + 8, 2, 'rgba(0,20,51,.22)');
    px(-4, RUA_TOPO - 2, L + 8, 2, '#C3CAD6');

    /* asfalto */
    px(-4, RUA_TOPO, L + 8, RUA_BASE - RUA_TOPO, '#454F5F');
    px(-4, RUA_TOPO, L + 8, 1, '#5A6476');
    /* faixa central tracejada */
    for (let x = -10; x < L + 10; x += 16) px(x, 112, 9, 1, '#E8ECF2');
    /* faixa continua da beira */
    px(-4, RUA_BASE - 4, L + 8, 1, 'rgba(255,255,255,.35)');
    /* canteiro da frente */
    px(-4, RUA_BASE, L + 8, A - RUA_BASE + 4, '#2F6B45');
    px(-4, RUA_BASE, L + 8, 1, '#3E8B59');

    /* postes, atras dos carros — de dia a lampada esta apagada */
    for (const p of postes) {
      px(p.x, CALCADA - 26, 2, 26, '#7B8798');
      px(p.x - 2, CALCADA - 28, 6, 2, '#8D99AA');
      px(p.x - 1, CALCADA - 27, 4, 1, '#C8D2E0');
    }

    /* carros do fundo primeiro, depois os da frente */
    for (const c of carros) if (c.dir < 0 && !c.naPrancha) desenharCarroLado(c);
    if (guincho) desenharGuincho(guincho);
    for (const c of carros) if (c.dir > 0 || c.naPrancha) desenharCarroLado(c);
    for (const b of bonecos) desenharBoneco(b);

    for (const f of faiscas) px(f.x, f.y, 1, 1, f.cor);

    ctx.restore();
  }

  function desenharSede() {
    const x = SEDE_X, w = SEDE_W, topo = SEDE_TOPO, alt = CALCADA - SEDE_TOPO;

    /* corpo cinza do predio, como a fachada de verdade (de dia ela e
       clara: a foto da sede mostra concreto cinza, nao preto) */
    px(x, topo, w, alt, '#6E7A8E');
    px(x, topo, w, 2, '#8794A8');
    px(x, topo, 1, alt, '#8794A8');
    /* as duas colunas azuis da lateral direita */
    px(x + w - 9, topo - 4, 6, alt + 4, CORES.azul);
    px(x + w - 7, topo - 2, 2, alt, CORES.azulClaro);
    /* marquise azul em cima */
    px(x + 10, topo - 5, w - 24, 5, CORES.azul);

    /* o letreiro: escudo + duas barras, aceso */
    const ly = topo + 8;
    px(x + 7, ly, 9, 9, CORES.azul);
    px(x + 9, ly + 2, 5, 5, '#FFFFFF');
    px(x + 11, ly + 2, 1, 5, CORES.azul);
    px(x + 20, ly + 2, 20, 3, '#DCE7FF');
    px(x + 20, ly + 6, 14, 3, '#DCE7FF');

    /* a vitrine de vidro escuro, com o brilho correndo devagar */
    const vy = topo + 26, vh = alt - 30;
    px(x + 5, vy, w - 18, vh, '#1B2634');
    for (let i = 0; i < 3; i++) px(x + 5 + 1 + i * ((w - 18) / 3), vy, 1, vh, '#2A3647');
    const brilho = (relogio * 9) % (w + 40) - 20;
    for (let i = 0; i < 6; i++) {
      const bx = x + 5 + brilho + i;
      if (bx > x + 5 && bx < x + w - 13) px(bx, vy, 1, vh, 'rgba(255,255,255,.05)');
    }
    /* porta */
    px(x + w / 2 - 6, vy + vh - 12, 12, 12, '#121A26');
    px(x + w / 2 - 1, vy + vh - 8, 2, 1, '#9FB4CC');
  }

  return { passo, desenhar, abrirCena };
}
