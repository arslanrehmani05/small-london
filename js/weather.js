// Small London - Weather & Dynamic Atmosphere Engine
class WeatherEngine {
  constructor() {
    this.currentMode = 'drizzle'; // drizzle | fog | golden | clear
    this.rainDrops = [];
    this.fogBanks = [];
    this.initParticles();
  }

  initParticles() {
    // 120 Rain particles
    for (let i = 0; i < 140; i++) {
      this.rainDrops.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        length: 8 + Math.random() * 8,
        speed: 14 + Math.random() * 8,
        opacity: 0.2 + Math.random() * 0.3,
      });
    }

    // 8 Fog clouds rolling across
    for (let i = 0; i < 8; i++) {
      this.fogBanks.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius: 120 + Math.random() * 180,
        speed: 0.15 + Math.random() * 0.2,
        opacity: 0.08 + Math.random() * 0.1,
      });
    }
  }

  setMode(mode) {
    this.currentMode = mode;
  }

  cycleMode() {
    const modes = ['drizzle', 'fog', 'golden', 'clear'];
    const idx = (modes.indexOf(this.currentMode) + 1) % modes.length;
    this.currentMode = modes[idx];
    return this.currentMode;
  }

  draw(ctx, width, height) {
    if (this.currentMode === 'drizzle') {
      this.drawRain(ctx, width, height);
    } else if (this.currentMode === 'fog') {
      this.drawFog(ctx, width, height);
    } else if (this.currentMode === 'golden') {
      this.drawGoldenHour(ctx, width, height);
    }
  }

  drawRain(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 210, 230, 0.45)';
    ctx.lineWidth = 1.2;

    for (const drop of this.rainDrops) {
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 3, drop.y + drop.length);
      ctx.stroke();

      drop.y += drop.speed;
      drop.x -= 2;

      if (drop.y > height) {
        drop.y = -drop.length;
        drop.x = Math.random() * (width + 100);
      }
    }
    ctx.restore();
  }

  drawFog(ctx, width, height) {
    ctx.save();
    for (const fog of this.fogBanks) {
      const grad = ctx.createRadialGradient(fog.x, fog.y, 10, fog.x, fog.y, fog.radius);
      grad.addColorStop(0, `rgba(235, 240, 245, ${fog.opacity})`);
      grad.addColorStop(1, 'rgba(235, 240, 245, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fog.x, fog.y, fog.radius, 0, Math.PI * 2);
      ctx.fill();

      fog.x += fog.speed;
      if (fog.x - fog.radius > width) {
        fog.x = -fog.radius;
        fog.y = Math.random() * height;
      }
    }
    ctx.restore();
  }

  drawGoldenHour(ctx, width, height) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 175, 45, 0.08)';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

window.WeatherEngine = WeatherEngine;

