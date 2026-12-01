// Small London — Hand-Illustrated Isometric Atlas Engine (Small SF-Style Diorama + Live Animated Entities)
class LondonAtlasEngine {
  constructor(canvasId, options = {}) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.options = options;

    this.img = new Image();
    this.imgLoaded = false;
    this.imgW = 1376;
    this.imgH = 768;

    this.places = [];
    this.activeCategory = 'all';
    this.activeTrail = null;
    this.selectedPlaceId = null;
    this.hoveredPlace = null;
    this.isActive = true;
    this.mood = 'daylight';
    this.layers = {
      buses: true,
      boats: true,
      planes: true,
      tube: false,
      labels: true,
    };

    // Camera in normalized image coordinates (u, v in [0,1]) + scale multiplier over cover fit
    this.cam = {
      u: 0.50,
      v: 0.48,
      zoom: 1.08,
      targetU: 0.50,
      targetV: 0.48,
      targetZoom: 1.08,
    };

    this.isDragging = false;
    this.dragMoved = false;
    this.lastPtr = { x: 0, y: 0 };
    this.time = 0;

    // Animated sprites calibrated to the painted River Thames & bridges of london-illustrated-map.jpg
    this.riverTrack = [
      [0.02, 0.96], [0.12, 0.84], [0.24, 0.72], [0.34, 0.61],
      [0.45, 0.51], [0.57, 0.49], [0.69, 0.51], [0.80, 0.58],
      [0.91, 0.70], [0.99, 0.85],
    ];
    this.busTracks = [
      // Westminster Bridge -> Waterloo
      [[0.295, 0.515], [0.375, 0.610], [0.460, 0.715], [0.560, 0.840]],
      // London Bridge -> Bishopsgate
      [[0.705, 0.655], [0.755, 0.540], [0.805, 0.425], [0.885, 0.365]],
      // The Mall -> Whitehall
      [[0.145, 0.040], [0.215, 0.255], [0.265, 0.410], [0.315, 0.530]],
    ];

    this.boats = [
      { t: 0.08, dir: 1, speed: 0.016, name: 'RB1 Mercury Clipper' },
      { t: 0.38, dir: -1, speed: 0.014, name: 'RB1 Venus Clipper' },
      { t: 0.66, dir: 1, speed: 0.017, name: 'RB6 Aurora Clipper' },
      { t: 0.88, dir: -1, speed: 0.015, name: 'RB2 Meteor Clipper' },
    ];

    this.buses = [
      { track: 0, t: 0.15, dir: 1, speed: 0.032, route: '12' },
      { track: 0, t: 0.65, dir: -1, speed: 0.028, route: '24' },
      { track: 1, t: 0.25, dir: 1, speed: 0.030, route: '149' },
      { track: 1, t: 0.78, dir: -1, speed: 0.026, route: '35' },
      { track: 2, t: 0.30, dir: 1, speed: 0.034, route: '11' },
      { track: 2, t: 0.82, dir: -1, speed: 0.029, route: '15' },
    ];

    this.planes = [
      { x: 0.05, y: 0.18, dx: 0.024, dy: -0.005, flight: 'BA117' },
      { x: 0.72, y: 0.86, dx: -0.020, dy: -0.008, flight: 'LCY82' },
    ];

    // Calibrated glowing architectural lanterns for Night / Twilight mode
    this.nightGlows = [
      { u: 0.278, v: 0.435, r: 22, color: 'rgba(255, 224, 130, 0.85)' }, // Big Ben clock
      { u: 0.464, v: 0.595, r: 42, color: 'rgba(92, 194, 255, 0.55)' },  // London Eye rim
      { u: 0.588, v: 0.175, r: 34, color: 'rgba(255, 212, 128, 0.65)' }, // St Paul's dome
      { u: 0.775, v: 0.745, r: 36, color: 'rgba(155, 218, 255, 0.65)' }, // The Shard
      { u: 0.928, v: 0.640, r: 36, color: 'rgba(70, 175, 255, 0.72)' },  // Tower Bridge
      { u: 0.708, v: 0.745, r: 30, color: 'rgba(255, 175, 80, 0.65)' },  // Borough Market
      { u: 0.340, v: 0.240, r: 38, color: 'rgba(255, 130, 100, 0.45)' }, // Soho / Covent Garden glow
      { u: 0.770, v: 0.145, r: 26, color: 'rgba(130, 210, 255, 0.55)' }, // The Gherkin
      { u: 0.892, v: 0.215, r: 28, color: 'rgba(255, 210, 140, 0.50)' }, // Sky Garden
      { u: 0.068, v: 0.255, r: 28, color: 'rgba(255, 218, 138, 0.55)' }, // Buckingham Palace
    ];

