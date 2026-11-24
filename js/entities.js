// Small London - Moving Entities (Double-Decker Buses, Black Cabs, Thames Clippers, Planes)
class EntityManager {
  constructor() {
    this.buses = [];
    this.cabs = [];
    this.boats = [];
    this.planes = [];
    this.initEntities();
  }

  initEntities() {
    // 1. Red Double-Decker Buses on Central London Routes
    const busRoutes = [
      // Route 9 / 15: Piccadilly -> Strand -> Fleet Street -> St Paul's -> Tower
      [
        { x: 260, y: 360 }, { x: 380, y: 350 }, { x: 440, y: 340 },
        { x: 540, y: 320 }, { x: 630, y: 310 }, { x: 740, y: 330 },
        { x: 790, y: 410 }
      ],
      // Route 11: Westminster -> Whitehall -> Charing Cross -> Strand
      [
        { x: 380, y: 520 }, { x: 390, y: 440 }, { x: 410, y: 380 },
        { x: 480, y: 340 }, { x: 570, y: 320 }
      ],
      // Route 343 / Cross-Bridge: Borough -> London Bridge -> City
      [
        { x: 680, y: 520 }, { x: 690, y: 450 }, { x: 690, y: 420 },
        { x: 700, y: 340 }
      ]
    ];

    for (let i = 0; i < 9; i++) {
      const routeIdx = i % busRoutes.length;
      this.buses.push({
        route: busRoutes[routeIdx],
        progress: (i * 0.23) % 1,
        speed: 0.0006 + Math.random() * 0.0003,
        forward: true,
        routeNum: ['15', '9', '11', '24', '139', '73'][i % 6],
      });
    }

    // 2. Iconic London Black Cabs (Hackney Carriages)
    const cabWaypoints = [
      { x: 340, y: 300 }, { x: 370, y: 340 }, { x: 420, y: 380 },
      { x: 480, y: 340 }, { x: 560, y: 320 }, { x: 630, y: 360 },
      { x: 670, y: 460 }, { x: 600, y: 470 }, { x: 420, y: 470 },
      { x: 380, y: 420 }
    ];

    for (let i = 0; i < 14; i++) {
      this.cabs.push({
        waypointIdx: i % (cabWaypoints.length - 1),
        progress: (i * 0.17) % 1,
        speed: 0.0012 + Math.random() * 0.0008,
        waypoints: cabWaypoints,
      });
    }

    // 3. Thames Clippers (Uber Boat Catamarans)
    // River waypoints from Westminster to Tower Pier
    const riverTrack = [
      { x: 330, y: 620 },
      { x: 370, y: 540 }, // Westminster Pier
      { x: 420, y: 470 }, // London Eye Pier
      { x: 530, y: 400 }, // Blackfriars Pier
      { x: 630, y: 420 }, // Bankside Pier (Tate Modern)
      { x: 720, y: 460 }, // London Bridge City Pier
      { x: 810, y: 460 }, // Tower Millennium Pier
      { x: 920, y: 480 }, // Canary Wharf direction
    ];

    for (let i = 0; i < 4; i++) {
      this.boats.push({
        track: riverTrack,
        progress: (i * 0.28) % 1,
        speed: 0.0005,
        forward: i % 2 === 0,
        name: ['Mercury Clipper', 'Venus Clipper', 'Galaxy Clipper', 'Aurora Clipper'][i],
      });
    }

    // 4. Planes (Heathrow & City Airport flight path)
    this.planes.push({
      x: -100,
      y: 350,
      alt: 140,
      dx: 0.8,
      dy: 0.25,
      type: 'A350',
    });
    this.planes.push({
      x: 300,
      y: -100,
      alt: 120,
      dx: 0.5,
      dy: 0.7,
      type: 'E190',
    });
  }

  update() {
    // Update Buses
    for (const bus of this.buses) {
      if (bus.forward) {
        bus.progress += bus.speed;
        if (bus.progress >= 1) {
          bus.progress = 1;
          bus.forward = false;
        }
      } else {
        bus.progress -= bus.speed;
        if (bus.progress <= 0) {
          bus.progress = 0;
          bus.forward = true;
        }
      }
    }

    // Update Cabs
    for (const cab of this.cabs) {
      cab.progress += cab.speed;
      if (cab.progress >= 1) {
        cab.progress = 0;
        cab.waypointIdx = (cab.waypointIdx + 1) % (cab.waypoints.length - 1);
      }
    }

    // Update Thames Clippers
    for (const boat of this.boats) {
      if (boat.forward) {
        boat.progress += boat.speed;
        if (boat.progress >= 1) {
          boat.progress = 1;
          boat.forward = false;
        }
      } else {
        boat.progress -= boat.speed;
        if (boat.progress <= 0) {
          boat.progress = 0;
          boat.forward = true;
        }
      }
    }

    // Update Planes
    for (const plane of this.planes) {
      plane.x += plane.dx;
      plane.y += plane.dy;
      if (plane.x > 1200 || plane.y > 1000) {
        plane.x = -150;
        plane.y = 200 + Math.random() * 300;
      }
    }
  }

  draw(map, isDark) {
    this.update();

    if (map.layers.river) {
      this.drawBoats(map, isDark);
    }

    if (map.layers.transit) {
      this.drawBuses(map, isDark);
    }

    if (map.layers.cabs) {
      this.drawCabs(map, isDark);
    }

    if (map.layers.planes) {
      this.drawPlanes(map, isDark);
    }
  }

