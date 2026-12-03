'use strict';

// Miglioramento progressivo: testi, FAQ e contatti funzionano anche senza JS.
document.documentElement.classList.add('js');

const language = document.documentElement.lang.split('-')[0];
const menuLabels = {
  it: { open: 'Apri menu', close: 'Chiudi menu' },
  en: { open: 'Open menu', close: 'Close menu' },
  fr: { open: 'Ouvrir le menu', close: 'Fermer le menu' },
  es: { open: 'Abrir menú', close: 'Cerrar menú' }
}[language] || { open: 'Open menu', close: 'Close menu' };

const toggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigazione');
const header = document.querySelector('.header');
const languageDropdown = document.querySelector('.language-dropdown');
const languageSummary = languageDropdown?.querySelector('summary');
const compactLayout = window.matchMedia('(max-width: 900px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (toggle && navigation) {
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? menuLabels.close : menuLabels.open);
    navigation.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    if (!open && languageDropdown) languageDropdown.open = false;
  };

  toggle.addEventListener('click', () => {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });

  navigation.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (event) => {
    // Escape chiude prima il sottomenu lingua, poi il menu principale.
    if (event.key === 'Escape' && languageDropdown?.open) return;
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!navigation.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
  });

  header?.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });

  compactLayout.addEventListener('change', () => setMenu(false));
}

if (languageDropdown) {
  document.addEventListener('click', (event) => {
    if (!languageDropdown.contains(event.target)) languageDropdown.open = false;
  });

  languageDropdown.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !languageDropdown.contains(event.relatedTarget)) {
      languageDropdown.open = false;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && languageDropdown.open) {
      event.preventDefault();
      languageDropdown.open = false;
      languageSummary?.focus();
    }
  });
}

const year = document.querySelector('#year');
if (year) year.textContent = String(new Date().getFullYear());

// Animazioni una sola volta, solo quando gli elementi entrano nel viewport.
// Nessun elemento viene nascosto in attesa dello scroll: fallback e SEO restano intatti.
// L'hero rimane subito visibile, senza ritardare il contenuto principale (LCP).
function initScrollReveals() {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const elements = [...document.querySelectorAll([
    '.roots .logo-panel',
    '.roots-copy',
    '.section-heading',
    '.product-card',
    '.products .season-note',
    '.philosophy-heading',
    '.principles article',
    '.faq .eyebrow',
    '.faq h2',
    '.faq-list details',
    '.social-inner',
    '.contact-grid > div'
  ].join(','))];

  const revealed = new WeakSet();
  const running = new Map();
  let observer;

  const stopAnimations = () => {
    running.forEach((animation) => animation.cancel());
    running.clear();
  };

  const reveal = (element) => {
    revealed.add(element);
    observer.unobserve(element);

    // Non animare elementi già oltre lo schermo o raggiunti da tastiera.
    if (reducedMotion.matches || element.getBoundingClientRect().bottom <= 0 ||
        element.contains(document.activeElement)) return;

    const isCompact = compactLayout.matches;
    const group = element.parentElement;
    const siblings = group?.matches('.product-grid, .principles') ? [...group.children] : [];
    const delay = isCompact ? 0 : Math.max(0, siblings.indexOf(element)) * 100;

    const animation = element.animate([
      { opacity: 0, transform: `translateY(${isCompact ? 28 : 48}px)` },
      { opacity: 1, transform: 'translateY(0)' }
    ], {
      duration: isCompact ? 580 : 820,
      delay,
      easing: 'cubic-bezier(.22, 1, .36, 1)',
      fill: 'backwards'
    });

    running.set(element, animation);
    const cleanup = () => {
      if (running.get(element) === animation) running.delete(element);
    };
    animation.finished.then(cleanup, cleanup);
  };

  const observe = () => {
    observer?.disconnect();
    if (reducedMotion.matches) {
      stopAnimations();
      return;
    }

    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) reveal(entry.target);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });

    elements.forEach((element) => {
      if (revealed.has(element)) return;
      const rect = element.getBoundingClientRect();
      // Nessun lampo o sparizione dei contenuti già visibili all'avvio.
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        revealed.add(element);
      } else {
        observer.observe(element);
      }
    });
  };

  // Un elemento con focus deve essere immediatamente leggibile, non in animazione.
  document.addEventListener('focusin', (event) => {
    elements.forEach((element) => {
      if (element.contains(event.target)) {
        revealed.add(element);
        observer?.unobserve(element);
        running.get(element)?.cancel();
        running.delete(element);
      }
    });
  });

  window.addEventListener('hashchange', stopAnimations);
  window.addEventListener('pagehide', stopAnimations);
  reducedMotion.addEventListener('change', observe);
  observe();
}

initScrollReveals();
