// Small London — Unified Dual-Engine Application Controller
document.addEventListener('DOMContentLoaded', async () => {
  const placesMgr = new PlacesManager();
  const { places, trails, transit } = await placesMgr.loadAll();

  const feeds = new LiveLondonFeeds();
  const weatherFx = new WeatherFX('weatherCanvas');
  const audio = new LondonAudio();

  let currentMode = 'atlas'; // 'atlas' (Hand-Illustrated Isometric) | '3d' (Real 3D Miniature London)
  let moodSelection = 'daylight'; // 'live' | 'daylight' | 'golden' | 'drizzle' | 'fog' | 'night'
  let map3dInitialized = false;
  let activeTrail = null;

  // DOM References
  const atlasViewport = document.getElementById('atlas-viewport');
  const map3dViewport = document.getElementById('map3d-viewport');
  const btnModeAtlas = document.getElementById('mode-atlas');
  const btnMode3d = document.getElementById('mode-3d');

  const drawers = {
    search: document.getElementById('search-drawer'),
    guide: document.getElementById('guide-drawer'),
    trails: document.getElementById('trails-drawer'),
    tfl: document.getElementById('tfl-drawer'),
    layers: document.getElementById('layers-drawer'),
  };

  const navButtons = {
    search: document.getElementById('btn-search'),
    guide: document.getElementById('btn-guide'),
    trails: document.getElementById('btn-trails'),
    tfl: document.getElementById('btn-tfl'),
    layers: document.getElementById('btn-layers'),
    tv: document.getElementById('btn-tv'),
  };

  const inspectorCard = document.getElementById('inspector-card');
  const hoverTooltip = document.getElementById('hover-tooltip');
  const trailBanner = document.getElementById('trail-banner');

  // 1. Initialize Illustrated Atlas Engine (Instant First Paint)
  const atlas = new LondonAtlasEngine('atlasCanvas', {
    onSelectPlace: (place) => focusAndInspectPlace(place),
    onHoverPlace: (place, mx, my) => {
      if (!place) {
        hoverTooltip.hidden = true;
        return;
      }
      hoverTooltip.hidden = false;
      hoverTooltip.style.left = `${mx}px`;
      hoverTooltip.style.top = `${my}px`;
      hoverTooltip.innerHTML = `${place.name} <span style="opacity:0.6;font-weight:500">· ${place.neighborhood}</span>`;
    },
  });
  atlas.setPlaces(places);

  // 2. Prepare Real 3D Miniature London Engine (MapLibre GL + Three.js)
  const map3d = new London3DEngine('map3d-viewport', {
    onSelectPlace: (place) => focusAndInspectPlace(place),
    onReady: () => {
      if (activeTrail) map3d.setTrail(activeTrail);
      applyEffectiveMood();
    },
  });

  function ensure3DInitialized() {
    if (map3dInitialized) return;
    map3dInitialized = true;
    map3d.init(places, transit);
  }

  // Quietly pre-warm the 3D City engine in the background so switching to 3D City is instant
  setTimeout(() => ensure3DInitialized(), 300);

  // 3. Seamless Mode Switching (Illustrated Atlas <-> 3D City)
  function switchMode(mode, { silentReset = false } = {}) {
    if (mode === currentMode) return;
    currentMode = mode;

    btnModeAtlas.classList.toggle('active', mode === 'atlas');
    btnModeAtlas.setAttribute('aria-selected', String(mode === 'atlas'));
    btnMode3d.classList.toggle('active', mode === '3d');
    btnMode3d.setAttribute('aria-selected', String(mode === '3d'));

    if (mode === '3d') {
      ensure3DInitialized();
      atlas.setActive(false);
      map3d.setActive(true);
      atlasViewport.classList.add('inactive');
      map3dViewport.classList.remove('inactive');
      hoverTooltip.hidden = true;
    } else {
      map3d.setActive(false);
      atlas.setActive(true);
      map3dViewport.classList.add('inactive');
      atlasViewport.classList.remove('inactive');
      if (!silentReset) atlas.clampCamera();
    }
  }

  btnModeAtlas.addEventListener('click', () => switchMode('atlas'));
  btnMode3d.addEventListener('click', () => switchMode('3d'));

  // 4. Unified Animation Loop (Atlas + WeatherFX)
  let lastFrame = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.08);
    lastFrame = now;
    if (currentMode === 'atlas') atlas.render(dt);
    weatherFx.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // 5. Atmosphere & Sky Mood Synchronization
  function getEffectiveMood() {
    if (moodSelection === 'live') {
      return feeds.weather.recommendedMood || 'daylight';
    }
    return moodSelection;
  }

  function applyEffectiveMood() {
    const mood = getEffectiveMood();
    const isNight = mood === 'night' || mood === 'rain-night';
    document.documentElement.setAttribute('data-theme', isNight ? 'dark' : 'light');
    atlas.setMood(mood);
    map3d.applyMood(mood);
    weatherFx.setMood(mood);
    audio.setRainLevel(mood === 'drizzle' || mood === 'rain-night');

    // Sync mood buttons
    document.querySelectorAll('#mood-grid .mood-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mood === moodSelection);
    });
  }

  // 6. Drawer Management
  function closeDrawers() {
    Object.values(drawers).forEach((el) => { el.hidden = true; });
    Object.entries(navButtons).forEach(([k, btn]) => {
      if (k !== 'tv') btn.classList.remove('active');
    });
  }

  function toggleDrawer(key) {
    const target = drawers[key];
    const wasHidden = target.hidden;
    closeDrawers();
    if (wasHidden) {
      target.hidden = false;
      navButtons[key].classList.add('active');
      if (key === 'search') {
        const input = document.getElementById('search-input');
        input.focus();
        renderSearch(placesMgr.search(input.value));
      } else if (key === 'guide') {
        renderGuideGrid();
      } else if (key === 'trails') {
        renderTrailsDrawer();
      } else if (key === 'tfl') {
        renderTflDrawer();
      }
    }
  }

  navButtons.search.addEventListener('click', () => toggleDrawer('search'));
  navButtons.guide.addEventListener('click', () => toggleDrawer('guide'));
  navButtons.trails.addEventListener('click', () => toggleDrawer('trails'));
  navButtons.tfl.addEventListener('click', () => toggleDrawer('tfl'));
  navButtons.layers.addEventListener('click', () => toggleDrawer('layers'));

  document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
    btn.addEventListener('click', closeDrawers);
  });

  // 7. Focus & Editorial Inspector Card
  function categoryColor(cat) {
    return {
      restaurants: '#DC241F',
      pubs: '#0019A8',
      markets: '#00782A',
      'tea-coffee': '#6950A1',
      landmarks: '#B8892E',
      culture: '#0072B2',
      hidden: '#B36305',
    }[cat] || '#0019A8';
  }

  function categoryLabel(cat) {
    return {
      restaurants: 'Restaurant',
      pubs: 'Historic Pub',
      markets: 'Market',
      'tea-coffee': 'Tea & Coffee',
      landmarks: 'Landmark',
      culture: 'Culture',
      hidden: 'Hidden Gem',
    }[cat] || cat;
  }

  function focusAndInspectPlace(place, { preserveMode = false } = {}) {
    if (!place) return;
    closeDrawers();

    // If user is on Illustrated Atlas and picks a spot outside Central London (e.g., Hampstead, Brixton, Greenwich),
    // smoothly transition to Real 3D City mode so they can explore all of Greater London!
    if (currentMode === 'atlas' && !place.atlas && !preserveMode) {
      switchMode('3d');
    }

    if (currentMode === 'atlas' && place.atlas) {
      atlas.flyToPlace(place);
    } else {
      ensure3DInitialized();
      if (map3d.ready) map3d.flyToPlace(place);
      else setTimeout(() => map3d.flyToPlace(place), 900);
    }

    renderInspectorCard(place);
    audio.playSoftTick();
  }

  function renderInspectorCard(place) {
    const saved = placesMgr.isBookmarked(place.id);
    const catColor = categoryColor(place.category);
    const hasAtlas = Boolean(place.atlas);
    const liveLine = feeds.tflStatus.find(
      (l) => l.name.toLowerCase().includes((place.tubeLine || '').toLowerCase())
    );
    const lineStatusNote = liveLine ? ` · ${liveLine.status}` : '';
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + ', ' + place.address + ', London')}`;

    inspectorCard.hidden = false;
    inspectorCard.innerHTML = `
      <div class="card-top-meta">
        <div class="card-badges">
          <span class="card-cat-pill" style="background:${catColor}">${categoryLabel(place.category)}</span>
          ${place.badge ? `<span class="place-badge">${place.badge}</span>` : ''}
          ${place.established ? `<span class="card-est-pill">Est. ${place.established}</span>` : ''}
        </div>
        <button type="button" class="close-x" id="close-inspector" aria-label="Close">✕</button>
      </div>

      <h3 class="card-title">${place.name}</h3>
      <div class="card-tagline">${place.tagline}</div>
      <p class="card-desc">${place.description}</p>

      ${place.signature ? `
        <div class="card-sig">
          <div class="card-sig-label">What to Order / Do</div>
          <div class="card-sig-val">${place.signature}</div>
        </div>
      ` : ''}

      <div class="card-facts">
        <span class="tube-pill">
          <span class="tube-dot" style="background:${place.tubeColor || '#0019A8'}"></span>
          ${place.tube} (${place.tubeLine}${lineStatusNote})
        </span>
        <span><strong>${place.price}</strong> · ★ ${place.rating}</span>
      </div>
      <div style="font-size:11.5px;color:var(--ink-muted)">
        ${place.neighborhood} · ${place.address}${place.hours ? ` · ${place.hours}` : ''}
      </div>

      <div class="card-actions">
        ${currentMode === 'atlas'
          ? `<button type="button" class="btn-primary" id="card-switch-view">Explore in 3D City</button>`
          : (hasAtlas
              ? `<button type="button" class="btn-primary" id="card-switch-view">View on Illustrated Atlas</button>`
              : `<button type="button" class="btn-primary" id="card-focus-3d">Zoom In 3D</button>`)}
        <button type="button" class="btn-secondary" id="card-save-btn" title="Save to My London">${saved ? '★ Saved' : '☆ Save'}</button>
        <a class="btn-secondary" href="${mapsUrl}" target="_blank" rel="noopener" title="Open in Google Maps">Maps ↗</a>
      </div>
    `;

    document.getElementById('close-inspector').addEventListener('click', () => {
      inspectorCard.hidden = true;
      atlas.setSelectedPlace(null);
      map3d.setSelectedPlace(null);
    });

    const switchBtn = document.getElementById('card-switch-view');
    if (switchBtn) {
      switchBtn.addEventListener('click', () => {
        const nextMode = currentMode === 'atlas' ? '3d' : 'atlas';
        switchMode(nextMode);
        focusAndInspectPlace(place, { preserveMode: true });
      });
    }

    const focus3dBtn = document.getElementById('card-focus-3d');
    if (focus3dBtn) {
      focus3dBtn.addEventListener('click', () => map3d.flyToPlace(place));
    }

    document.getElementById('card-save-btn').addEventListener('click', () => {
      const nowSaved = placesMgr.toggleBookmark(place.id);
      document.getElementById('card-save-btn').textContent = nowSaved ? '★ Saved' : '☆ Save';
      updateSavedCountChip();
      audio.playSoftTick();
    });
  }

  // 8. Instant Search
  const searchInput = document.getElementById('search-input');
  const searchList = document.getElementById('search-results');

  searchInput.addEventListener('input', () => {
    renderSearch(placesMgr.search(searchInput.value));
  });

  function renderSearch(items) {
    searchList.innerHTML = '';
    if (!items.length) {
      searchList.innerHTML = '<li style="padding:18px;text-align:center;color:var(--ink-muted);font-size:13px;">No matching spots. Try "Soho", "Michelin", "pub", "Borough", or "Elizabeth".</li>';
      return;
    }
    items.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'search-row';
      li.innerHTML = `
        <div>
          <div class="search-row-title">${p.name}</div>
          <div class="search-row-sub">${p.neighborhood} · ${p.tagline}</div>
        </div>
        <span class="tube-pill" style="flex-shrink:0">
          <span class="tube-dot" style="background:${p.tubeColor || '#0019A8'}"></span>
          ${p.tube}
        </span>
      `;
      li.addEventListener('click', () => focusAndInspectPlace(p));
      searchList.appendChild(li);
    });
  }

  // 9. Curated Guide Drawer (Categories + Neighborhoods + Saved Itinerary)
  const guideGrid = document.getElementById('guide-grid');
  const neighTabs = document.getElementById('neighborhood-tabs');
  const guideCountLabel = document.getElementById('guide-count-label');

  function updateSavedCountChip() {
    const btn = document.getElementById('saved-tab-btn');
    if (btn) btn.textContent = `★ Saved (${placesMgr.getSavedCount()})`;
  }
  updateSavedCountChip();

  // Populate neighborhood chips cleanly
  placesMgr.getNeighborhoods().forEach((n) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip neigh${n === 'all' ? ' active' : ''}`;
    btn.dataset.neigh = n;
    btn.textContent = n === 'all' ? 'All Neighborhoods' : n;
    btn.addEventListener('click', () => {
      neighTabs.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
      placesMgr.filter({ neighborhood: n });
      renderGuideGrid();
    });
    neighTabs.appendChild(btn);
  });

  document.querySelectorAll('#category-tabs .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#category-tabs .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      const cat = chip.dataset.cat;
      if (cat === 'saved') {
        placesMgr.filter({ category: 'all', onlySaved: true });
        atlas.setCategoryFilter('all');
        map3d.setCategoryFilter('all');
      } else {
        placesMgr.filter({ category: cat, onlySaved: false });
        atlas.setCategoryFilter(cat);
        map3d.setCategoryFilter(cat);
      }
      renderGuideGrid();
    });
  });

  function renderGuideGrid() {
    const list = placesMgr.filter();
    guideCountLabel.textContent = `Showing ${list.length} of ${places.length} hand-picked London spots`;
    guideGrid.innerHTML = '';

    if (!list.length) {
      guideGrid.innerHTML = '<div style="grid-column:1/-1;padding:28px;text-align:center;color:var(--ink-muted);font-size:13.5px;">No spots match this filter yet. Click ☆ Save on any place to build your personal London itinerary.</div>';
      return;
    }

    list.forEach((p) => {
      const tile = document.createElement('div');
      tile.className = 'place-tile';
      tile.innerHTML = `
        <div class="place-tile-top">
          <div class="place-tile-name">${p.name}</div>
          <span class="place-badge">${p.badge || p.price}</span>
        </div>
        <div class="place-tile-tagline">${p.tagline}</div>
        <div class="place-tile-foot">
          <span class="tube-pill">
            <span class="tube-dot" style="background:${p.tubeColor || '#0019A8'}"></span>
            ${p.tube}
          </span>
          <span>${p.neighborhood} · <strong>${p.price}</strong></span>
        </div>
      `;
      tile.addEventListener('click', () => focusAndInspectPlace(p));
      guideGrid.appendChild(tile);
    });
  }

  // 10. Curated Walking Trails
  function renderTrailsDrawer() {
    const el = document.getElementById('trails-list');
    el.innerHTML = '';
    trails.forEach((trail) => {
      const stopNames = trail.stops
        .map((id) => placesMgr.getById(id))
        .filter(Boolean)
        .map((p) => p.name);

      const card = document.createElement('div');
      card.className = 'trail-card';
      card.style.borderLeftColor = trail.color;
      card.innerHTML = `
        <div class="trail-card-head">
          <div class="trail-card-name">${trail.name}</div>
          <div class="trail-card-dur">${trail.duration}</div>
        </div>
        <div class="trail-card-sub">${trail.subtitle}</div>
        <div class="trail-stops-preview">${stopNames.join(' → ')}</div>
      `;
      card.addEventListener('click', () => activateTrail(trail));
      el.appendChild(card);
    });
  }

  function activateTrail(trail) {
    activeTrail = trail;
    closeDrawers();
    atlas.setTrail(trail);
    map3d.setTrail(trail);

    trailBanner.hidden = false;
    document.getElementById('trail-banner-dot').style.background = trail.color;
    document.getElementById('trail-banner-title').textContent = trail.name;
    document.getElementById('trail-banner-meta').textContent = `${trail.stops.length} stops · ${trail.duration}`;

    // If trail has stops outside the central illustrated frame, showcase in 3D City; else stay in current mode!
    const allOnAtlas = trail.stops.every((id) => {
      const p = placesMgr.getById(id);
      return p && p.atlas;
    });
    if (!allOnAtlas && currentMode === 'atlas') {
      switchMode('3d');
    } else if (currentMode === 'atlas') {
      atlas.resetView();
    }
    audio.playSoftTick();
  }

  document.getElementById('trail-clear-btn').addEventListener('click', () => {
    activeTrail = null;
    trailBanner.hidden = true;
    atlas.setTrail(null);
    map3d.setTrail(null);
  });

  // 11. Live TfL Tube Status Drawer & Status Bar
  function renderTflDrawer() {
    const list = document.getElementById('tfl-list');
    const meta = document.getElementById('tfl-source-meta');
    const statuses = feeds.tflStatus;
    const isLive = statuses.some((s) => s.live);
    meta.textContent = isLive
      ? 'Live feed from Transport for London (api.tfl.gov.uk)'
      : 'Showing cached London Underground status';

    list.innerHTML = '';
    statuses.forEach((line) => {
      const isGood = line.severity === 10 || /good service/i.test(line.status);
      const row = document.createElement('div');
      row.className = 'tfl-row';
      row.style.borderLeftColor = line.color;
      row.innerHTML = `
        <div>
          <div class="tfl-line-name">${line.name}</div>
          ${!isGood && line.reason ? `<div style="font-size:11px;color:var(--ink-muted);margin-top:2px;max-width:260px">${line.reason.slice(0, 120)}${line.reason.length > 120 ? '…' : ''}</div>` : ''}
        </div>
        <span class="tfl-status-tag ${isGood ? 'good' : 'warn'}">${line.status}</span>
      `;
      list.appendChild(row);
    });
  }

  function updateStatusStrip() {
    const { timeStr } = feeds.getLondonClock();
    document.getElementById('status-clock').textContent = `London ${timeStr}`;

    const w = feeds.weather;
    document.getElementById('status-weather').textContent = `${w.icon} ${w.temp}°C · ${w.description}`;

    const issues = feeds.tflStatus.filter((l) => l.severity !== 10 && !/good service/i.test(l.status));
    const tflText = !feeds.tflStatus.length
      ? 'Tube: Checking TfL…'
      : issues.length === 0
        ? 'Tube: Good Service across all lines'
        : `Tube: ${issues.length} line alert${issues.length > 1 ? 's' : ''} (${issues[0].name})`;
    document.getElementById('status-tfl').textContent = tflText;

    const dot = document.getElementById('tfl-dot');
    if (dot) dot.style.background = issues.length > 0 ? '#f59e0b' : '#16a34a';
  }

  feeds.onUpdate(() => {
    updateStatusStrip();
    if (!drawers.tfl.hidden) renderTflDrawer();
    if (moodSelection === 'live') applyEffectiveMood();
  });

  // Start in warm editorial Daylight so the illustrated artwork shines immediately, while displaying live weather & TfL status
  applyEffectiveMood();
  updateStatusStrip();
  feeds.fetchAll();
  setInterval(updateStatusStrip, 15000);
  setInterval(() => feeds.fetchAll(), 180000);

  // 12. Layers & Sky Controls
  document.querySelectorAll('#mood-grid .mood-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      moodSelection = btn.dataset.mood;
      applyEffectiveMood();
    });
  });

  ['buses', 'boats', 'planes', 'tube', 'labels', 'buildings3d'].forEach((key) => {
    const input = document.getElementById(`toggle-${key}`);
    if (!input) return;
    input.addEventListener('change', (e) => {
      atlas.setLayer(key, e.target.checked);
      map3d.setLayer(key, e.target.checked);
    });
  });

  // 13. Cinematic London TV Tour
  const tour = new LondonTour({
    onVisit: (stop) => {
      const place = placesMgr.getById(stop.id);
      if (place) {
        if (currentMode === 'atlas' && place.atlas) {
          atlas.flyToPlace(place);
        } else {
          ensure3DInitialized();
          map3d.flyToPlace(place);
        }
        inspectorCard.hidden = true;
      }
    },
    onStop: () => {
      navButtons.tv.classList.remove('active');
    },
  });

  navButtons.tv.addEventListener('click', () => {
    closeDrawers();
    inspectorCard.hidden = true;
    const on = tour.toggle();
    navButtons.tv.classList.toggle('active', on);
  });
  document.getElementById('tv-prev').addEventListener('click', () => tour.prev());
  document.getElementById('tv-next').addEventListener('click', () => tour.next());
  document.getElementById('tv-exit').addEventListener('click', () => tour.stop());

  // 14. HUD Controls & Brand Reset
  document.getElementById('brand-reset').addEventListener('click', () => {
    closeDrawers();
    if (currentMode === 'atlas') atlas.resetView();
    else map3d.resetView();
  });

  document.getElementById('hud-in').addEventListener('click', () => {
    if (currentMode === 'atlas') atlas.zoomIn();
    else map3d.zoomIn();
  });

  document.getElementById('hud-out').addEventListener('click', () => {
    if (currentMode === 'atlas') atlas.zoomOut();
    else map3d.zoomOut();
  });

  document.getElementById('hud-reset').addEventListener('click', () => {
    if (currentMode === 'atlas') atlas.resetView();
    else map3d.resetView();
  });

  const moodCycle = ['daylight', 'golden', 'drizzle', 'fog', 'night'];
  document.getElementById('hud-sky').addEventListener('click', () => {
    const idx = moodCycle.indexOf(moodSelection);
    moodSelection = moodCycle[(idx + 1) % moodCycle.length];
    applyEffectiveMood();
  });

  const hudAudio = document.getElementById('hud-audio');
  hudAudio.addEventListener('click', () => {
    const on = audio.toggle();
    hudAudio.classList.toggle('active', on);
  });

  // 15. Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    const inInput = document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if (e.key === '/' && !inInput) {
      e.preventDefault();
      toggleDrawer('search');
    } else if (e.key === 'Escape') {
      closeDrawers();
      inspectorCard.hidden = true;
      if (tour.isActive) tour.stop();
    } else if (!inInput && (e.key === 't' || e.key === 'T')) {
      navButtons.tv.click();
    } else if (!inInput && (e.key === 'm' || e.key === 'M')) {
      hudAudio.click();
    } else if (!inInput && (e.key === '1')) {
      switchMode('atlas');
    } else if (!inInput && (e.key === '2')) {
      switchMode('3d');
    } else if (!inInput && (e.key === '+' || e.key === '=')) {
      document.getElementById('hud-in').click();
    } else if (!inInput && (e.key === '-' || e.key === '_')) {
      document.getElementById('hud-out').click();
    }
  });
});
