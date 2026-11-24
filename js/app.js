// Small London - Main Application Coordinator
document.addEventListener('DOMContentLoaded', async () => {
  // 1. Initialize Components
  const placesManager = new PlacesManager();
  const places = await placesManager.load();

  const map = new LondonMap('mapCanvas', {
    onPlaceClick: (place) => showInspectorCard(place),
    onPlaceHover: (place, x, y) => updateTooltip(place, x, y),
  });
  map.setPlaces(places);

  const entities = new EntityManager();
  map.setEntities(entities);

  const weather = new WeatherEngine();
  map.setWeatherEngine(weather);

  const audio = new LondonAudio();
  const tour = new LondonTour(map, placesManager);

  // 2. Start Animation Loop
  function animate() {
    map.render();
    requestAnimationFrame(animate);
  }
  animate();

  // 3. UI Elements
  const searchDrawer = document.getElementById('search-drawer');
  const placesDrawer = document.getElementById('places-drawer');
  const layersDrawer = document.getElementById('layers-drawer');
  const inspectorCard = document.getElementById('inspector-card');
  const mapTooltip = document.getElementById('map-tooltip');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const placesGrid = document.getElementById('places-grid');
  const liveStatusText = document.getElementById('live-status-text');

  // Close all drawers helper
  function closeAllDrawers() {
    searchDrawer.classList.add('hidden');
    placesDrawer.classList.add('hidden');
    layersDrawer.classList.add('hidden');
    document.querySelectorAll('.nav-actions button').forEach(b => b.classList.remove('active'));
  }

  // 4. Navigation Bar Event Listeners
  const btnSearch = document.getElementById('btn-search');
  const btnPlaces = document.getElementById('btn-places');
  const btnLayers = document.getElementById('btn-layers');
  const btnTv = document.getElementById('btn-tv');
  const btnSound = document.getElementById('btn-sound');

  btnSearch.addEventListener('click', () => {
    const isHidden = searchDrawer.classList.contains('hidden');
    closeAllDrawers();
    if (isHidden) {
      searchDrawer.classList.remove('hidden');
      btnSearch.classList.add('active');
      searchInput.focus();
      renderSearchResults(placesManager.search(''));
    }
  });

  btnPlaces.addEventListener('click', () => {
    const isHidden = placesDrawer.classList.contains('hidden');
    closeAllDrawers();
    if (isHidden) {
      placesDrawer.classList.remove('hidden');
      btnPlaces.classList.add('active');
      renderPlacesGrid(placesManager.filter('all', 'all'));
    }
  });

  btnLayers.addEventListener('click', () => {
    const isHidden = layersDrawer.classList.contains('hidden');
    closeAllDrawers();
    if (isHidden) {
      layersDrawer.classList.remove('hidden');
      btnLayers.classList.add('active');
    }
  });

  btnTv.addEventListener('click', () => {
    closeAllDrawers();
    const isActive = tour.toggle();
    btnTv.classList.toggle('active', isActive);
  });

  btnSound.addEventListener('click', () => {
    const isMuted = !audio.toggle();
    btnSound.textContent = isMuted ? '🔇 Audio' : '🔊 Audio';
    btnSound.classList.toggle('active', !isMuted);
  });

  // TV Bar Controls
  document.getElementById('tv-next').addEventListener('click', () => tour.next());
  document.getElementById('tv-prev').addEventListener('click', () => tour.prev());
  document.getElementById('tv-exit').addEventListener('click', () => {
    tour.stop();
    btnTv.classList.remove('active');
  });

  // 5. Search Functionality
  searchInput.addEventListener('input', (e) => {
    const results = placesManager.search(e.target.value);
    renderSearchResults(results);
  });

  function renderSearchResults(list) {
    searchResults.innerHTML = '';
    if (list.length === 0) {
      searchResults.innerHTML = '<li style="padding: 16px; text-align: center; color: var(--text-muted); font-size: 13px;">No London spots found. Try "pub", "Dishoom", "Soho", or "Bridge"</li>';
      return;
    }

    list.forEach(item => {
      const li = document.createElement('li');
      li.className = 'search-item';
      li.innerHTML = `
        <div class="search-item-info">
          <div class="search-item-title">${item.icon || '📍'} ${item.name}</div>
          <div class="search-item-meta">${item.tagline}</div>
        </div>
        <span class="tube-tag" style="background: ${item.tubeColor || '#0019A8'}">${item.neighborhood}</span>
      `;
      li.addEventListener('click', () => {
        closeAllDrawers();
        map.selectPlace(item);
        showInspectorCard(item);
      });
      searchResults.appendChild(li);
    });
  }

  // 6. Places Guide Categories & Neighborhood Filters
  document.querySelectorAll('.cat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const cat = tab.getAttribute('data-cat');
      renderPlacesGrid(placesManager.filter(cat));
    });
  });

  document.querySelectorAll('.neigh-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.neigh-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const neigh = pill.getAttribute('data-neigh');
      renderPlacesGrid(placesManager.filter(null, neigh));
    });
  });

  function renderPlacesGrid(list) {
    placesGrid.innerHTML = '';
    list.forEach(p => {
      const card = document.createElement('div');
      card.className = 'place-card-preview';
      card.innerHTML = `
        <div class="top-row">
          <span class="title">${p.icon || '📍'} ${p.name}</span>
          <span class="tube-tag" style="background: ${p.tubeColor || '#0019a8'}">${p.price || '££'}</span>
        </div>
        <div class="tagline">${p.tagline}</div>
        <div class="footer-row">
          <span style="color: var(--text-muted)">🚇 ${p.tube.split('(')[0]}</span>
          <span style="font-weight: 700; color: var(--tfl-red)">★ ${p.rating || '4.8'}</span>
        </div>
      `;
      card.addEventListener('click', () => {
        closeAllDrawers();
        map.selectPlace(p);
        showInspectorCard(p);
      });
      placesGrid.appendChild(card);
    });
  }

  // 7. Detailed Inspector Card
  function showInspectorCard(place) {
    inspectorCard.hidden = false;
    const isBookmarked = placesManager.isBookmarked(place.id);

    inspectorCard.innerHTML = `
      <button class="close-card" id="btn-close-card" aria-label="Close card">✕</button>
      <div class="card-header-badge">
        <span class="card-category-pill">${place.category}</span>
        <span class="card-established">${place.established ? 'Est. ' + place.established : 'Iconic'}</span>
      </div>
      <h3 class="card-title">${place.icon || '📍'} ${place.name}</h3>
      <div class="card-tagline">${place.tagline}</div>
      <p class="card-description">${place.description}</p>
      ${place.signature ? `
        <div class="card-signature-box">
          <div class="card-signature-title">Signature Experience</div>
          <div class="card-signature-text">${place.signature}</div>
        </div>
      ` : ''}
      <div class="card-meta-row">
        <span>🚇 <b style="color: ${place.tubeColor || 'inherit'}">${place.tube}</b></span>
        <span><b>${place.price}</b></span>
      </div>
      <div class="card-actions-row">
        <button class="btn-primary-action" id="btn-fly-place">
          <span>🎯 Focus View</span>
        </button>
        <button class="btn-bookmark" id="btn-toggle-bookmark" title="Save to Itinerary">
          ${isBookmarked ? '★' : '☆'}
        </button>
      </div>
    `;

    document.getElementById('btn-close-card').addEventListener('click', () => {
      inspectorCard.hidden = true;
      map.selectedPlace = null;
    });

    document.getElementById('btn-fly-place').addEventListener('click', () => {
      map.flyTo(place.coord.x, place.coord.y, 1.6);
    });

    document.getElementById('btn-toggle-bookmark').addEventListener('click', () => {
      const bookmarked = placesManager.toggleBookmark(place.id);
      document.getElementById('btn-toggle-bookmark').textContent = bookmarked ? '★' : '☆';
      audio.playGlassClink();
    });
  }

  // 8. Tooltip on Hover
  function updateTooltip(place, x, y) {
    if (!place) {
      mapTooltip.style.display = 'none';
      return;
    }
    mapTooltip.style.display = 'block';
    mapTooltip.style.left = `${x}px`;
    mapTooltip.style.top = `${y}px`;
    mapTooltip.innerHTML = `<b>${place.name}</b> <span style="color: var(--text-muted)">(${place.neighborhood})</span>`;
  }

  // 9. Layer Toggles
  const layerInputs = {
    transit: document.getElementById('layer-transit'),
    river: document.getElementById('layer-river'),
    cabs: document.getElementById('layer-cabs'),
    planes: document.getElementById('layer-planes'),
    tube: document.getElementById('layer-tube'),
    labels: document.getElementById('layer-labels'),
  };

  Object.entries(layerInputs).forEach(([layerKey, inputEl]) => {
    if (!inputEl) return;
    inputEl.addEventListener('change', (e) => {
      map.layers[layerKey] = e.target.checked;
    });
  });

  // 10. Map HUD Controls
  document.getElementById('hud-zoom-in').addEventListener('click', () => {
    map.camera.targetZoom = Math.min(2.4, map.camera.targetZoom * 1.25);
  });

  document.getElementById('hud-zoom-out').addEventListener('click', () => {
    map.camera.targetZoom = Math.max(0.5, map.camera.targetZoom * 0.8);
  });

  document.getElementById('hud-center').addEventListener('click', () => {
    map.flyTo(520, 420, 1.0);
  });

  document.getElementById('hud-weather').addEventListener('click', () => {
    const nextMode = weather.cycleMode();
    const modeNames = { drizzle: '🌧️ Drizzle', fog: '🌫️ Fog', golden: '🌅 Golden', clear: '☀️ Crisp' };
    updateStatusBar();
  });

  document.getElementById('hud-theme').addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
  });

  // 11. Live London Status Bar Clock & Stats
  function updateStatusBar() {
    const now = new Date();
    const londonTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    if (liveStatusText) {
      liveStatusText.textContent = `Big Ben: ${londonTime} • Weather: ${weather.currentMode.toUpperCase()} • 9 Double-Deckers & 14 Cabs Active • River Thames: Flowing`;
    }
  }
  updateStatusBar();
  setInterval(updateStatusBar, 15000);

  // 12. Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      btnSearch.click();
    } else if (e.key === 'Escape') {
      closeAllDrawers();
      inspectorCard.hidden = true;
      if (tour.isActive) tour.stop();
    } else if (e.key === 't' || e.key === 'T') {
      if (document.activeElement !== searchInput) btnTv.click();
    } else if (e.key === 'm' || e.key === 'M') {
      if (document.activeElement !== searchInput) btnSound.click();
    } else if (e.key === '+' || e.key === '=') {
      document.getElementById('hud-zoom-in').click();
    } else if (e.key === '-' || e.key === '_') {
      document.getElementById('hud-zoom-out').click();
    }
  });
});

