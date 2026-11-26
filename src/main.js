import { SITE_CONFIG } from './config/site-config.js';
import { SERVICES_DATA } from './data/services.js';
import { PORTFOLIO_DATA, PORTFOLIO_CATEGORIES } from './data/portfolio.js';
import { TESTIMONIALS_DATA, FAQ_DATA } from './data/testimonials-faq.js';
import { initAnimations, lockScroll, unlockScroll } from './animations.js';

document.addEventListener('DOMContentLoaded', () => {
  initWhatsAppLinks();
  renderServices();
  renderPortfolio();
  renderTestimonials();
  renderFAQ();
  initBudgetForm();
  initLightbox();
  initMobileMenu();

  // Animações de rolagem por último: dependem dos cards já renderizados
  initAnimations();
});

/**
 * 1. Inicializa links de WhatsApp em botões com atributos data-wa
 */
function initWhatsAppLinks() {
  document.querySelectorAll('[data-wa]').forEach(el => {
    const key = el.getAttribute('data-wa');
    el.href = SITE_CONFIG.getWhatsAppUrl(key);
    el.target = "_blank";
    el.rel = "noopener noreferrer";
  });

  // Atualiza número de exibição do WhatsApp no rodapé ou cabeçalho
  document.querySelectorAll('.wa-display-number').forEach(el => {
    el.textContent = SITE_CONFIG.whatsappDisplay;
  });
}

/**
 * 2. Renderiza os Cards de Serviços Dinamicamente
 */
function renderServices() {
  const container = document.getElementById('services-container');
  if (!container) return;

  container.innerHTML = SERVICES_DATA.map(service => `
    <article class="service-card" data-service-id="${service.id}">
      <div class="service-icon-wrap">
        ${service.icon}
      </div>
      <span class="service-tagline">${service.tagline}</span>
      <h3 class="service-title">${service.title}</h3>
      <p class="service-desc">${service.shortDescription}</p>
      
      <div class="service-tags-list">
        ${service.tags.map(tag => `<span class="service-tag-item">${tag}</span>`).join('')}
      </div>

      <a href="${SITE_CONFIG.getWhatsAppUrl(service.categoryKey)}" 
         target="_blank" 
         rel="noopener noreferrer" 
         class="btn btn-secondary btn-block">
        ${service.ctaText}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
      </a>
    </article>
  `).join('');
}

/**
 * 3. Renderiza e Filtra o Portfólio com Lightbox
 */
let currentFilter = 'all';

function renderPortfolio() {
  const filterContainer = document.getElementById('portfolio-filter-container');
  const gridContainer = document.getElementById('portfolio-grid-container');
  if (!filterContainer || !gridContainer) return;

  // Renderiza botões de filtro (só categorias que têm pelo menos um projeto)
  const usedCategories = new Set(PORTFOLIO_DATA.map(item => item.category));
  const categories = PORTFOLIO_CATEGORIES.filter(cat => cat.id === 'all' || usedCategories.has(cat.id));

  filterContainer.innerHTML = categories.map(cat => `
    <button class="filter-btn ${cat.id === currentFilter ? 'active' : ''}" data-filter="${cat.id}">
      ${cat.label}
    </button>
  `).join('');

  // Eventos de clique nos filtros
  filterContainer.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      filterContainer.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter');
      updatePortfolioGrid(gridContainer);
      gridContainer.scrollTo({ left: 0 });
      updateCarouselNav();
    });
  });

  // Um único listener para todos os cards: setas de foto ou abrir o detalhe
  gridContainer.addEventListener('click', (e) => {
    const card = e.target.closest('.portfolio-card');
    if (!card) return;
    const project = PORTFOLIO_DATA.find(p => p.id === card.dataset.projectId);
    if (!project) return;

    const arrow = e.target.closest('.card-arrow');
    if (arrow) {
      e.stopPropagation();
      stepCardPhoto(card, project, Number(arrow.dataset.step));
      return;
    }
    openLightbox(project, Number(card.dataset.photo || 0));
  });

  updatePortfolioGrid(gridContainer);
  initPortfolioCarousel(gridContainer);
}

