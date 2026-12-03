import { RemChart } from './rem-engine.js';

function cover(ctx, img, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s, dh = img.height * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

export class RemPlayer {
  constructor(opts) {
    this.canvas = opts.canvas;
    this.ctx = this.canvas.getContext('2d');
    this.chart = opts.chart instanceof RemChart ? opts.chart : new RemChart(opts.chart);
    this.audioUrl = opts.audioUrl || null;
    this.illuUrl = opts.illuUrl || null;
    this.offset = opts.offset || 0;
    this.rate = opts.rate || 1;
    this.onComplete = opts.onComplete || null;
    this.audio = null;
    this.illu = null;
    this.running = false;
    this.paused = false;
    this.startPerf = 0;
    this.pausedAt = 0;
    this.durationMs = 0;
    this.totalNotes = 0;
    this._timeMs = 0;
  }

  async init() {
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.floor(r.width || 1280));
    this.canvas.height = Math.max(1, Math.floor(r.height || 720));
    this.chart.resize(this.canvas.width, this.canvas.height);

    let maxMs = 0, notes = 0;
    for (const tr of this.chart.tracks) {
      for (const n of tr.notes) {
        if (n.isFake) continue;
        notes++;
        if (n.endMs > maxMs) maxMs = n.endMs;
      }
    }
    this.durationMs = maxMs + 2500;
    this.totalNotes = notes;

    if (this.illuUrl) {
      this.illu = await new Promise((resolve) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = this.illuUrl;
      });
    }
    if (this.audioUrl) {
      this.audio = new Audio();
      this.audio.src = this.audioUrl;
      this.audio.preload = 'auto';
      this.audio.playbackRate = this.rate;
      try {
        await this.audio.play();
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch (e) {
      }
    }
  }

  start() {
    this.running = true;
    this.paused = false;
    this.startPerf = performance.now();
    if (this.audio) {
      this.audio.playbackRate = this.rate;
      this.audio.play().catch(() => {});
    }
  }

  get timeMs() {
    if (this.paused) return this.pausedAt;
    if (this.audio && this.audio.readyState > 0) {
      return this.audio.currentTime * 1000 - this.offset * 1000;
    }
    return (performance.now() - this.startPerf) * this.rate - this.offset * 1000;
  }

  pause() {
    if (!this.running || this.paused) return;
    this.pausedAt = this.timeMs;
    this.paused = true;
    if (this.audio) this.audio.pause();
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.startPerf = performance.now() - this.pausedAt / this.rate;
    if (this.audio) {
      this.audio.currentTime = Math.max(0, this.pausedAt / 1000);
      this.audio.play().catch(() => {});
    }
  }

  seek(ms) {
    this.pausedAt = ms;
    this.paused = false;
    this.startPerf = performance.now() - ms / this.rate;
    if (this.audio) {
      try { this.audio.currentTime = Math.max(0, ms / 1000); } catch (e) {}
    }
  }

  stop() {
    this.running = false;
    if (this.audio) {
      this.audio.pause();
      try { this.audio.currentTime = 0; } catch (e) {}
    }
  }

  destroy() {
    this.stop();
    this.audio = null;
    this.illu = null;
  }

  render() {
    if (!this.running) return;
    const t = Math.max(0, this.timeMs);
    this._timeMs = t;
    this.chart.resetNotes();
    this.chart.seek(t);
    this._draw();
    if (t >= this.durationMs) {
      this.stop();
      if (this.onComplete) {
        this.onComplete({
          score: 1000000,
          accuracy: 1,
          perfect: this.totalNotes,
          good: 0,
          miss: 0,
          total: this.totalNotes
        });
      }
    }
  }

  _draw() {
    const c = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    c.clearRect(0, 0, w, h);
    if (this.illu) {
      cover(c, this.illu, w, h);
      c.fillStyle = 'rgba(5,8,18,0.52)';
      c.fillRect(0, 0, w, h);
    } else {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#101a35');
      g.addColorStop(1, '#050710');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }

    const u = this.chart.uniformScale();
    const tracks = this.chart.tracks;
    for (const tr of tracks) {
      if (tr.lineAlpha <= 1 && tr.trackAlpha <= 1) continue;
      this._drawLine(c, tr, u);
    }
    for (const tr of tracks) {
      if (tr.noteAlpha <= 0.01) continue;
      for (const n of tr.notes) {
        if (!n.isActive || n.isFake) continue;
        this._drawNote(c, n, tr, u);
      }
    }
  }

  _rgb(tr, a) {
    const r = Math.round((tr.color[0] || 1) * 255);
    const g = Math.round((tr.color[1] || 1) * 255);
    const b = Math.round((tr.color[2] || 1) * 255);
    return `rgba(${r},${g},${b},${a})`;
  }

  _drawLine(c, tr, u) {
    const p = tr.screenPosition;
    const s = Math.max(0.05, tr.scale) * u;
    const lw = 300 * s, lh = 9 * s;
    const ta = Math.max(0, Math.min(1, tr.trackAlpha / 255));
    const la = Math.max(0, Math.min(1, tr.lineAlpha / 255));
    if (ta <= 0 && la <= 0) return;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(tr.rotationDeg * Math.PI / 180);
    if (ta > 0) {
      c.globalAlpha = ta * 0.35;
      c.fillStyle = this._rgb(tr, 1);
      c.fillRect(-lw / 2, -lh, lw, lh * 2);
    }
    if (la > 0) {
      c.globalAlpha = la;
      c.fillStyle = this._rgb(tr, 1);
      c.fillRect(-lw / 2, -lh / 2, lw, lh);
      c.globalAlpha = la * 0.9;
      c.fillStyle = '#ffffff';
      c.fillRect(-lw / 2, -lh / 2, lw, Math.max(1, lh * 0.35));
    }
    c.restore();
  }

  _drawNote(c, n, tr, u) {
    const a = Math.max(0, Math.min(1, n.color));
    if (a <= 0) return;
    const s = Math.max(0.05, n.scale.x) * u;
    const nw = 56 * s, nh = 20 * s;
    c.save();
    c.globalAlpha = a;
    if (n.type === 2) {
      const hx = n.head.x, hy = n.head.y;
      const tx = n.tail.x, ty = n.tail.y;
      const dx = tx - hx, dy = ty - hy;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > 1) {
        c.save();
        c.translate(hx, hy);
        c.rotate(Math.atan2(dy, dx));
        c.fillStyle = this._rgb(tr, 0.45);
        c.fillRect(0, -nh * 0.35, len, nh * 0.7);
        c.fillStyle = this._rgb(tr, 0.8);
        c.fillRect(0, -nh * 0.12, len, Math.max(1, nh * 0.24));
        c.restore();
      }
    }
    c.translate(n.head.x, n.head.y);
    c.rotate(-tr.rotationDeg * Math.PI / 180);
    const isDrag = n.type === 1;
    c.fillStyle = isDrag ? '#ffffff' : this._rgb(tr, 1);
    c.beginPath();
    const rr = Math.min(nh / 2, nw / 4);
    c.moveTo(-nw / 2 + rr, -nh / 2);
    c.lineTo(nw / 2 - rr, -nh / 2);
    c.quadraticCurveTo(nw / 2, -nh / 2, nw / 2, -nh / 2 + rr);
    c.lineTo(nw / 2, nh / 2 - rr);
    c.quadraticCurveTo(nw / 2, nh / 2, nw / 2 - rr, nh / 2);
    c.lineTo(-nw / 2 + rr, nh / 2);
    c.quadraticCurveTo(-nw / 2, nh / 2, -nw / 2, nh / 2 - rr);
    c.lineTo(-nw / 2, -nh / 2 + rr);
    c.quadraticCurveTo(-nw / 2, -nh / 2, -nw / 2 + rr, -nh / 2);
    c.closePath();
    c.fill();
    c.globalAlpha = a * 0.85;
    c.fillStyle = isDrag ? this._rgb(tr, 1) : '#ffffff';
    c.fillRect(-nw / 2 + rr, -Math.max(1, nh * 0.08), nw - rr * 2, Math.max(1, nh * 0.16));
    c.restore();
  }
}

export default RemPlayer;
