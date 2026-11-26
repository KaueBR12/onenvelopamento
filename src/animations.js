/**
 * Animações de rolagem — ON Envelopamento
 *
 * 1. Rolagem suave (Lenis) sincronizada com o GSAP ScrollTrigger
 * 2. Hero: "aplicação do vinil" — a foto colorida é revelada por uma espátula conforme a rolagem
 * 3. Títulos revelados palavra por palavra + contadores numéricos no hero
 * 4. Serviços: rolagem horizontal com a seção travada (somente desktop)
 *
 * Respeita prefers-reduced-motion: nesse caso nada é animado e a rolagem continua nativa.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const DESKTOP = '(min-width: 1025px)';
const MOBILE = '(max-width: 1024px)';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis = null;

/** Trava/destrava a rolagem (usado pelo lightbox do portfólio). */
export function lockScroll() {
  lenis?.stop();
}

export function unlockScroll() {
  lenis?.start();
}

export async function initAnimations() {
  if (reduceMotion) {
    revealAll();
    return;
  }

  initSmoothScroll();

  // SplitText precisa das fontes finais carregadas para medir as palavras corretamente
  await document.fonts.ready;

  initHeroIntro();
  initWrapReveal();
  initTitleReveals();
  initHorizontalServices();
  initTimeline();
  initAutoRefresh();

  revealAll();
}

/* ------------------------------------------------------------------ */
/* 1. Rolagem suave                                                    */
/* ------------------------------------------------------------------ */
function initSmoothScroll() {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Links internos (#servicos, #orcamento...) descontando a altura do header fixo
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (hash.length < 2) return;
    const target = document.querySelector(hash);
    if (!target) return;

    e.preventDefault();
    const header = document.querySelector('.site-header');
    lenis.scrollTo(target, { offset: -(header?.offsetHeight || 0), duration: 1.4 });
    history.replaceState(null, '', hash);
  });
}

/* ------------------------------------------------------------------ */
/* 2. Hero — aplicação do vinil                                        */
/* ------------------------------------------------------------------ */
const INTRO_SHARE = 0.25; // quanto do vinil a animação de entrada aplica sozinha

function initWrapReveal() {
  const stage = document.querySelector('[data-wrap-reveal]');
  if (!stage) return;

  const after = stage.querySelector('.wrap-after');
  const edge = stage.querySelectorAll('.wrap-squeegee line');
  const status = document.querySelector('[data-wrap-status]');
  const defaultStatus = status?.textContent;

  const state = { intro: 0, scroll: 0 };

  const render = () => {
    // a entrada aplica até 25%; a rolagem leva do ponto atual até 100%
    const start = INTRO_SHARE * state.intro;
    const p = start + (1 - start) * state.scroll;

    // borda diagonal: topo à frente da base (20% de inclinação)
    const top = p * 120;
    const bottom = top - 20;
    after.style.clipPath = `polygon(0 0, ${top}% 0, ${bottom}% 100%, 0 100%)`;

    edge.forEach((line) => {
      line.setAttribute('x1', top);
      line.setAttribute('x2', bottom);
    });
    stage.style.setProperty('--edge-opacity', p > 0.001 && p < 0.999 ? 1 : 0);
    // etiquetas no topo: "Depois" (esquerda) aparece e "Antes" (direita) some quando a borda passa
    stage.style.setProperty('--after-chip', top > 24 ? 1 : 0);
    stage.style.setProperty('--before-chip', top < 76 ? 1 : 0);

    if (status) {
      const pct = Math.round(p * 100);
      status.textContent =
        pct >= 100 ? 'ACABAMENTO CONCLUÍDO ✓' : pct > 0 ? `APLICANDO VINIL… ${pct}%` : defaultStatus;
    }
  };

  render();

  gsap.to(state, {
    intro: 1,
    duration: 1.6,
    delay: 0.9,
    ease: 'power2.inOut',
    onUpdate: render,
  });

  const mm = gsap.matchMedia();

  // Desktop: o hero fica travado enquanto o vinil é aplicado
  mm.add(DESKTOP, () => {
    ScrollTrigger.create({
      trigger: '#hero',
      start: 'top top',
      end: '+=70%',
      pin: true,
      scrub: 0.6,
      onUpdate: (self) => {
        state.scroll = self.progress;
        render();
      },
    });
  });

  // Mobile/tablet: sem travar, a aplicação acontece enquanto a foto passa pela tela
  mm.add(MOBILE, () => {
    ScrollTrigger.create({
      trigger: stage,
      start: 'top 70%',
      end: 'bottom 30%',
      scrub: 0.6,
      onUpdate: (self) => {
        state.scroll = self.progress;
        render();
      },
    });
  });
}

/* ------------------------------------------------------------------ */
/* 3. Títulos e contadores                                             */
/* ------------------------------------------------------------------ */
function splitWords(el) {
  return SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'split-word' }).words;
}

function initHeroIntro() {
  const title = document.querySelector('.hero-title');
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

  if (title) {
    const words = splitWords(title);
    gsap.set(title, { autoAlpha: 1 });
    tl.from(words, { yPercent: 110, duration: 1, stagger: 0.06 });
  }

  tl.from(
    '.hero-content .section-badge, .hero-subtitle, .hero-cta-group, .hero-stats',
    { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.1 },
    '-=0.6'
  ).add(initCounters, '-=0.5');
}

function initCounters() {
  document.querySelectorAll('.hero-stats .stat-number').forEach((el) => {
    const match = el.textContent.trim().match(/^(\+?)([\d.]+)(%?)$/);
    if (!match) return; // ignora o telefone

    const [, prefix, raw, suffix] = match;
    const target = parseInt(raw.replace(/\./g, ''), 10);
    const counter = { value: 0 };

    gsap.to(counter, {
      value: target,
      duration: 1.8,
      ease: 'power2.out',
      onUpdate: () => {
        el.textContent = `${prefix}${Math.round(counter.value).toLocaleString('pt-BR')}${suffix}`;
      },
    });
  });
}

