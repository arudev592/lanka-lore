import { CATEGORIES, CATEGORY_ORDER, getCategory } from './categories.js';
import { APP_CONFIG } from './config.js';
import {
  SRI_LANKA_CENTER,
  SRI_LANKA_DEFAULT_ZOOM,
  SRI_LANKA_GEOJSON,
  SRI_LANKA_MAX_BOUNDS,
  SRI_LANKA_OUTLINE,
  isNearSriLanka,
  suggestLocationName
} from './sri-lanka-geo.js';
import {
  addUserStory,
  buildGitHubSubmissionUrl,
  deleteUserStory,
  getAllStories,
  importStoriesFromJson
} from './storage.js';

const state = {
  stories: [],
  activeCategories: new Set(CATEGORY_ORDER),
  searchQuery: '',
  selectedStoryId: null,
  selectedFormCategory: 'legend',
  isPinDropMode: false,
  mapEngine: 'leaflet', // 'leaflet' | 'svg-fallback'
  leafletMap: null,
  markerLayer: null,
  markersById: new Map(),
  tempMarker: null
};

const dom = {
  appTitle: document.getElementById('app-title'),
  pinSummary: document.getElementById('pin-summary'),
  mapStage: document.querySelector('.map-stage'),
  mapEl: document.getElementById('map'),
  fallbackMapEl: document.getElementById('fallback-map'),
  searchInput: document.getElementById('search-input'),
  btnBrowseList: document.getElementById('btn-browse-list'),
  btnResetView: document.getElementById('btn-reset-view'),
  btnDataMenu: document.getElementById('btn-data-menu'),
  dataDropdown: document.getElementById('data-dropdown'),
  btnExportJson: document.getElementById('btn-export-json'),
  inputImportJson: document.getElementById('input-import-json'),
  btnAddPin: document.getElementById('btn-add-pin'),
  pinModeBanner: document.getElementById('pin-mode-banner'),
  btnCancelPinMode: document.getElementById('btn-cancel-pin-mode'),
  categoryBar: document.getElementById('category-bar'),
  listDrawer: document.getElementById('list-drawer'),
  listCount: document.getElementById('list-count'),
  btnCloseList: document.getElementById('btn-close-list'),
  storyListItems: document.getElementById('story-list-items'),
  storyReader: document.getElementById('story-reader'),
  readerCategoryBadge: document.getElementById('reader-category-badge'),
  btnPrevStory: document.getElementById('btn-prev-story'),
  btnNextStory: document.getElementById('btn-next-story'),
  btnCloseReader: document.getElementById('btn-close-reader'),
  readerTitle: document.getElementById('reader-title'),
  readerLocation: document.getElementById('reader-location'),
  readerEra: document.getElementById('reader-era'),
  readerAuthor: document.getElementById('reader-author'),
  readerCoords: document.getElementById('reader-coords'),
  readerBody: document.getElementById('reader-body'),
  btnCopyLink: document.getElementById('btn-copy-link'),
  btnGithubSubmit: document.getElementById('btn-github-submit'),
  btnDeleteStory: document.getElementById('btn-delete-story'),
  addModalBackdrop: document.getElementById('add-modal-backdrop'),
  modalCoordsLabel: document.getElementById('modal-coords-label'),
  btnCloseModal: document.getElementById('btn-close-modal'),
  storyForm: document.getElementById('story-form'),
  formCategoryPicker: document.getElementById('form-category-picker'),
  inputTitle: document.getElementById('input-title'),
  inputLocation: document.getElementById('input-location'),
  inputAuthor: document.getElementById('input-author'),
  inputEra: document.getElementById('input-era'),
  inputStory: document.getElementById('input-story'),
  inputLat: document.getElementById('input-lat'),
  inputLng: document.getElementById('input-lng'),
  btnRepickLocation: document.getElementById('btn-repick-location'),
  toast: document.getElementById('toast')
};

let toastTimer = null;

function init() {
  dom.appTitle.textContent = APP_CONFIG.appName;
  state.stories = getAllStories();

  initMap();
  renderCategoryBar();
  renderFormCategoryPicker();
  bindEvents();
  refreshAllViews();

  // Support opening a story directly via #story=<id>
  openStoryFromHash();
}

