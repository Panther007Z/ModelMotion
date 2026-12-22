/* Extracted from library.html; original inline script preserved verbatim. */

  import {
    supabase,
    updateAccountUI,
    getRecentlyViewed,
    clearRecentlyViewed
  } from './auth.js';

  /* =========================================================
     THEME SYNCHRONISATION
  ========================================================= */

  function applyTheme(theme) {
    if (!theme) return;

    document.documentElement.style.setProperty('--accent', theme);
  }

  window.addEventListener('storage', (event) => {
    if (event.key === 'mm_global_theme' && event.newValue) {
      applyTheme(event.newValue);
    }
  });

  /* =========================================================
     ACCOUNT BUTTON
  ========================================================= */

  const accountBtn = document.getElementById('accountTriggerBtn');

  async function refreshAccountButton() {
    try {
      if (typeof updateAccountUI === 'function') {
        await updateAccountUI();
      }
    } catch (error) {
      console.error('Could not update account button:', error);
    }

    /*
      Enforce the Library's outlined account-button appearance.
      This also prevents inline styles from auth.js from changing
      the intended appearance.
    */

    if (accountBtn && accountBtn.classList.contains('active-account')) {
      accountBtn.style.setProperty(
        'background',
        'rgba(255,255,255,.045)',
        'important'
      );

      accountBtn.style.setProperty(
        'border',
        '1.5px solid var(--accent)',
        'important'
      );

      accountBtn.style.setProperty(
        'color',
        'var(--accent)',
        'important'
      );

      accountBtn.style.setProperty('box-shadow', 'none', 'important');
      accountBtn.style.setProperty('font-weight', '800');
      accountBtn.style.setProperty('font-size', '.75rem');
    }
  }

  await refreshAccountButton();

  /* =========================================================
     MODEL CATALOGUE
  ========================================================= */

  function modelPageUrl(modelId) {
  return `${encodeURIComponent(modelId)}.html`;
}

