// Small London — Fullscreen Atmospheric Sky, Rain, Fog & Golden Hour Overlay
class WeatherFX {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.mood = 'daylight'; // daylight | golden | drizzle | fog | night | rain-night
    this.enabled = true;
    this.drops = [];
    this.mists = [];
    this.resize();
    this.initParticles();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  initParticles() {
    this.drops = Array.from({ length: 160 }, () => ({
      x: Math.random() * this.w,
      y: Math.random() * this.h,
      len: 10 + Math.random() * 14,
      vy: 14 + Math.random() * 9,
      vx: -2.2 - Math.random() * 1.2,
      alpha: 0.16 + Math.random() * 0.24,
    }));

    this.mists = Array.from({ length: 9 }, (_, i) => ({
      x: (i / 9) * this.w,
      y: Math.random() * this.h,
      r: 180 + Math.random() * 240,
      vx: 0.18 + Math.random() * 0.24,
      alpha: 0.08 + Math.random() * 0.08,
    }));
  }

  setMood(mood) {
    this.mood = mood;
  }

  setEnabled(val) {
    this.enabled = val;
    if (!val) this.ctx.clearRect(0, 0, this.w, this.h);
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    if (!this.enabled) return;

    // Subtle editorial vignette
    if (this.mood === 'golden') {
      const g = ctx.createLinearGradient(0, 0, this.w, this.h);
      g.addColorStop(0, 'rgba(255, 168, 62, 0.16)');
      g.addColorStop(0.55, 'rgba(255, 198, 120, 0.06)');
      g.addColorStop(1, 'rgba(72, 32, 80, 0.12)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.w, this.h);
    } else if (this.mood === 'night' || this.mood === 'rain-night') {
      const g = ctx.createRadialGradient(
        this.w * 0.5, this.h * 0.45, this.w * 0.15,
        this.w * 0.5, this.h * 0.5, this.w * 0.8
      );
      g.addColorStop(0, 'rgba(10, 22, 42, 0.08)');
      g.addColorStop(1, 'rgba(6, 13, 28, 0.42)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    if (this.mood === 'drizzle' || this.mood === 'rain-night') {
      ctx.save();
      ctx.lineWidth = 1.1;
      for (const d of this.drops) {
        ctx.strokeStyle = this.mood === 'rain-night'
          ? `rgba(175, 210, 245, ${d.alpha * 1.15})`
          : `rgba(145, 178, 205, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.vx * 0.9, d.y + d.len);
        ctx.stroke();

        d.x += d.vx;
        d.y += d.vy;
        if (d.y > this.h + 20) {
          d.y = -d.len;
          d.x = Math.random() * (this.w + 120);
        }
      }
      ctx.restore();
    }

    if (this.mood === 'fog') {
      ctx.save();
      ctx.fillStyle = 'rgba(232, 236, 240, 0.16)';
      ctx.fillRect(0, 0, this.w, this.h);
      for (const m of this.mists) {
        const rg = ctx.createRadialGradient(m.x, m.y, 12, m.x, m.y, m.r);
        rg.addColorStop(0, `rgba(242, 245, 248, ${m.alpha * 1.5})`);
        rg.addColorStop(1, 'rgba(242, 245, 248, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        m.x += m.vx;
        if (m.x - m.r > this.w) {
          m.x = -m.r;
          m.y = Math.random() * this.h;
        }
      }
      ctx.restore();
    }
  }
}

window.WeatherFX = WeatherFX;