/* ============================================================================
   Map Initialization (Leaflet + CartoDB Dark Matter, with Offline SVG Fallback)
============================================================================ */
function initMap() {
  if (typeof window.L !== 'undefined') {
    state.mapEngine = 'leaflet';
    const map = window.L.map(dom.mapEl, {
      center: SRI_LANKA_CENTER,
      zoom: SRI_LANKA_DEFAULT_ZOOM,
      minZoom: 7,
      maxZoom: 16,
      maxBounds: SRI_LANKA_MAX_BOUNDS,
      maxBoundsViscosity: 0.75,
      zoomControl: false,
      worldCopyJump: false
    });

    window.L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Subtle dark vector silhouette beneath/alongside tiles so Sri Lanka always looks crisp
    window.L.geoJSON(SRI_LANKA_GEOJSON, {
      style: {
        color: '#334155',
        weight: 1.5,
        opacity: 0.65,
        fillColor: '#0f172a',
        fillOpacity: 0.45
      },
      interactive: false
    }).addTo(map);

    // Dark basemap tiles (CartoDB Dark Matter)
    window.L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap &copy; CARTO'
    }).addTo(map);

    state.markerLayer = window.L.layerGroup().addTo(map);
    state.leafletMap = map;

    map.on('click', (event) => {
      if (!state.isPinDropMode) return;
      handleMapPick(event.latlng.lat, event.latlng.lng);
    });
  } else {
    // Graceful offline / CDN-blocked fallback: interactive dark SVG map of Sri Lanka
    state.mapEngine = 'svg-fallback';
    dom.mapEl.classList.add('hidden');
    dom.fallbackMapEl.classList.remove('hidden');
    dom.fallbackMapEl.setAttribute('aria-hidden', 'false');
    renderFallbackSvgMap();
  }
}

/* Geographic projection helpers for SVG fallback map */
const SVG_BOUNDS = { minLng: 79.2, maxLng: 82.2, minLat: 5.7, maxLat: 10.0 };

function projectToSvgPercent(lat, lng) {
  const xPct = ((lng - SVG_BOUNDS.minLng) / (SVG_BOUNDS.maxLng - SVG_BOUNDS.minLng)) * 100;
  const yPct = ((SVG_BOUNDS.maxLat - lat) / (SVG_BOUNDS.maxLat - SVG_BOUNDS.minLat)) * 100;
  return { xPct, yPct };
}

function unprojectFromSvgClick(clientX, clientY) {
  const rect = dom.fallbackMapEl.getBoundingClientRect();
  const xRatio = (clientX - rect.left) / rect.width;
  const yRatio = (clientY - rect.top) / rect.height;
  const lng = SVG_BOUNDS.minLng + xRatio * (SVG_BOUNDS.maxLng - SVG_BOUNDS.minLng);
  const lat = SVG_BOUNDS.maxLat - yRatio * (SVG_BOUNDS.maxLat - SVG_BOUNDS.minLat);
  return { lat, lng };
}

function renderFallbackSvgMap() {
  const points = SRI_LANKA_OUTLINE.map(([lng, lat]) => {
    const { xPct, yPct } = projectToSvgPercent(lat, lng);
    return `${(xPct * 10).toFixed(1)},${(yPct * 10).toFixed(1)}`;
  }).join(' ');

  dom.fallbackMapEl.innerHTML = `
    <svg class="island-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet">
      <defs>
        <radialGradient id="islandGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1e293b" stop-opacity="0.95" />
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0.95" />
        </radialGradient>
      </defs>
      <polygon
        points="${points}"
        fill="url(#islandGlow)"
        stroke="#38bdf8"
        stroke-opacity="0.32"
        stroke-width="3"
        stroke-linejoin="round"
      />
    </svg>
    <div id="fallback-pins-layer"></div>
  `;

  dom.fallbackMapEl.addEventListener('click', (e) => {
    if (!state.isPinDropMode) return;
    if (e.target.closest('.lore-pin')) return;
    const { lat, lng } = unprojectFromSvgClick(e.clientX, e.clientY);
    handleMapPick(lat, lng);
  });
}