const ARROW_LEFT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="15 18 9 12 15 6"></polyline></svg>';
const ARROW_RIGHT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="9 18 15 12 9 6"></polyline></svg>';

/** Índice da foto principal dentro da galeria (ex.: começa no "Depois"). */
function startPhoto(item) {
  return Math.max(0, (item.gallery || []).findIndex(g => g.src === item.image));
}

/** Setas, rótulo e bolinhas dentro do card — só para projetos com mais de uma foto. */
function cardGalleryControls(item) {
  const photos = item.gallery || [];
  if (photos.length < 2) return '';
  const start = startPhoto(item);
  return `
    <button type="button" class="card-arrow card-arrow-prev" data-step="-1" aria-label="Foto anterior de ${item.title}">${ARROW_LEFT}</button>
    <button type="button" class="card-arrow card-arrow-next" data-step="1" aria-label="Próxima foto de ${item.title}">${ARROW_RIGHT}</button>
    <span class="card-photo-label">${photos[start].label}</span>
    <span class="card-dots" aria-hidden="true">${photos.map((_, i) => `<i class="${i === start ? 'active' : ''}"></i>`).join('')}</span>
  `;
}

/** Troca a foto do card sem abrir o detalhe (volta ao início depois da última). */
function stepCardPhoto(card, item, step) {
  const photos = item.gallery;
  const index = (Number(card.dataset.photo) + step + photos.length) % photos.length;
  card.dataset.photo = index;

  const img = card.querySelector('.portfolio-img-wrap img');
  img.src = photos[index].src;
  img.alt = `${item.title} — ${photos[index].label}`;
  card.querySelector('.card-photo-label').textContent = photos[index].label;
  card.querySelectorAll('.card-dots i').forEach((dot, i) => dot.classList.toggle('active', i === index));
}

function updatePortfolioGrid(container) {
  const filtered = currentFilter === 'all'
    ? PORTFOLIO_DATA
    : PORTFOLIO_DATA.filter(item => item.category === currentFilter);

  container.innerHTML = filtered.map(item => `
    <div class="portfolio-card" data-project-id="${item.id}" data-photo="${startPhoto(item)}">
      <div class="portfolio-img-wrap">
        <img src="${item.image}" alt="${item.title}" loading="lazy" />
        <span class="portfolio-badge">${item.categoryLabel}</span>
        ${galleryTag(item)}
        ${cardGalleryControls(item)}
      </div>
      <div class="portfolio-body">
        <h4 class="portfolio-title">${item.title}</h4>
        <p class="service-desc" style="font-size: 0.88rem; margin-bottom: 0.8rem;">${item.description}</p>
        <div class="portfolio-materials">
          <strong>Materiais:</strong> ${item.materials}
        </div>
      </div>
    </div>
  `).join('');
}

/**
 * Carrossel do portfólio: rolagem horizontal nativa (arrasta no celular, encaixa card a card)
 * com setas e contador "1–3 de 15" ao lado dos filtros.
 */
let updateCarouselNav = () => {};

function initPortfolioCarousel(track) {
  const prev = document.getElementById('portfolio-prev');
  const next = document.getElementById('portfolio-next');
  const count = document.getElementById('portfolio-count');
  if (!prev || !next) return;

  const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
  const step = () => {
    const card = track.querySelector('.portfolio-card');
    return card ? card.offsetWidth + gap() : track.clientWidth;
  };
  // quantos cards cabem na tela (desconta o respiro lateral do trilho)
  const perPageCount = () => {
    const cs = getComputedStyle(track);
    const content = track.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return Math.max(1, Math.round((content + gap()) / step()));
  };

  // avança uma "página"
  const page = (dir) => {
    track.scrollBy({ left: dir * perPageCount() * step(), behavior: 'smooth' });
  };

  updateCarouselNav = () => {
    const total = track.children.length;
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;

    const first = Math.min(total, Math.round(track.scrollLeft / step()) + 1);
    const last = Math.min(total, first + perPageCount() - 1);
    const range = first === last ? `${first}` : `${first}–${last}`;
    if (count) count.textContent = total ? `${range} de ${total}` : '';
  };

  prev.addEventListener('click', () => page(-1));
  next.addEventListener('click', () => page(1));

  let frame;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(updateCarouselNav);
  };
  track.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  updateCarouselNav();
}

