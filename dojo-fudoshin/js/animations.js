class ScrollAnimations {
  constructor() {
    this.elements = [];
    this.init();
  }

  init() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      this.fallback();
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    gsap.config({ nullTargetWarn: false });

    this.animateSections();
    this.animateCards();
    this.animateCounters();
    this.animateHero();
    this.animateTimeline();
    this.animateStagger();
  }

  animateHero() {
    const hero = document.querySelector('.hero');
    if (!hero) return;

    const tl = gsap.timeline({ delay: 0.3 });

    tl.from('.hero-content h1', {
      y: 60,
      opacity: 0,
      duration: 1,
      ease: 'power3.out'
    })
    .from('.hero-content p', {
      y: 40,
      opacity: 0,
      duration: 0.8,
      ease: 'power3.out'
    }, '-=0.5')
    .from('.hero-buttons .btn', {
      y: 30,
      opacity: 0,
      duration: 0.6,
      stagger: 0.15,
      ease: 'power3.out'
    }, '-=0.4')
    .from('.scroll-indicator', {
      opacity: 0,
      duration: 0.5
    }, '-=0.2');
  }

  animateSections() {
    gsap.utils.toArray('.section-header').forEach(header => {
      const label = header.querySelector('.section-label');
      const title = header.querySelector('.section-title');
      const subtitle = header.querySelector('.section-subtitle');

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: header,
          start: 'top 85%',
          toggleActions: 'play none none none'
        }
      });

      if (label) tl.from(label, { y: 20, opacity: 0, duration: 0.5, ease: 'power2.out' });
      if (title) tl.from(title, { y: 30, opacity: 0, duration: 0.6, ease: 'power2.out' }, '-=0.3');
      if (subtitle) tl.from(subtitle, { y: 20, opacity: 0, duration: 0.5, ease: 'power2.out' }, '-=0.3');
    });
  }

  animateCards() {
    gsap.utils.toArray('.card, .feature-card, .actu-card, .value-card, .dojo-feature, .review-card, .actualite-card').forEach(card => {
      gsap.from(card, {
        y: 40,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 88%',
          toggleActions: 'play none none none'
        }
      });
    });
  }

  animateCounters() {
    gsap.utils.toArray('[data-counter]').forEach(el => {
      const counter = new CounterAnimation(el);
      ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        onEnter: () => counter.animate()
      });
    });
  }

  animateTimeline() {
    gsap.utils.toArray('.timeline-item').forEach((item, i) => {
      gsap.from(item, {
        x: -30,
        opacity: 0,
        duration: 0.6,
        delay: i * 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: item,
          start: 'top 88%',
          toggleActions: 'play none none none'
        }
      });
    });
  }

  animateStagger() {
    gsap.utils.toArray('.grid-2:not(#enseignants-grid):not(#assistants-grid), .grid-3:not(#assistants-grid), .grid-4, .stats-grid, .steps-grid, .reviews-grid, .actualites-grid').forEach(grid => {
      const children = grid.children;
      if (children.length === 0) return;

      gsap.from(children, {
        y: 30,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: grid,
          start: 'top 85%',
          toggleActions: 'play none none none'
        }
      });
    });
  }

  fallback() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.section-header, .card, .feature-card, .actu-card, .value-card, .dojo-feature, .review-card, .actualite-card, .grid-2:not(#enseignants-grid) > *, .grid-3:not(#assistants-grid) > *, .grid-4 > *').forEach(el => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
      observer.observe(el);
    });
  }
}

class LenisScroll {
  constructor() {
    if (typeof Lenis === 'undefined') return;

    this.lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });

    this.lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add((time) => {
      this.lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    new ScrollAnimations();
    new LenisScroll();
  }, 100);
});