/* ============================================================================
   Filtering & Rendering Markers
============================================================================ */
function getFilteredStories() {
  const query = state.searchQuery.trim().toLowerCase();
  return state.stories.filter((story) => {
    if (!state.activeCategories.has(story.category)) return false;
    if (!query) return true;
    return (
      story.title.toLowerCase().includes(query) ||
      story.location.toLowerCase().includes(query) ||
      story.story.toLowerCase().includes(query) ||
      (story.author && story.author.toLowerCase().includes(query))
    );
  });
}

function refreshAllViews() {
  const visible = getFilteredStories();
  updateSummaryHeader(visible.length, state.stories.length);
  renderCategoryCounts();
  renderMapMarkers(visible);
  renderStoryDirectory(visible);
}

function updateSummaryHeader(visibleCount, totalCount) {
  if (visibleCount === totalCount) {
    dom.pinSummary.textContent = `${totalCount} stories pinned across Sri Lanka`;
  } else {
    dom.pinSummary.textContent = `Showing ${visibleCount} of ${totalCount} stories`;
  }
}

function createPinHtml(story, isSelected) {
  const cat = getCategory(story.category);
  return `
    <div
      class="lore-pin ${isSelected ? 'is-active' : ''}"
      style="--pin-color: ${cat.color}; --pin-glow: ${cat.glow};"
      role="button"
      aria-label="${escapeHtml(story.title)} (${escapeHtml(cat.singular)})"
    >
      ${cat.iconSvg}
    </div>
  `;
}

function renderMapMarkers(visibleStories) {
  if (state.mapEngine === 'leaflet' && state.markerLayer) {
    state.markerLayer.clearLayers();
    state.markersById.clear();

    for (const story of visibleStories) {
      const cat = getCategory(story.category);
      const isSelected = story.id === state.selectedStoryId;

      const icon = window.L.divIcon({
        className: 'lore-marker-wrapper',
        html: createPinHtml(story, isSelected),
        iconSize: [38, 44],
        iconAnchor: [19, 41]
      });

      const marker = window.L.marker([story.lat, story.lng], {
        icon,
        zIndexOffset: isSelected ? 900 : 0
      });

      marker.bindTooltip(
        `<div class="tooltip-title">${escapeHtml(story.title)}</div>` +
        `<div class="tooltip-sub">${escapeHtml(cat.singular)} · ${escapeHtml(story.location)}</div>`,
        {
          direction: 'top',
          offset: [0, -34],
          className: 'lore-tooltip'
        }
      );

      marker.on('click', () => {
        if (state.isPinDropMode) return;
        openStory(story.id);
      });

      marker.addTo(state.markerLayer);
      state.markersById.set(story.id, marker);
    }
  } else {
    const pinsLayer = document.getElementById('fallback-pins-layer');
    if (!pinsLayer) return;
    pinsLayer.innerHTML = '';

    for (const story of visibleStories) {
      const { xPct, yPct } = projectToSvgPercent(story.lat, story.lng);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fallback-pin lore-marker-wrapper';
      btn.style.left = `${xPct}%`;
      btn.style.top = `${yPct}%`;
      btn.title = `${story.title} — ${story.location}`;
      btn.innerHTML = createPinHtml(story, story.id === state.selectedStoryId);
      btn.addEventListener('click', () => {
        if (state.isPinDropMode) return;
        openStory(story.id);
      });
      pinsLayer.appendChild(btn);
    }
  }
}

/* ============================================================================
   Bottom Category Filter Bar
============================================================================ */
function renderCategoryBar() {
  dom.categoryBar.innerHTML = '';

  for (const key of CATEGORY_ORDER) {
    const cat = CATEGORIES[key];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-chip is-active';
    btn.dataset.category = key;
    btn.style.setProperty('--chip-color', cat.color);
    btn.title = `${cat.description} (Click to toggle, double-click to isolate)`;

    btn.innerHTML = `
      ${cat.iconSvg}
      <span>${escapeHtml(cat.label)}</span>
      <span class="cat-count" data-count-for="${key}">0</span>
    `;

    btn.addEventListener('click', () => {
      if (state.activeCategories.has(key)) {
        // Prevent hiding every single category if it's the last active one—reset to all instead
        if (state.activeCategories.size === 1) {
          state.activeCategories = new Set(CATEGORY_ORDER);
        } else {
          state.activeCategories.delete(key);
        }
      } else {
        state.activeCategories.add(key);
      }
      syncCategoryBarState();
      refreshAllViews();
    });

    btn.addEventListener('dblclick', () => {
      state.activeCategories = new Set([key]);
      syncCategoryBarState();
      refreshAllViews();
      showToast(`Showing only ${cat.label}`);
    });

    dom.categoryBar.appendChild(btn);
  }
}