/**
 * 4. Modal Lightbox
 */
const lightbox = document.getElementById('portfolio-lightbox');

/** Selo no card: "Antes & Depois" quando há foto de antes, ou "+N fotos" para galerias. */
function galleryTag(item) {
  if (!item.gallery?.length) return '';
  const hasBefore = item.gallery.some(g => g.label === 'Antes');
  const text = hasBefore ? 'Antes & Depois' : `${item.gallery.length} fotos`;
  return `<span class="portfolio-gallery-tag${hasBefore ? ' is-before-after' : ''}">${text}</span>`;
}

/** Abas de fotos no detalhe do projeto (Antes / Depois / Frente...). */
function renderLightboxGallery(project, startIndex = 0) {
  const img = document.getElementById('lightbox-img');
  const tabs = document.getElementById('lightbox-gallery');
  if (!tabs) return;

  // abre na mesma foto que estava visível no card; as abas deixam ver as outras
  const items = project.gallery || [];
  if (startIndex >= items.length) startIndex = 0;

  const show = (index) => {
    const item = items[index];
    img.src = item.src;
    img.alt = `${project.title} — ${item.label}`;
    tabs.querySelectorAll('button').forEach((btn, i) => {
      btn.classList.toggle('active', i === index);
      btn.setAttribute('aria-pressed', i === index);
    });
  };

  tabs.innerHTML = items
    .map((g, i) => `<button type="button" class="lightbox-tab" data-index="${i}">${g.label}</button>`)
    .join('');
  tabs.hidden = items.length < 2;
  tabs.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => show(Number(btn.dataset.index)));
  });

  if (items.length) show(startIndex);
}

function openLightbox(project, photoIndex = 0) {
  if (!lightbox) return;

  document.getElementById('lightbox-img').src = project.image;
  document.getElementById('lightbox-img').alt = project.title;
  renderLightboxGallery(project, photoIndex);
  document.getElementById('lightbox-title').textContent = project.title;
  document.getElementById('lightbox-category').textContent = project.categoryLabel;
  document.getElementById('lightbox-desc').textContent = project.description;
  document.getElementById('lightbox-materials').textContent = project.materials;
  document.getElementById('lightbox-app').textContent = project.application;

  const btnWa = document.getElementById('lightbox-wa-btn');
  const customMessage = `Olá! Vi o projeto "${project.title}" no portfólio de vocês e gostaria de solicitar um orçamento para algo parecido!`;
  btnWa.href = SITE_CONFIG.getWhatsAppUrl(customMessage);

  lightbox.classList.add('open');
  document.body.style.overflow = 'hidden';
  lockScroll();
}

function initLightbox() {
  if (!lightbox) return;
  const closeBtn = document.getElementById('lightbox-close-btn');
  
  closeBtn?.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.classList.contains('open')) {
      closeLightbox();
    }
  });
}

function closeLightbox() {
  if (!lightbox) return;
  lightbox.classList.remove('open');
  document.body.style.overflow = '';
  unlockScroll();
}

/**
 * 5. Renderiza Depoimentos
 */
