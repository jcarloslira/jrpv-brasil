/* ==========================================================================
   JRPV BRASIL — movimento do site
   GSAP + ScrollTrigger. Tudo degrada: sem JS a página continua legível.
   ========================================================================== */

const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const temGsap = () => typeof window.gsap !== 'undefined';

/* Nada na página nasce escondido pelo CSS sozinho: só escondemos quando dá
   para animar de verdade. Se o GSAP não carregou, se a pessoa pediu menos
   movimento ou se a aba está em segundo plano (aí o navegador congela o
   relógio da animação e o texto ficaria parado no meio do caminho), o site
   aparece inteiro de uma vez. Foi esse congelamento que deixou o topo em
   branco e empilhou um texto em cima do outro. */
const podeAnimar = () =>
  temGsap() && !reduzido && document.visibilityState === 'visible';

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

  if (!podeAnimar()) {
    document.documentElement.classList.remove('anima');
    hero.querySelectorAll('.linha > span, [data-hero-entra]').forEach(el => {
      el.style.transform = 'none'; el.style.opacity = '1';
    });
    return;
  }

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

  /* vigia: o topo é a primeira coisa que a pessoa vê, então ele não pode
     depender de a animação terminar. Se em 2,5 s ela não acabou, o vigia
     joga a linha do tempo para o fim e o topo aparece pronto. */
  const vigia = setTimeout(() => { tl.progress(1); }, 2500);
  tl.eventCallback('onComplete', () => {
    clearTimeout(vigia);
    document.documentElement.classList.remove('anima');
  });

  tl.to('.hero .linha > span', { y: '0%', duration: 1.25, stagger: 0.085 }, 0.15)
    .from('.hero .selo', { y: 14, opacity: 0, duration: .9 }, 0.1)
    .from('.hero__lede', { y: 18, opacity: 0, duration: 1 }, 0.72)
    .from('.hero__acoes > *', { y: 18, opacity: 0, duration: .9, stagger: .08 }, 0.86)
    /* clearProps é obrigatório aqui. Sem ele o GSAP deixa um transform fixo
       no quadro, que (a) às vezes trava no deslocamento da entrada e (b)
       sobrescreve para sempre o transform do CSS — matando o parallax do
       mouse, que mexe nas variáveis --mx e --my. */
    .from('.hero__quadro', { x: 48, opacity: 0, duration: 1.4, clearProps: 'transform,opacity' }, 0.42)
    .from('.hero__onda', { yPercent: 60, opacity: 0, duration: 1.1 }, 0.9);
}

/* O quadro da cidade acompanha o mouse de longe — poucos pixels, so para a
   faixa azul nao parecer uma imagem colada. No celular nao existe mouse,
   entao nada disso roda. */
function quadroVivo() {
  const quadro = document.querySelector('[data-quadro]');
  if (!quadro || reduzido) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const hero = quadro.closest('.hero');
  if (!hero) return;

  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    quadro.style.setProperty('--mx', (x * 16).toFixed(1) + 'px');
    quadro.style.setProperty('--my', (y * 12).toFixed(1) + 'px');
  });

  hero.addEventListener('pointerleave', () => {
    quadro.style.setProperty('--mx', '0px');
    quadro.style.setProperty('--my', '0px');
  });
}

/* -------------------------------------------------- revelação por rolagem */

function revelacoes() {
  const alvos = document.querySelectorAll('[data-entra]');
  if (!alvos.length) return;

  if (!podeAnimar()) {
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
    if (!podeAnimar()) { el.textContent = formatar(alvo, el); return; }

    /* O número só é zerado na hora em que a contagem começa. Antes disso
       vale o que está escrito no HTML — assim ninguém pega a faixa parada
       em "0+ / 0 / R$ 0M+" enquanto espera a rolagem chegar nela. */
    const obj = { v: 0 };
    gsap.to(obj, {
      v: alvo,
      duration: 2.1,
      ease: 'power2.out',
      onUpdate: () => { el.textContent = formatar(obj.v, el); },
      scrollTrigger: {
        trigger: el,
        start: 'top 92%',
        once: true,
        onEnter: () => { el.textContent = formatar(0, el); }
      }
    });
  });
}