function syncCategoryBarState() {
  const chips = dom.categoryBar.querySelectorAll('.cat-chip');
  chips.forEach((chip) => {
    const cat = chip.dataset.category;
    chip.classList.toggle('is-active', state.activeCategories.has(cat));
  });
}

function renderCategoryCounts() {
  const counts = { legend: 0, ghost: 0, folk: 0, fable: 0 };
  for (const story of state.stories) {
    if (counts[story.category] !== undefined) counts[story.category]++;
  }
  for (const key of CATEGORY_ORDER) {
    const el = dom.categoryBar.querySelector(`[data-count-for="${key}"]`);
    if (el) el.textContent = String(counts[key]);
  }
}

/* ============================================================================
   Story Directory Drawer (Browse / Search)
============================================================================ */
function renderStoryDirectory(visibleStories) {
  dom.listCount.textContent = `${visibleStories.length} ${visibleStories.length === 1 ? 'story' : 'stories'}`;
  dom.storyListItems.innerHTML = '';

  if (visibleStories.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'drawer-subtitle';
    empty.style.padding = '16px';
    empty.textContent = 'No stories match your current search or category filters.';
    dom.storyListItems.appendChild(empty);
    return;
  }

  for (const story of visibleStories) {
    const cat = getCategory(story.category);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `story-list-card ${story.id === state.selectedStoryId ? 'is-selected' : ''}`;
    card.innerHTML = `
      <div class="list-card-icon" style="background: ${cat.bgTint}; color: ${cat.color};">
        ${cat.iconSvg}
      </div>
      <div>
        <div class="list-card-title">${escapeHtml(story.title)}</div>
        <div class="list-card-meta">${escapeHtml(cat.singular)} · ${escapeHtml(story.location)}</div>
      </div>
    `;
    card.addEventListener('click', () => {
      openStory(story.id);
    });
    dom.storyListItems.appendChild(card);
  }
}

/* ============================================================================
   Story Reader Panel (Click Icon -> Show Full Story)
============================================================================ */
function openStory(storyId, { panMap = true } = {}) {
  const story = state.stories.find((s) => s.id === storyId);
  if (!story) return;

  state.selectedStoryId = story.id;
  const cat = getCategory(story.category);

  dom.readerCategoryBadge.innerHTML = `${cat.iconSvg}<span>${escapeHtml(cat.singular)}</span>`;
  dom.readerCategoryBadge.style.color = cat.color;
  dom.readerCategoryBadge.style.background = cat.bgTint;
  dom.readerCategoryBadge.style.borderColor = `${cat.color}44`;

  dom.readerTitle.textContent = story.title;
  dom.readerLocation.textContent = story.location;
  dom.readerEra.textContent = story.era || 'Folklore';
  dom.readerAuthor.textContent = `By ${story.author || 'Anonymous Wanderer'}`;
  dom.readerCoords.textContent = `${story.lat.toFixed(4)}° N, ${story.lng.toFixed(4)}° E`;

  // Render full story cleanly in paragraphs
  dom.readerBody.innerHTML = '';
  const paragraphs = story.story
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const para of paragraphs) {
    const pEl = document.createElement('p');
    pEl.textContent = para;
    dom.readerBody.appendChild(pEl);
  }

  // GitHub submission link (if repo is configured)
  const ghUrl = buildGitHubSubmissionUrl(story);
  if (ghUrl && !story.isSeed) {
    dom.btnGithubSubmit.href = ghUrl;
    dom.btnGithubSubmit.classList.remove('hidden');
  } else {
    dom.btnGithubSubmit.classList.add('hidden');
  }

  // Allow deleting user-created local pins
  dom.btnDeleteStory.classList.toggle('hidden', Boolean(story.isSeed));

  dom.storyReader.classList.remove('hidden');

  if (panMap && state.leafletMap) {
    const targetZoom = Math.max(state.leafletMap.getZoom(), 10);
    state.leafletMap.flyTo([story.lat, story.lng], targetZoom, {
      duration: 0.75
    });
  }

  window.history.replaceState(null, '', `#story=${encodeURIComponent(story.id)}`);
  refreshAllViews();
}