  // Draw Red Double-Decker Buses
  drawBuses(map, isDark) {
    const ctx = map.ctx;

    for (const bus of this.buses) {
      const coord = this.interpolatePath(bus.route, bus.progress);
      if (!coord) continue;

      const pos = map.toScreen(coord.x, coord.y, 4);
      const zoom = map.camera.zoom;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 4 * zoom, 9 * zoom, 4 * zoom, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      // Bus Lower Deck (London Bus Red #E32017)
      ctx.fillStyle = '#e32017';
      ctx.fillRect(-6 * zoom, -8 * zoom, 12 * zoom, 8 * zoom);

      // White Stripe between decks
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6 * zoom, -5 * zoom, 12 * zoom, 1.5 * zoom);

      // Bus Upper Deck
      ctx.fillStyle = '#cc1a12';
      ctx.fillRect(-6 * zoom, -14 * zoom, 12 * zoom, 6 * zoom);

      // Destination Blind
      ctx.fillStyle = '#ffd300';
      ctx.fillRect(-4 * zoom, -13 * zoom, 8 * zoom, 2 * zoom);

      // Headlight glow
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.arc(6 * zoom, -4 * zoom, 1.5 * zoom, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // Draw London Black Cabs
  drawCabs(map, isDark) {
    const ctx = map.ctx;

    for (const cab of this.cabs) {
      const p1 = cab.waypoints[cab.waypointIdx];
      const p2 = cab.waypoints[cab.waypointIdx + 1];
      const wx = p1.x + (p2.x - p1.x) * cab.progress;
      const wy = p1.y + (p2.y - p1.y) * cab.progress;

      const pos = map.toScreen(wx, wy, 2);
      const zoom = map.camera.zoom;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      // Cab Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 2 * zoom, 6 * zoom, 3 * zoom, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      // Black Body
      ctx.fillStyle = '#111111';
      ctx.fillRect(-4 * zoom, -5 * zoom, 8 * zoom, 5 * zoom);

      // Amber TAXI roof sign
      ctx.fillStyle = '#ff9900';
      ctx.fillRect(-2 * zoom, -7 * zoom, 4 * zoom, 1.8 * zoom);

      ctx.restore();
    }
  }

  // Draw Thames Clippers (Boats)
  drawBoats(map, isDark) {
    const ctx = map.ctx;

    for (const boat of this.boats) {
      const coord = this.interpolatePath(boat.track, boat.progress);
      if (!coord) continue;

      const pos = map.toScreen(coord.x, coord.y, 0);
      const zoom = map.camera.zoom;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      // Water Wake
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5 * zoom;
      ctx.beginPath();
      ctx.moveTo(-12 * zoom, 2 * zoom);
      ctx.lineTo(0, 0);
      ctx.lineTo(-12 * zoom, -2 * zoom);
      ctx.stroke();

      // Catamaran Hull (Silver / White & Uber Navy)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 * zoom, 4 * zoom, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      // Cabin Glass
      ctx.fillStyle = '#0019a8';
      ctx.beginPath();
      ctx.ellipse(2 * zoom, -1 * zoom, 5 * zoom, 2 * zoom, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // Draw Planes Overhead with Ground Shadows
  drawPlanes(map, isDark) {
    const ctx = map.ctx;

    for (const plane of this.planes) {
      const groundPos = map.toScreen(plane.x, plane.y, 0);
      const airPos = map.toScreen(plane.x, plane.y, plane.alt);
      const zoom = map.camera.zoom;

      // Soft Ground Shadow
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
      ctx.beginPath();
      ctx.ellipse(groundPos.x, groundPos.y, 14 * zoom, 5 * zoom, Math.PI / 8, 0, Math.PI * 2);
      ctx.fill();

      // Airplane Body in Sky
      ctx.translate(airPos.x, airPos.y);
      ctx.fillStyle = '#ffffff';

      // Fuselage
      ctx.beginPath();
      ctx.ellipse(0, 0, 16 * zoom, 4 * zoom, Math.PI / 8, 0, Math.PI * 2);
      ctx.fill();

      // Wings
      ctx.beginPath();
      ctx.moveTo(-2 * zoom, -12 * zoom);
      ctx.lineTo(4 * zoom, 0);
      ctx.lineTo(-2 * zoom, 12 * zoom);
      ctx.lineWidth = 3 * zoom;
      ctx.strokeStyle = '#e0e0e0';
      ctx.stroke();

      // British Red & Blue Wingtip Strobes
      ctx.fillStyle = '#e32017';
      ctx.fillRect(-3 * zoom, -13 * zoom, 2 * zoom, 2 * zoom);
      ctx.fillStyle = '#0019a8';
      ctx.fillRect(-3 * zoom, 11 * zoom, 2 * zoom, 2 * zoom);

      ctx.restore();
    }
  }

  interpolatePath(points, progress) {
    if (!points || points.length === 0) return null;
    const totalSegments = points.length - 1;
    const scaledProg = progress * totalSegments;
    const idx = Math.min(Math.floor(scaledProg), totalSegments - 1);
    const subProg = scaledProg - idx;

    const p1 = points[idx];
    const p2 = points[idx + 1];

    return {
      x: p1.x + (p2.x - p1.x) * subProg,
      y: p1.y + (p2.y - p1.y) * subProg,
    };
  }
}

window.EntityManager = EntityManager;

