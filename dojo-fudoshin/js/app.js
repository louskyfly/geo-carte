class ThemeManager {
  constructor() {
    this.theme = this.getSavedTheme() || this.getSystemTheme();
    this.apply();
    this.listenSystem();
  }

  getSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  getSavedTheme() {
    return localStorage.getItem('theme');
  }

  save(theme) {
    localStorage.setItem('theme', theme);
  }

  apply() {
    document.documentElement.setAttribute('data-theme', this.theme);
  }

  toggle() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    this.save(this.theme);
    this.apply();
    return this.theme;
  }

  listenSystem() {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!this.getSavedTheme()) {
        this.theme = e.matches ? 'dark' : 'light';
        this.apply();
      }
    });
  }
}

class Navigation {
  constructor() {
    this.header = document.querySelector('.header');
    this.mobileToggle = document.querySelector('.mobile-toggle');
    this.mobileMenu = document.querySelector('.mobile-menu');
    this.themeBtns = document.querySelectorAll('.theme-toggle, .mobile-theme-toggle');
    this.links = document.querySelectorAll('.mobile-nav-link');
    this.isOpen = false;
    this.init();
  }

  init() {
    window.addEventListener('scroll', () => this.onScroll(), { passive: true });

    if (this.mobileToggle) {
      this.mobileToggle.addEventListener('click', () => this.toggleMobile());
    }

    this.links.forEach((link, i) => {
      link.style.transitionDelay = `${i * 0.05}s`;
    });

    this.themeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const newTheme = window.themeManager.toggle();
        this.updateThemeIcons(newTheme);
      });
    });

    this.updateThemeIcons(window.themeManager.theme);
  }

  onScroll() {
    if (window.scrollY > 50) {
      this.header.classList.add('scrolled');
    } else {
      this.header.classList.remove('scrolled');
    }
  }

  toggleMobile() {
    this.isOpen = !this.isOpen;
    this.mobileToggle.classList.toggle('active', this.isOpen);
    this.mobileMenu.classList.toggle('active', this.isOpen);
    document.body.classList.toggle('loading', this.isOpen);
  }

  updateThemeIcons(theme) {
    const icon = theme === 'dark' ? '☀️' : '🌙';
    this.themeBtns.forEach(btn => {
      btn.textContent = icon;
    });
  }
}

class DataLoader {
  static storageKey(file) {
    return `admin_${file.replace(/\.json$/, '')}`;
  }

  static async load(file) {
    const saved = localStorage.getItem(this.storageKey(file));
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.warn(`localStorage corrompu pour ${file}, fallback fichier`, e);
      }
    }
    try {
      const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('/admin/');
      const prefix = isInPages ? '../data/' : 'data/';
      const response = await fetch(`${prefix}${file}`);
      if (!response.ok) throw new Error(`Erreur de chargement: ${file}`);
      return await response.json();
    } catch (error) {
      console.warn(`Impossible de charger ${file}:`, error);
      return null;
    }
  }
}

class CounterAnimation {
  constructor(element) {
    this.element = element;
    this.target = parseInt(element.dataset.target) || 0;
    this.suffix = element.dataset.suffix || '';
    this.animated = false;
  }

  animate() {
    if (this.animated) return;
    this.animated = true;

    const duration = 2000;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * this.target);
      this.element.textContent = current + this.suffix;

      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    };

    requestAnimationFrame(tick);
  }
}

class BackToTop {
  constructor() {
    this.btn = document.querySelector('.back-to-top');
    if (!this.btn) return;
    window.addEventListener('scroll', () => this.toggle(), { passive: true });
    this.btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  toggle() {
    this.btn.classList.toggle('visible', window.scrollY > 500);
  }
}

class Lightbox {
  constructor() {
    this.overlay = document.querySelector('.lightbox');
    if (!this.overlay) return;
    this.img = this.overlay.querySelector('img');
    this.closeBtn = this.overlay.querySelector('.lightbox-close');
    this.prevBtn = this.overlay.querySelector('.lightbox-prev');
    this.nextBtn = this.overlay.querySelector('.lightbox-next');
    this.images = [];
    this.currentIndex = 0;
    this.init();
  }

  init() {
    this.closeBtn?.addEventListener('click', () => this.close());
    this.prevBtn?.addEventListener('click', () => this.prev());
    this.nextBtn?.addEventListener('click', () => this.next());

    this.overlay?.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    document.addEventListener('keydown', (e) => {
      if (!this.overlay?.classList.contains('active')) return;
      if (e.key === 'Escape') this.close();
      if (e.key === 'ArrowLeft') this.prev();
      if (e.key === 'ArrowRight') this.next();
    });
  }

  open(images, index) {
    this.images = images;
    this.currentIndex = index;
    this.update();
    this.overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  prev() {
    this.currentIndex = (this.currentIndex - 1 + this.images.length) % this.images.length;
    this.update();
  }

  next() {
    this.currentIndex = (this.currentIndex + 1) % this.images.length;
    this.update();
  }

  update() {
    if (this.img && this.images[this.currentIndex]) {
      this.img.src = this.images[this.currentIndex].src || this.images[this.currentIndex];
      this.img.alt = this.images[this.currentIndex].alt || '';
    }
  }
}

function formatDate(dateStr) {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(dateStr).toLocaleDateString('fr-FR', options);
}

function renderStars(rating) {
  return Array.from({ length: 5 }, (_, i) =>
    i < rating ? '★' : '☆'
  ).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  window.themeManager = new ThemeManager();
  new Navigation();
  new BackToTop();
  new Lightbox();
});