function renderTestimonials() {
  const container = document.getElementById('testimonials-container');
  if (!container) return;

  container.innerHTML = TESTIMONIALS_DATA.map(t => `
    <div class="service-card" style="background: var(--bg-surface); padding: 1.8rem;">
      <div style="color: #FFB800; font-size: 1.1rem; margin-bottom: 0.8rem; letter-spacing: 2px;">
        ${'★'.repeat(t.stars)}
      </div>
      <p style="font-style: italic; color: var(--text-primary); margin-bottom: 1.2rem; font-size: 0.95rem;">
        "${t.comment}"
      </p>
      <div style="margin-top: auto; border-top: 1px solid var(--border-subtle); padding-top: 0.8rem;">
        <strong style="display: block; font-size: 0.95rem; color: var(--text-primary);">${t.name}</strong>
        <span style="font-size: 0.78rem; color: var(--text-muted); display: block;">${t.role}</span>
        <span style="display: inline-block; font-size: 0.72rem; color: var(--accent-primary); margin-top: 0.25rem;">● ${t.projectType}</span>
      </div>
    </div>
  `).join('');
}

/**
 * 6. Renderiza FAQ Acordeão
 */
function renderFAQ() {
  const container = document.getElementById('faq-container');
  if (!container) return;

  container.innerHTML = FAQ_DATA.map((item, index) => `
    <div class="faq-item ${index === 0 ? 'active' : ''}">
      <button class="faq-question" type="button" aria-expanded="${index === 0}">
        <span>${item.question}</span>
        <span class="faq-icon">+</span>
      </button>
      <div class="faq-answer">
        <p>${item.answer}</p>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.faq-item');
      const wasActive = parent.classList.contains('active');
      
      // Fecha outros itens (comportamento exclusivo acordeão)
      container.querySelectorAll('.faq-item').forEach(item => {
        item.classList.remove('active');
        item.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
      });

      if (!wasActive) {
        parent.classList.add('active');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/**
 * 7. Formulário / Calculadora de Orçamento (WhatsApp Engine)
 */
function initBudgetForm() {
  const form = document.getElementById('budget-calculator-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const service = document.getElementById('budget-service')?.value || 'Não informado';
    const quantity = document.getElementById('budget-quantity')?.value || '1';
    const width = document.getElementById('budget-width')?.value || '-';
    const height = document.getElementById('budget-height')?.value || '-';
    const depth = document.getElementById('budget-depth')?.value || '-';
    const material = document.getElementById('budget-material')?.value || 'A definir/sugestão técnica';
    const notes = document.getElementById('budget-notes')?.value || 'Nenhuma observação informada';
    const fileInput = document.getElementById('budget-file');
    const fileName = fileInput?.files?.[0]?.name ? `\n📎 Arquivo de referência: ${fileInput.files[0].name}` : '\n📎 Arquivo: Enviarei diretamente aqui no WhatsApp';

    // Monta o briefing estruturado para o WhatsApp
    const message = `*SOLICITAÇÃO DE ORÇAMENTO - SITE* 🛠️
-----------------------------------
*Serviço:* ${service}
*Quantidade:* ${quantity}
*Medidas (LxAxP):* ${width} x ${height} x ${depth} mm/cm
*Material preferido:* ${material}
*Observações:* ${notes}${fileName}
-----------------------------------
Poderiam me informar a viabilidade e orçamento estimado para este projeto?`;

    // Redireciona para o WhatsApp
    const url = SITE_CONFIG.getWhatsAppUrl(message);
    window.open(url, '_blank');
  });

  // Atualiza nome do arquivo ao selecionar
  const fileInput = document.getElementById('budget-file');
  const fileLabel = document.getElementById('file-selected-name');
  fileInput?.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      fileLabel.textContent = `Arquivo selecionado: ${fileInput.files[0].name}`;
      fileLabel.style.color = 'var(--accent-secondary)';
    } else {
      fileLabel.textContent = 'Nenhum arquivo anexado';
    }
  });
}

/**
 * 8. Menu Mobile Hamburger
 */
function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const header = document.querySelector('.site-header');
  const links = document.querySelectorAll('.nav-link');

  toggleBtn?.addEventListener('click', () => {
    header?.classList.toggle('menu-open');
  });

  links.forEach(link => {
    link.addEventListener('click', () => {
      header?.classList.remove('menu-open');
    });
  });
}
