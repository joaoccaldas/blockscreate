/**
 * Animated landing backdrop: The Teaser Portal.
 *
 * A lightweight canvas loop that cycles through different visual "eras" of the game
 * (Primitive, Flora, Industry, Cyber) with dynamic glitch transitions, acting as a
 * window into the possibilities of the reality stack.
 */
export class LandingScene {
  constructor(canvas, { reduceMotion = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reduceMotion = reduceMotion;
    this.t = 0;
    this.running = false;
    
    // Era Theme Definitions
    this.eras = [
      // Primitive
      { skyDay: '#8fd0ff', skyNight: '#0b1430', skyTopD: '#cdeeff', skyTopN: '#1c2a55', sun: '#ffe9a0', moon: '#dfe7ff', h1: '#2c5f6b', h2: '#244f4a', gTop: '#5a9e3f', gBot: '#7a5230', playerMode: 'default' },
      // Flora
      { skyDay: '#a8ffb2', skyNight: '#0c2415', skyTopD: '#e0ffec', skyTopN: '#113a24', sun: '#ffccaa', moon: '#aaffcc', h1: '#1b4a24', h2: '#123317', gTop: '#428f3e', gBot: '#2b5e28', playerMode: 'default' },
      // Industrial
      { skyDay: '#d9a37c', skyNight: '#301815', skyTopD: '#b58564', skyTopN: '#21100e', sun: '#ff5500', moon: '#aa4433', h1: '#4a3c30', h2: '#362a20', gTop: '#5a4a44', gBot: '#473934', playerMode: 'default' },
      // Matrix/Cyber
      { skyDay: '#002200', skyNight: '#001100', skyTopD: '#001100', skyTopN: '#000000', sun: '#00ff00', moon: '#00ffcc', h1: '#004400', h2: '#002200', gTop: '#00ff00', gBot: '#003300', playerMode: 'wireframe' }
    ];
    this.currentEraIndex = 0;
    this.nextEraIndex = 1;
    this.transitionTime = 0; // 0 to 1
    this.glitching = false;

    this._frame = this._frame.bind(this);
    this._onResize = () => this.resize();
  }

  start() {
    if (this.running) return;
    this.running = true;
    window.addEventListener('resize', this._onResize);
    this.resize();
    this.last = performance.now();
    if (this.reduceMotion) { this._draw(0); return; } // one static frame
    requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
    window.removeEventListener('resize', this._onResize);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round((r.width || window.innerWidth)));
    this.h = Math.max(1, Math.round((r.height || window.innerHeight)));
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _frame(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    
    // Every 8 seconds, transition
    if (this.t % 8 > 7 && !this.glitching) {
      this.glitching = true;
      this.transitionTime = 0;
    }
    
    if (this.glitching) {
      this.transitionTime += dt * 1.5; // ~0.66 seconds to transition
      if (this.transitionTime >= 1) {
        this.glitching = false;
        this.currentEraIndex = this.nextEraIndex;
        this.nextEraIndex = (this.nextEraIndex + 1) % this.eras.length;
      }
    }

    this._draw(this.t);
    requestAnimationFrame(this._frame);
  }

  _draw(t) {
    const { ctx, w, h } = this;
    
    let cur = this.eras[this.currentEraIndex];
    let nxt = this.eras[this.nextEraIndex];
    
    // If glitching, rapidly oscillate between current and next based on random chance
    let active = cur;
    if (this.glitching) {
      active = Math.random() < this.transitionTime ? nxt : cur;
      // Add harsh camera shake during glitch
      const shakeX = (Math.random() - 0.5) * 10 * this.transitionTime;
      const shakeY = (Math.random() - 0.5) * 10 * this.transitionTime;
      ctx.translate(shakeX, shakeY);
    }

    // Day/night cycle
    const day = (Math.sin(t * 0.15) + 1) / 2; // 0..1
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, mix(active.skyNight, active.skyDay, day));
    sky.addColorStop(1, mix(active.skyTopN, active.skyTopD, day));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sun / moon arc.
    const ang = (t * 0.15) % (Math.PI * 2);
    const cx = w * 0.5 + Math.cos(ang - Math.PI / 2) * w * 0.42;
    const cy = h * 0.62 - Math.sin(ang) * h * 0.4;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = day > 0.5 ? active.sun : active.moon;
    ctx.beginPath();
    ctx.arc(cx, cy, day > 0.5 ? 26 : 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Stars at night.
    if (day < 0.4 && active.playerMode !== 'wireframe') {
      ctx.fillStyle = `rgba(255,255,255,${(0.4 - day) * 1.6})`;
      for (let i = 0; i < 40; i++) {
        const sx = (i * 97.13 % w);
        const sy = (i * 53.7 % (h * 0.5));
        ctx.fillRect(sx, sy, 2, 2);
      }
    } else if (active.playerMode === 'wireframe') {
      // Matrix rain / binary stars
      ctx.fillStyle = `rgba(0,255,0,${Math.random() * 0.5 + 0.2})`;
      for (let i = 0; i < 60; i++) {
        const sx = (i * 103.13 % w);
        const sy = ((i * 53.7 + t * 50) % (h * 0.8));
        ctx.fillRect(sx, sy, 2, 8);
      }
    }

    // Parallax hill bands.
    this._hills(h * 0.62, active.h1, t * 6, 120, 0.55 + day * 0.2, active.playerMode === 'wireframe');
    this._hills(h * 0.72, active.h2, t * 11, 90, 0.7 + day * 0.2, active.playerMode === 'wireframe');

    // Blocky ground
    const groundY = Math.round(h * 0.8);
    const T = 22;
    for (let x = -((t * 24) % T); x < w; x += T) {
      if (active.playerMode === 'wireframe') {
        ctx.strokeStyle = active.gTop;
        ctx.lineWidth = 1;
        ctx.strokeRect(x, groundY, T + 1, T * 0.4);
        ctx.strokeRect(x, groundY + T * 0.4, T + 1, h - groundY);
      } else {
        ctx.fillStyle = shade(active.gTop, 0.6 + day * 0.4);
        ctx.fillRect(x, groundY, T + 1, T * 0.4);
        ctx.fillStyle = shade(active.gBot, 0.6 + day * 0.4);
        ctx.fillRect(x, groundY + T * 0.4, T + 1, h - groundY);
      }
    }

    // A little walking figure on the ground.
    const px = w * 0.5 + Math.sin(t * 0.6) * w * 0.22;
    const py = groundY;
    const bob = Math.abs(Math.sin(t * 6)) * 3;
    
    if (active.playerMode === 'wireframe') {
      ctx.strokeStyle = '#0ff';
      ctx.strokeRect(px - 5, py - 22 + bob, 10, 12); // body
      ctx.strokeRect(px - 5, py - 30 + bob, 10, 9);  // head
    } else {
      ctx.fillStyle = '#2f4f7a';
      ctx.fillRect(px - 5, py - 22 + bob, 10, 12);
      ctx.fillStyle = '#e9c39b';
      ctx.fillRect(px - 5, py - 30 + bob, 10, 9);
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(px + (Math.sin(t * 0.6) >= 0 ? 1 : -4), py - 27 + bob, 3, 2);
    }

    // Soft vignette for text legibility (matches the scrim).
    const v = ctx.createLinearGradient(0, 0, w, 0);
    v.addColorStop(0, 'rgba(6,9,20,0.85)');
    v.addColorStop(0.55, 'rgba(6,9,20,0.25)');
    v.addColorStop(1, 'rgba(6,9,20,0)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    
    if (this.glitching) {
      // Reset transform
      ctx.setTransform(Math.min(window.devicePixelRatio || 1, 2), 0, 0, Math.min(window.devicePixelRatio || 1, 2), 0, 0);
      
      // Draw screen tear
      if (Math.random() < 0.3) {
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(0, Math.random() * h, w, 2 + Math.random() * 5);
      }
    }
  }

  _hills(baseY, color, offset, amp, lit, isWireframe) {
    const { ctx, w } = this;
    ctx.beginPath();
    ctx.moveTo(0, this.h);
    for (let x = 0; x <= w; x += 12) {
      const y = baseY + Math.sin((x + offset) * 0.01) * amp * 0.25;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, this.h);
    ctx.closePath();
    
    if (isWireframe) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = shade(color, lit);
      ctx.fill();
    }
  }
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function shade(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}
function mix(a, b, t) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return `rgb(${Math.round(x[0] + (y[0] - x[0]) * t)},${Math.round(x[1] + (y[1] - x[1]) * t)},${Math.round(x[2] + (y[2] - x[2]) * t)})`;
}
