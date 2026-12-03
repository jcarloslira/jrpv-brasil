/* ==========================================================================
   JRPV BRASIL — movimento do site
   GSAP + ScrollTrigger. Tudo degrada: sem JS a página continua legível.
   ========================================================================== */

const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const temGsap = () => typeof window.gsap !== 'undefined';

/* ------------------------------------------------------------------ nav */

function montarNav() {
  const topo = document.querySelector('.topo');
  const hamb = document.querySelector('.hamb');
  const gaveta = document.querySelector('.gaveta');
  if (!topo) return;

  let ultimo = -1;
  const aoRolar = () => {
    const y = window.scrollY;
    const colado = y > 40;
    if (colado !== (ultimo === 1)) {
      topo.classList.toggle('colado', colado);
      ultimo = colado ? 1 : 0;
    }
  };
  aoRolar();
  window.addEventListener('scroll', aoRolar, { passive: true });

  if (hamb && gaveta) {
    const alternar = (abrir) => {
      hamb.setAttribute('aria-expanded', String(abrir));
      gaveta.classList.toggle('aberta', abrir);
      document.body.style.overflow = abrir ? 'hidden' : '';
      if (abrir) {
        gaveta.querySelectorAll('a').forEach((a, i) => {
          a.style.animationDelay = (0.06 + i * 0.045) + 's';
        });
        gaveta.querySelector('a')?.focus();
      }
    };
    hamb.addEventListener('click', () => alternar(hamb.getAttribute('aria-expanded') !== 'true'));
    gaveta.addEventListener('click', (e) => { if (e.target.tagName === 'A') alternar(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && gaveta.classList.contains('aberta')) { alternar(false); hamb.focus(); }
    });
  }
}

/* ------------------------------------------------- entrada do cabeçalho */

function entradaDoHero() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  hero.classList.add('pronto');

  if (reduzido || !temGsap()) {
    hero.querySelectorAll('.linha > span, [data-hero-entra]').forEach(el => {
      el.style.transform = 'none'; el.style.opacity = '1';
    });
    return;
  }

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

  tl.to('.hero .linha > span', { y: '0%', duration: 1.25, stagger: 0.085 }, 0.15)
    .from('.hero .selo', { y: 14, opacity: 0, duration: .9 }, 0.1)
    .from('.hero__lede', { y: 18, opacity: 0, duration: 1 }, 0.72)
    .from('.hero__acoes > *', { y: 18, opacity: 0, duration: .9, stagger: .08 }, 0.86)
    .from('.painel', { y: 34, opacity: 0, duration: 1.3 }, 0.55)
    .from('.painel__item', { y: 18, opacity: 0, duration: .8, stagger: .07 }, 0.95)
    .from('.rolar', { opacity: 0, duration: .8 }, 1.5);
}

/* -------------------------------------------------- revelação por rolagem */

function revelacoes() {
  const alvos = document.querySelectorAll('[data-entra]');
  if (!alvos.length) return;

  if (reduzido || !temGsap()) {
    alvos.forEach(el => { el.style.opacity = '1'; el.style.transform = 'none'; });
    return;
  }

  alvos.forEach((el) => {
    const porFilho = el.hasAttribute('data-entra-filhos');
    const filhos = porFilho ? Array.from(el.children) : [el];
    if (!filhos.length) return;

    // O CSS deixa todo [data-entra] em opacity 0. Quando quem anima sao os
    // filhos, o pai nunca recebe tween nenhum e a secao inteira ficaria
    // invisivel para sempre — foi o que apagou a linha do tempo e os numeros.
    if (porFilho) gsap.set(el, { opacity: 1, y: 0 });

    gsap.set(filhos, { opacity: 0, y: 26 });

    gsap.to(filhos, {
      opacity: 1, y: 0,
      duration: 1.05,
      ease: 'expo.out',
      stagger: filhos.length > 1 ? 0.075 : 0,
      scrollTrigger: { trigger: el, start: 'top 86%', once: true }
    });
  });
}

/* --------------------------------------------------------- contadores */

