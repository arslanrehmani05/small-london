// Small London — Real 3D Miniature London Engine (MapLibre GL JS + Three.js Hero Architecture)
class London3DEngine {
  constructor(containerId, options = {}) {
    this.containerId = containerId;
    this.options = options;
    this.map = null;
    this.ready = false;
    this.isActive = false;
    this.places = [];
    this.transitData = null;
    this.activeCategory = 'all';
    this.activeTrail = null;
    this.selectedPlaceId = null;
    this.mood = 'daylight';
    this.layers = {
      buses: true,
      boats: true,
      planes: true,
      tube: true,
      labels: true,
      buildings3d: true,
    };

    // Animated fleet state
    this.buses = [];
    this.boats = [];
    this.planes = [];
    this.markers = [];
    this.animFrame = null;
    this.lastTick = performance.now();
    this.lastVehiclePush = 0;
    this.tilesReady = false;
    this.londonEyeWheel = null;
    this.bigBenGlowMats = [];
  }

  init(places, transitData) {
    this.places = places || [];
    this.transitData = transitData || {};
    this.initFleets();

    if (typeof maplibregl === 'undefined') {
      console.error('MapLibre GL JS not loaded');
      return;
    }

    this.map = new maplibregl.Map({
      container: this.containerId,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [-0.108, 51.5075], // Central London: Westminster to Tower Bridge
      zoom: 14.1,
      pitch: 58,
      bearing: -16,
      minZoom: 11.2,
      maxZoom: 18.2,
      antialias: true,
      attributionControl: false,
    });

    this.map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

    this.map.on('error', (e) => {
      console.error('MapLibre error:', e && (e.error || e));
    });

    this.map.on('load', () => {
      this.restyleForLondonEditorial();
      this.addTubeNetworkLayers();
      this.addTrailLayer();
      this.addAnimatedTransitLayers();
      this.addThreeJSHeroLandmarks();
      this.ready = true;
      this.tilesReady = true;
      this.syncMarkers();
      this.map.on('moveend', () => this.syncMarkers());
      this.map.on('zoomend', () => this.syncMarkers());
      this.applyLayerVisibility();
      if (this.options.onReady) this.options.onReady();
      this.tickVehicles(0.016);
      this.startAnimationLoop();
    });
  }

  initFleets() {
    const routes = this.transitData.busRoutes || [];
    this.buses = [];
    routes.forEach((r, rIdx) => {
      for (let i = 0; i < 3; i++) {
        this.buses.push({
          route: r.route,
          name: r.name,
          coords: r.coords,
          t: (i * 0.33 + rIdx * 0.11) % 1,
          dir: i % 2 === 0 ? 1 : -1,
          speed: 0.0085 + (i * 0.0014),
        });
      }
    });

    const river = this.transitData.thamesClipperRoute || [];
    this.boats = [];
    const clipperNames = ['RB1 Mercury', 'RB1 Venus', 'RB2 Jupiter', 'RB6 Meteor', 'RB1 Galaxy', 'RB1 Aurora'];
    for (let i = 0; i < clipperNames.length; i++) {
      this.boats.push({
        name: clipperNames[i],
        coords: river,
        t: (i / clipperNames.length),
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.0055 + (i % 3) * 0.0008,
      });
    }

    const flights = this.transitData.flightPaths || [];
    this.planes = flights.map((f, idx) => ({
      ...f,
      t: (idx * 0.37) % 1,
      speed: 0.011 + idx * 0.002,
    }));
  }

