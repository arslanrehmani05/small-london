// Small London - 2.5D Isometric Map Canvas Engine
class LondonMap {
  constructor(canvasId, options = {}) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Camera State
    this.camera = {
      x: 520,
      y: 420,
      zoom: 1.0,
      targetX: 520,
      targetY: 420,
      targetZoom: 1.0,
    };

    // Interaction State
    this.isDragging = false;
    this.lastMouse = { x: 0, y: 0 };
    this.hoveredPlace = null;
    this.selectedPlace = null;
    this.onPlaceClick = options.onPlaceClick || null;
    this.onPlaceHover = options.onPlaceHover || null;

    // Layer Visibility
    this.layers = {
      transit: true,
      river: true,
      cabs: true,
      planes: true,
      tube: false,
      labels: true,
      weather: true,
    };

    // Animation time
    this.time = 0;
    this.places = [];
    this.entities = null;
    this.weatherEngine = null;

    this.initCanvasSize();
    this.bindEvents();
  }

  initCanvasSize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.scale(this.dpr, this.dpr);
  }

  bindEvents() {
    window.addEventListener('resize', () => this.initCanvasSize());

    // Mouse Dragging
    this.canvas.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      if (this.isDragging) {
        const dx = (e.clientX - this.lastMouse.x) / this.camera.zoom;
        const dy = (e.clientY - this.lastMouse.y) / this.camera.zoom;

        // Convert screen delta to isometric world delta
        const cos = Math.cos(Math.PI / 6);
        const sin = Math.sin(Math.PI / 6);
        const wx = (dx / (2 * cos)) + (dy / (2 * sin));
        const wy = (dy / (2 * sin)) - (dx / (2 * cos));

        this.camera.targetX -= wx;
        this.camera.targetY -= wy;
        this.camera.x = this.camera.targetX;
        this.camera.y = this.camera.targetY;

        this.lastMouse = { x: e.clientX, y: e.clientY };
      } else {
        this.checkHover(e.clientX, e.clientY);
      }
    });

    // Mouse Click Selection
    this.canvas.addEventListener('click', (e) => {
      if (this.hoveredPlace && this.onPlaceClick) {
        this.selectPlace(this.hoveredPlace);
      }
    });

    // Wheel Zoom
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
      this.camera.targetZoom = Math.max(0.5, Math.min(2.4, this.camera.targetZoom * zoomFactor));
    }, { passive: false });

    // Touch Support for mobile / iPad
    let touchStartDist = 0;
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        touchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    });

    this.canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1 && this.isDragging) {
        const dx = (e.touches[0].clientX - this.lastMouse.x) / this.camera.zoom;
        const dy = (e.touches[0].clientY - this.lastMouse.y) / this.camera.zoom;
        const cos = Math.cos(Math.PI / 6);
        const sin = Math.sin(Math.PI / 6);
        this.camera.targetX -= (dx / (2 * cos)) + (dy / (2 * sin));
        this.camera.targetY -= (dy / (2 * sin)) - (dx / (2 * cos));
        this.camera.x = this.camera.targetX;
        this.camera.y = this.camera.targetY;
        this.lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const factor = dist / (touchStartDist || dist);
        this.camera.targetZoom = Math.max(0.5, Math.min(2.4, this.camera.targetZoom * factor));
        touchStartDist = dist;
      }
    });

    this.canvas.addEventListener('touchend', () => {
      this.isDragging = false;
    });
  }

  setPlaces(places) {
    this.places = places;
  }

  setEntities(entities) {
    this.entities = entities;
  }

  setWeatherEngine(weatherEngine) {
    this.weatherEngine = weatherEngine;
  }

  // Isometric projection: (x, y, z) -> (screenX, screenY)
  toScreen(wx, wy, wz = 0) {
    const cos = Math.cos(Math.PI / 6);
    const sin = Math.sin(Math.PI / 6);

    const relX = wx - this.camera.x;
    const relY = wy - this.camera.y;

    const isoX = (relX - relY) * cos;
    const isoY = (relX + relY) * sin - wz;

    return {
      x: (this.width / 2) + isoX * this.camera.zoom,
      y: (this.height / 2) + isoY * this.camera.zoom,
    };
  }

  // Screen to world coordinates (z = 0 plane)
  toWorld(sx, sy) {
    const cos = Math.cos(Math.PI / 6);
    const sin = Math.sin(Math.PI / 6);

    const isoX = (sx - (this.width / 2)) / this.camera.zoom;
    const isoY = (sy - (this.height / 2)) / this.camera.zoom;

    const relX = (isoX / (2 * cos)) + (isoY / (2 * sin));
    const relY = (isoY / (2 * sin)) - (isoX / (2 * cos));

    return {
      x: this.camera.x + relX,
      y: this.camera.y + relY,
    };
  }

  flyTo(wx, wy, targetZoom = 1.3) {
    this.camera.targetX = wx;
    this.camera.targetY = wy;
    this.camera.targetZoom = targetZoom;
  }

  selectPlace(place) {
    this.selectedPlace = place;
    this.flyTo(place.coord.x, place.coord.y);
    if (this.onPlaceClick) this.onPlaceClick(place);
  }

  checkHover(clientX, clientY) {
    let nearest = null;
    let minDist = 28; // pixel threshold

    for (const place of this.places) {
      const screenPos = this.toScreen(place.coord.x, place.coord.y, place.coord.h || 0);
      const dist = Math.hypot(screenPos.x - clientX, screenPos.y - clientY);
      if (dist < minDist) {
        minDist = dist;
        nearest = place;
      }
    }

    if (this.hoveredPlace !== nearest) {
      this.hoveredPlace = nearest;
      this.canvas.style.cursor = nearest ? 'pointer' : (this.isDragging ? 'grabbing' : 'grab');
      if (this.onPlaceHover) this.onPlaceHover(nearest, clientX, clientY);
    }
  }

  // Main Render Loop
  render() {
    this.time += 0.016;

    // Smooth camera damping
    this.camera.x += (this.camera.targetX - this.camera.x) * 0.1;
    this.camera.y += (this.camera.targetY - this.camera.y) * 0.1;
    this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * 0.1;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    // Clear Canvas
    this.ctx.clearRect(0, 0, this.width, this.height);

    // 1. Draw Base Terrain & City Grid
    this.drawTerrain(isDark);

    // 2. Draw Royal Parks (Hyde Park, St James's Park, Regent's Park)
    this.drawParks(isDark);

    // 3. Draw Subterranean Tube Lines (if enabled)
    if (this.layers.tube) {
      this.drawTubeLines();
    }

    // 4. Draw Streets & Major Thoroughfares
    this.drawStreetGrid(isDark);

    // 5. Draw River Thames with animated water & Embankments
    this.drawRiverThames(isDark);

    // 6. Draw Historic Bridges
    this.drawBridges(isDark);

    // 7. Draw Architectural Landmarks & Townhouses
    this.drawCityArchitecture(isDark);

    // 8. Draw Moving Entities (Buses, Black Cabs, Boats, Planes)
    if (this.entities) {
      this.entities.draw(this, isDark);
    }

    // 9. Draw Curated Places & Badges
    if (this.layers.labels) {
      this.drawPlaceMarkers(isDark);
    }

    // 10. Weather Effects (Rain, Fog, Golden Hour tint)
    if (this.layers.weather && this.weatherEngine) {
      this.weatherEngine.draw(this.ctx, this.width, this.height);
    }
  }

  drawTerrain(isDark) {
    const ctx = this.ctx;
    ctx.fillStyle = isDark ? '#0c1520' : '#efe8d5';
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle isometric ground grid lines
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1000; x += 100) {
      const p1 = this.toScreen(x, 0);
      const p2 = this.toScreen(x, 800);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    for (let y = 0; y <= 800; y += 100) {
      const p1 = this.toScreen(0, y);
      const p2 = this.toScreen(1000, y);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawParks(isDark) {
    const ctx = this.ctx;
    const parkColor = isDark ? '#152b1b' : '#99b67c';
    const lakeColor = isDark ? '#142a3e' : '#5b85a3';

    ctx.save();
    ctx.fillStyle = parkColor;

    // St. James's Park & Green Park (near Buckingham Palace)
    this.drawIsoPolygon([
      { x: 230, y: 400 },
      { x: 330, y: 410 },
      { x: 360, y: 470 },
      { x: 250, y: 480 },
    ], parkColor);

    // St James's Park Lake
    this.drawIsoPolygon([
      { x: 280, y: 430 },
      { x: 320, y: 440 },
      { x: 310, y: 450 },
      { x: 270, y: 440 },
    ], lakeColor);

    // Hyde Park (West London)
    this.drawIsoPolygon([
      { x: 40, y: 280 },
      { x: 180, y: 260 },
      { x: 190, y: 390 },
      { x: 50, y: 400 },
    ], parkColor);

    // Serpentine Lake
    this.drawIsoPolygon([
      { x: 90, y: 320 },
      { x: 150, y: 310 },
      { x: 140, y: 330 },
      { x: 80, y: 340 },
    ], lakeColor);

    // Trees in parks
    ctx.fillStyle = isDark ? '#1d3e28' : '#739556';
    const treeCoords = [
      { x: 250, y: 420 }, { x: 290, y: 415 }, { x: 340, y: 430 },
      { x: 70, y: 300 }, { x: 110, y: 290 }, { x: 160, y: 360 }
    ];
    for (const t of treeCoords) {
      const pos = this.toScreen(t.x, t.y, 0);
      const r = 5 * this.camera.zoom;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - 4 * this.camera.zoom, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawRiverThames(isDark) {
    const ctx = this.ctx;
    const riverBase = isDark ? '#0e2638' : '#457b9d';
    const riverWave = isDark ? '#193f5b' : '#5792b8';

    // The River Thames path through Central London
    // From Westminster/Vauxhall in the southwest, looping through South Bank, Waterloo, Blackfriars, London Bridge, and Tower Bridge
    const riverWaypoints = [
      { x: 320, y: 640, w: 75 },
      { x: 360, y: 560, w: 70 }, // Big Ben & London Eye
      { x: 420, y: 460, w: 72 }, // Waterloo
      { x: 520, y: 400, w: 75 }, // Blackfriars
      { x: 620, y: 430, w: 80 }, // Tate Modern & Millennium Bridge
      { x: 720, y: 460, w: 85 }, // London Bridge & Borough
      { x: 820, y: 450, w: 90 }, // Tower Bridge
      { x: 940, y: 480, w: 95 }, // Wapping & Canary Wharf
    ];

    ctx.save();
    // River Bed
    ctx.beginPath();
    const startL = this.toScreen(riverWaypoints[0].x - riverWaypoints[0].w / 2, riverWaypoints[0].y);
    ctx.moveTo(startL.x, startL.y);

    // Left bank
    for (let i = 1; i < riverWaypoints.length; i++) {
      const pt = this.toScreen(riverWaypoints[i].x - riverWaypoints[i].w / 2, riverWaypoints[i].y);
      ctx.lineTo(pt.x, pt.y);
    }
    // Right bank back
    for (let i = riverWaypoints.length - 1; i >= 0; i--) {
      const pt = this.toScreen(riverWaypoints[i].x + riverWaypoints[i].w / 2, riverWaypoints[i].y);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fillStyle = riverBase;
    ctx.fill();

    // Subtle animated water ripples
    ctx.strokeStyle = riverWave;
    ctx.lineWidth = 1.5 * this.camera.zoom;
    for (let i = 0; i < 18; i++) {
      const t = (this.time * 0.4 + i * 0.22) % 1;
      const index = Math.floor(t * (riverWaypoints.length - 1));
      const nextIndex = Math.min(index + 1, riverWaypoints.length - 1);
      const subT = (t * (riverWaypoints.length - 1)) - index;

      const wx = riverWaypoints[index].x + (riverWaypoints[nextIndex].x - riverWaypoints[index].x) * subT;
      const wy = riverWaypoints[index].y + (riverWaypoints[nextIndex].y - riverWaypoints[index].y) * subT;

      const rippleOffset = Math.sin(this.time * 2 + i) * 15;
      const p = this.toScreen(wx + rippleOffset, wy);

      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 16 * this.camera.zoom, 4 * this.camera.zoom, -Math.PI / 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawBridges(isDark) {
    // 1. Westminster Bridge (near Big Ben)
    this.drawBridgeMesh(370, 520, 390, 500, '#2d6a4f', 'Westminster Bridge');
    // 2. Waterloo Bridge
    this.drawBridgeMesh(430, 440, 460, 420, '#adb5bd', 'Waterloo Bridge');
    // 3. Blackfriars Bridge
    this.drawBridgeMesh(530, 385, 555, 410, '#c1121f', 'Blackfriars Bridge');
    // 4. Millennium Bridge (pedestrian)
    this.drawBridgeMesh(600, 390, 620, 425, '#d3d3d3', 'Millennium Bridge', true);
    // 5. London Bridge
    this.drawBridgeMesh(690, 425, 715, 455, '#6c757d', 'London Bridge');
    // 6. Tower Bridge (Special 3D draw)
    this.drawTowerBridge(800, 440, 825, 470, isDark);
  }

  drawBridgeMesh(x1, y1, x2, y2, color, name, isNarrow = false) {
    const ctx = this.ctx;
    const width = (isNarrow ? 6 : 14) * this.camera.zoom;
    const p1 = this.toScreen(x1, y1, 8);
    const p2 = this.toScreen(x2, y2, 8);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Bridge piers shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = width;
    const shadowP1 = this.toScreen(x1, y1, 0);
    const shadowP2 = this.toScreen(x2, y2, 0);
    ctx.beginPath();
    ctx.moveTo(shadowP1.x, shadowP1.y);
    ctx.lineTo(shadowP2.x, shadowP2.y);
    ctx.stroke();
    ctx.restore();
  }

  drawTowerBridge(x1, y1, x2, y2, isDark) {
    const ctx = this.ctx;
    const bridgeBlue = '#0072b2';
    const stoneColor = isDark ? '#3d3835' : '#d8cfbc';
    const darkStone = isDark ? '#262320' : '#b3a893';

    // Deck
    this.drawBridgeMesh(x1, y1, x2, y2, bridgeBlue);

    // Twin Gothic Towers
    const towerPoints = [
      { x: x1 + (x2 - x1) * 0.3, y: y1 + (y2 - y1) * 0.3 },
      { x: x1 + (x2 - x1) * 0.7, y: y1 + (y2 - y1) * 0.7 }
    ];

    for (const tp of towerPoints) {
      // 3D Isometric Tower Box
      this.drawIsoBox(tp.x, tp.y, 14, 14, 45, stoneColor, darkStone);
      // High-level walkway connecting towers
      const topP = this.toScreen(tp.x, tp.y, 42);
      ctx.fillStyle = bridgeBlue;
      ctx.fillRect(topP.x - 2, topP.y - 2, 4, 4);
    }
  }

  drawStreetGrid(isDark) {
    const ctx = this.ctx;
    const roadColor = isDark ? '#1c2936' : '#dfd7c2';
    const roadBorder = isDark ? '#28394a' : '#cec3ab';

    ctx.save();
    ctx.strokeStyle = roadColor;
    ctx.lineWidth = 8 * this.camera.zoom;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Major Central London Road Arteries
    const roadPaths = [
      // The Strand & Fleet Street (Westminster -> City)
      [{ x: 380, y: 380 }, { x: 440, y: 350 }, { x: 530, y: 320 }, { x: 630, y: 310 }],
      // Piccadilly to Covent Garden
      [{ x: 260, y: 360 }, { x: 340, y: 320 }, { x: 420, y: 310 }],
      // Oxford Street & Regent Street curve
      [{ x: 220, y: 260 }, { x: 360, y: 250 }, { x: 460, y: 240 }],
      // Whitehall (Trafalgar to Westminster)
      [{ x: 390, y: 400 }, { x: 380, y: 510 }],
      // Southwark Street & Borough High St
      [{ x: 580, y: 460 }, { x: 670, y: 490 }, { x: 730, y: 520 }],
      // Bishopsgate / City artery
      [{ x: 740, y: 380 }, { x: 750, y: 250 }],
    ];

    for (const path of roadPaths) {
      ctx.beginPath();
      const start = this.toScreen(path[0].x, path[0].y);
      ctx.moveTo(start.x, start.y);
      for (let i = 1; i < path.length; i++) {
        const pt = this.toScreen(path[i].x, path[i].y);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTubeLines() {
    const ctx = this.ctx;
    ctx.save();

    const tubeLines = [
      // Central Line (Red)
      { color: '#e32017', path: [{ x: 180, y: 260 }, { x: 360, y: 250 }, { x: 630, y: 300 }, { x: 750, y: 270 }] },
      // Northern Line (Black/Charcoal glow)
      { color: '#222222', path: [{ x: 380, y: 220 }, { x: 420, y: 350 }, { x: 680, y: 480 }, { x: 710, y: 600 }] },
      // Jubilee Line (Silver)
      { color: '#9da5ad', path: [{ x: 280, y: 360 }, { x: 380, y: 510 }, { x: 440, y: 480 }, { x: 680, y: 450 }] },
      // Elizabeth Line (Royal Purple)
      { color: '#9364cc', path: [{ x: 220, y: 270 }, { x: 370, y: 280 }, { x: 620, y: 230 }, { x: 750, y: 260 }] },
    ];

    for (const line of tubeLines) {
      ctx.strokeStyle = line.color;
      ctx.lineWidth = 4 * this.camera.zoom;
      ctx.shadowColor = line.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      const start = this.toScreen(line.path[0].x, line.path[0].y, -6);
      ctx.moveTo(start.x, start.y);
      for (let i = 1; i < line.path.length; i++) {
        const pt = this.toScreen(line.path[i].x, line.path[i].y, -6);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  drawCityArchitecture(isDark) {
    const ctx = this.ctx;
    const wallColor = isDark ? '#233240' : '#dfd2bc';
    const darkWall = isDark ? '#182430' : '#c4b59c';
    const roofColor = isDark ? '#141d27' : '#8c8070';

    // 1. Big Ben & Houses of Parliament (x: 380, y: 510)
    this.drawBigBen(380, 510, isDark);

    // 2. The London Eye (x: 420, y: 480)
    this.drawLondonEye(420, 480, isDark);

    // 3. St Paul's Cathedral (x: 630, y: 330)
    this.drawStPauls(630, 330, isDark);

    // 4. The Shard (x: 690, y: 450)
    this.drawTheShard(690, 450, isDark);

    // 5. Buckingham Palace (x: 260, y: 460)
    this.drawBuckinghamPalace(260, 460, isDark);

    // 6. Tower of London (x: 780, y: 410)
    this.drawTowerOfLondon(780, 410, isDark);

    // 7. The Gherkin (x: 760, y: 320)
    this.drawTheGherkin(760, 320, isDark);

    // Surrounding London townhouses & blocks for rich urban density
    const blocks = [
      { x: 330, y: 280, w: 25, l: 30, h: 22 },
      { x: 370, y: 330, w: 20, l: 24, h: 20 },
      { x: 440, y: 290, w: 28, l: 32, h: 24 },
      { x: 550, y: 280, w: 30, l: 25, h: 26 },
      { x: 670, y: 280, w: 22, l: 28, h: 28 },
      { x: 710, y: 310, w: 26, l: 24, h: 35 },
      { x: 640, y: 480, w: 22, l: 26, h: 20 },
    ];
    for (const b of blocks) {
      this.drawIsoBox(b.x, b.y, b.w, b.l, b.h, wallColor, darkWall, roofColor);
    }
  }

  // --- Landmark 3D Isometric Builders ---
  drawBigBen(x, y, isDark) {
    const ctx = this.ctx;
    const stoneLight = isDark ? '#423d38' : '#e6d8b8';
    const stoneDark = isDark ? '#2e2a27' : '#b8a885';
    const roofGold = '#d4af37';

    // Palace of Westminster wings
    this.drawIsoBox(x + 10, y + 10, 50, 22, 28, stoneLight, stoneDark);

    // Elizabeth Tower (Big Ben)
    this.drawIsoBox(x, y, 16, 16, 68, stoneLight, stoneDark);

    // Clock Face (golden glowing circle)
    const clockPos = this.toScreen(x + 8, y + 16, 52);
    ctx.save();
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath();
    ctx.arc(clockPos.x, clockPos.y, 4 * this.camera.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Spire
    const spireTop = this.toScreen(x + 8, y + 8, 88);
    const spireB1 = this.toScreen(x, y, 68);
    const spireB2 = this.toScreen(x + 16, y, 68);
    const spireB3 = this.toScreen(x + 16, y + 16, 68);
    const spireB4 = this.toScreen(x, y + 16, 68);

    ctx.fillStyle = roofGold;
    ctx.beginPath();
    ctx.moveTo(spireTop.x, spireTop.y);
    ctx.lineTo(spireB3.x, spireB3.y);
    ctx.lineTo(spireB4.x, spireB4.y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  drawLondonEye(x, y, isDark) {
    const ctx = this.ctx;
    const wheelCenter = this.toScreen(x, y, 40);
    const r = 28 * this.camera.zoom;
    const angle = this.time * 0.2;

    ctx.save();
    // A-frame support leg
    const baseP1 = this.toScreen(x - 10, y + 8, 0);
    const baseP2 = this.toScreen(x + 10, y - 8, 0);
    ctx.strokeStyle = isDark ? '#7a8c99' : '#ffffff';
    ctx.lineWidth = 2.5 * this.camera.zoom;
    ctx.beginPath();
    ctx.moveTo(baseP1.x, baseP1.y);
    ctx.lineTo(wheelCenter.x, wheelCenter.y);
    ctx.lineTo(baseP2.x, baseP2.y);
    ctx.stroke();

    // Giant Wheel Rim
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2 * this.camera.zoom;
    ctx.beginPath();
    ctx.arc(wheelCenter.x, wheelCenter.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating Spokes & Passenger Capsules
    const numCapsules = 12;
    for (let i = 0; i < numCapsules; i++) {
      const a = angle + (i * (Math.PI * 2 / numCapsules));
      const cx = wheelCenter.x + Math.cos(a) * r;
      const cy = wheelCenter.y + Math.sin(a) * r;

      // Spoke line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wheelCenter.x, wheelCenter.y);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Capsule pod
      ctx.fillStyle = '#00a6fb';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5 * this.camera.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawStPauls(x, y, isDark) {
    const ctx = this.ctx;
    const stoneLight = isDark ? '#454a50' : '#eae5d8';
    const stoneDark = isDark ? '#2e3338' : '#bebaaE';

    // Cathedral nave & transepts
    this.drawIsoBox(x, y, 40, 24, 25, stoneLight, stoneDark);
    this.drawIsoBox(x + 8, y - 10, 24, 44, 25, stoneLight, stoneDark);

    // Monumental Christopher Wren Dome
    const domePos = this.toScreen(x + 20, y + 12, 25);
    const domeRadius = 14 * this.camera.zoom;

    ctx.save();
    // Drum
    ctx.fillStyle = stoneDark;
    ctx.beginPath();
    ctx.arc(domePos.x, domePos.y - 6 * this.camera.zoom, domeRadius, 0, Math.PI, false);
    ctx.fill();

    // Hemispherical Lead Dome
    ctx.fillStyle = isDark ? '#5c6773' : '#7d8a97';
    ctx.beginPath();
    ctx.arc(domePos.x, domePos.y - 12 * this.camera.zoom, domeRadius, Math.PI, 0, false);
    ctx.fill();

    // Golden Lantern and Cross at summit
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.arc(domePos.x, domePos.y - (12 + domeRadius / (this.camera.zoom || 1)) * this.camera.zoom, 2.5 * this.camera.zoom, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawTheShard(x, y, isDark) {
    const ctx = this.ctx;
    // Western Europe's tallest skyscraper - crystalline glass pyramid spire
    const baseW = 28;
    const height = 110;

    const b1 = this.toScreen(x, y, 0);
    const b2 = this.toScreen(x + baseW, y, 0);
    const b3 = this.toScreen(x + baseW, y + baseW, 0);
    const b4 = this.toScreen(x, y + baseW, 0);
    const apex = this.toScreen(x + baseW / 2, y + baseW / 2, height);

    ctx.save();
    // Glass Facet 1 (Right)
    const gradR = ctx.createLinearGradient(apex.x, apex.y, b3.x, b3.y);
    gradR.addColorStop(0, '#d8f3dc');
    gradR.addColorStop(0.5, '#74c0fc');
    gradR.addColorStop(1, '#1c7ed6');
    ctx.fillStyle = gradR;
    ctx.beginPath();
    ctx.moveTo(apex.x, apex.y);
    ctx.lineTo(b2.x, b2.y);
    ctx.lineTo(b3.x, b3.y);
    ctx.closePath();
    ctx.fill();

    // Glass Facet 2 (Left)
    const gradL = ctx.createLinearGradient(apex.x, apex.y, b4.x, b4.y);
    gradL.addColorStop(0, '#ffffff');
    gradL.addColorStop(0.4, '#a5d8ff');
    gradL.addColorStop(1, '#1864ab');
    ctx.fillStyle = gradL;
    ctx.beginPath();
    ctx.moveTo(apex.x, apex.y);
    ctx.lineTo(b3.x, b3.y);
    ctx.lineTo(b4.x, b4.y);
    ctx.closePath();
    ctx.fill();

    // Shard tip glow
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(apex.x, apex.y, 2 * this.camera.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBuckinghamPalace(x, y, isDark) {
    const ctx = this.ctx;
    const stone = isDark ? '#3d3a36' : '#eee5d0';
    const darkStone = isDark ? '#272522' : '#c8bfa9';

    // Main East Front Courtyard & Façade
    this.drawIsoBox(x, y, 48, 22, 26, stone, darkStone);
    this.drawIsoBox(x - 8, y + 12, 14, 28, 24, stone, darkStone);
    this.drawIsoBox(x + 42, y + 12, 14, 28, 24, stone, darkStone);

    // Royal Standard Flag
    const flagPos = this.toScreen(x + 24, y + 11, 34);
    ctx.fillStyle = '#e32017';
    ctx.fillRect(flagPos.x, flagPos.y - 8, 8 * this.camera.zoom, 5 * this.camera.zoom);
  }

  drawTowerOfLondon(x, y, isDark) {
    const stone = isDark ? '#383632' : '#dcd2be';
    const darkStone = isDark ? '#242220' : '#b2a894';

    // The White Tower with 4 corner turrets
    this.drawIsoBox(x, y, 32, 32, 35, stone, darkStone);
    // 4 Corner Turrets
    this.drawIsoBox(x, y, 6, 6, 42, stone, darkStone);
    this.drawIsoBox(x + 26, y, 6, 6, 42, stone, darkStone);
    this.drawIsoBox(x + 26, y + 26, 6, 6, 42, stone, darkStone);
    this.drawIsoBox(x, y + 26, 6, 6, 42, stone, darkStone);
  }

  drawTheGherkin(x, y, isDark) {
    const ctx = this.ctx;
    const center = this.toScreen(x + 12, y + 12, 0);
    const apex = this.toScreen(x + 12, y + 12, 75);

    ctx.save();
    const grad = ctx.createLinearGradient(center.x, center.y, apex.x, apex.y);
    grad.addColorStop(0, '#0b3954');
    grad.addColorStop(0.6, '#087e8b');
    grad.addColorStop(1, '#c5d86d');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(center.x, (center.y + apex.y) / 2, 12 * this.camera.zoom, 32 * this.camera.zoom, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spiral diagrid bands
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Helper for drawing 3D Isometric Boxes
  drawIsoBox(x, y, w, l, h, leftColor, rightColor, topColor = null) {
    const ctx = this.ctx;
    const p1 = this.toScreen(x, y, 0);
    const p2 = this.toScreen(x + w, y, 0);
    const p3 = this.toScreen(x + w, y + l, 0);
    const p4 = this.toScreen(x, y + l, 0);

    const t1 = this.toScreen(x, y, h);
    const t2 = this.toScreen(x + w, y, h);
    const t3 = this.toScreen(x + w, y + l, h);
    const t4 = this.toScreen(x, y + l, h);

    ctx.save();
    // Right Face
    ctx.fillStyle = rightColor;
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.lineTo(t3.x, t3.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.fill();

    // Left Face
    ctx.fillStyle = leftColor;
    ctx.beginPath();
    ctx.moveTo(p3.x, p3.y);
    ctx.lineTo(t3.x, t3.y);
    ctx.lineTo(t4.x, t4.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    ctx.fill();

    // Top Face
    ctx.fillStyle = topColor || (leftColor === rightColor ? leftColor : leftColor);
    ctx.beginPath();
    ctx.moveTo(t1.x, t1.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.lineTo(t3.x, t3.y);
    ctx.lineTo(t4.x, t4.y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  drawIsoPolygon(points, fill) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    const start = this.toScreen(points[0].x, points[0].y);
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < points.length; i++) {
      const pt = this.toScreen(points[i].x, points[i].y);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Draw Curated Place Pins & TfL Badges
  drawPlaceMarkers(isDark) {
    const ctx = this.ctx;

    for (const place of this.places) {
      const pos = this.toScreen(place.coord.x, place.coord.y, (place.coord.h || 0) + 8);
      const isHovered = this.hoveredPlace === place;
      const isSelected = this.selectedPlace === place;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      // Pin bounce animation on hover or selection
      const bounce = (isHovered || isSelected) ? Math.sin(this.time * 8) * 3 : 0;
      ctx.translate(0, bounce);

      // Badge Background Pill
      const badgeColor = place.category === 'restaurants' ? '#e32017' :
                         place.category === 'pubs' ? '#0019a8' :
                         place.category === 'markets' ? '#00782a' :
                         place.category === 'afternoon-tea' ? '#9364cc' : '#111111';

      // Pin Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 10 - bounce, 8 * this.camera.zoom, 3 * this.camera.zoom, 0, 0, Math.PI * 2);
      ctx.fill();

      // Badge Outer Ring
      ctx.fillStyle = badgeColor;
      ctx.beginPath();
      ctx.arc(0, 0, (isHovered ? 14 : 11) * this.camera.zoom, 0, Math.PI * 2);
      ctx.fill();

      // White inner ring for TfL roundel resemblance
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, (isHovered ? 9 : 7) * this.camera.zoom, 0, Math.PI * 2);
      ctx.fill();

      // Place Emoji Icon
      ctx.font = `${(isHovered ? 12 : 9) * this.camera.zoom}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(place.icon || '📍', 0, 0);

      // Floating Name Label when zoomed in or hovered
      if (this.camera.zoom > 0.95 || isHovered || isSelected) {
        ctx.font = `${isHovered ? 'bold 12px' : '600 11px'} -apple-system, sans-serif`;
        const textWidth = ctx.measureText(place.name).width;

        ctx.fillStyle = isDark ? 'rgba(15, 25, 35, 0.92)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = badgeColor;
        ctx.lineWidth = 1.5;

        const padX = 6;
        const padY = 3;
        const rectX = -textWidth / 2 - padX;
        const rectY = -24 * this.camera.zoom - padY;
        const rectW = textWidth + padX * 2;
        const rectH = 16 + padY * 2;

        ctx.beginPath();
        ctx.roundRect(rectX, rectY, rectW, rectH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isDark ? '#ffffff' : '#111e25';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(place.name, 0, rectY + rectH / 2);
      }

      ctx.restore();
    }
  }
}

window.LondonMap = LondonMap;