function contadores() {
  const nums = document.querySelectorAll('[data-conta]');
  if (!nums.length) return;

  const formatar = (v, el) => {
    const casas = +(el.dataset.casas || 0);
    const sep = el.dataset.sep !== 'nao';
    let s = v.toFixed(casas);
    if (sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (el.dataset.antes || '') + s + (el.dataset.depois || '');
  };

  nums.forEach((el) => {
    const alvo = parseFloat(el.dataset.conta);
    if (reduzido || !temGsap()) { el.textContent = formatar(alvo, el); return; }

    const obj = { v: 0 };
    el.textContent = formatar(0, el);
    gsap.to(obj, {
      v: alvo,
      duration: 2.1,
      ease: 'power2.out',
      onUpdate: () => { el.textContent = formatar(obj.v, el); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });
}

/* ================================================== O IMPREVISTO
   A sequência de quadros que desfaz a batida conforme a página rola.
   ============================================================== */

function imprevisto() {
  const secao = document.querySelector('.imprevisto');
  if (!secao) return;

  const tela = secao.querySelector('.imprevisto__quadro');
  const barra = secao.querySelector('.imprevisto__barra i');
  const dica = secao.querySelector('.imprevisto__dica');
  const passos = Array.from(secao.querySelectorAll('.imprevisto__passo'));
  if (!tela) return;

  const movel = window.matchMedia('(max-width: 760px)').matches;
  const pasta = movel ? tela.dataset.pastaM : tela.dataset.pastaD;
  const total = +(movel ? tela.dataset.totalM : tela.dataset.totalD);
  if (!pasta || !total) return;

  const ctx = tela.getContext('2d', { alpha: false });
  const quadros = new Array(total);
  let carregados = 0, larguraImg = 0, alturaImg = 0, atual = -1;

  // a pasta tem cache eterno no servidor; a versao troca a URL quando a animacao muda
  const versao = tela.dataset.versao ? '?v=' + tela.dataset.versao : '';
  const caminho = (i) => `${pasta}/${String(i + 1).padStart(3, '0')}.webp${versao}`;

  function ajustarTela() {
    const r = tela.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    tela.width = Math.round(r.width * dpr);
    tela.height = Math.round(r.height * dpr);
    desenhar(Math.max(atual, 0), true);
  }

  function desenhar(i, forcar) {
    if (i === atual && !forcar) return;
    const img = quadros[i];
    if (!img || !img.complete || !img.naturalWidth) return;
    atual = i;

    if (!larguraImg) { larguraImg = img.naturalWidth; alturaImg = img.naturalHeight; }

    // cobre a tela mantendo a proporção (igual a object-fit: cover)
    const cw = tela.width, ch = tela.height;
    const escala = Math.max(cw / larguraImg, ch / alturaImg);
    const w = larguraImg * escala, h = alturaImg * escala;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  // carrega o primeiro quadro na hora e o resto em fila, sem travar a página
  function carregar(indice, aoTerminar) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      quadros[indice] = img;
      carregados++;
      if (indice === 0) { ajustarTela(); desenhar(0, true); }
      aoTerminar && aoTerminar();
    };
    img.onerror = () => { carregados++; aoTerminar && aoTerminar(); };
    img.src = caminho(indice);
    quadros[indice] = img;
  }

  let iniciouFila = false;
  function filaDeCarga() {
    if (iniciouFila) return;
    iniciouFila = true;
    carregar(0, () => {
      let i = 1;
      const proximo = () => {
        if (i >= total) return;
        const k = i++;
        carregar(k, () => {
          // três por vez: rápido sem sufocar a conexão
          if (i < total) requestAnimationFrame(proximo);
        });
      };
      for (let n = 0; n < 3; n++) proximo();
    });
  }

  // só começa a baixar quando a seção se aproxima
  const vigia = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { filaDeCarga(); vigia.disconnect(); }
  }, { rootMargin: '140% 0px' });
  vigia.observe(secao);

  window.addEventListener('resize', ajustarTela, { passive: true });

  /* ---- o texto que acompanha cada trecho ---- */
  // so um passo pode estar legivel por vez. Com rolagem normal o anterior
  // sai e o novo entra; num pulo (teclado, ancora, flick) os do meio somem
  // na hora, senao tres titulos gigantes se empilham na tela.
  let passoAtual = 0;
  function mostrarPasso(p) {
    const n = passos.length;
    if (!n) return;
    const idx = Math.min(n - 1, Math.floor(p * n * 0.999));
    if (idx === passoAtual && passos[idx].hasAttribute('data-ativo')) return;

    const anterior = passoAtual;
    const pulo = Math.abs(idx - anterior) > 1;
    passoAtual = idx;

    passos.forEach((el, i) => {
      const ativo = i === idx;
      if (ativo) el.setAttribute('data-ativo', '');
      else el.removeAttribute('data-ativo');

      if (!temGsap() || reduzido) { el.style.opacity = ativo ? '1' : '0'; return; }

      gsap.killTweensOf(el);
      const desloca = i < idx ? -26 : 26;

      if (ativo) {
        gsap.to(el, { opacity: 1, y: 0, duration: .5, delay: pulo ? 0 : .14, ease: 'power2.out' });
      } else if (i === anterior && !pulo) {
        gsap.to(el, { opacity: 0, y: desloca, duration: .22, ease: 'power2.in' });
      } else {
        gsap.set(el, { opacity: 0, y: desloca });
      }
    });
  }

  if (temGsap() && !reduzido) {
    gsap.set(passos, { opacity: 0, y: 26 });
    gsap.set(passos[0], { opacity: 1, y: 0 });
    passos[0]?.setAttribute('data-ativo', '');

    ScrollTrigger.create({
      trigger: secao,
      start: 'top top',
      end: '+=320%',
      pin: secao.querySelector('.imprevisto__palco'),
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;
        const i = Math.min(total - 1, Math.round(p * (total - 1)));
        desenhar(i);
        if (barra) barra.style.width = (p * 100).toFixed(1) + '%';
        if (dica) dica.style.opacity = p > 0.04 ? '0' : '1';
        mostrarPasso(p);

        // a cor volta ao mundo conforme o acidente se desfaz
        const sat = 0.45 + p * 0.55;
        const cont = 1.12 - p * 0.12;
        tela.style.filter = `saturate(${sat}) contrast(${cont})`;
      }
    });
  } else {
    // sem GSAP ou com movimento reduzido: mostra o quadro final (tudo resolvido)
    secao.querySelector('.imprevisto__palco')?.style.setProperty('height', 'auto');
    filaDeCarga();
    passos.forEach((el, i) => { el.style.position = 'static'; el.style.transform = 'none'; el.style.opacity = i === passos.length - 1 ? '1' : '0'; });
    setTimeout(() => desenhar(total - 1, true), 1200);
  }
}