const modelCatalog = [
    {
      name: 'McLaren MP4/4',
      category: 'Motorsport',
      file: 'mclaren-mp4-4',
      image: 'mp4-4-car.png',
      subtitle: 'Formula 1 · 1988',
      added: 1
    }
  ];

  const MAX_RECENT_MODELS = 4;

  const searchForm = document.getElementById('headerSearchForm');
  const searchInput = document.getElementById('headerSearchInput');
  const searchPopup = document.getElementById('headerSearchPopup');
  const searchClearBtn = document.getElementById('searchClearBtn');

  const libraryGrid = document.getElementById('libraryGrid');

  const cards = Array.from(
    document.querySelectorAll('.library-grid .model-card')
  );

  const filterButtons = document.querySelectorAll('.filter-button');
  const emptyState = document.getElementById('emptyState');
  const moreModels = document.getElementById('moreModels');
  const sortSelect = document.getElementById('sortSelect');

  const recentSection = document.getElementById('recentSection');
  const recentGrid = document.getElementById('recentGrid');
  const clearRecentBtn = document.getElementById('clearRecentBtn');
  const recentDescription = document.getElementById('recentDescription');

  let activeFilter = 'all';
  let activeSearch = '';

  let recentModelsCache = [];
  let currentUserId = null;
  let recentLoadVersion = 0;
  let recentHistoryLoaded = false;

  /* =========================================================
     RECENTLY VIEWED — SUPABASE
  ========================================================= */

  /*
    Supabase rows are expected to contain:
      user_id
      model_id
      viewed_at

    Only models that exist in the local catalogue are rendered.
    This allows the database to contain history for models that
    might not currently be displayed in this catalogue.
  */

  function normalizeRecentRows(rows) {
    if (!Array.isArray(rows)) return [];

    const validRows = rows
      .map(row => {
        if (!row) return null;

        const id = row.model_id || row.id;

        if (
          typeof id !== 'string' ||
          !modelCatalog.some(model => model.file === id)
        ) {
          return null;
        }

        return {
          id,
          viewedAt: row.viewed_at
            ? new Date(row.viewed_at).getTime()
            : Number(row.viewedAt) || 0
        };
      })
      .filter(Boolean);

    const uniqueRows = [];

    for (const row of validRows) {
      const existing = uniqueRows.find(item => item.id === row.id);

      if (!existing) {
        uniqueRows.push(row);
      } else if (row.viewedAt > existing.viewedAt) {
        existing.viewedAt = row.viewedAt;
      }
    }

    return uniqueRows
      .sort((a, b) => b.viewedAt - a.viewedAt)
      .slice(0, MAX_RECENT_MODELS);
  }

  function getRecentModels() {
    return recentModelsCache;
  }

  async function loadRecentlyViewed() {
    const thisLoad = ++recentLoadVersion;

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        currentUserId = null;
        recentModelsCache = [];
        recentHistoryLoaded = true;
        renderRecentlyViewed();
        sortCards();
        return;
      }

      currentUserId = user.id;

      const rows = await getRecentlyViewed(MAX_RECENT_MODELS);

      /*
        Prevent an older request from overwriting newer account
        state if the user signs out or switches accounts while
        the request is still running.
      */

      if (thisLoad !== recentLoadVersion) return;

      const {
        data: { user: latestUser }
      } = await supabase.auth.getUser();

      if (!latestUser || latestUser.id !== currentUserId) return;

      recentModelsCache = normalizeRecentRows(rows);
      recentHistoryLoaded = true;

      renderRecentlyViewed();
      sortCards();

    } catch (error) {
      console.error('Could not load recently viewed models:', error);

      if (thisLoad !== recentLoadVersion) return;

      recentModelsCache = [];
      recentHistoryLoaded = true;

      renderRecentlyViewed();
      sortCards();
    }
  }

  function renderRecentlyViewed() {
    if (!recentSection || !recentGrid) return;

    const recent = getRecentModels();

    if (recent.length === 0) {
      recentSection.classList.remove('visible');
      recentGrid.innerHTML = '';

      if (recentDescription) {
        recentDescription.textContent = currentUserId
          ? 'Models you open will appear here.'
          : 'Sign in to sync your recently viewed models across devices.';
      }

      return;
    }

    const models = recent
      .map(item => modelCatalog.find(model => model.file === item.id))
      .filter(Boolean);

    if (models.length === 0) {
      recentSection.classList.remove('visible');
      recentGrid.innerHTML = '';
      return;
    }

    recentGrid.innerHTML = models.map(model => `
      <a
        href="${modelPageUrl(model.file)}"
        class="recent-card"
        data-model-open="${model.file}"
      >
        <div class="recent-thumb">
          <img
            src="${model.image}"
            alt="${model.name}"
            loading="lazy"
          />
        </div>

        <div class="recent-copy">
          <strong>${model.name}</strong>
          <span>${model.category} · ${model.subtitle}</span>
        </div>
      </a>
    `).join('');

    recentSection.classList.add('visible');

    if (recentDescription) {
      recentDescription.textContent = 'Pick up where you left off on any device.';
    }
  }

  /* =========================================================
     FAVOURITES — SYNCED THROUGH SUPABASE AUTH METADATA
  ========================================================= */

  const favoriteSection = document.getElementById('favoriteSection');
  const favoriteGrid = document.getElementById('favoriteGrid');
  const favoriteDescription = document.getElementById('favoriteDescription');
  let favoriteModelIds = [];
  let favoriteLoadVersion = 0;

  function renderFavorites() {
    if (!favoriteSection || !favoriteGrid) return;
    const models = favoriteModelIds
      .map(id => modelCatalog.find(model => model.file === id))
      .filter(Boolean);

    favoriteGrid.innerHTML = models.map(model =>
      '<div class="favorite-card">' +
        '<img src="' + model.image + '" alt="" loading="lazy">' +
        '<div class="favorite-card-copy">' +
          '<a href="' + modelPageUrl(model.file) + '">' + model.name + '</a>' +
          '<span>' + model.category + ' · ' + model.subtitle + '</span>' +
        '</div>' +
        '<button type="button" class="favorite-remove" data-remove-favorite="' + model.file + '" aria-label="Remove ' + model.name + ' from favourites" title="Remove favourite">★</button>' +
      '</div>'
    ).join('');

    favoriteSection.classList.toggle('visible', !!currentUserId);
    if (favoriteDescription) {
      favoriteDescription.textContent = currentUserId
        ? (models.length ? 'Your saved models, synced to your account.' : 'No favourites yet. Save a model from the 3D Viewer.')
        : 'Sign in to sync your favourites across devices.';
    }
  }

  async function loadFavorites() {
    const version = ++favoriteLoadVersion;
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (version !== favoriteLoadVersion) return;
      currentUserId = user?.id || null;
      const ids = user?.user_metadata?.favorite_models;
      favoriteModelIds = Array.isArray(ids)
        ? ids.filter(id => modelCatalog.some(model => model.file === id))
        : [];
    } catch (error) {
      console.warn('Could not load favourites:', error);
      favoriteModelIds = [];
    }
    renderFavorites();
  }

  favoriteGrid?.addEventListener('click', async event => {
    const button = event.target.closest('[data-remove-favorite]');
    if (!button) return;
    const id = button.dataset.removeFavorite;
    button.disabled = true;
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!user) throw new Error('Sign in to manage favourites.');
      const next = favoriteModelIds.filter(item => item !== id);
      const { data, error: updateError } = await supabase.auth.updateUser({
        data: { favorite_models: next }
      });
      if (updateError) throw updateError;
      favoriteModelIds = Array.isArray(data.user?.user_metadata?.favorite_models)
        ? data.user.user_metadata.favorite_models : next;
      renderFavorites();
    } catch (error) {
      console.error('Could not remove favourite:', error);
      button.disabled = false;
      button.title = 'Could not remove favourite';
    }
  });

  loadFavorites();

  /* =========================================================
     CLEAR CLOUD HISTORY
  ========================================================= */

  if (clearRecentBtn) {
    clearRecentBtn.addEventListener('click', async () => {
      if (!currentUserId) {
        recentModelsCache = [];
        renderRecentlyViewed();
        return;
      }

      clearRecentBtn.disabled = true;
      clearRecentBtn.textContent = 'Clearing...';

      try {
        await clearRecentlyViewed();

        recentModelsCache = [];

        renderRecentlyViewed();
        sortCards();

        clearRecentBtn.textContent = 'Cleared';

        setTimeout(() => {
          clearRecentBtn.textContent = 'Clear history';
        }, 1400);

      } catch (error) {
        console.error('Could not clear recently viewed history:', error);

        clearRecentBtn.textContent = 'Could not clear';

        setTimeout(() => {
          clearRecentBtn.textContent = 'Clear history';
        }, 1800);

      } finally {
        clearRecentBtn.disabled = false;
      }
    });
  }

  /* =========================================================
     AUTHENTICATION STATE CHANGES
  ========================================================= */

  supabase.auth.onAuthStateChange((event, session) => {
    const nextUserId = session?.user?.id || null;

    /*
      Refresh account UI after sign-in, sign-out or token refresh.
      Only reload history when the actual account changes or the
      user signs in again.
    */

    refreshAccountButton();
    loadFavorites();

    if (
      nextUserId !== currentUserId ||
      event === 'SIGNED_IN' ||
      event === 'SIGNED_OUT'
    ) {
      currentUserId = nextUserId;
      recentModelsCache = [];
      recentHistoryLoaded = false;

      if (!nextUserId) {
        recentLoadVersion++;
        recentHistoryLoaded = true;
        renderRecentlyViewed();
        sortCards();
      } else {
        loadRecentlyViewed();
      }
    }
  });

  /* =========================================================
     SEARCH HELPERS
  ========================================================= */

  function updateClearButton() {
    if (!searchClearBtn || !searchInput) return;

    searchClearBtn.classList.toggle(
      'visible',
      searchInput.value.length > 0
    );
  }

  function closeSearchPopup() {
    if (!searchPopup || !searchInput) return;

    searchPopup.style.display = 'none';
    searchInput.setAttribute('aria-expanded', 'false');
  }

  function openSearchPopup() {
    if (!searchPopup || !searchInput) return;

    searchPopup.style.display = 'block';
    searchInput.setAttribute('aria-expanded', 'true');
  }

  function findMatchingModels(query) {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) return [];

    return modelCatalog.filter(model =>
      model.name.toLowerCase().includes(normalizedQuery) ||
      model.category.toLowerCase().includes(normalizedQuery) ||
      model.subtitle.toLowerCase().includes(normalizedQuery)
    );
  }

  function renderSearchResults(query) {
    if (!searchPopup) return;

    const filtered = findMatchingModels(query);

    let resultsHTML = '';

    if (filtered.length > 0) {
      resultsHTML = `
        <div class="search-popup-heading">
          <span>Matching models</span>
          <span class="search-popup-count">
            ${filtered.length} result${filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        ${filtered.map(model => `
          <button
            type="button"
            class="search-result-item"
            data-model="${model.file}"
            role="option"
            aria-label="Open ${model.name}"
          >
            <span class="search-result-thumb">
              <img src="${model.image}" alt="" />
            </span>

            <span class="search-result-copy">
              <span class="search-result-name">${model.name}</span>
              <span class="search-result-category">${model.category} · ${model.subtitle}</span>
            </span>

            <span class="search-result-arrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14"/>
                <path d="m12 5 7 7-7 7"/>
              </svg>
            </span>
          </button>
        `).join('')}
      `;
    } else {
      resultsHTML = `
        <div class="search-popup-heading">
          <span>Search results</span>
          <span class="search-popup-count">0 results</span>
        </div>

        <div class="search-no-results">
          <strong>No matching models</strong>
          <span>Try searching for another model or category.</span>
        </div>
      `;
    }

    const footerHTML = `
      <div class="search-popup-footer">
        <span class="search-popup-footer-icon">
          <svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
        </span>
        <span>More models coming soon</span>
      </div>
    `;

    searchPopup.innerHTML = resultsHTML + footerHTML;

    searchPopup.querySelectorAll('.search-result-item').forEach(item => {
      item.addEventListener('click', () => {
        const modelId = item.dataset.model;

        if (!modelCatalog.some(model => model.file === modelId)) return;

        /*
          Do not write history here. The Viewer records the model
          only after the 3D model has successfully loaded.
        */

        window.location.href =
          modelPageUrl(modelId);
      });
    });

    openSearchPopup();
  }

  /* =========================================================
     SEARCH INPUT
  ========================================================= */

  if (searchInput && searchPopup) {
    searchInput.addEventListener('input', (event) => {
      const query = event.target.value.trim().toLowerCase();

      activeSearch = query;

      updateClearButton();
      updateLibrary();

      if (!query) {
        closeSearchPopup();
        searchPopup.innerHTML = '';
        return;
      }

      renderSearchResults(query);
    });

    searchInput.addEventListener('focus', () => {
      const query = searchInput.value.trim().toLowerCase();

      if (query) {
        renderSearchResults(query);
      }
    });

    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeSearchPopup();
        searchInput.blur();
      }

      if (event.key === 'Enter') {
        const firstResult = searchPopup.querySelector('.search-result-item');

        if (firstResult && searchPopup.style.display === 'block') {
          event.preventDefault();
          firstResult.click();
        }
      }
    });

    document.addEventListener('click', (event) => {
      if (
        !searchInput.contains(event.target) &&
        !searchPopup.contains(event.target)
      ) {
        closeSearchPopup();
      }
    });
  }

  /* =========================================================
     CLEAR SEARCH
  ========================================================= */

  if (searchClearBtn && searchInput) {
    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      activeSearch = '';

      updateClearButton();
      updateLibrary();

      searchPopup.innerHTML = '';
      closeSearchPopup();

      searchInput.focus();

      const url = new URL(window.location.href);
      url.searchParams.delete('q');
      window.history.replaceState({}, '', url);
    });
  }

  /* =========================================================
     SEARCH FORM
  ========================================================= */

  if (searchForm) {
    searchForm.addEventListener('submit', (event) => {
      const query = searchInput.value.trim();

      if (!query) {
        event.preventDefault();
        closeSearchPopup();
        return;
      }

      const matchingModel = findMatchingModels(query)[0];

      if (matchingModel) {
        event.preventDefault();

        window.location.href =
          modelPageUrl(matchingModel.file);
      }
    });
  }

  /* =========================================================
     COLLECTION FILTERS
  ========================================================= */

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      filterButtons.forEach(item => item.classList.remove('active'));

      button.classList.add('active');

      activeFilter = button.dataset.filter;

      updateLibrary();
    });
  });

  /* =========================================================
     SORTING
  ========================================================= */

  function sortCards() {
    const sortMode = sortSelect?.value || 'newest';

    const sortedCards = [...cards].sort((a, b) => {
      const nameA = (a.dataset.name || '').toLowerCase();
      const nameB = (b.dataset.name || '').toLowerCase();

      const modelA = modelCatalog.find(model => model.file === a.dataset.modelId);
      const modelB = modelCatalog.find(model => model.file === b.dataset.modelId);

      if (sortMode === 'az') {
        return nameA.localeCompare(nameB);
      }

      if (sortMode === 'za') {
        return nameB.localeCompare(nameA);
      }

      if (sortMode === 'oldest') {
        return (modelA?.added || 0) - (modelB?.added || 0);
      }

      if (sortMode === 'recent') {
        const recent = getRecentModels();

        const indexA = recent.findIndex(item => item.id === a.dataset.modelId);
        const indexB = recent.findIndex(item => item.id === b.dataset.modelId);

        const positionA = indexA === -1 ? 999 : indexA;
        const positionB = indexB === -1 ? 999 : indexB;

        return positionA - positionB;
      }

      return (modelB?.added || 0) - (modelA?.added || 0);
    });

    sortedCards.forEach(card => {
      libraryGrid.insertBefore(card, emptyState);
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      sortCards();
      updateLibrary();
    });
  }

  /* =========================================================
     LIBRARY FILTERING
  ========================================================= */

  function updateLibrary() {
    let visibleCount = 0;

    cards.forEach(card => {
      const name = (card.dataset.name || '').toLowerCase();
      const category = card.dataset.category || '';

      const model = modelCatalog.find(
        item => item.file === card.dataset.modelId
      );

      const subtitle = model?.subtitle?.toLowerCase() || '';

      const matchesSearch =
        !activeSearch ||
        name.includes(activeSearch) ||
        category.toLowerCase().includes(activeSearch) ||
        subtitle.includes(activeSearch);

      const matchesCategory =
        activeFilter === 'all' ||
        category === activeFilter;

      const visible = matchesSearch && matchesCategory;

      card.style.display = visible ? '' : 'none';

      if (visible) visibleCount++;
    });

    const count = document.getElementById('catalogueStatus');

    if (count) {
      count.textContent =
        `${String(visibleCount).padStart(2, '0')} model${visibleCount === 1 ? '' : 's'} in catalogue`;
    }

    if (emptyState) {
      emptyState.style.display =
        visibleCount === 0 ? 'block' : 'none';
    }

    if (moreModels) {
      moreModels.style.display =
        visibleCount > 0 ? 'flex' : 'none';
    }
  }

  /* =========================================================
     DYNAMIC MODEL AND COLLECTION COUNTS
  ========================================================= */

  function updateCatalogueCounts() {
    const totalModels = modelCatalog.length;

    const collections = new Set(
      modelCatalog.map(model => model.category)
    );

    const modelCount = document.getElementById('totalModelCount');
    const collectionCount = document.getElementById('totalCollectionCount');

    if (modelCount) {
      modelCount.textContent = String(totalModels).padStart(2, '0');
    }

    if (collectionCount) {
      collectionCount.textContent = String(collections.size).padStart(2, '0');
    }
  }

  /* =========================================================
     URL SEARCH SUPPORT
  ========================================================= */

  const urlParams = new URLSearchParams(window.location.search);
  const qParam = urlParams.get('q');

  if (qParam && searchInput) {
    searchInput.value = qParam;
    activeSearch = qParam.trim().toLowerCase();

    updateClearButton();
    updateLibrary();

    if (activeSearch) {
      renderSearchResults(activeSearch);
    }
  } else {
    updateClearButton();
  }

  /* =========================================================
     INITIALISE LIBRARY
  ========================================================= */

  updateCatalogueCounts();
  updateLibrary();
  sortCards();

  /*
    Fetch history from Supabase on initial page load.
    The auth listener above handles later sign-ins and sign-outs.
  */

  loadRecentlyViewed();