  // Transform OpenFreeMap Liberty into a warm, bespoke London Architectural Miniature
  restyleForLondonEditorial() {
    const map = this.map;
    const style = map.getStyle();
    if (!style || !style.layers) return;

    const palette = this.getPalette(this.mood);

    // Subtle atmospheric fog / horizon haze for depth
    if (map.setFog) {
      try {
        map.setFog({
          color: palette.fog,
          'high-color': palette.skyHigh,
          'horizon-blend': 0.12,
        });
      } catch {}
    }

    for (const layer of style.layers) {
      const id = layer.id;
      const src = layer['source-layer'] || '';

      // Hide noisy generic third-party POIs & motorway shields so our curated London guide shines
      if (src === 'poi' || id.includes('poi') || id.includes('shield') || id.includes('one_way_arrow')) {
        map.setLayoutProperty(id, 'visibility', 'none');
        continue;
      }

      if (layer.type === 'background') {
        map.setPaintProperty(id, 'background-color', palette.land);
      } else if (id === 'water' || (src === 'water' && layer.type === 'fill')) {
        map.setPaintProperty(id, 'fill-color', palette.water);
      } else if (src === 'waterway' && layer.type === 'line') {
        map.setPaintProperty(id, 'line-color', palette.water);
      } else if (src === 'park' && layer.type === 'fill') {
        map.setPaintProperty(id, 'fill-color', palette.park);
      } else if (src === 'landcover' && layer.type === 'fill') {
        if (id.includes('wood') || id.includes('grass')) {
          map.setPaintProperty(id, 'fill-color', palette.parkDeep);
        }
      } else if (src === 'landuse' && layer.type === 'fill') {
        if (id.includes('residential')) {
          map.setPaintProperty(id, 'fill-color', palette.landWarm);
        } else if (id.includes('cemetery') || id.includes('pitch')) {
          map.setPaintProperty(id, 'fill-color', palette.park);
        }
      } else if (id === 'building-3d' || (src === 'building' && layer.type === 'fill-extrusion')) {
        map.setPaintProperty(id, 'fill-extrusion-color', [
          'interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 12],
          0, palette.bldgLow,
          18, palette.bldgMid,
          45, palette.bldgHigh,
          110, palette.bldgTower,
        ]);
        map.setPaintProperty(id, 'fill-extrusion-opacity', 0.92);
        map.setPaintProperty(id, 'fill-extrusion-vertical-gradient', true);
      } else if (src === 'building' && layer.type === 'fill') {
        map.setPaintProperty(id, 'fill-color', palette.bldgLow);
      } else if (src === 'transportation' && layer.type === 'line') {
        if (id.includes('motorway') || id.includes('trunk')) {
          map.setPaintProperty(id, 'line-color', id.includes('casing') ? palette.roadCasing : palette.roadMajor);
        } else if (id.includes('primary') || id.includes('secondary') || id.includes('tertiary')) {
          map.setPaintProperty(id, 'line-color', id.includes('casing') ? palette.roadCasing : palette.roadMed);
        } else if (id.includes('street') || id.includes('minor') || id.includes('service')) {
          map.setPaintProperty(id, 'line-color', id.includes('casing') ? palette.roadCasing : palette.roadMinor);
        }
      } else if (layer.type === 'symbol' && layer.layout && layer.layout['text-field'] && !id.startsWith('places-') && !id.startsWith('live-') && !id.startsWith('active-trail-')) {
        // Soften default place/street labels so they look editorial
        try {
          map.setPaintProperty(id, 'text-color', palette.mapLabel);
          map.setPaintProperty(id, 'text-halo-color', palette.mapLabelHalo);
          map.setPaintProperty(id, 'text-halo-width', 1.4);
        } catch {}
      }
    }
  }

  getPalette(mood) {
    const isNight = mood === 'night' || mood === 'rain-night';
    const isGolden = mood === 'golden';
    if (isNight) {
      return {
        land: '#0D1724',
        landWarm: '#111E2E',
        water: '#081B2C',
        park: '#102920',
        parkDeep: '#0D221B',
        bldgLow: '#1C2A3B',
        bldgMid: '#24354A',
        bldgHigh: '#2F4660',
        bldgTower: '#426486',
        roadMajor: '#2C3F56',
        roadMed: '#213145',
        roadMinor: '#172536',
        roadCasing: '#0A131E',
        mapLabel: '#9AB2C9',
        mapLabelHalo: '#0A131E',
        fog: '#0C1826',
        skyHigh: '#060C16',
      };
    }
    if (isGolden) {
      return {
        land: '#EFE3CA',
        landWarm: '#E9D9BA',
        water: '#466D84',
        park: '#89A165',
        parkDeep: '#728D52',
        bldgLow: '#F1E2C5',
        bldgMid: '#E3CBA4',
        bldgHigh: '#D1B188',
        bldgTower: '#98A6B2',
        roadMajor: '#FFF3DA',
        roadMed: '#FAF0DA',
        roadMinor: '#F3E7CE',
        roadCasing: '#C9B796',
        mapLabel: '#4A3A2B',
        mapLabelHalo: '#FBF3E4',
        fog: '#F3DEC0',
        skyHigh: '#D99E6A',
      };
    }
    // Signature London Daylight Editorial Palette (Portland Stone, Thames Slate, Royal Park Green)
    return {
      land: '#EFE9DB',
      landWarm: '#E8E0CE',
      water: '#3F6F8C',
      park: '#87A76E',
      parkDeep: '#71935A',
      bldgLow: '#F3ECDD',
      bldgMid: '#E3D8C1',
      bldgHigh: '#D1C3AA',
      bldgTower: '#8EAAC0',
      roadMajor: '#FCF9F2',
      roadMed: '#F7F3E8',
      roadMinor: '#F2ECE0',
      roadCasing: '#CBBFA6',
      mapLabel: '#36444D',
      mapLabelHalo: '#F7F3E8',
      fog: '#E7E3D7',
      skyHigh: '#B6CADB',
    };
  }