function closeStoryReader() {
  state.selectedStoryId = null;
  dom.storyReader.classList.add('hidden');
  if (window.location.hash.startsWith('#story=')) {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  refreshAllViews();
}

function stepStory(direction) {
  const visible = getFilteredStories();
  if (!visible.length) return;
  const idx = visible.findIndex((s) => s.id === state.selectedStoryId);
  const nextIdx = idx === -1 ? 0 : (idx + direction + visible.length) % visible.length;
  openStory(visible[nextIdx].id);
}

function openStoryFromHash() {
  const hash = window.location.hash;
  if (!hash.startsWith('#story=')) return;
  const id = decodeURIComponent(hash.slice('#story='.length));
  if (state.stories.some((s) => s.id === id)) {
    openStory(id);
  }
}

/* ============================================================================
   Pin Creation Workflow ("Anyone can mark in this map")
============================================================================ */
function enterPinDropMode() {
  state.isPinDropMode = true;
  dom.mapStage.classList.add('pin-drop-active');
  dom.pinModeBanner.classList.remove('hidden');
  dom.btnAddPin.classList.add('is-active');
  dom.dataDropdown.classList.add('hidden');
}

function exitPinDropMode() {
  state.isPinDropMode = false;
  dom.mapStage.classList.remove('pin-drop-active');
  dom.pinModeBanner.classList.add('hidden');
  dom.btnAddPin.classList.remove('is-active');
}

function handleMapPick(lat, lng) {
  exitPinDropMode();

  if (!isNearSriLanka(lat, lng)) {
    showToast('Please pick a location on or near Sri Lanka.');
    enterPinDropMode();
    return;
  }

  if (state.leafletMap) {
    clearTempMarker();
    state.tempMarker = window.L.marker([lat, lng], {
      icon: window.L.divIcon({
        className: 'lore-marker-wrapper',
        html: '<div class="temp-drop-pin"></div>',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      })
    }).addTo(state.leafletMap);
  }

  dom.inputLat.value = lat.toFixed(5);
  dom.inputLng.value = lng.toFixed(5);
  dom.modalCoordsLabel.textContent = `Pinned at ${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;

  if (!dom.inputLocation.value.trim()) {
    dom.inputLocation.value = suggestLocationName(lat, lng);
  }

  dom.addModalBackdrop.classList.remove('hidden');
  dom.inputTitle.focus();
}

function clearTempMarker() {
  if (state.tempMarker && state.leafletMap) {
    state.leafletMap.removeLayer(state.tempMarker);
    state.tempMarker = null;
  }
}

function closeAddModal({ keepFormValues = false } = {}) {
  dom.addModalBackdrop.classList.add('hidden');
  clearTempMarker();
  if (!keepFormValues) {
    dom.storyForm.reset();
    selectFormCategory('legend');
  }
}

function renderFormCategoryPicker() {
  dom.formCategoryPicker.innerHTML = '';
  for (const key of CATEGORY_ORDER) {
    const cat = CATEGORIES[key];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `picker-option ${key === state.selectedFormCategory ? 'is-selected' : ''}`;
    btn.dataset.category = key;
    btn.style.setProperty('--opt-color', cat.color);
    btn.innerHTML = `${cat.iconSvg}<span>${escapeHtml(cat.singular)}</span>`;
    btn.addEventListener('click', () => selectFormCategory(key));
    dom.formCategoryPicker.appendChild(btn);
  }
}

function selectFormCategory(key) {
  state.selectedFormCategory = key;
  const options = dom.formCategoryPicker.querySelectorAll('.picker-option');
  options.forEach((opt) => {
    opt.classList.toggle('is-selected', opt.dataset.category === key);
  });
}

/* ============================================================================
   Event Bindings & Data Export/Import
============================================================================ */
function bindEvents() {
  dom.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    refreshAllViews();
  });

  dom.btnBrowseList.addEventListener('click', () => {
    dom.listDrawer.classList.toggle('hidden');
  });

  dom.btnCloseList.addEventListener('click', () => {
    dom.listDrawer.classList.add('hidden');
  });

  dom.btnResetView.addEventListener('click', () => {
    if (state.leafletMap) {
      state.leafletMap.flyTo(SRI_LANKA_CENTER, SRI_LANKA_DEFAULT_ZOOM, { duration: 0.65 });
    }
  });

  dom.btnAddPin.addEventListener('click', () => {
    if (state.isPinDropMode) {
      exitPinDropMode();
    } else {
      enterPinDropMode();
    }
  });

  dom.btnCancelPinMode.addEventListener('click', exitPinDropMode);

  dom.btnCloseReader.addEventListener('click', closeStoryReader);
  dom.btnPrevStory.addEventListener('click', () => stepStory(-1));
  dom.btnNextStory.addEventListener('click', () => stepStory(1));

  dom.btnCopyLink.addEventListener('click', async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Story link copied to clipboard');
    } catch {
      showToast('Copy the URL from your browser address bar');
    }
  });

  dom.btnDeleteStory.addEventListener('click', () => {
    if (!state.selectedStoryId) return;
    const target = state.stories.find((s) => s.id === state.selectedStoryId);
    if (!target || target.isSeed) return;

    deleteUserStory(target.id);
    state.stories = getAllStories();
    closeStoryReader();
    showToast(`Removed "${target.title}"`);
  });

  dom.btnCloseModal.addEventListener('click', () => closeAddModal());

  dom.btnRepickLocation.addEventListener('click', () => {
    closeAddModal({ keepFormValues: true });
    enterPinDropMode();
  });

  dom.addModalBackdrop.addEventListener('click', (e) => {
    if (e.target === dom.addModalBackdrop) closeAddModal();
  });

  dom.storyForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const created = addUserStory({
      title: dom.inputTitle.value,
      category: state.selectedFormCategory,
      location: dom.inputLocation.value,
      author: dom.inputAuthor.value,
      era: dom.inputEra.value,
      story: dom.inputStory.value,
      lat: dom.inputLat.value,
      lng: dom.inputLng.value
    });

    state.stories = getAllStories();
    // Ensure newly added category is visible on map
    state.activeCategories.add(created.category);
    syncCategoryBarState();

    closeAddModal();
    refreshAllViews();
    openStory(created.id);
    showToast('Your story pin is now live on the map!');
  });

  // Data Export / Import menu
  dom.btnDataMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = dom.dataDropdown.classList.toggle('hidden');
    dom.btnDataMenu.setAttribute('aria-expanded', String(!isHidden));
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu-wrap')) {
      dom.dataDropdown.classList.add('hidden');
      dom.btnDataMenu.setAttribute('aria-expanded', 'false');
    }
  });

  dom.btnExportJson.addEventListener('click', () => {
    const payload = JSON.stringify(state.stories, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sri-lanka-lore-pins.json';
    link.click();
    URL.revokeObjectURL(url);
    dom.dataDropdown.classList.add('hidden');
    showToast('Exported all pins as JSON');
  });

  dom.inputImportJson.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = importStoriesFromJson(text);
      state.stories = getAllStories();
      refreshAllViews();
      showToast(`Imported ${count} ${count === 1 ? 'story' : 'stories'} onto the map`);
    } catch (err) {
      showToast(err.message || 'Could not import JSON file');
    } finally {
      e.target.value = '';
      dom.dataDropdown.classList.add('hidden');
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!dom.addModalBackdrop.classList.contains('hidden')) {
        closeAddModal();
      } else if (state.isPinDropMode) {
        exitPinDropMode();
      } else if (!dom.storyReader.classList.contains('hidden')) {
        closeStoryReader();
      }
    }
  });
}

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.classList.add('hidden');
  }, 3000);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

init();
