/* ==========================================================================
   A cidade da JRPV — a animação do hero, refeita viva.
   Desenhada quadro a quadro num canvas de baixa resolução e ampliada com
   pixels duros: mantém o visual em pixel art do vídeo antigo, mas fica
   nítida em qualquer tela, nunca repete e pesa alguns kilobytes.
   ========================================================================== */

export function montarCidade(canvas, opcoes = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const LARG = 480;            // resolução interna — o "tamanho do pixel"
  let ALT = 270;
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  canvas.width = LARG;
  ctx.imageSmoothingEnabled = false;

  /* ----------------------------------------------------------- paleta */
  const C = {
    ceu1:      '#0a1733',
    ceu2:      '#13305e',
    ceu3:      '#1d4a8f',
    nuvem:     '#2b5ea8',
    nuvemAlta: '#376fbd',
    longe:     '#122744',
    longe2:    '#16304f',
    meio:      '#0d1d36',
    meioTopo:  '#15294a',
    janela:    '#6fb4ff',
    janelaQ:   '#ffcd57',
    perto:     '#070e1c',
    rua:       '#0b1424',
    faixa:     '#1b3254',
    asfalto:   '#09111f',
    poste:     '#0a1526',
    luzPoste:  '#ffd98a',
    jrpv:      '#0052CC',
    jrpvClaro: '#2d7dff',
    vidro:     '#1b3a6b'
  };

  /* --------------------------------------------------------- aleatório */
  // gerador com semente: a cidade é sempre a mesma entre recarregamentos
  let semente = 20190411;
  const rnd = () => {
    semente = (semente * 1664525 + 1013904223) % 4294967296;
    return semente / 4294967296;
  };
  const ri = (a, b) => Math.floor(a + rnd() * (b - a + 1));

  /* ------------------------------------------------------ as camadas */

  function fazerPredios(qtde, baseY, altMin, altMax, largMin, largMax, cor, corTopo, comJanelas, passo) {
    const lista = [];
    let x = -40;
    for (let i = 0; i < qtde; i++) {
      const l = ri(largMin, largMax);
      const h = ri(altMin, altMax);
      const p = {
        x, l, h, baseY, cor, corTopo, passo,
        antena: comJanelas && rnd() > 0.78,
        janelas: []
      };
      if (comJanelas) {
        const cols = Math.floor((l - 6) / 7);
        const rows = Math.floor((h - 8) / 9);
        for (let cx = 0; cx < cols; cx++) {
          for (let cy = 0; cy < rows; cy++) {
            if (rnd() > 0.34) {
              p.janelas.push({
                x: 4 + cx * 7, y: 6 + cy * 9,
                on: rnd() > 0.45,
                quente: rnd() > 0.72,
                fase: rnd() * 1000,
                vel: 0.0004 + rnd() * 0.0016
              });
            }
          }
        }
      }
      lista.push(p);
      x += l + ri(3, 11);
    }
    return lista;
  }

  let longe, meio, nuvens, postes, carros, predioJrpv;

  function construir() {
    semente = 20190411;
    const horizonte = ALT - 74;

    longe = fazerPredios(34, horizonte + 12, 28, 78, 16, 34, C.longe, C.longe2, true, 0.18);
    meio  = fazerPredios(22, horizonte + 24, 42, 104, 26, 52, C.meio, C.meioTopo, true, 0.42);

    // o prédio da JRPV fica no meio do quadro, mais alto que os vizinhos
    predioJrpv = {
      x: 196, l: 62, h: 118, baseY: horizonte + 24, passo: 0.42,
      janelas: []
    };
    for (let cx = 0; cx < 7; cx++) {
      for (let cy = 0; cy < 11; cy++) {
        predioJrpv.janelas.push({
          x: 5 + cx * 8, y: 22 + cy * 8,
          on: rnd() > 0.3, quente: rnd() > 0.6,
          fase: rnd() * 1000, vel: 0.0005 + rnd() * 0.0015
        });
      }
    }

    nuvens = [];
    for (let i = 0; i < 9; i++) {
      nuvens.push({
        x: rnd() * (LARG + 160) - 80,
        y: 16 + rnd() * 70,
        l: ri(34, 90),
        h: ri(5, 11),
        vel: 0.045 + rnd() * 0.075,
        alta: rnd() > 0.5
      });
    }

    postes = [];
    for (let i = 0; i < 7; i++) postes.push({ x: 22 + i * 72, h: ri(30, 38) });

    carros = [];
    const cores = ['#d8dde6', '#7f8da3', '#b23a3a', '#2f6fd0', '#e2b43c', '#3e4a5e', '#cfd6e2', '#2f8f6a'];
    for (let i = 0; i < 7; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      carros.push({
        x: rnd() * LARG,
        faixa: dir === 1 ? 0 : 1,
        dir,
        vel: (0.42 + rnd() * 0.55) * dir,
        l: ri(20, 30),
        h: ri(8, 11),
        cor: cores[ri(0, cores.length - 1)],
        tipo: rnd() > 0.82 ? 'van' : 'carro'
      });
    }
  }

  /* ----------------------------------------------------------- desenho */

  const px = (x, y, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); };

  function desenharCeu() {
    const g = ctx.createLinearGradient(0, 0, 0, ALT);
    g.addColorStop(0, C.ceu1);
    g.addColorStop(0.45, C.ceu2);
    g.addColorStop(1, C.ceu3);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LARG, ALT);

    // brilho do horizonte
    const h = ctx.createRadialGradient(LARG * 0.5, ALT - 60, 10, LARG * 0.5, ALT - 60, 240);
    h.addColorStop(0, 'rgba(45,125,255,.30)');
    h.addColorStop(1, 'rgba(45,125,255,0)');
    ctx.fillStyle = h;
    ctx.fillRect(0, 0, LARG, ALT);
  }

  function desenharNuvens(t, px0) {
    for (const n of nuvens) {
      n.x += n.vel * (reduzido ? 0 : 1);
      if (n.x > LARG + 90) n.x = -100;
      const x = n.x + px0 * (n.alta ? 0.06 : 0.1);
      const cor = n.alta ? C.nuvemAlta : C.nuvem;
      px(x, n.y, n.l, n.h, cor);
      px(x + 8, n.y - 4, n.l * 0.5, 4, cor);
      px(x + n.l * 0.3, n.y - 7, n.l * 0.25, 3, cor);
    }
  }

  function desenharPredio(p, px0, t) {
    const x = p.x + px0 * p.passo;
    const y = p.baseY - p.h;
    px(x, y, p.l, p.h, p.cor);
    px(x, y, p.l, 2, p.corTopo);
    if (p.antena) {
      px(x + p.l / 2, y - 7, 1, 7, p.corTopo);
      const pisca = Math.sin(t * 0.004 + p.x) > 0.6;
      px(x + p.l / 2 - 1, y - 9, 2, 2, pisca ? '#ff5a3c' : '#3a1a14');
    }
    for (const j of p.janelas) {
      const brilho = Math.sin(t * j.vel + j.fase);
      const aceso = j.on ? brilho > -0.85 : brilho > 0.93;
      if (!aceso) continue;
      px(x + j.x, y + j.y, 3, 4, j.quente ? C.janelaQ : C.janela);
    }
  }

  function desenharJrpv(px0, t) {
    const p = predioJrpv;
    const x = p.x + px0 * p.passo;
    const y = p.baseY - p.h;

    px(x, y, p.l, p.h, '#0a1b33');
    px(x, y, p.l, 3, C.jrpv);
    // faixa de vidro azul no topo
    px(x + 3, y + 6, p.l - 6, 11, C.vidro);

    for (const j of p.janelas) {
      const brilho = Math.sin(t * j.vel + j.fase);
      const aceso = j.on ? brilho > -0.8 : brilho > 0.9;
      if (!aceso) continue;
      px(x + j.x, y + j.y, 4, 4, j.quente ? C.janelaQ : C.jrpvClaro);
    }

    // o letreiro aceso da sede
    const pulsa = 0.72 + Math.sin(t * 0.0022) * 0.28;
    ctx.globalAlpha = pulsa;
    px(x + 8, y + 7, p.l - 16, 9, C.jrpvClaro);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#eaf3ff';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('JRPV', x + p.l / 2, y + 14);
    ctx.textAlign = 'left';
  }

  function desenharRua(px0, t) {
    const yRua = ALT - 50;
    px(0, yRua, LARG, 50, C.asfalto);
    px(0, yRua, LARG, 2, '#16263f');

    // faixa central tracejada, rolando
    const desl = reduzido ? 0 : (t * 0.05) % 16;
    for (let x = -16 - desl; x < LARG + 16; x += 16) {
      px(x, yRua + 24, 9, 2, C.faixa);
    }

    // calçada da frente
    px(0, ALT - 10, LARG, 10, C.perto);
    px(0, ALT - 10, LARG, 1, '#152742');
  }

  function desenharPostes(px0, t) {
    const yRua = ALT - 50;
    for (const p of postes) {
      const x = p.x + px0 * 0.6;
      px(x, yRua - p.h, 2, p.h, C.poste);
      px(x - 5, yRua - p.h, 10, 2, C.poste);
      // halo da luz
      ctx.globalAlpha = 0.07 + Math.sin(t * 0.001 + p.x) * 0.015;
      ctx.fillStyle = C.luzPoste;
      ctx.beginPath();
      ctx.arc(x, yRua - p.h + 3, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      px(x - 2, yRua - p.h + 2, 5, 2, C.luzPoste);
    }
  }

  function desenharCarro(c, px0) {
    const yRua = ALT - 50;
    const y = yRua + (c.faixa === 0 ? 10 : 30);
    const x = c.x + px0 * 0.85;

    // sombra
    ctx.globalAlpha = 0.35;
    px(x, y + c.h, c.l, 2, '#000');
    ctx.globalAlpha = 1;

    // corpo
    px(x, y + 3, c.l, c.h - 3, c.cor);
    const tetoL = c.tipo === 'van' ? c.l - 6 : c.l - 12;
    px(x + (c.dir > 0 ? 4 : 8), y, tetoL, 4, c.cor);
    // vidro
    px(x + (c.dir > 0 ? 6 : 10), y + 1, tetoL - 4, 3, '#2a4f87');
    // rodas
    px(x + 3, y + c.h - 1, 4, 2, '#0a0f18');
    px(x + c.l - 7, y + c.h - 1, 4, 2, '#0a0f18');
    // faróis e lanternas
    if (c.dir > 0) {
      px(x + c.l - 1, y + 5, 1, 2, '#fff6cf');
      px(x, y + 5, 1, 2, '#ff4a3a');
    } else {
      px(x, y + 5, 1, 2, '#fff6cf');
      px(x + c.l - 1, y + 5, 1, 2, '#ff4a3a');
    }
  }

  function moverCarros() {
    if (reduzido) return;
    for (const c of carros) {
      c.x += c.vel;
      if (c.vel > 0 && c.x > LARG + 40) c.x = -c.l - 40 - Math.random() * 120;
      if (c.vel < 0 && c.x < -c.l - 40) c.x = LARG + 40 + Math.random() * 120;
    }
  }

  /* ------------------------------------------------------------ laço */

  let alvoX = 0, suaveX = 0, rodando = true, raf = 0;

  function quadro(t) {
    if (!rodando) return;
    suaveX += (alvoX - suaveX) * 0.045;

    desenharCeu();
    desenharNuvens(t, suaveX);
    for (const p of longe) desenharPredio(p, suaveX, t);
    for (const p of meio) desenharPredio(p, suaveX, t);
    desenharJrpv(suaveX, t);
    desenharRua(suaveX, t);
    desenharPostes(suaveX, t);
    moverCarros();
    for (const c of carros) desenharCarro(c, suaveX);

    raf = requestAnimationFrame(quadro);
  }

  /* -------------------------------------------------------- tamanho */

  function medir() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    // No celular o heroi fica muito mais alto que largo (375 x 1088). Seguindo
    // a proporcao da caixa, o desenho vira um ceu gigante com a cidade espremida
    // numa tira de 90px no rodape — some atras do veu. Travando a altura num
    // limite, o object-fit: cover do CSS amplia e recorta as laterais: a cidade
    // aparece grande e sem esticar.
    const proporcional = Math.round(LARG * (r.height / r.width));
    ALT = Math.min(Math.max(190, proporcional), Math.round(LARG * 1.25));
    canvas.height = ALT;
    ctx.imageSmoothingEnabled = false;
    construir();
  }

  const aoRedimensionar = () => medir();
  window.addEventListener('resize', aoRedimensionar, { passive: true });

  /* ------------------------------------------- paralaxe com o mouse */

  if (!reduzido && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('mousemove', (e) => {
      alvoX = ((e.clientX / window.innerWidth) - 0.5) * -26;
    }, { passive: true });
  }

  /* --------------------------------- economia: para fora da tela */

  const observador = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !rodando) { rodando = true; raf = requestAnimationFrame(quadro); }
    else if (!e.isIntersecting && rodando) { rodando = false; cancelAnimationFrame(raf); }
  }, { threshold: 0 });
  observador.observe(canvas);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { rodando = false; cancelAnimationFrame(raf); }
    else if (!rodando) { rodando = true; raf = requestAnimationFrame(quadro); }
  });

  medir();
  raf = requestAnimationFrame(quadro);

  return {
    destruir() {
      rodando = false;
      cancelAnimationFrame(raf);
      observador.disconnect();
      window.removeEventListener('resize', aoRedimensionar);
    }
  };
}