/* ------------------------------------------- o boleto que segue o mouse */

function boletoVivo() {
  const carta = document.querySelector('.boleto-carta');
  if (!carta || reduzido) return;
  const palco = carta.closest('.boleto-palco') || carta.parentElement;
  const brilho = carta.querySelector('.boleto-brilho');
  if (!window.matchMedia('(pointer: fine)').matches) return;

  let rx = 0, ry = 0, arx = 0, ary = 0, dentro = false, raf = 0;

  const laco = () => {
    arx += (rx - arx) * 0.09;
    ary += (ry - ary) * 0.09;
    carta.style.transform = `rotateX(${ary.toFixed(2)}deg) rotateY(${arx.toFixed(2)}deg) translateZ(0)`;
    if (Math.abs(rx - arx) > 0.01 || Math.abs(ry - ary) > 0.01 || dentro) raf = requestAnimationFrame(laco);
    else raf = 0;
  };

  palco.addEventListener('mousemove', (e) => {
    const r = carta.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    rx = (px - 0.5) * 17;
    ry = (0.5 - py) * 13;
    dentro = true;
    if (brilho) { brilho.style.setProperty('--mx', (px * 100) + '%'); brilho.style.setProperty('--my', (py * 100) + '%'); }
    if (!raf) raf = requestAnimationFrame(laco);
  }, { passive: true });

  palco.addEventListener('mouseleave', () => {
    rx = 0; ry = 0; dentro = false;
    if (!raf) raf = requestAnimationFrame(laco);
  });
}

/* ---------------------------------------------- o mapa que vai acendendo */

function mapaVivo() {
  const svg = document.querySelector('[data-mapa]');
  if (!svg) return;
  const pontos = svg.querySelectorAll('.mapa-ponto');
  if (!pontos.length) return;

  // cada ponto tem o próprio peso: os perto da matriz acendem mais forte
  const alvo = (p) => parseFloat(getComputedStyle(p).getPropertyValue('--o')) || 0.7;

  if (reduzido || !temGsap()) { pontos.forEach(p => p.style.opacity = alvo(p)); return; }

  gsap.to(pontos, {
    opacity: (i, p) => alvo(p),
    scale: 1,
    duration: 0.55,
    ease: 'back.out(2.2)',
    stagger: { each: 0.009, from: 'random' },
    scrollTrigger: { trigger: svg, start: 'top 78%', once: true }
  });
  gsap.set(pontos, { scale: 0, transformOrigin: 'center' });
}

/* -------------------------------------------------- paralaxe das fotos */

function paralaxe() {
  if (reduzido || !temGsap()) return;
  document.querySelectorAll('[data-paralaxe]').forEach((el) => {
    const forca = parseFloat(el.dataset.paralaxe) || 12;
    gsap.fromTo(el,
      { yPercent: -forca / 2 },
      {
        yPercent: forca / 2, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );
  });
}

/* ------------------------------------------------------------- arranque */

function iniciar() {
  if (!temGsap()) document.documentElement.classList.add('sem-motion');
  else gsap.registerPlugin(ScrollTrigger);

  montarNav();
  entradaDoHero();
  revelacoes();
  contadores();
  imprevisto();
  boletoVivo();
  mapaVivo();
  paralaxe();

  // a cidade do hero
  const tela = document.querySelector('.hero__cidade');
  if (tela) {
    import('./cidade.js')
      .then(m => m.montarCidade(tela))
      .catch(() => { tela.style.display = 'none'; });
  }

  if (temGsap()) ScrollTrigger.refresh();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();

window.addEventListener('load', () => { if (temGsap()) ScrollTrigger.refresh(); });