  // Bespoke Three.js 3D Architectural Hero Models anchored at real London GPS coordinates
  addThreeJSHeroLandmarks() {
    if (typeof THREE === 'undefined') return;
    const map = this.map;
    const self = this;

    // Anchor scene origin at Waterloo / Central Thames so world units stay small & jitter-free
    const originLngLat = [-0.108, 51.5075];
    const originMerc = maplibregl.MercatorCoordinate.fromLngLat(originLngLat, 0);
    const meterScale = originMerc.meterInMercatorCoordinateUnits();

    const toLocalMeters = (lng, lat) => {
      const mc = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0);
      return {
        x: (mc.x - originMerc.x) / meterScale,
        z: (mc.y - originMerc.y) / meterScale,
      };
    };

    const customLayer = {
      id: 'london-hero-3d',
      type: 'custom',
      renderingMode: '3d',
      onAdd: function (m, gl) {
        this.camera = new THREE.Camera();
        this.scene = new THREE.Scene();

        // Warm London directional sunlight + cool sky fill
        const hemi = new THREE.HemisphereLight(0xfff6e5, 0x3b5978, 1.05);
        this.scene.add(hemi);

        const sun = new THREE.DirectionalLight(0xfff0d4, 1.15);
        sun.position.set(1200, 1800, 900);
        this.scene.add(sun);

        const fill = new THREE.DirectionalLight(0x88b4d8, 0.45);
        fill.position.set(-900, 700, -800);
        this.scene.add(fill);

        // Shared materials
        const portland = new THREE.MeshStandardMaterial({ color: 0xf1e6cf, roughness: 0.75 });
        const stoneDark = new THREE.MeshStandardMaterial({ color: 0xd0c0a2, roughness: 0.8 });
        const gold = new THREE.MeshStandardMaterial({ color: 0xd9b04c, metalness: 0.55, roughness: 0.35 });
        const domeBlue = new THREE.MeshStandardMaterial({ color: 0x627c8d, roughness: 0.5, metalness: 0.25 });
        const glass = new THREE.MeshStandardMaterial({ color: 0x89bce0, metalness: 0.45, roughness: 0.2, transparent: true, opacity: 0.9 });
        const glassDeep = new THREE.MeshStandardMaterial({ color: 0x2c5674, metalness: 0.5, roughness: 0.25 });
        const bridgeBlue = new THREE.MeshStandardMaterial({ color: 0x0072b2, roughness: 0.45 });
        const brick = new THREE.MeshStandardMaterial({ color: 0xa44b3b, roughness: 0.85 });
        const white = new THREE.MeshStandardMaterial({ color: 0xfaf8f3, roughness: 0.5 });
        const red = new THREE.MeshStandardMaterial({ color: 0xdc241f, roughness: 0.5 });
        const clockGlow = new THREE.MeshBasicMaterial({ color: 0xfff4c2 });
        self.bigBenGlowMats.push(clockGlow);

        const placeModel = (group, lng, lat, rotY = 0) => {
          const p = toLocalMeters(lng, lat);
          group.position.set(p.x, 0, p.z);
          group.rotation.y = rotY;
          this.scene.add(group);
        };

        // 1. BIG BEN & PALACE OF WESTMINSTER (-0.1246, 51.5007)
        {
          const g = new THREE.Group();
          const base = new THREE.Mesh(new THREE.BoxGeometry(22, 82, 22), portland);
          base.position.y = 41;
          g.add(base);
          const belfry = new THREE.Mesh(new THREE.BoxGeometry(25, 22, 25), stoneDark);
          belfry.position.y = 90;
          g.add(belfry);
          // 4 Luminous Clock Faces
          const faceGeo = new THREE.CircleGeometry(7.2, 24);
          [
            [0, 90, 12.8, 0],
            [0, 90, -12.8, Math.PI],
            [12.8, 90, 0, Math.PI / 2],
            [-12.8, 90, 0, -Math.PI / 2],
          ].forEach(([fx, fy, fz, ry]) => {
            const face = new THREE.Mesh(faceGeo, clockGlow);
            face.position.set(fx, fy, fz);
            face.rotation.y = ry;
            g.add(face);
          });
          const spire = new THREE.Mesh(new THREE.ConeGeometry(14, 46, 4), gold);
          spire.position.y = 124;
          spire.rotation.y = Math.PI / 4;
          g.add(spire);
          placeModel(g, -0.1246, 51.5007);
        }

        // 2. THE LONDON EYE (-0.1195, 51.5033) — Actually Rotating!
        {
          const g = new THREE.Group();
          const wheelRadius = 68;
          const hubY = 82;
          // A-frame legs
          const legGeo = new THREE.CylinderGeometry(2.4, 3.6, 95, 8);
          const leg1 = new THREE.Mesh(legGeo, white);
          leg1.position.set(-22, 44, 18);
          leg1.rotation.z = -0.26;
          leg1.rotation.x = -0.18;
          g.add(leg1);
          const leg2 = new THREE.Mesh(legGeo, white);
          leg2.position.set(22, 44, 18);
          leg2.rotation.z = 0.26;
          leg2.rotation.x = -0.18;
          g.add(leg2);

          const wheelGroup = new THREE.Group();
          wheelGroup.position.y = hubY;
          const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius, 2.8, 12, 64), white);
          wheelGroup.add(rim);
          const innerRim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius - 6, 1.2, 8, 48), glass);
          wheelGroup.add(innerRim);

          const podGeo = new THREE.SphereGeometry(3.2, 10, 10);
          for (let i = 0; i < 32; i++) {
            const a = (i / 32) * Math.PI * 2;
            const pod = new THREE.Mesh(podGeo, glass);
            pod.position.set(Math.cos(a) * (wheelRadius + 3.5), Math.sin(a) * (wheelRadius + 3.5), 0);
            wheelGroup.add(pod);
            if (i % 2 === 0) {
              const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, wheelRadius * 2, 4), white);
              spoke.rotation.z = a;
              wheelGroup.add(spoke);
            }
          }
          g.add(wheelGroup);
          self.londonEyeWheel = wheelGroup;
          placeModel(g, -0.1195, 51.5033, 0.35);
        }

        // 3. THE SHARD (-0.0865, 51.5045) — 310m Glass Spire
        {
          const g = new THREE.Group();
          const shard = new THREE.Mesh(new THREE.ConeGeometry(42, 315, 6), glass);
          shard.position.y = 157.5;
          g.add(shard);
          const innerCore = new THREE.Mesh(new THREE.ConeGeometry(28, 290, 6), glassDeep);
          innerCore.position.y = 145;
          innerCore.rotation.y = Math.PI / 6;
          g.add(innerCore);
          placeModel(g, -0.0865, 51.5045);
        }

        // 4. ST PAUL'S CATHEDRAL (-0.0984, 51.5138)
        {
          const g = new THREE.Group();
          const nave = new THREE.Mesh(new THREE.BoxGeometry(110, 34, 46), portland);
          nave.position.y = 17;
          g.add(nave);
          const transept = new THREE.Mesh(new THREE.BoxGeometry(46, 34, 88), portland);
          transept.position.y = 17;
          g.add(transept);
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(24, 25, 36, 28), stoneDark);
          drum.position.y = 52;
          g.add(drum);
          const dome = new THREE.Mesh(new THREE.SphereGeometry(24, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), domeBlue);
          dome.position.y = 68;
          g.add(dome);
          const lantern = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6, 18, 12), portland);
          lantern.position.y = 97;
          g.add(lantern);
          const cross = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 10), gold);
          cross.position.y = 109;
          g.add(cross);
          placeModel(g, -0.0984, 51.5138, 0.14);
        }

        // 5. TOWER BRIDGE (-0.0754, 51.5055)
        {
          const g = new THREE.Group();
          const span = 128;
          // Deck
          const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 220), bridgeBlue);
          deck.position.y = 14;
          g.add(deck);
          // Twin Gothic Towers
          [-span / 2, span / 2].forEach((tz) => {
            const tower = new THREE.Mesh(new THREE.BoxGeometry(22, 74, 22), portland);
            tower.position.set(0, 37, tz);
            g.add(tower);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(15, 22, 4), domeBlue);
            cap.position.set(0, 85, tz);
            cap.rotation.y = Math.PI / 4;
            g.add(cap);
          });
          // Twin Royal Blue High Walkways
          [-7, 7].forEach((wx) => {
            const walk = new THREE.Mesh(new THREE.BoxGeometry(4.5, 5, span), bridgeBlue);
            walk.position.set(wx, 58, 0);
            g.add(walk);
          });
          placeModel(g, -0.0754, 51.5055, -0.45);
        }

        // 6. THE GHERKIN (-0.0803, 51.5145)
        {
          const g = new THREE.Group();
          const body = new THREE.Mesh(new THREE.SphereGeometry(28, 20, 18), glassDeep);
          body.scale.set(1, 3.2, 1);
          body.position.y = 90;
          g.add(body);
          for (let h = 25; h <= 165; h += 22) {
            const r = 28.5 * Math.sin(Math.acos((h - 90) / 92)) || 10;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 1.1, 6, 24), glass);
            ring.rotation.x = Math.PI / 2;
            ring.position.y = h;
            g.add(ring);
          }
          placeModel(g, -0.0803, 51.5145);
        }

        // 7. WALKIE-TALKIE / SKY GARDEN (-0.0836, 51.5113)
        {
          const g = new THREE.Group();
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(34, 24, 165, 4), glass);
          tower.position.y = 82.5;
          tower.rotation.y = Math.PI / 4;
          g.add(tower);
          const garden = new THREE.Mesh(
            new THREE.BoxGeometry(44, 8, 44),
            new THREE.MeshStandardMaterial({ color: 0x3b7a4a, roughness: 0.7 })
          );
          garden.position.y = 166;
          g.add(garden);
          placeModel(g, -0.0836, 51.5113);
        }

        // 8. BATTERSEA POWER STATION (-0.1446, 51.4816)
        {
          const g = new THREE.Group();
          const hall = new THREE.Mesh(new THREE.BoxGeometry(115, 52, 95), brick);
          hall.position.y = 26;
          g.add(hall);
          [
            [-48, -38], [48, -38], [-48, 38], [48, 38],
          ].forEach(([cx, cz]) => {
            const chim = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.5, 108, 14), white);
            chim.position.set(cx, 54, cz);
            g.add(chim);
          });
          placeModel(g, -0.1446, 51.4816, 0.2);
        }

        // 9. BUCKINGHAM PALACE (-0.1419, 51.5014)
        {
          const g = new THREE.Group();
          const main = new THREE.Mesh(new THREE.BoxGeometry(108, 28, 32), portland);
          main.position.y = 14;
          g.add(main);
          const flag = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 1.5), red);
          flag.position.set(0, 36, 0);
          g.add(flag);
          placeModel(g, -0.1419, 51.5014, 0.42);
        }

        this.renderer = new THREE.WebGLRenderer({
          canvas: m.getCanvas(),
          context: gl,
          antialias: true,
        });
        this.renderer.autoClear = false;
      },

      render: function (gl, matrix) {
        if (!self.layers.buildings3d) return;

        // Rotate the London Eye smoothly
        if (self.londonEyeWheel) {
          self.londonEyeWheel.rotation.z += 0.0022;
        }

        const m = new THREE.Matrix4().fromArray(matrix);
        const l = new THREE.Matrix4()
          .makeTranslation(originMerc.x, originMerc.y, originMerc.z)
          .scale(new THREE.Vector3(meterScale, -meterScale, meterScale))
          .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));

        this.camera.projectionMatrix = m.multiply(l);
        this.renderer.resetState();
        this.renderer.render(this.scene, this.camera);
        if (gl.bindVertexArray) gl.bindVertexArray(null);
      },
    };

    map.addLayer(customLayer);
  }

  addTubeNetworkLayers() {
    const map = this.map;
    const lines = this.transitData.tubeLines || [];

    const lineFeatures = lines.map((line) => ({
      type: 'Feature',
      properties: { id: line.id, name: line.name, color: line.color },
      geometry: {
        type: 'LineString',
        coordinates: line.stations.map((s) => [s.lng, s.lat]),
      },
    }));

    const stationMap = new Map();
    lines.forEach((line) => {
      line.stations.forEach((s) => {
        if (!stationMap.has(s.name)) {
          stationMap.set(s.name, {
            type: 'Feature',
            properties: { name: s.name, color: line.color, line: line.name },
            geometry: { type: 'Point', coordinates: [s.lng, s.lat] },
          });
        }
      });
    });

    map.addSource('tube-lines', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: lineFeatures },
    });

    map.addSource('tube-stations', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: Array.from(stationMap.values()) },
    });

    map.addLayer({
      id: 'tube-lines-glow',
      type: 'line',
      source: 'tube-lines',
      paint: {
        'line-color': ['get', 'color'],
        'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2.5, 15, 5],
        'line-opacity': 0.24,
        'line-blur': 3,
      },
    });

    map.addLayer({
      id: 'tube-lines-core',
      type: 'line',
      source: 'tube-lines',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': ['get', 'color'],
        'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.8, 15, 3.2],
        'line-opacity': 0.85,
      },
    });

    map.addLayer({
      id: 'tube-stations-dots',
      type: 'circle',
      source: 'tube-stations',
      minzoom: 12.6,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.6, 3, 15.5, 5],
        'circle-color': '#ffffff',
        'circle-stroke-color': ['get', 'color'],
        'circle-stroke-width': 2.2,
      },
    });
  }

  addTrailLayer() {
    const map = this.map;
    map.addSource('active-trail', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
    map.addSource('active-trail-stops', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    map.addLayer({
      id: 'active-trail-glow',
      type: 'line',
      source: 'active-trail',
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 10,
        'line-opacity': 0.25,
        'line-blur': 4,
      },
    });

    map.addLayer({
      id: 'active-trail-line',
      type: 'line',
      source: 'active-trail',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 4,
        'line-dasharray': [2, 1.5],
      },
    });

    map.addLayer({
      id: 'active-trail-stop-circles',
      type: 'circle',
      source: 'active-trail-stops',
      paint: {
        'circle-radius': 11,
        'circle-color': ['get', 'color'],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 2.5,
      },
    });

    map.addLayer({
      id: 'active-trail-stop-nums',
      type: 'symbol',
      source: 'active-trail-stops',
      layout: {
        'text-field': ['get', 'num'],
        'text-font': ['Noto Sans Bold'],
        'text-size': 11,
        'text-allow-overlap': true,
      },
      paint: {
        'text-color': '#ffffff',
      },
    });
  }

  addAnimatedTransitLayers() {
    const map = this.map;

    map.addSource('live-buses', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addSource('live-boats', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addSource('live-planes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });

    // Double-decker buses: signature Routemaster Red pill with white outline
    map.addLayer({
      id: 'live-buses-layer',
      type: 'circle',
      source: 'live-buses',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 15, 6.5],
        'circle-color': '#DC241F',
        'circle-stroke-color': '#FFFFFF',
        'circle-stroke-width': 1.8,
      },
    });

    map.addLayer({
      id: 'live-buses-labels',
      type: 'symbol',
      source: 'live-buses',
      minzoom: 14.3,
      layout: {
        'text-field': ['get', 'route'],
        'text-font': ['Noto Sans Bold'],
        'text-size': 9,
        'text-allow-overlap': false,
      },
      paint: {
        'text-color': '#FFFFFF',
      },
    });

    // Thames Clippers: Crisp white hull with TfL Navy ring
    map.addLayer({
      id: 'live-boats-layer',
      type: 'circle',
      source: 'live-boats',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 15, 6],
        'circle-color': '#FFFFFF',
        'circle-stroke-color': '#0019A8',
        'circle-stroke-width': 2.4,
      },
    });

    // Planes overhead
    map.addLayer({
      id: 'live-planes-layer',
      type: 'symbol',
      source: 'live-planes',
      layout: {
        'text-field': '✈',
        'text-font': ['Noto Sans Bold'],
        'text-size': 18,
        'text-rotate': ['get', 'bearing'],
        'text-allow-overlap': true,
      },
      paint: {
        'text-color': '#FFFFFF',
        'text-halo-color': '#0019A8',
        'text-halo-width': 1.5,
      },
    });
  }

  categoryColor(cat) {
    return {
      restaurants: '#DC241F',
      pubs: '#0019A8',
      markets: '#00782A',
      'tea-coffee': '#6950A1',
      landmarks: '#C8A24A',
      culture: '#0072B2',
      hidden: '#B36305',
    }[cat] || '#0019A8';
  }

  // Clean, collision-decluttered editorial markers floating above 3D buildings
  syncMarkers() {
    if (!this.ready) return;
    this.markers.forEach((m) => m.remove());
    this.markers = [];
    if (!this.layers.labels && !this.activeTrail) return;

    const zoom = this.map.getZoom();
    const trailOrder = new Map();
    if (this.activeTrail) {
      this.activeTrail.stops.forEach((id, idx) => trailOrder.set(id, idx + 1));
    }

    const candidates = this.places.filter((p) => {
      if (p.id === this.selectedPlaceId) return true;
      if (trailOrder.has(p.id)) return true;
      if (!this.layers.labels) return false;
      if (this.activeCategory !== 'all') return p.category === this.activeCategory;
      if (zoom < 14.4) return Boolean(p.hero) || p.id === 'borough-market' || p.id === 'dishoom-covent-garden' || p.id === 'the-french-house' || p.id === 'british-museum';
      return true;
    });

    candidates.sort((a, b) => {
      const score = (p) =>
        (p.id === this.selectedPlaceId ? 1000 : 0) +
        (trailOrder.has(p.id) ? 500 : 0) +
        (p.hero ? 200 : 0) +
        (p.rating || 4.5) * 10;
      return score(b) - score(a);
    });

    const occupied = [];
    const w = window.innerWidth;
    const h = window.innerHeight;

    for (const p of candidates) {
      const pt = this.map.project([p.lng, p.lat]);
      if (pt.x < 30 || pt.x > w - 30 || pt.y < 76 || pt.y > h - 60) continue;

      const isSelected = p.id === this.selectedPlaceId;
      const trailNum = trailOrder.get(p.id);
      const shortName = p.name.replace(' & Palace of Westminster', '').replace(' (30 St Mary Axe)', '').replace(' (20 Fenchurch)', '');
      const boxW = shortName.length * 6.8 + 26;
      const box = { x1: pt.x - boxW / 2, y1: pt.y - 36, x2: pt.x + boxW / 2, y2: pt.y + 12 };

      const collides = occupied.some((b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2));
      if (!isSelected && !trailNum && collides) continue;
      occupied.push(box);

      const color = trailNum ? this.activeTrail.color : this.categoryColor(p.category);
      const el = document.createElement('div');
      el.className = `ml-pin${isSelected ? ' selected' : ''}`;
      el.style.setProperty('--pin-color', color);
      el.innerHTML = `
        <span class="ml-pin-label">${shortName}</span>
        ${trailNum ? `<span class="ml-trail-num">${trailNum}</span>` : `<span class="ml-pin-dot"></span>`}
      `;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.options.onSelectPlace) this.options.onSelectPlace(p);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([p.lng, p.lat])
        .addTo(this.map);
      this.markers.push(marker);
    }
  }

  refreshPlacesSource() {
    this.syncMarkers();
  }

  setCategoryFilter(cat) {
    this.activeCategory = cat;
    this.syncMarkers();
  }

  setSelectedPlace(placeId) {
    this.selectedPlaceId = placeId;
    this.syncMarkers();
  }

  setTrail(trail) {
    this.activeTrail = trail;
    if (!this.ready) return;

    const lineSrc = this.map.getSource('active-trail');
    const stopsSrc = this.map.getSource('active-trail-stops');
    if (!trail) {
      if (lineSrc) lineSrc.setData({ type: 'FeatureCollection', features: [] });
      if (stopsSrc) stopsSrc.setData({ type: 'FeatureCollection', features: [] });
      this.syncMarkers();
      return;
    }

    const stopPlaces = trail.stops
      .map((id) => this.places.find((p) => p.id === id))
      .filter(Boolean);

    if (lineSrc) {
      lineSrc.setData({
        type: 'FeatureCollection',
        features: [{
          type: 'Feature',
          properties: { color: trail.color },
          geometry: {
            type: 'LineString',
            coordinates: stopPlaces.map((p) => [p.lng, p.lat]),
          },
        }],
      });
    }

    // Fit map cleanly around trail and sync numbered markers
    if (stopPlaces.length >= 2) {
      const bounds = new maplibregl.LngLatBounds();
      stopPlaces.forEach((p) => bounds.extend([p.lng, p.lat]));
      this.map.fitBounds(bounds, { padding: 120, pitch: 54, duration: 1100 });
    }
    setTimeout(() => this.syncMarkers(), 120);
  }

  startAnimationLoop() {
    const step = (now) => {
      const dt = Math.min((now - this.lastTick) / 1000, 0.12);
      this.lastTick = now;

      if (this.isActive && this.ready && this.tilesReady) {
        // Throttle GeoJSON worker updates to ~10fps so MapLibre's workers never starve vector tiles
        if (now - this.lastVehiclePush >= 100) {
          const vdt = Math.min((now - (this.lastVehiclePush || now - 100)) / 1000, 0.2);
          this.lastVehiclePush = now;
          this.tickVehicles(vdt);
        } else if (this.londonEyeWheel) {
          this.map.triggerRepaint();
        }
      }
      this.animFrame = requestAnimationFrame(step);
    };
    this.animFrame = requestAnimationFrame(step);
  }

  interpolateLine(coords, t) {
    if (!coords || coords.length < 2) return [0, 0];
    const segs = coords.length - 1;
    const scaled = Math.max(0, Math.min(segs - 0.0001, t * segs));
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const a = coords[idx];
    const b = coords[idx + 1];
    return [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac];
  }

  tickVehicles(dt) {
    // Update Buses
    if (this.layers.buses) {
      const busFeatures = this.buses.map((b) => {
        b.t += b.speed * dt * b.dir;
        if (b.t >= 1) { b.t = 1; b.dir = -1; }
        if (b.t <= 0) { b.t = 0; b.dir = 1; }
        return {
          type: 'Feature',
          properties: { route: b.route, name: b.name },
          geometry: { type: 'Point', coordinates: this.interpolateLine(b.coords, b.t) },
        };
      });
      const src = this.map.getSource('live-buses');
      if (src) src.setData({ type: 'FeatureCollection', features: busFeatures });
    }

    // Update Thames Clippers
    if (this.layers.boats) {
      const boatFeatures = this.boats.map((b) => {
        b.t += b.speed * dt * b.dir;
        if (b.t >= 1) { b.t = 1; b.dir = -1; }
        if (b.t <= 0) { b.t = 0; b.dir = 1; }
        return {
          type: 'Feature',
          properties: { name: b.name },
          geometry: { type: 'Point', coordinates: this.interpolateLine(b.coords, b.t) },
        };
      });
      const src = this.map.getSource('live-boats');
      if (src) src.setData({ type: 'FeatureCollection', features: boatFeatures });
    }

    // Update Planes
    if (this.layers.planes) {
      const planeFeatures = this.planes.map((p) => {
        p.t = (p.t + p.speed * dt) % 1;
        const lng = p.start[0] + (p.end[0] - p.start[0]) * p.t;
        const lat = p.start[1] + (p.end[1] - p.start[1]) * p.t;
        const bearing = (Math.atan2(p.end[0] - p.start[0], p.end[1] - p.start[1]) * 180) / Math.PI - 90;
        return {
          type: 'Feature',
          properties: { flight: p.flight, bearing },
          geometry: { type: 'Point', coordinates: [lng, lat] },
        };
      });
      const src = this.map.getSource('live-planes');
      if (src) src.setData({ type: 'FeatureCollection', features: planeFeatures });
    }
  }

  applyMood(mood) {
    this.mood = mood;
    if (!this.ready) return;
    this.restyleForLondonEditorial();
  }

  applyLayerVisibility() {
    if (!this.ready) return;
    const setVis = (id, on) => {
      if (this.map.getLayer(id)) {
        this.map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
      }
    };
    setVis('live-buses-layer', this.layers.buses);
    setVis('live-buses-labels', this.layers.buses);
    setVis('live-boats-layer', this.layers.boats);
    setVis('live-planes-layer', this.layers.planes);
    setVis('tube-lines-glow', this.layers.tube);
    setVis('tube-lines-core', this.layers.tube);
    setVis('tube-stations-dots', this.layers.tube);
    setVis('places-labels', this.layers.labels);
    setVis('building-3d', this.layers.buildings3d);
  }

  setLayer(key, val) {
    this.layers[key] = val;
    this.applyLayerVisibility();
    if (key === 'labels') this.syncMarkers();
  }

  flyToPlace(place) {
    if (!this.ready || !place) return;
    this.setSelectedPlace(place.id);
    this.map.flyTo({
      center: [place.lng, place.lat],
      zoom: 16.0,
      pitch: 62,
      bearing: (this.map.getBearing() + 12) % 360,
      speed: 1.15,
      essential: true,
    });
  }

  resetView() {
    if (!this.ready) return;
    this.map.flyTo({
      center: [-0.108, 51.5075],
      zoom: 14.1,
      pitch: 58,
      bearing: -16,
      duration: 1100,
    });
  }

  zoomIn() { if (this.ready) this.map.zoomIn({ duration: 300 }); }
  zoomOut() { if (this.ready) this.map.zoomOut({ duration: 300 }); }

  setActive(active) {
    this.isActive = active;
    if (active && this.map) {
      setTimeout(() => this.map.resize(), 40);
    }
  }
}

window.London3DEngine = London3DEngine;

