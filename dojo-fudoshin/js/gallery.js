class Gallery {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    this.photos = [];
    this.filtered = [];
    this.currentFilter = 'all';
    this.init();
  }

  async init() {
    const data = await DataLoader.load('photos.json');
    if (!data) return;

    this.photos = data.photos;
    this.filtered = [...this.photos];
    this.renderFilters(data.categories);
    this.render();
    this.setupLightbox();
  }

  renderFilters(categories) {
    const bar = this.container.querySelector('.filter-bar');
    if (!bar) return;

    const allBtn = document.createElement('button');
    allBtn.className = 'filter-btn active';
    allBtn.textContent = 'Toutes';
    allBtn.dataset.filter = 'all';
    bar.appendChild(allBtn);

    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'filter-btn';
      btn.textContent = cat.label;
      btn.dataset.filter = cat.id;
      bar.appendChild(btn);
    });

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      bar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.currentFilter = btn.dataset.filter;
      this.filter();
    });
  }

  filter() {
    if (this.currentFilter === 'all') {
      this.filtered = [...this.photos];
    } else {
      this.filtered = this.photos.filter(p => p.categorie === this.currentFilter);
    }
    this.render();
  }

  render() {
    const grid = this.container.querySelector('.gallery-grid');
    if (!grid) return;
    grid.innerHTML = '';

    this.filtered.forEach((photo, index) => {
      const item = document.createElement('div');
      item.className = 'gallery-item';
      item.dataset.index = index;
      item.innerHTML = `
        <img src="${photo.src}" alt="${photo.alt}" loading="lazy">
        <div class="gallery-item-overlay">
          <span class="gallery-item-text">${photo.description}</span>
        </div>
      `;
      grid.appendChild(item);
    });
  }

  setupLightbox() {
    const lightbox = document.querySelector('.lightbox');
    if (!lightbox) return;

    this.container.addEventListener('click', (e) => {
      const item = e.target.closest('.gallery-item');
      if (!item) return;
      const index = parseInt(item.dataset.index);
      window.lightboxInstance.open(this.filtered, index);
    });
  }
}

class PalmaresTable {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    this.data = null;
    this.filtered = [];
    this.searchTerm = '';
    this.medalFilter = 'all';
    this.yearFilter = 'all';
    this.init();
  }

  async init() {
    this.data = await DataLoader.load('palmares.json');
    if (!this.data) return;
    this.filtered = [...this.data.resultats];
    this.renderStats();
    this.renderYears();
    this.render();
    this.setupSearch();
  }

  renderStats() {
    const el = this.container.querySelector('.palmares-stats');
    if (!el || !this.data.statistiques) return;
    const s = this.data.statistiques;
    el.innerHTML = `
      <div class="stats-grid">
        <div class="counter">
          <div class="counter-value" data-counter data-target="${s.total_medailles}" data-suffix="">0</div>
          <div class="counter-label">Médailles totales</div>
        </div>
        <div class="counter">
          <div class="counter-value medal-or" data-counter data-target="${s.ors}" data-suffix="">0</div>
          <div class="counter-label">Médailles d'or</div>
        </div>
        <div class="counter">
          <div class="counter-value medal-argent" data-counter data-target="${s.argents}" data-suffix="">0</div>
          <div class="counter-label">Médailles d'argent</div>
        </div>
        <div class="counter">
          <div class="counter-value medal-bronze" data-counter data-target="${s.bronzes}" data-suffix="">0</div>
          <div class="counter-label">Médailles de bronze</div>
        </div>
      </div>
    `;
    el.querySelectorAll('[data-counter]').forEach(c => {
      const counter = new CounterAnimation(c);
      counter.animate();
    });
  }

  renderYears() {
    const bar = this.container.querySelector('.filter-bar');
    if (!bar) return;
    const years = [...new Set(this.data.resultats.map(r => r.annee))].sort((a,b) => b - a);

    const allBtn = document.createElement('button');
    allBtn.className = 'filter-btn active';
    allBtn.textContent = 'Toutes les années';
    allBtn.dataset.year = 'all';
    bar.appendChild(allBtn);

    years.forEach(y => {
      const btn = document.createElement('button');
      btn.className = 'filter-btn';
      btn.textContent = y;
      btn.dataset.year = y;
      bar.appendChild(btn);
    });

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      bar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.yearFilter = btn.dataset.year;
      this.applyFilters();
    });
  }

  setupSearch() {
    const input = this.container.querySelector('.search-input');
    if (!input) return;
    input.addEventListener('input', (e) => {
      this.searchTerm = e.target.value.toLowerCase();
      this.applyFilters();
    });
  }

  applyFilters() {
    this.filtered = this.data.resultats.filter(r => {
      const matchYear = this.yearFilter === 'all' || r.annee === parseInt(this.yearFilter);
      const matchSearch = !this.searchTerm ||
        r.competition.toLowerCase().includes(this.searchTerm) ||
        r.athlete.toLowerCase().includes(this.searchTerm) ||
        r.categorie.toLowerCase().includes(this.searchTerm);
      return matchYear && matchSearch;
    });
    this.render();
  }

  render() {
    const tbody = this.container.querySelector('tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (this.filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-tertiary);">Aucun résultat trouvé</td></tr>';
      return;
    }

    this.filtered.forEach(r => {
      const medalClass = r.medaille === 'Or' ? 'medal-or' : r.medaille === 'Argent' ? 'medal-argent' : 'medal-bronze';
      const medalEmoji = r.medaille === 'Or' ? '🥇' : r.medaille === 'Argent' ? '🥈' : '🥉';
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><span class="${medalClass}" style="font-weight:600">${medalEmoji} ${r.medaille}</span></td>
        <td style="font-weight:500">${r.athlete}</td>
        <td>${r.competition}</td>
        <td>${r.categorie}</td>
        <td style="color:var(--text-tertiary)">${r.annee}</td>
      `;
      tbody.appendChild(row);
    });
  }
}

class ActualiteGrid {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    this.init();
  }

  async init() {
    const data = await DataLoader.load('actualite.json');
    if (!data) return;
    this.render(data.articles);
  }

  render(articles) {
    const grid = this.container.querySelector('.articles-grid');
    if (!grid) return;
    grid.innerHTML = '';

    articles.forEach(article => {
      const card = document.createElement('div');
      card.className = 'actualite-card';
      card.innerHTML = `
        <div class="actualite-image">
          <img src="${article.image}" alt="${article.titre}" loading="lazy">
        </div>
        <div class="actualite-body">
          <div class="actualite-meta">
            <span class="badge badge-accent">${article.type === 'journal' ? 'Journal' : 'Magazine'}</span>
            <span class="badge">${formatDate(article.date)}</span>
          </div>
          <h3>${article.titre}</h3>
          <p class="card-text">${article.resume}</p>
          <a href="${article.url}" class="btn btn-ghost btn-sm" style="align-self:flex-start;margin-top:auto">Lire l'article →</a>
        </div>
      `;
      grid.appendChild(card);
    });
  }
}
