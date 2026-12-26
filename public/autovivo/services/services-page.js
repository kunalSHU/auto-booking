(function () {
  const filterBar = document.getElementById('filter-bar');
  const grid = document.getElementById('services-grid');
  const resultsCount = document.getElementById('results-count');
  const showMoreWrap = document.getElementById('show-more-wrap');
  const showMoreButton = document.getElementById('show-more-btn');
  const searchInput = document.getElementById('search-input');
  const pageSize = window.matchMedia('(max-width: 640px)').matches ? 10 : 16;
  let services = [];
  let activeCategory = 'All';
  let searchQuery = '';
  let shown = pageSize;

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function serviceImageUrl(name) {
    const fileName = String(name).trim().replace(/\s*\/\s*/g, '  ');
    return `/autovivo/services/service_images/${encodeURIComponent(fileName)}.jpeg`;
  }

  function buildFilters() {
    const categories = ['All', ...new Set(services.map(service => service.cat).filter(Boolean))];
    filterBar.innerHTML = categories.map(category => {
      const sample = services.find(service => service.cat === category);
      const image = sample ? `<img src="${serviceImageUrl(sample.name)}" alt="" width="96" height="72" loading="lazy" decoding="async" onerror="this.hidden=true">` : '';
      return `<button type="button" class="filter-pill cat-tile${category === 'All' ? ' active' : ''}" data-cat="${escapeHtml(category)}" aria-pressed="${category === 'All'}">
        <span class="cat-thumb" aria-hidden="true">${image}</span>
        <span class="cat-label">${category === 'All' ? 'All services' : escapeHtml(category)}</span>
      </button>`;
    }).join('');
  }

  function render() {
    const query = searchQuery.toLowerCase().trim();
    const filtered = services.filter(service => {
      const categoryMatches = activeCategory === 'All' || service.cat === activeCategory;
      const text = `${service.name} ${service.cat} ${service.desc}`.toLowerCase();
      return categoryMatches && (!query || text.includes(query));
    });
    const ordered = activeCategory === 'All'
      ? [
          ...filtered.filter(service => service.cat === 'Packages'),
          ...filtered.filter(service => service.cat !== 'Packages')
        ]
      : filtered;
    const visible = ordered.slice(0, shown);
    const remaining = filtered.length - visible.length;

    resultsCount.innerHTML = remaining > 0
      ? `Showing <strong>${visible.length}</strong> of ${filtered.length} services`
      : `<strong>${filtered.length}</strong> service${filtered.length === 1 ? '' : 's'}`;
    showMoreWrap.hidden = remaining <= 0;
    if (remaining > 0) {
      showMoreButton.textContent = `Show ${Math.min(pageSize, remaining)} more services (${remaining} left)`;
    }

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state">
        <h3>No services found</h3>
        <p>Try a different search term or category.</p>
      </div>`;
      return;
    }

    grid.innerHTML = visible.map((service, index) => {
      const description = service.desc
        ? `<p class="svc-desc">${escapeHtml(service.desc)}</p>`
        : '';
      const time = service.time
        ? `<p class="svc-meta${service.time.includes('$') ? ' is-price' : ''}"><span>${escapeHtml(service.time)}</span></p>`
        : '';
      return `<article class="svc-card" style="animation-delay:${Math.min((index % pageSize) * 30, 300)}ms">
        <a class="svc-photo" href="/select-vehicle" tabindex="-1" aria-hidden="true">
          <img src="${serviceImageUrl(service.name)}" width="800" height="600" alt="${escapeHtml(service.name)}" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async" onerror="this.hidden=true">
          <span class="svc-photo-badge">${escapeHtml(service.cat)}</span>
        </a>
        <div class="svc-card-body">
          <h3 class="svc-name">${escapeHtml(service.name)}</h3>
          ${description}
          ${time}
          <a href="/select-vehicle" class="svc-book" aria-label="Book ${escapeHtml(service.name)}">
            Book
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </a>
        </div>
      </article>`;
    }).join('');
  }

  showMoreButton.addEventListener('click', () => {
    const previousCount = shown;
    shown += pageSize;
    render();
    const next = grid.querySelectorAll('.svc-card')[previousCount];
    if (next) next.querySelector('a, button')?.focus({ preventScroll: true });
  });

  filterBar.addEventListener('click', event => {
    const button = event.target.closest('.filter-pill');
    if (!button) return;
    activeCategory = button.dataset.cat;
    filterBar.querySelectorAll('.filter-pill').forEach(pill => {
      const active = pill === button;
      pill.classList.toggle('active', active);
      pill.setAttribute('aria-pressed', String(active));
    });
    shown = pageSize;
    render();
  });

  searchInput.addEventListener('input', event => {
    searchQuery = event.target.value;
    shown = pageSize;
    render();
  });

  fetch('/api/public/services/universal')
    .then(response => {
      if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data.services)) throw new Error('Catalog response did not contain a service list');
      services = data.services.filter(service =>
        service &&
        typeof service.name === 'string' &&
        typeof service.cat === 'string'
      );
      buildFilters();
      render();
    })
    .catch(error => {
      console.error('Unable to load universal services:', error);
      resultsCount.textContent = 'Services are temporarily unavailable.';
      grid.innerHTML = `<div class="empty-state">
        <h3>Unable to load services</h3>
        <p>Please refresh the page or try again later.</p>
      </div>`;
      showMoreWrap.hidden = true;
    });
})();
