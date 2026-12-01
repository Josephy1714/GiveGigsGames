import { graveGain3dDModels } from './gravegain3dd.js';
import { lastDaysApocalypseModels } from './last-days-apocalypse.js';
import { formatModelCode } from './export-code.js';

(function () {
  'use strict';

  const PAGE_SIZE = 50;
  const RECENT_KEY = 'ggg-models-recent';
  const RECENT_LIMIT = 8;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function shuffleInPlace(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
    return items;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const catalog = shuffleInPlace([
    ...(window.GGG_MODEL_CATALOG || []),
    ...graveGain3dDModels,
    ...lastDaysApocalypseModels,
  ]);
  const catalogById = new Map(catalog.map(model => [model.id, model]));

  const gridEl = document.getElementById('model-grid');
  const countEl = document.getElementById('model-count');
  const libraryStatsEl = document.getElementById('model-library-stats');
  const searchEl = document.getElementById('model-search');
  const gameFilterEl = document.getElementById('game-filter');
  const sortFilterEl = document.getElementById('sort-filter');
  const shuffleBtn = document.getElementById('shuffle-btn');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const pillsEl = document.getElementById('category-pills');
  const moreEl = document.getElementById('model-more');
  const moreStatusEl = document.getElementById('model-more-status');
  const showMoreBtn = document.getElementById('show-more-btn');
  const showAllBtn = document.getElementById('show-all-btn');
  const recentSectionEl = document.getElementById('recent-models');
  const recentListEl = document.getElementById('recent-models-list');
  const clearRecentBtn = document.getElementById('clear-recent-btn');

  // Modal elements
  const modalEl = document.getElementById('inspector-modal');
  const modalTitleEl = document.getElementById('modal-title');
  const modalMetaEl = document.getElementById('modal-meta');
  const modalTagsEl = document.getElementById('modal-tags');
  const modalViewportEl = document.getElementById('modal-viewport');
  const modalCodeEl = document.getElementById('modal-code');
  const modalCopyBtn = document.getElementById('modal-copy-btn');
  const modalCloseBtn = document.getElementById('modal-close');
  const modalPrevBtn = document.getElementById('modal-prev');
  const modalNextBtn = document.getElementById('modal-next');
  const modalLinkBtn = document.getElementById('modal-link-btn');
  const toggleRotateBtn = document.getElementById('toggle-rotate');
  const toggleWireframeBtn = document.getElementById('toggle-wireframe');
  const resetCameraBtn = document.getElementById('reset-camera');
  const animSelectEl = document.getElementById('anim-select');
  const toggleAnimPlayBtn = document.getElementById('toggle-anim-play');
  const cycleAnimSpeedBtn = document.getElementById('cycle-anim-speed');
  let activeAnimName = 'idle';
  let animPlaying = true;
  let animSpeed = 1;
  let animTime = 0;
  let lastModalTime = 0;
  let modalRawGroup = null;

  let activeCategory = 'All';
  let activeGame = 'all';
  let searchQuery = '';
  let sortMode = 'random';
  let hoveredCardId = null;
  let visibleLimit = PAGE_SIZE;
  let renderedCount = 0;
  let activeModel = null;
  let randomSeedOrder = catalog.map(model => model.id);

  // Shared offscreen WebGLRenderer for card thumbnails
  const thumbWidth = 360;
  const thumbHeight = 248;
  const thumbRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  thumbRenderer.setSize(thumbWidth, thumbHeight);
  thumbRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (THREE.ACESFilmicToneMapping) {
    thumbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    thumbRenderer.toneMappingExposure = 1.08;
  }

  const thumbScene = new THREE.Scene();
  const thumbCamera = new THREE.PerspectiveCamera(42, thumbWidth / thumbHeight, 0.1, 100);
  thumbCamera.position.set(2.4, 1.8, 3.2);
  thumbCamera.lookAt(0, 0, 0);

  function addStudioLights(scene) {
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.72));
    const key = new THREE.DirectionalLight(0xfff7ed, 1.2);
    key.position.set(4.5, 6.5, 5.0);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rim.position.set(-4.5, 2.5, -4.0);
    const back = new THREE.DirectionalLight(0xa855f7, 0.4);
    back.position.set(0, -3.0, -5.0);
    scene.add(key, rim, back);
  }
  addStudioLights(thumbScene);

  const thumbHolder = new THREE.Group();
  thumbScene.add(thumbHolder);

  // Cache built normalized models for cards
  const cardEntries = new Map();

  function countMeshes(obj) {
    let n = 0;
    obj.traverse(c => { if (c.isMesh) n++; });
    return n;
  }

  function normalizeModel(rawGroup) {
    const wrapper = new THREE.Group();
    const framing = new THREE.Group();
    framing.add(rawGroup);
    wrapper.add(framing);
    const box = new THREE.Box3().setFromObject(rawGroup);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = 1.9 / maxDim;
    framing.scale.setScalar(scale);
    framing.position.copy(center.multiplyScalar(-scale));
    return wrapper;
  }

  function renderCardThumbnail(entry, angle) {
    while (thumbHolder.children.length > 0) {
      thumbHolder.remove(thumbHolder.children[thumbHolder.children.length - 1]);
    }
    entry.group.rotation.y = angle;
    thumbHolder.add(entry.group);
    thumbRenderer.render(thumbScene, thumbCamera);

    const ctx = entry.canvas.getContext('2d');
    ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
    ctx.drawImage(thumbRenderer.domElement, 0, 0, entry.canvas.width, entry.canvas.height);
  }

  async function copyCode(getCode, btn) {
    const label = btn.querySelector('.btn-label') || btn;
    const original = label.textContent;
    btn.disabled = true;
    label.textContent = 'Preparing code...';
    // Start the clipboard write within the click gesture, including for lazy models.
    const code = Promise.resolve().then(getCode);
    try {
      if (navigator.clipboard?.write && typeof ClipboardItem === 'function') {
        await navigator.clipboard.write([new ClipboardItem({
          'text/plain': code.then(text => new Blob([text], { type: 'text/plain' }))
        })]);
      } else {
        await navigator.clipboard.writeText(await code);
      }
      label.textContent = 'Copied';
    } catch {
      try {
        const field = document.createElement('textarea');
        field.value = await code;
        document.body.append(field);
        try {
          field.select();
          if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
        } finally {
          field.remove();
        }
        label.textContent = 'Copied';
      } catch (error) {
        label.textContent = 'Copy failed';
        console.error(error);
      }
    } finally {
      btn.classList.toggle('copied', label.textContent === 'Copied');
      setTimeout(() => {
        label.textContent = original;
        btn.classList.remove('copied');
        btn.disabled = false;
      }, 1500);
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const field = document.createElement('textarea');
        field.value = text;
        document.body.append(field);
        try {
          field.select();
          return document.execCommand('copy');
        } finally {
          field.remove();
        }
      } catch {
        return false;
      }
    }
  }

  async function exportCardModel(model) {
    const cached = cardEntries.get(model.id)?.rawGroup;
    if (cached && typeof cached.userData.animate !== 'function') {
      return formatModelCode(THREE, model, cached);
    }
    // Build a fresh rig when the thumbnail is animated to export its default pose.
    const group = model.load ? await model.load(THREE) : model.build(THREE);
    try {
      return formatModelCode(THREE, model, group);
    } finally {
      if (model.load) disposePreview(group);
    }
  }

  function readRecentIds() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(id => catalogById.has(id)).slice(0, RECENT_LIMIT) : [];
    } catch {
      return [];
    }
  }

  function writeRecentIds(ids) {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0, RECENT_LIMIT)));
    } catch {
      /* ignore quota / private mode */
    }
  }

  function rememberModel(model) {
    const next = [model.id, ...readRecentIds().filter(id => id !== model.id)].slice(0, RECENT_LIMIT);
    writeRecentIds(next);
    renderRecent();
  }

  function renderRecent() {
    const ids = readRecentIds();
    if (!ids.length) {
      recentSectionEl.hidden = true;
      recentListEl.innerHTML = '';
      return;
    }
    recentSectionEl.hidden = false;
    recentListEl.innerHTML = '';
    ids.forEach(id => {
      const model = catalogById.get(id);
      if (!model) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'recent-chip';
      btn.innerHTML = `<span class="recent-chip-name">${escapeHtml(model.name)}</span><span class="recent-chip-meta">${escapeHtml(model.game)}</span>`;
      btn.addEventListener('click', () => openInspector(model));
      recentListEl.appendChild(btn);
    });
  }

  function syncUrl(options = {}) {
    const params = new URLSearchParams();
    if (activeGame !== 'all') params.set('game', activeGame);
    if (activeCategory !== 'All') params.set('category', activeCategory);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (sortMode !== 'random') params.set('sort', sortMode);
    if (options.modelId) params.set('model', options.modelId);
    const query = params.toString();
    const next = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    window.history.replaceState({}, '', next);
  }

  function hasActiveFilters() {
    return activeGame !== 'all' || activeCategory !== 'All' || Boolean(searchQuery.trim());
  }

  function updateClearFiltersVisibility() {
    clearFiltersBtn.hidden = !hasActiveFilters();
  }

  // Populate filters (+ optional deep links)
  const urlParams = new URLSearchParams(window.location.search);
  const games = Array.from(new Set(catalog.map(m => m.game))).sort();
  games.forEach(g => {
    const opt = document.createElement('option');
    opt.value = g;
    opt.textContent = g;
    gameFilterEl.appendChild(opt);
  });
  const prefGame = urlParams.get('game');
  if (prefGame && games.includes(prefGame)) {
    activeGame = prefGame;
    gameFilterEl.value = prefGame;
  }
  const prefQ = urlParams.get('q');
  if (prefQ) {
    searchQuery = prefQ;
    searchEl.value = prefQ;
  }
  const prefSort = urlParams.get('sort');
  if (prefSort && ['random', 'name', 'game', 'category'].includes(prefSort)) {
    sortMode = prefSort;
    sortFilterEl.value = prefSort;
  }
  const prefCategory = urlParams.get('category');
  const prefModelId = urlParams.get('model');

  const categories = ['All', ...Array.from(new Set(catalog.map(m => m.category))).sort()];
  const categoryCounts = catalog.reduce((map, model) => {
    map.set(model.category, (map.get(model.category) || 0) + 1);
    return map;
  }, new Map());

  if (libraryStatsEl) {
    libraryStatsEl.textContent = `${games.length} games · ${categories.length - 1} categories`;
  }

  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill' + (cat === 'All' ? ' active' : '');
    btn.dataset.category = cat;
    const count = cat === 'All' ? catalog.length : (categoryCounts.get(cat) || 0);
    btn.innerHTML = `${escapeHtml(cat)} <span class="pill-count">${count}</span>`;
    btn.addEventListener('click', () => {
      activeCategory = cat;
      pillsEl.querySelectorAll('.pill').forEach(p => p.classList.toggle('active', p === btn));
      resetAndRenderGrid();
      syncUrl(activeModel ? { modelId: activeModel.id } : {});
    });
    pillsEl.appendChild(btn);
  });

  if (prefCategory && categories.includes(prefCategory)) {
    activeCategory = prefCategory;
    pillsEl.querySelectorAll('.pill').forEach(p => {
      p.classList.toggle('active', p.dataset.category === prefCategory);
    });
  }

  function compareModels(a, b) {
    if (sortMode === 'name') return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
    if (sortMode === 'game') {
      return a.game.localeCompare(b.game) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
    }
    if (sortMode === 'category') {
      return a.category.localeCompare(b.category) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
    }
    const ai = randomSeedOrder.indexOf(a.id);
    const bi = randomSeedOrder.indexOf(b.id);
    return ai - bi;
  }

  function getFilteredModels() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = catalog.filter(m => {
      if (activeCategory !== 'All' && m.category !== activeCategory) return false;
      if (activeGame !== 'all' && m.game !== activeGame) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.game.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        (m.tags && m.tags.some(t => t.toLowerCase().includes(q)))
      );
    });
    return filtered.sort(compareModels);
  }

  function disposePreview(group) {
    const resources = new Set();
    group.traverse(mesh => {
      if (!mesh.isMesh) return;
      resources.add(mesh.geometry);
      resources.add(mesh.material);
      if (mesh.material.map) resources.add(mesh.material.map);
      if (mesh.isInstancedMesh) mesh.dispose?.();
    });
    resources.forEach(resource => resource.dispose());
  }

  const pendingPreviews = new WeakMap();
  const previewObserver = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      previewObserver.unobserve(target);
      pendingPreviews.get(target)?.();
    }
  }, { rootMargin: '120px 0px' });

  function updateMoreControls(shown, totalMatching) {
    const remaining = Math.max(0, totalMatching - shown);
    if (remaining === 0) {
      moreEl.hidden = true;
      return;
    }
    moreEl.hidden = false;
    moreStatusEl.textContent = `${remaining} more model${remaining === 1 ? '' : 's'} available`;
    const nextBatch = Math.min(PAGE_SIZE, remaining);
    showMoreBtn.textContent = `Show ${nextBatch} more`;
    showAllBtn.textContent = `Show all (${totalMatching})`;
  }

  function updateCount(shown, totalMatching) {
    if (totalMatching === 0) {
      countEl.textContent = `0 of ${catalog.length} models`;
      return;
    }
    if (shown < totalMatching) {
      countEl.textContent = `Showing ${shown} of ${totalMatching} models`;
      return;
    }
    countEl.textContent = `${totalMatching} of ${catalog.length} models`;
  }

  function clearGrid() {
    previewObserver.disconnect();
    thumbHolder.clear();
    for (const { model, rawGroup } of cardEntries.values()) {
      if (model.load) disposePreview(rawGroup);
    }
    gridEl.innerHTML = '';
    cardEntries.clear();
    renderedCount = 0;
  }

  function applyTagSearch(tag) {
    searchQuery = tag;
    searchEl.value = tag;
    resetAndRenderGrid();
    syncUrl(activeModel ? { modelId: activeModel.id } : {});
    searchEl.focus();
  }

  function appendModelCards(models) {
    models.forEach(model => {
      const card = document.createElement('article');
      card.className = 'model-card';
      card.dataset.modelId = model.id;

      const previewBox = document.createElement('button');
      previewBox.type = 'button';
      previewBox.className = 'preview-box';
      previewBox.setAttribute('aria-label', `Inspect ${model.name} in 3D`);
      const canvas = document.createElement('canvas');
      canvas.className = 'preview-canvas';
      canvas.width = thumbWidth;
      canvas.height = thumbHeight;
      const badge = document.createElement('span');
      badge.className = 'preview-badge';
      badge.textContent = model.category;
      previewBox.append(canvas, badge);
      previewBox.addEventListener('click', () => openInspector(model));

      card.addEventListener('mouseenter', () => { hoveredCardId = model.id; });
      card.addEventListener('mouseleave', () => { if (hoveredCardId === model.id) hoveredCardId = null; });

      const tags = Array.isArray(model.tags) ? model.tags.slice(0, 3) : [];
      const tagsHtml = tags.length
        ? `<div class="card-tags">${tags.map(tag => `<button type="button" class="card-tag" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`).join('')}</div>`
        : '';

      const body = document.createElement('div');
      body.className = 'card-body';
      body.innerHTML = `
        <div class="card-title-row">
          <h2 class="card-title">${escapeHtml(model.name)}</h2>
          <span class="card-game">${escapeHtml(model.game)}</span>
        </div>
        <p class="card-desc">${escapeHtml(model.description)}</p>
        ${tagsHtml}
      `;

      body.querySelectorAll('.card-tag').forEach(tagBtn => {
        tagBtn.addEventListener('click', e => {
          e.stopPropagation();
          applyTagSearch(tagBtn.dataset.tag);
        });
      });

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const inspectBtn = document.createElement('button');
      inspectBtn.type = 'button';
      inspectBtn.className = 'btn';
      inspectBtn.innerHTML = '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-eye"></use></svg>Inspect 3D';
      inspectBtn.addEventListener('click', () => openInspector(model));

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-primary';
      copyBtn.innerHTML = '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-code"></use></svg><span class="btn-label">Copy code</span>';
      copyBtn.addEventListener('click', () => copyCode(() => exportCardModel(model), copyBtn));

      actions.append(inspectBtn, copyBtn);
      body.appendChild(actions);
      card.append(previewBox, body);
      gridEl.appendChild(card);

      function showThumbnail(rawGroup) {
        const anims = rawGroup.userData && rawGroup.userData.animations;
        if (Array.isArray(anims) && anims.length > 0) {
          const animBadge = document.createElement('span');
          animBadge.className = 'preview-anim-badge';
          animBadge.textContent = `${anims.length} anims`;
          previewBox.appendChild(animBadge);
        }

        const entry = {
          model,
          canvas,
          rawGroup,
          group: normalizeModel(rawGroup),
          angle: 0.45,
          animTime: 0,
          defaultAnim: Array.isArray(anims) && anims.length ? anims[0] : null
        };
        cardEntries.set(model.id, entry);
        renderCardThumbnail(entry, entry.angle);
      }

      if (!model.load) {
        showThumbnail(model.build(THREE));
      } else {
        const status = document.createElement('span');
        status.className = 'preview-status preview-status--loading';
        status.innerHTML = model.inspectOnly
          ? 'Open 3D preview'
          : '<span class="preview-shimmer" aria-hidden="true"></span><span>Loading preview…</span>';
        previewBox.append(status);
        if (!model.inspectOnly) {
          pendingPreviews.set(previewBox, async () => {
            try {
              const group = await model.load(THREE);
              if (!card.isConnected) {
                disposePreview(group);
                return;
              }
              status.remove();
              showThumbnail(group);
            } catch (error) {
              status.classList.remove('preview-status--loading');
              status.textContent = 'Preview unavailable';
              console.error(model.id, error);
            }
          });
          previewObserver.observe(previewBox);
        }
      }
    });
  }

  function renderGrid() {
    const items = getFilteredModels();
    const shown = Math.min(visibleLimit, items.length);
    updateCount(shown, items.length);
    updateClearFiltersVisibility();

    clearGrid();

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = hasActiveFilters()
        ? '<p>No 3D models match your filter.</p><button type="button" class="btn btn-primary empty-clear-btn">Clear filters</button>'
        : '<p>No 3D models available.</p>';
      const clearBtn = empty.querySelector('.empty-clear-btn');
      if (clearBtn) clearBtn.addEventListener('click', clearFilters);
      gridEl.appendChild(empty);
      moreEl.hidden = true;
      return;
    }

    appendModelCards(items.slice(0, shown));
    renderedCount = shown;
    updateMoreControls(shown, items.length);
  }

  function resetAndRenderGrid() {
    visibleLimit = PAGE_SIZE;
    renderGrid();
  }

  function showMoreModels(amount) {
    const items = getFilteredModels();
    if (renderedCount >= items.length) {
      updateMoreControls(renderedCount, items.length);
      return;
    }
    const nextLimit = amount == null
      ? items.length
      : Math.min(items.length, renderedCount + amount);
    const batch = items.slice(renderedCount, nextLimit);
    appendModelCards(batch);
    renderedCount = nextLimit;
    visibleLimit = nextLimit;
    updateCount(renderedCount, items.length);
    updateMoreControls(renderedCount, items.length);
  }

  function clearFilters() {
    activeCategory = 'All';
    activeGame = 'all';
    searchQuery = '';
    searchEl.value = '';
    gameFilterEl.value = 'all';
    pillsEl.querySelectorAll('.pill').forEach(p => {
      p.classList.toggle('active', p.dataset.category === 'All');
    });
    resetAndRenderGrid();
    syncUrl(activeModel ? { modelId: activeModel.id } : {});
  }

  function reshuffle() {
    randomSeedOrder = shuffleInPlace(catalog.map(model => model.id));
    sortMode = 'random';
    sortFilterEl.value = 'random';
    resetAndRenderGrid();
    syncUrl(activeModel ? { modelId: activeModel.id } : {});
  }

  // Animate hovered card
  function animateCards() {
    requestAnimationFrame(animateCards);
    if (prefersReducedMotion) return;
    if (hoveredCardId && cardEntries.has(hoveredCardId)) {
      const entry = cardEntries.get(hoveredCardId);
      entry.angle += 0.025;
      if (entry.defaultAnim && entry.rawGroup && entry.rawGroup.userData && typeof entry.rawGroup.userData.animate === 'function') {
        entry.animTime += 0.016;
        entry.rawGroup.userData.animate(entry.animTime, entry.defaultAnim);
      }
      renderCardThumbnail(entry, entry.angle);
    }
  }
  animateCards();

  searchEl.addEventListener('input', e => {
    searchQuery = e.target.value;
    resetAndRenderGrid();
    syncUrl(activeModel ? { modelId: activeModel.id } : {});
  });
  gameFilterEl.addEventListener('change', e => {
    activeGame = e.target.value;
    resetAndRenderGrid();
    syncUrl(activeModel ? { modelId: activeModel.id } : {});
  });
  sortFilterEl.addEventListener('change', e => {
    sortMode = e.target.value;
    resetAndRenderGrid();
    syncUrl(activeModel ? { modelId: activeModel.id } : {});
  });
  shuffleBtn.addEventListener('click', reshuffle);
  clearFiltersBtn.addEventListener('click', clearFilters);
  clearRecentBtn.addEventListener('click', () => {
    writeRecentIds([]);
    renderRecent();
  });
  showMoreBtn.addEventListener('click', () => showMoreModels(PAGE_SIZE));
  showAllBtn.addEventListener('click', () => showMoreModels(null));

  // ========================
  // INSPECTOR MODAL
  // ========================
  let modalRenderer = null;
  let modalScene = null;
  let modalCamera = null;
  let modalModelGroup = null;
  let modalAnimId = null;
  let autoRotate = !prefersReducedMotion;
  let wireframe = false;
  let isDragging = false;
  let prevMouse = { x: 0, y: 0 };
  let orbit = { theta: 0.6, phi: 1.15, radius: 3.4 };

  if (prefersReducedMotion) {
    toggleRotateBtn.classList.remove('active');
    toggleRotateBtn.setAttribute('aria-pressed', 'false');
  }

  function updateModalCamera() {
    if (!modalCamera) return;
    modalCamera.position.x = orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta);
    modalCamera.position.y = orbit.radius * Math.cos(orbit.phi);
    modalCamera.position.z = orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta);
    modalCamera.lookAt(0, 0, 0);
  }

  let inspectorRequest = 0;
  let modalPreviewIsOwned = false;

  function renderModalTags(model) {
    modalTagsEl.innerHTML = '';
    const tags = Array.isArray(model.tags) ? model.tags : [];
    tags.forEach(tag => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-tag';
      btn.textContent = tag;
      btn.addEventListener('click', () => {
        closeInspector();
        applyTagSearch(tag);
      });
      modalTagsEl.appendChild(btn);
    });
  }

  function updateInspectorNav() {
    const items = getFilteredModels();
    const index = activeModel ? items.findIndex(m => m.id === activeModel.id) : -1;
    modalPrevBtn.disabled = index <= 0;
    modalNextBtn.disabled = index < 0 || index >= items.length - 1;
  }

  function stepInspector(delta) {
    if (!activeModel) return;
    const items = getFilteredModels();
    const index = items.findIndex(m => m.id === activeModel.id);
    const next = items[index + delta];
    if (next) openInspector(next);
  }

  async function openInspector(model) {
    const request = ++inspectorRequest;
    activeModel = model;
    rememberModel(model);
    syncUrl({ modelId: model.id });
    updateInspectorNav();
    clearInspectorModel();
    modalTitleEl.textContent = model.name;
    modalMetaEl.textContent = `${model.game}, ${model.category}`;
    renderModalTags(model);
    modalCodeEl.textContent = 'Preparing model code...';
    modalCopyBtn.disabled = true;
    modalCopyBtn.onclick = null;

    modalEl.classList.add('open');

    if (!modalRenderer) {
      modalRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      modalRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      if (THREE.ACESFilmicToneMapping) {
        modalRenderer.toneMapping = THREE.ACESFilmicToneMapping;
        modalRenderer.toneMappingExposure = 1.08;
      }
      modalViewportEl.insertBefore(modalRenderer.domElement, modalViewportEl.firstChild);

      modalScene = new THREE.Scene();
      modalCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      addStudioLights(modalScene);

      const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.35 });
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.04, 32), pedestalMat);
      pedestal.position.y = -1.02;
      pedestal.userData.isPedestal = true;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.12, 1.18, 32),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.995;
      ring.userData.isPedestal = true;
      modalScene.add(pedestal, ring);

      modalViewportEl.addEventListener('pointerdown', e => {
        if (e.target.closest('.viewport-toolbar')) return;
        isDragging = true;
        prevMouse = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('pointermove', e => {
        if (!isDragging) return;
        const dx = e.clientX - prevMouse.x;
        const dy = e.clientY - prevMouse.y;
        prevMouse = { x: e.clientX, y: e.clientY };
        orbit.theta -= dx * 0.01;
        orbit.phi = Math.max(0.2, Math.min(Math.PI - 0.2, orbit.phi - dy * 0.01));
        updateModalCamera();
      });
      window.addEventListener('pointerup', () => { isDragging = false; });
      modalViewportEl.addEventListener('wheel', e => {
        e.preventDefault();
        orbit.radius = Math.max(1.5, Math.min(8, orbit.radius + e.deltaY * 0.003));
        updateModalCamera();
      }, { passive: false });
    }

    try {
      if (model.load) modalMetaEl.textContent += ' • Loading preview…';
      const group = model.load ? await model.load(THREE) : model.build(THREE);
      if (request !== inspectorRequest) {
        if (model.load) disposePreview(group);
        return;
      }
      modalRawGroup = group;
      modalPreviewIsOwned = Boolean(model.load);
    } catch (error) {
      if (request === inspectorRequest) {
        modalMetaEl.textContent = 'Preview unavailable';
        modalCodeEl.textContent = 'Model code unavailable.';
      }
      console.error(model.id, error);
      return;
    }
    try {
      const code = formatModelCode(THREE, model, modalRawGroup);
      const previewLimit = 16000;
      modalCodeEl.textContent = code.length > previewLimit
        ? code.slice(0, previewLimit) + '\n\n// Copy code to get the full model.'
        : code;
      modalCopyBtn.disabled = false;
      modalCopyBtn.onclick = () => copyCode(() => code, modalCopyBtn);
    } catch (error) {
      modalCodeEl.textContent = 'Model code unavailable.';
      console.error(model.id, error);
    }

    modalModelGroup = normalizeModel(modalRawGroup);
    setWireframe(modalModelGroup, wireframe);
    modalScene.add(modalModelGroup);

    const meshCount = countMeshes(modalRawGroup);
    const anims = modalRawGroup.userData && modalRawGroup.userData.animations;
    const hasAnims = Array.isArray(anims) && anims.length > 0 && typeof modalRawGroup.userData.animate === 'function';
    modalMetaEl.textContent = `${model.game}, ${model.category}, ${meshCount} meshes${hasAnims ? `, ${anims.length} animations` : ''}`;

    animTime = 0;
    lastModalTime = performance.now();
    if (animSelectEl) {
      if (hasAnims) {
        animSelectEl.innerHTML = anims.map(a => `<option value="${a}">${a}</option>`).join('');
        activeAnimName = anims[0];
        animSelectEl.value = activeAnimName;
        animSelectEl.style.display = 'inline-block';
        animSelectEl.onchange = () => { activeAnimName = animSelectEl.value; animTime = 0; };
        if (toggleAnimPlayBtn) toggleAnimPlayBtn.style.display = 'inline-block';
        if (cycleAnimSpeedBtn) cycleAnimSpeedBtn.style.display = 'inline-block';
      } else {
        animSelectEl.style.display = 'none';
        if (toggleAnimPlayBtn) toggleAnimPlayBtn.style.display = 'none';
        if (cycleAnimSpeedBtn) cycleAnimSpeedBtn.style.display = 'none';
      }
    }

    const rect = modalViewportEl.getBoundingClientRect();
    modalRenderer.setSize(rect.width || 480, rect.height || 400);
    modalCamera.aspect = (rect.width || 480) / (rect.height || 400);
    modalCamera.updateProjectionMatrix();
    orbit = { theta: 0.6, phi: 1.15, radius: 3.4 };
    updateModalCamera();

    if (!modalAnimId) {
      const loop = (now) => {
        modalAnimId = requestAnimationFrame(loop);
        const cur = now || performance.now();
        const dt = Math.min(0.05, Math.max(0, (cur - lastModalTime) * 0.001));
        lastModalTime = cur;
        if (animPlaying) animTime += dt * animSpeed;
        if (modalRawGroup && modalRawGroup.userData && typeof modalRawGroup.userData.animate === 'function') {
          modalRawGroup.userData.animate(animTime, activeAnimName);
        }
        if (autoRotate && !isDragging && modalModelGroup) {
          orbit.theta += 0.01;
          updateModalCamera();
        }
        modalRenderer.render(modalScene, modalCamera);
      };
      loop();
    }
  }

  function setWireframe(obj, enabled) {
    obj.traverse(child => {
      if (child.isMesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(m => { m.wireframe = enabled; });
        } else {
          child.material.wireframe = enabled;
        }
      }
    });
  }

  function clearInspectorModel() {
    if (modalModelGroup) modalScene.remove(modalModelGroup);
    if (modalPreviewIsOwned) disposePreview(modalRawGroup);
    modalModelGroup = null;
    modalRawGroup = null;
    modalPreviewIsOwned = false;
  }

  function closeInspector() {
    inspectorRequest++;
    activeModel = null;
    clearInspectorModel();
    modalEl.classList.remove('open');
    modalCopyBtn.onclick = null;
    modalCodeEl.textContent = '';
    modalTagsEl.innerHTML = '';
    syncUrl();
    if (modalAnimId) {
      cancelAnimationFrame(modalAnimId);
      modalAnimId = null;
    }
  }

  modalCloseBtn.addEventListener('click', closeInspector);
  modalPrevBtn.addEventListener('click', () => stepInspector(-1));
  modalNextBtn.addEventListener('click', () => stepInspector(1));
  modalLinkBtn.addEventListener('click', async () => {
    if (!activeModel) return;
    const url = new URL(window.location.href);
    url.searchParams.set('model', activeModel.id);
    const ok = await copyText(url.toString());
    modalLinkBtn.classList.toggle('copied-link', ok);
    modalLinkBtn.setAttribute('data-tip', ok ? 'Link copied' : 'Copy failed');
    setTimeout(() => {
      modalLinkBtn.classList.remove('copied-link');
      modalLinkBtn.setAttribute('data-tip', 'Copy link');
    }, 1400);
  });
  modalEl.addEventListener('click', e => {
    if (e.target === modalEl) closeInspector();
  });
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;

    if (e.key === '/' && !typing && !modalEl.classList.contains('open')) {
      e.preventDefault();
      searchEl.focus();
      searchEl.select();
      return;
    }

    if (!modalEl.classList.contains('open')) return;
    if (e.key === 'Escape') {
      closeInspector();
      return;
    }
    if (typing) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepInspector(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepInspector(1);
    }
  });

  toggleRotateBtn.addEventListener('click', () => {
    autoRotate = !autoRotate;
    toggleRotateBtn.classList.toggle('active', autoRotate);
    toggleRotateBtn.setAttribute('aria-pressed', String(autoRotate));
  });

  toggleWireframeBtn.addEventListener('click', () => {
    wireframe = !wireframe;
    toggleWireframeBtn.classList.toggle('active', wireframe);
    toggleWireframeBtn.setAttribute('aria-pressed', String(wireframe));
    if (modalModelGroup) setWireframe(modalModelGroup, wireframe);
  });

  resetCameraBtn.addEventListener('click', () => {
    orbit = { theta: 0.6, phi: 1.15, radius: 3.4 };
    updateModalCamera();
  });

  if (toggleAnimPlayBtn) {
    toggleAnimPlayBtn.addEventListener('click', () => {
      animPlaying = !animPlaying;
      toggleAnimPlayBtn.classList.toggle('active', animPlaying);
      toggleAnimPlayBtn.setAttribute('aria-pressed', String(animPlaying));
      toggleAnimPlayBtn.textContent = animPlaying ? 'Pause animation' : 'Play animation';
    });
  }

  if (cycleAnimSpeedBtn) {
    const speeds = [1, 1.5, 0.5];
    cycleAnimSpeedBtn.addEventListener('click', () => {
      const idx = (speeds.indexOf(animSpeed) + 1) % speeds.length;
      animSpeed = speeds[idx];
      cycleAnimSpeedBtn.textContent = `${animSpeed}x`;
    });
  }

  renderRecent();
  renderGrid();
  syncUrl(prefModelId && catalogById.has(prefModelId) ? { modelId: prefModelId } : {});

  if (prefModelId && catalogById.has(prefModelId)) {
    openInspector(catalogById.get(prefModelId));
  }
})();