function initTitleReveals() {
  document
    .querySelectorAll('.section:not(#hero) .section-title, .final-cta-title')
    .forEach((title) => {
      const words = splitWords(title);
      const header = title.closest('.section-header, .no-file-box > div, .final-cta-box');
      const extras = header
        ? header.querySelectorAll(':scope > .section-badge, :scope > .section-subtitle, :scope > .final-cta-desc')
        : [];

      const tl = gsap.timeline({
        scrollTrigger: { trigger: title, start: 'top 88%', once: true },
        defaults: { ease: 'power4.out' },
      });

      tl.from(words, { yPercent: 110, duration: 0.9, stagger: 0.045 });
      if (extras.length) {
        tl.from(extras, { y: 18, autoAlpha: 0, duration: 0.7, stagger: 0.08 }, 0.15);
      }
    });
}

/* ------------------------------------------------------------------ */
/* 4. Serviços — rolagem horizontal                                    */
/* ------------------------------------------------------------------ */
function initHorizontalServices() {
  const section = document.querySelector('#servicos');
  const track = document.querySelector('#services-container');
  if (!section || !track || !track.children.length) return;

  const mm = gsap.matchMedia();

  // Só em telas largas E altas o bastante para título + cards caberem travados (ex.: 1440×900+).
  // Notebooks baixos (1366×768) e mobile ficam com a grade normal + fade-up.
  const HORIZONTAL = '(min-width: 1025px) and (min-height: 820px)';
  const GRID = '(max-width: 1024px), (max-height: 819px)';

  mm.add(HORIZONTAL, () => {
    section.classList.add('is-horizontal');

    const progress = document.createElement('div');
    progress.className = 'h-scroll-progress';
    progress.innerHTML = '<span></span>';
    track.after(progress);
    const bar = progress.firstElementChild;

    const distance = () => Math.max(0, track.scrollWidth - track.parentElement.clientWidth);

    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        // segurança: se ainda assim a seção passar da altura da tela, trava pela base (cards visíveis)
        start: () => (section.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
      },
    });

    // cards entram um a um conforme chegam na tela
    gsap.utils.toArray(track.children).forEach((card) => {
      gsap.from(card, {
        autoAlpha: 0.25,
        scale: 0.94,
        ease: 'none',
        scrollTrigger: {
          trigger: card,
          containerAnimation: tween,
          start: 'left 100%',
          end: 'left 70%',
          scrub: true,
        },
      });
    });

    return () => {
      section.classList.remove('is-horizontal');
      progress.remove();
    };
  });

  // Mobile, tablet e telas baixas: grid normal, só um fade-up dos cards
  mm.add(GRID, () => {
    gsap.utils.toArray(track.children).forEach((card) => {
      gsap.from(card, {
        y: 40,
        autoAlpha: 0,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: { trigger: card, start: 'top 90%', once: true },
      });
    });
  });
}

/* ------------------------------------------------------------------ */
/* 5. Como funciona — linha de progresso que acende as etapas          */
/* ------------------------------------------------------------------ */
function initTimeline() {
  const grid = document.querySelector('.timeline-grid');
  if (!grid) return;
  const steps = gsap.utils.toArray(grid.children);
  const setActive = (step, on) => step.classList.toggle('is-active', on);

  grid.classList.add('timeline-animated');
  const mm = gsap.matchMedia();

  // Desktop (4 colunas): trilha com um ponto por etapa, preenchida pela rolagem
  mm.add('(min-width: 993px)', () => {
    const rail = document.createElement('div');
    rail.className = 'timeline-rail';
    rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML =
      '<span class="timeline-rail-fill"></span>' +
      steps.map(() => '<span class="timeline-rail-cell"><i class="timeline-rail-dot"></i></span>').join('');
    grid.before(rail);

    const fill = rail.querySelector('.timeline-rail-fill');
    const dots = rail.querySelectorAll('.timeline-rail-dot');
    const last = steps.length - 1;

    ScrollTrigger.create({
      trigger: grid,
      start: 'top 75%',
      end: 'bottom 55%',
      scrub: 0.5,
      onUpdate: (self) => {
        gsap.set(fill, { scaleX: self.progress });
        steps.forEach((step, i) => {
          const on = self.progress >= i / last - 0.001;
          setActive(step, on);
          dots[i].classList.toggle('is-active', on);
        });
      },
    });

    return () => {
      rail.remove();
      steps.forEach((step) => setActive(step, false));
    };
  });

  // Tablet/mobile (2 ou 1 coluna): cada etapa acende ao entrar na tela
  mm.add('(max-width: 992px)', () => {
    steps.forEach((step) => {
      ScrollTrigger.create({
        trigger: step,
        start: 'top 80%',
        onEnter: () => setActive(step, true),
        onLeaveBack: () => setActive(step, false),
      });
    });
    return () => steps.forEach((step) => setActive(step, false));
  });
}

/* ------------------------------------------------------------------ */
/* Utilitários                                                         */
/* ------------------------------------------------------------------ */

/** Recalcula as posições quando a altura da página muda (filtro do portfólio, imagens lazy). */
function initAutoRefresh() {
  let timer;
  let lastHeight = document.body.scrollHeight;
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - lastHeight) > 2) {
        lastHeight = h;
        ScrollTrigger.refresh();
      }
    }, 250);
  }).observe(document.body);
}

/** Remove o estado "escondido até o JS carregar" definido no <head>. */
function revealAll() {
  document.documentElement.classList.remove('js-anim');
}