    // Schematic Tube curves mapped across the illustrated artwork
    this.atlasTubeLines = [
      { color: '#DC241F', pts: [[0.10, 0.08], [0.28, 0.14], [0.46, 0.16], [0.62, 0.18], [0.82, 0.14]] }, // Central
      { color: '#003688', pts: [[0.06, 0.34], [0.22, 0.23], [0.35, 0.24], [0.43, 0.12]] },                 // Piccadilly
      { color: '#A0A5A9', pts: [[0.14, 0.12], [0.22, 0.32], [0.29, 0.49], [0.49, 0.66], [0.74, 0.78]] },   // Jubilee
      { color: '#6950A1', pts: [[0.12, 0.05], [0.36, 0.13], [0.54, 0.08], [0.84, 0.12]] },                 // Elizabeth
      { color: '#00782A', pts: [[0.08, 0.45], [0.28, 0.48], [0.44, 0.38], [0.55, 0.35], [0.89, 0.42]] },   // District
    ];

    this.visiblePins = [];
    this.resize();
    this.bindEvents();
    this.loadImage();
  }

  loadImage() {
    this.img.onload = () => {
      this.imgW = this.img.naturalWidth || 1376;
      this.imgH = this.img.naturalHeight || 768;
      this.imgLoaded = true;
    };
    this.img.src = 'assets/london-illustrated-map.jpg';
  }

  setPlaces(places) {
    this.places = (places || []).filter((p) => Array.isArray(p.atlas));
  }

  setCategoryFilter(cat) { this.activeCategory = cat; }
  setTrail(trail) { this.activeTrail = trail; }
  setSelectedPlace(id) { this.selectedPlaceId = id; }
  setMood(mood) { this.mood = mood; }
  setLayer(k, v) { this.layers[k] = v; }
  setActive(a) { this.isActive = a; }

  resize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Cover-fit scale so image ALWAYS fills viewport edge-to-edge with zero blank margins
  getBaseScale() {
    return Math.max(this.w / this.imgW, this.h / this.imgH);
  }

  uvToScreen(u, v) {
    const scale = this.getBaseScale() * this.cam.zoom;
    const drawW = this.imgW * scale;
    const drawH = this.imgH * scale;
    return {
      x: this.w / 2 + (u - this.cam.u) * drawW,
      y: this.h / 2 + (v - this.cam.v) * drawH,
    };
  }

  screenToUV(sx, sy) {
    const scale = this.getBaseScale() * this.cam.zoom;
    const drawW = this.imgW * scale;
    const drawH = this.imgH * scale;
    return {
      u: this.cam.u + (sx - this.w / 2) / drawW,
      v: this.cam.v + (sy - this.h / 2) / drawH,
    };
  }

  clampCamera() {
    const scale = this.getBaseScale() * this.cam.targetZoom;
    const drawW = this.imgW * scale;
    const drawH = this.imgH * scale;
    const halfU = (this.w / 2) / drawW;
    const halfV = (this.h / 2) / drawH;

    if (halfU >= 0.5) this.cam.targetU = 0.5;
    else this.cam.targetU = Math.max(halfU, Math.min(1 - halfU, this.cam.targetU));

    if (halfV >= 0.5) this.cam.targetV = 0.5;
    else this.cam.targetV = Math.max(halfV, Math.min(1 - halfV, this.cam.targetV));
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.resize();
      this.clampCamera();
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.isActive) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPtr = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.isActive) return;
      if (this.isDragging) {
        const dx = e.clientX - this.lastPtr.x;
        const dy = e.clientY - this.lastPtr.y;
        if (Math.hypot(dx, dy) > 3) this.dragMoved = true;

        const scale = this.getBaseScale() * this.cam.zoom;
        this.cam.targetU -= dx / (this.imgW * scale);
        this.cam.targetV -= dy / (this.imgH * scale);
        this.clampCamera();
        this.cam.u = this.cam.targetU;
        this.cam.v = this.cam.targetV;
        this.lastPtr = { x: e.clientX, y: e.clientY };
        this.canvas.style.cursor = 'grabbing';
      } else {
        this.checkHover(e.clientX, e.clientY);
      }
    });

    this.canvas.addEventListener('click', (e) => {
      if (!this.isActive || this.dragMoved) return;
      const hit = this.hitTestPins(e.clientX, e.clientY);
      if (hit && this.options.onSelectPlace) {
        this.options.onSelectPlace(hit);
      }
    });

    this.canvas.addEventListener('dblclick', (e) => {
      if (!this.isActive) return;
      const uv = this.screenToUV(e.clientX, e.clientY);
      this.flyToUV(uv.u, uv.v, Math.min(2.8, this.cam.targetZoom * 1.45));
    });

    this.canvas.addEventListener('wheel', (e) => {
      if (!this.isActive) return;
      e.preventDefault();
      const before = this.screenToUV(e.clientX, e.clientY);
      const factor = e.deltaY < 0 ? 1.14 : 0.88;
      this.cam.targetZoom = Math.max(1.0, Math.min(3.2, this.cam.targetZoom * factor));
      const nextScale = this.getBaseScale() * this.cam.targetZoom;
      this.cam.targetU = before.u - (e.clientX - this.w / 2) / (this.imgW * nextScale);
      this.cam.targetV = before.v - (e.clientY - this.h / 2) / (this.imgH * nextScale);
      this.clampCamera();
    }, { passive: false });

    // Touch pan + pinch zoom
    let pinchDist = 0;
    this.canvas.addEventListener('touchstart', (e) => {
      if (!this.isActive) return;
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastPtr = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    });

    this.canvas.addEventListener('touchmove', (e) => {
      if (!this.isActive) return;
      if (e.touches.length === 1 && this.isDragging) {
        const dx = e.touches[0].clientX - this.lastPtr.x;
        const dy = e.touches[0].clientY - this.lastPtr.y;
        this.dragMoved = true;
        const scale = this.getBaseScale() * this.cam.zoom;
        this.cam.targetU -= dx / (this.imgW * scale);
        this.cam.targetV -= dy / (this.imgH * scale);
        this.clampCamera();
        this.cam.u = this.cam.targetU;
        this.cam.v = this.cam.targetV;
        this.lastPtr = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (pinchDist > 0) {
          this.cam.targetZoom = Math.max(1.0, Math.min(3.2, this.cam.targetZoom * (d / pinchDist)));
          this.clampCamera();
        }
        pinchDist = d;
      }
    });

    this.canvas.addEventListener('touchend', () => { this.isDragging = false; });
  }

  hitTestPins(mx, my) {
    let best = null;
    let bestDist = 26;
    for (const pin of this.visiblePins) {
      const d = Math.hypot(pin.sx - mx, pin.sy - my);
      if (d < bestDist) {
        bestDist = d;
        best = pin.place;
      }
    }
    return best;
  }

  checkHover(mx, my) {
    const hit = this.hitTestPins(mx, my);
    if (hit !== this.hoveredPlace) {
      this.hoveredPlace = hit;
      this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      if (this.options.onHoverPlace) this.options.onHoverPlace(hit, mx, my);
    } else if (hit && this.options.onHoverPlace) {
      this.options.onHoverPlace(hit, mx, my);
    }
  }

  flyToUV(u, v, zoom = 1.95) {
    this.cam.targetU = u;
    this.cam.targetV = v;
    this.cam.targetZoom = Math.max(1.0, Math.min(3.2, zoom));
    this.clampCamera();
  }

  flyToPlace(place) {
    if (!place || !place.atlas) return false;
    this.selectedPlaceId = place.id;
    this.flyToUV(place.atlas[0], place.atlas[1], 1.95);
    return true;
  }

  resetView() {
    this.flyToUV(0.50, 0.48, 1.08);
  }

  zoomIn() {
    this.cam.targetZoom = Math.min(3.2, this.cam.targetZoom * 1.28);
    this.clampCamera();
  }

  zoomOut() {
    this.cam.targetZoom = Math.max(1.0, this.cam.targetZoom * 0.78);
    this.clampCamera();
  }

  interpolatePolyline(pts, t) {
    const segs = pts.length - 1;
    const s = Math.max(0, Math.min(segs - 0.0001, t * segs));
    const idx = Math.floor(s);
    const f = s - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    return {
      u: a[0] + (b[0] - a[0]) * f,
      v: a[1] + (b[1] - a[1]) * f,
      angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
    };
  }

  render(dt = 0.016) {
    if (!this.isActive) return;
    this.time += dt;

    // Smooth cinematic camera easing
    this.cam.u += (this.cam.targetU - this.cam.u) * 0.11;
    this.cam.v += (this.cam.targetV - this.cam.v) * 0.11;
    this.cam.zoom += (this.cam.targetZoom - this.cam.zoom) * 0.11;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    if (!this.imgLoaded) {
      ctx.fillStyle = '#EFE9DB';
      ctx.fillRect(0, 0, this.w, this.h);
      return;
    }

    const scale = this.getBaseScale() * this.cam.zoom;
    const drawW = this.imgW * scale;
    const drawH = this.imgH * scale;
    const x0 = this.w / 2 - this.cam.u * drawW;
    const y0 = this.h / 2 - this.cam.v * drawH;

    // 1. Draw the hand-illustrated London artwork with mood color grading
    ctx.save();
    if (this.mood === 'night' || this.mood === 'rain-night') {
      ctx.filter = 'brightness(0.56) contrast(1.14) saturate(0.88) hue-rotate(-14deg)';
    } else if (this.mood === 'golden') {
      ctx.filter = 'brightness(1.02) contrast(1.06) saturate(1.15) sepia(0.18)';
    } else if (this.mood === 'drizzle') {
      ctx.filter = 'brightness(0.92) contrast(1.03) saturate(0.86)';
    } else if (this.mood === 'fog') {
      ctx.filter = 'brightness(0.98) contrast(0.9) saturate(0.78)';
    }
    ctx.drawImage(this.img, x0, y0, drawW, drawH);
    ctx.restore();

    // 2. Night / Twilight glowing landmarks & warm window pools
    if (this.mood === 'night' || this.mood === 'rain-night') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const pulse = 0.92 + Math.sin(this.time * 2.2) * 0.08;
      for (const glow of this.nightGlows) {
        const p = this.uvToScreen(glow.u, glow.v);
        const r = glow.r * this.cam.zoom * pulse;
        const rg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
        rg.addColorStop(0, glow.color);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Optional Schematic Tube Overlay on the Illustrated Atlas
    if (this.layers.tube) {
      this.drawAtlasTubeOverlay(ctx);
    }

    // 4. Active Walking Trail Overlay
    if (this.activeTrail) {
      this.drawAtlasTrail(ctx);
    }

    // 5. Live Animated Thames Clippers, Red Double-Deckers & Planes
    this.drawAnimatedEntities(ctx, dt);

    // 6. Clean, Collision-Free Editorial Pins & Labels
    if (this.layers.labels) {
      this.drawDeclutteredPins(ctx);
    }
  }

  drawAtlasTubeOverlay(ctx) {
    ctx.save();
    for (const line of this.atlasTubeLines) {
      ctx.beginPath();
      line.pts.forEach(([u, v], idx) => {
        const p = this.uvToScreen(u, v);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.strokeStyle = line.color;
      ctx.lineWidth = 3.6;
      ctx.stroke();

      // Station roundel dots
      line.pts.forEach(([u, v]) => {
        const p = this.uvToScreen(u, v);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = line.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  drawAtlasTrail(ctx) {
    const stops = this.activeTrail.stops
      .map((id) => this.places.find((p) => p.id === id))
      .filter((p) => p && p.atlas);
    if (stops.length < 2) return;

    ctx.save();
    ctx.beginPath();
    stops.forEach((p, idx) => {
      const s = this.uvToScreen(p.atlas[0], p.atlas[1]);
      if (idx === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    });
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = this.activeTrail.color;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -this.time * 24;
    ctx.stroke();
    ctx.setLineDash([]);

    // Numbered stops
    stops.forEach((p, idx) => {
      const s = this.uvToScreen(p.atlas[0], p.atlas[1]);
      ctx.fillStyle = this.activeTrail.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), s.x, s.y + 0.5);
    });
    ctx.restore();
  }

  drawAnimatedEntities(ctx, dt) {
    // Thames Clippers
    if (this.layers.boats) {
      for (const boat of this.boats) {
        boat.t += boat.speed * dt * boat.dir;
        if (boat.t >= 0.98) { boat.t = 0.98; boat.dir = -1; }
        if (boat.t <= 0.02) { boat.t = 0.02; boat.dir = 1; }
        const pos = this.interpolatePolyline(this.riverTrack, boat.t);
        const s = this.uvToScreen(pos.u, pos.v);
        const a = boat.dir === 1 ? pos.angle : pos.angle + Math.PI;
        const z = Math.min(1.6, this.cam.zoom);

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(a);
        // Shimmering wake
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.lineWidth = 1.4 * z;
        ctx.beginPath();
        ctx.moveTo(-16 * z, -3.5 * z);
        ctx.lineTo(-4 * z, 0);
        ctx.lineTo(-16 * z, 3.5 * z);
        ctx.stroke();

        // Hull
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5 * z, 2.8 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0019A8';
        ctx.beginPath();
        ctx.ellipse(1.2 * z, 0, 3.5 * z, 1.4 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Red Double-Decker Buses
    if (this.layers.buses) {
      for (const bus of this.buses) {
        bus.t += bus.speed * dt * bus.dir;
        if (bus.t >= 0.98) { bus.t = 0.98; bus.dir = -1; }
        if (bus.t <= 0.02) { bus.t = 0.02; bus.dir = 1; }
        const pts = this.busTracks[bus.track];
        const pos = this.interpolatePolyline(pts, bus.t);
        const s = this.uvToScreen(pos.u, pos.v);
        const z = Math.min(1.5, this.cam.zoom);

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(0, 3 * z, 6.5 * z, 2.8 * z, 0, 0, Math.PI * 2);
        ctx.fill();

        // Iconic Routemaster silhouette
        ctx.fillStyle = '#DC241F';
        ctx.beginPath();
        ctx.roundRect(-5.5 * z, -7 * z, 11 * z, 8.5 * z, 2 * z);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-5.5 * z, -3.5 * z, 11 * z, 1.3 * z);
        ctx.fillStyle = '#FFD300';
        ctx.fillRect(-3.2 * z, -6.2 * z, 6.4 * z, 1.4 * z);
        ctx.restore();
      }
    }

    // Planes Overhead
    if (this.layers.planes) {
      for (const p of this.planes) {
        p.x += p.dx * dt;
        p.y += p.dy * dt;
        if (p.x > 1.12) { p.x = -0.1; p.y = 0.15 + Math.random() * 0.55; }
        if (p.x < -0.12) { p.x = 1.1; p.y = 0.25 + Math.random() * 0.55; }
        const s = this.uvToScreen(p.x, p.y);
        const angle = Math.atan2(p.dy, p.dx);

        // Ground shadow offset
        ctx.save();
        ctx.translate(s.x + 28, s.y + 42);
        ctx.rotate(angle);
        ctx.fillStyle = 'rgba(15, 25, 35, 0.16)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Plane silhouette
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(angle);
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.25)';
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-9, -3.2);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-9, 3.2);
        ctx.closePath();
        ctx.fill();
        // Wings
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(-3, -10);
        ctx.lineTo(-5, -9);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-5, 9);
        ctx.lineTo(-3, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  categoryColor(cat) {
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

  drawDeclutteredPins(ctx) {
    const isNight = this.mood === 'night' || this.mood === 'rain-night';
    const trailIds = new Set(this.activeTrail ? this.activeTrail.stops : []);

    // Filter places by active category & zoom tier
    const candidates = this.places.filter((p) => {
      if (p.id === this.selectedPlaceId || p.id === (this.hoveredPlace && this.hoveredPlace.id)) return true;
      if (trailIds.has(p.id)) return true;
      if (this.activeCategory !== 'all') return p.category === this.activeCategory;
      // In overview mode, show hero landmarks first; reveal dining/pubs/markets smoothly as you zoom in
      if (this.cam.zoom < 1.32) return Boolean(p.hero) || p.id === 'borough-market' || p.id === 'dishoom-covent-garden' || p.id === 'the-french-house';
      return true;
    });

    // Prioritize selected -> hovered -> trail -> hero -> rating
    candidates.sort((a, b) => {
      const score = (p) =>
        (p.id === this.selectedPlaceId ? 1000 : 0) +
        (p === this.hoveredPlace ? 900 : 0) +
        (trailIds.has(p.id) ? 500 : 0) +
        (p.hero ? 200 : 0) +
        (p.rating || 4.5) * 10;
      return score(b) - score(a);
    });

    this.visiblePins = [];
    const occupiedLabelBoxes = [];

    const overlaps = (box) =>
      occupiedLabelBoxes.some(
        (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
      );

    ctx.save();
    for (const p of candidates) {
      const s = this.uvToScreen(p.atlas[0], p.atlas[1]);
      if (s.x < -40 || s.x > this.w + 40 || s.y < 60 || s.y > this.h - 40) continue;

      const isSelected = p.id === this.selectedPlaceId;
      const isHovered = p === this.hoveredPlace;
      const color = this.categoryColor(p.category);

      // Register clickable pin
      this.visiblePins.push({ place: p, sx: s.x, sy: s.y });

      // Skip dot if trail number badge already sits there
      if (!trailIds.has(p.id)) {
        // Subtle pulse ring on selected
        if (isSelected) {
          const pulseR = 13 + Math.sin(this.time * 5) * 3.5;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.arc(s.x, s.y, pulseR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Crisp TfL-inspired miniature roundel pin
        const r = isSelected || isHovered ? 7.5 : (p.hero ? 6 : 5);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(s.x, s.y + 2, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw crisp non-overlapping editorial pill label
      const label = p.name.replace(' & Palace of Westminster', '').replace(' (30 St Mary Axe)', '').replace(' (20 Fenchurch)', '');
      ctx.font = `${isSelected || isHovered || p.hero ? '600' : '500'} 11.5px "Plus Jakarta Sans", -apple-system, sans-serif`;
      const tw = ctx.measureText(label).width;
      const padX = 8;
      const boxW = tw + padX * 2;
      const boxH = 22;
      const bx = s.x - boxW / 2;
      const by = s.y - boxH - 11;
      const box = { x1: bx - 4, y1: by - 4, x2: bx + boxW + 4, y2: by + boxH + 4 };

      if (!isSelected && !isHovered && overlaps(box)) {
        continue; // Keep dot visible, omit overlapping text!
      }
      occupiedLabelBoxes.push(box);

      ctx.save();
      ctx.shadowColor = 'rgba(10, 20, 30, 0.18)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = isSelected
        ? color
        : (isNight ? 'rgba(13, 24, 38, 0.92)' : 'rgba(252, 248, 240, 0.94)');
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 11);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = isSelected
        ? '#FFFFFF'
        : (isNight ? 'rgba(255,255,255,0.18)' : 'rgba(20,32,42,0.14)');
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 11);
      ctx.stroke();

      ctx.fillStyle = isSelected ? '#FFFFFF' : (isNight ? '#F4F7FA' : '#16232D');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, s.x, by + boxH / 2 + 0.5);
    }
    ctx.restore();
  }
}

window.LondonAtlasEngine = LondonAtlasEngine;