/* ================================================== O IMPREVISTO
   A sequência de quadros que desfaz a batida conforme a página rola.
   ============================================================== */
/* A secao do imprevisto saiu: era colisao em foto, 65 quadros,
   2,7 MB. A funcao que raspava os quadros pelo scroll foi junto. */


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

/* ----------------------------------------------------- flutuante do zap */

/* O botao do WhatsApp entra quando o heroi sai da tela, e some de novo
   enquanto a pessoa esta jogando — nada pode ficar por cima do jogo. */
function zapInteligente() {
  const zap = document.querySelector('.zap');
  const heroi = document.querySelector('.hero');
  if (!zap || !heroi || !('IntersectionObserver' in window)) return;

  zap.classList.add('zap--gerido');

  const decidir = passouDoHeroi => {
    const jogando = document.querySelector('[data-jogo]')?.classList.contains('jogo--ativo');
    zap.classList.toggle('esta', passouDoHeroi && !jogando);
  };

  let fora = false;
  new IntersectionObserver(([e]) => { fora = !e.isIntersecting; decidir(fora); },
    { threshold: 0.12 }).observe(heroi);

  /* quando o jogo liga ou desliga, o botao acompanha */
  const jogo = document.querySelector('[data-jogo]');
  if (jogo) new MutationObserver(() => decidir(fora))
    .observe(jogo, { attributes: true, attributeFilter: ['class'] });
}

/* ------------------------------------------------------------- o jogo */

/* O JRPV Rush saiu da pagina. Ele funcionava, mas desenhava a sede da
   JRPV em retangulos, e nessa traducao a fachada ficava irreconhecivel
   — que e exatamente o que a animacao original acerta. O heroi voltou
   a ser o filme do cliente.

   jogo.js e ambiente.js continuam no repositorio, sem ninguem
   importando: nada se perdeu, e voltar e so chamar iniciarJogo() num
   [data-jogo] de novo. */

/* --------------------------------------------------------------- natal */

/* O Natal so e baixado se o <html> tiver data-natal. Em janeiro basta
   tirar o atributo: este import nunca acontece e o navegador nem chega
   a pedir o arquivo.

   O Papai Noel em pixel (natal.js) saiu da pagina: desenhado em
   quadradinhos ele virava Lego, e Lego nao e o tom da marca. Ficou o
   arquivo, fora do caminho. No lugar dele entra a janela embaçada —
   o mesmo quadro do heroi virando vidro, com o bafo e o JRPV escrito
   com o dedo. */
function camadaDeNatal() {
  if (!document.documentElement.hasAttribute('data-natal')) return;
  /* a janela e a primeira tela inteira, nao so o quadro: o heroi todo
     fica atras do vidro, texto e botoes incluidos */
  const heroi = document.querySelector('.hero');
  if (!heroi) return;
  /* o filme do Papai Noel e opcional: em economia de dados a cena
     roda so com o gelo, o bafo e as letras, que nao pesam nada */
  const economia = navigator.connection && navigator.connection.saveData === true;
  const noel = economia ? null : heroi.querySelector('[data-noel]');
  const carregar = () => {
    import('./vidro.js')
      .then(m => m.iniciarVidro(heroi, { reduzido, noel }))
      .catch(() => {});
  };
  if ('requestIdleCallback' in window) requestIdleCallback(carregar, { timeout: 3000 });
  else setTimeout(carregar, 1500);
}

/* ------------------------------------------------------------- arranque */

function iniciar() {
  if (!temGsap()) document.documentElement.classList.add('sem-motion');
  else gsap.registerPlugin(ScrollTrigger);

  // só a partir daqui o CSS pode esconder o que vai entrar rolando
  if (podeAnimar()) document.documentElement.classList.add('revela');

  montarNav();
  entradaDoHero();
  revelacoes();
  contadores();
  boletoVivo();
  mapaVivo();
  paralaxe();
  quadroVivo();
  zapInteligente();
  camadaDeNatal();

  if (temGsap()) ScrollTrigger.refresh();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();

window.addEventListener('load', () => { if (temGsap()) ScrollTrigger.refresh(); });
