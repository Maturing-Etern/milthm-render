const PI = Math.PI;

const EASE_TABLE = [
  null,
  x => x,
  x => Math.sin(x * PI / 2),
  x => 1 - Math.cos(x * PI / 2),
  x => 1 - (1 - x) * (1 - x),
  x => x * x,
  x => 1 - Math.cos(x * PI / 2),
  x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2,
  x => 1 - Math.pow(1 - x, 3),
  x => x * x * x,
  x => 1 - Math.pow(1 - x, 4),
  x => Math.pow(x, 4),
  x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  x => x < 0.5 ? 8 * Math.pow(x, 4) : 1 - Math.pow(-2 * x + 2, 4) / 2,
  x => 1 - Math.pow(1 - x, 5),
  x => Math.pow(x, 5),
  x => x === 0 ? 0 : Math.pow(2, 10 * x - 10),
  x => x === 1 ? 1 : 1 - Math.pow(2, -10 * x),
  x => Math.sqrt(Math.max(0, 1 - (x - 1) * (x - 1))),
  x => 1 - Math.sqrt(Math.max(0, 1 - x * x)),
  x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
  x => 2.70158 * x * x * x - 1.70158 * x * x,
  x => x < 0.5
    ? (1 - Math.sqrt(Math.max(0, 1 - Math.pow(2 * x, 2)))) / 2
    : (Math.sqrt(Math.max(0, 1 - Math.pow(-2 * x + 2, 2))) + 1) / 2,
  x => x < 0.5
    ? (Math.pow(2 * x, 2) * ((2.5949095 + 1) * 2 * x - 2.5949095)) / 2
    : (Math.pow(2 * x - 2, 2) * ((2.5949095 + 1) * (x * 2 - 2) + 2.5949095) + 2) / 2,
  x => x === 0 ? 0 : x === 1 ? 1
    : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * 2 * PI / 3) + 1,
  x => x === 0 || x === 1 ? 0
    : -Math.pow(2, 10 * x - 10) * Math.sin((x * 10 - 10.75) * 2 * PI / 3),
  null,
  null,
  null,
  null
];

function bounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) { x -= 1.5 / d1; return n1 * x * x + 0.75; }
  if (x < 2.5 / d1) { x -= 2.25 / d1; return n1 * x * x + 0.9375; }
  x -= 2.625 / d1;
  return n1 * x * x + 0.984375;
}
EASE_TABLE[26] = bounce;
EASE_TABLE[27] = x => 1 - bounce(1 - x);
EASE_TABLE[28] = x => x < 0.5 ? (1 - bounce(1 - 2 * x)) / 2 : (1 + bounce(2 * x - 1)) / 2;

export function remEase(idx, x) {
  const fn = EASE_TABLE[idx | 0];
  return fn ? fn(x) : x;
}

function beatValue(b) {
  return (b[0] - 1) + (b[2] !== 0 ? b[1] / b[2] : 0);
}

export function evalProp(list, t) {
  if (!list.length) return NaN;
  let lo = 0, hi = list.length - 1, active = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const e = list[mid];
    if (t >= e.startMs && t <= e.endMs) { active = e; break; }
    if (t < e.startMs) {
      if (mid === 0) break;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  if (active) {
    if (Math.abs(active.sv - active.tv) < 0.001) return active.sv;
    const dur = active.endMs - active.startMs;
    if (dur <= 0) return active.tv;
    let p = (t - active.startMs) / dur;
    p = Math.max(0, Math.min(1, p));
    p = remEase(active.easing, p);
    return active.sv + (active.tv - active.sv) * p;
  }
  if (t < list[0].startMs) return list[0].sv;
  let bestEnd = -Infinity, bestVal = NaN;
  for (const e of list) {
    if (e.endMs <= t && e.endMs > bestEnd) { bestEnd = e.endMs; bestVal = e.tv; }
  }
  if (bestEnd > -Infinity) return bestVal;
  return list[list.length - 1].tv;
}

function evalColor(list, t) {
  if (!list.length) return null;
  let active = null;
  for (const e of list) if (t >= e.startMs && t <= e.endMs) { active = e; break; }
  if (active) {
    const dur = active.endMs - active.startMs;
    if (dur <= 0) return [active.r1, active.g1, active.b1];
    let p = Math.max(0, Math.min(1, (t - active.startMs) / dur));
    p = remEase(active.easing, p);
    return [
      active.r0 + (active.r1 - active.r0) * p,
      active.g0 + (active.g1 - active.g0) * p,
      active.b0 + (active.b1 - active.b0) * p
    ];
  }
  if (t < list[0].startMs) return [list[0].r0, list[0].g0, list[0].b0];
  let bestEnd = -Infinity, best = null;
  for (const e of list) {
    if (e.endMs <= t && e.endMs > bestEnd) { bestEnd = e.endMs; best = e; }
  }
  return best ? [best.r1, best.g1, best.b1] : [list[list.length - 1].r1, list[list.length - 1].g1, list[list.length - 1].b1];
}

export class RemTrack {
  constructor(raw) {
    this.id = num(raw, 'id', 0) | 0;
    this.name = str(raw, 'name', '');
    this.bindNoteSize = bool(raw, 'bindNoteSize', true);
    this.baseSpeed = 800;
    this.x = 0;
    this.y = 0;
    this.rotationDeg = 0;
    this.scale = 1;
    this.trackAlpha = 255;
    this.lineAlpha = 255;
    this.noteAlpha = 1;
    this.color = [1, 1, 1];
    this.trackTextureKey = str(raw, 'image', 'm_t.png');
    this.lineTextureKey = str(raw, 'lineImage', 'line.png');
    this.props = new Map();
    this.speedEvents = [];
    this.colorEvents = [];
    this.segments = [];
    this.segmentsBuilt = false;
    this.notes = [];
    this.screenPosition = { x: 0, y: 0 };
    this.screenScale = 1;
  }

  buildSegments() {
    this.segments.length = 0;
    if (!this.speedEvents.length) {
      this.segments.push({ startMs: 0, endMs: Infinity, baseDisp: 0, startSpeed: 1, endSpeed: 1 });
      return;
    }
    let prevEnd = 0, accumulated = 0, prevSpeed = 1;
    for (const evt of this.speedEvents) {
      if (prevEnd < evt.startMs) {
        this.segments.push({ startMs: prevEnd, endMs: evt.startMs, baseDisp: accumulated, startSpeed: prevSpeed, endSpeed: prevSpeed });
        accumulated += prevSpeed * this.baseSpeed * (evt.startMs - prevEnd) / 1000;
      }
      const dur = evt.endMs - evt.startMs;
      if (dur > 0) {
        this.segments.push({ startMs: evt.startMs, endMs: evt.endMs, baseDisp: accumulated, startSpeed: evt.sv, endSpeed: evt.tv });
        accumulated += (evt.sv + evt.tv) / 2 * this.baseSpeed * dur / 1000;
      } else {
        this.segments.push({ startMs: evt.startMs, endMs: evt.endMs, baseDisp: accumulated, startSpeed: evt.tv, endSpeed: evt.tv });
      }
      prevEnd = evt.endMs;
      prevSpeed = evt.tv;
    }
    this.segments.push({ startMs: prevEnd, endMs: Infinity, baseDisp: accumulated, startSpeed: prevSpeed, endSpeed: prevSpeed });
  }

  getFloorPosition(t) {
    if (!this.segmentsBuilt) { this.buildSegments(); this.segmentsBuilt = true; }
    let lo = 0, hi = this.segments.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const seg = this.segments[mid];
      if (t >= seg.startMs && t < seg.endMs) {
        const dur = seg.endMs - seg.startMs;
        if (dur <= 0) return seg.baseDisp;
        const p = (t - seg.startMs) / dur;
        const cur = seg.startSpeed + (seg.endSpeed - seg.startSpeed) * p;
        const avg = (seg.startSpeed + cur) / 2;
        return seg.baseDisp + avg * this.baseSpeed * (t - seg.startMs) / 1000;
      }
      if (t < seg.startMs) {
        if (mid === 0) break;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    const last = this.segments[this.segments.length - 1];
    const avg = (last.startSpeed + last.endSpeed) / 2;
    return last.baseDisp + avg * this.baseSpeed * (t - last.startMs) / 1000;
  }
}

function num(o, k, d) {
  const v = o && o[k];
  return typeof v === 'number' && Number.isFinite(v) ? v : d;
}
function bool(o, k, d) {
  const v = o && o[k];
  return typeof v === 'boolean' ? v : d;
}
function str(o, k, d) {
  const v = o && o[k];
  return typeof v === 'string' ? v : d;
}

export class RemChart {
  constructor(json) {
    const root = typeof json === 'string' ? JSON.parse(json) : json;
    if (!root || typeof root !== 'object') throw new Error('REM: root not object');
    this.bpm = num(root, 'bpm', 145);
    this.subBeats = 4;
    this.meta = {};
    if (root.meta && typeof root.meta === 'object') {
      for (const [k, v] of Object.entries(root.meta)) if (typeof v === 'string') this.meta[k] = v;
    }
    const st = root.chartStructure;
    if (!st || typeof st !== 'object') throw new Error('REM: no chartStructure');
    this.subBeats = num(st, 'subBeats', 4) | 0;
    this.bpmChanges = [];
    if (Array.isArray(st.bpmChanges)) {
      for (const c of st.bpmChanges) this.bpmChanges.push({ beat: num(c, 'beat', 0), bpm: num(c, 'bpm', this.bpm) });
    }
    this.tracks = [];
    if (!Array.isArray(st.tracks) || !st.tracks.length) throw new Error('REM: no tracks');
    this.storyboards = Array.isArray(st.storyboards) ? st.storyboards : [];
    this.screenWidth = 1920;
    this.screenHeight = 1080;
    this.currentTimeMs = 0;
    this.error = '';
    this.#parseTracks(st.tracks);
  }

  beatToMs(b) {
    const beat = beatValue(b);
    if (beat <= 0) return 0;
    const pts = [{ beat: 0, bpm: this.bpm }, ...this.bpmChanges]
      .slice()
      .sort((a, c) => a.beat - c.beat);
    let total = 0, prevBeat = 0, prevBpm = pts[0].bpm;
    for (const p of pts) {
      if (p.beat >= beat) return total + (beat - prevBeat) * (60000 / prevBpm);
      total += (p.beat - prevBeat) * (60000 / prevBpm);
      prevBeat = p.beat;
      prevBpm = p.bpm;
    }
    return total + (beat - prevBeat) * (60000 / prevBpm);
  }

  #parseTracks(rawTracks) {
    const parseColor = (v, out) => {
      if (Array.isArray(v) && v.length >= 3) {
        out[0] = v[0] / 255;
        out[1] = v[1] / 255;
        out[2] = v[2] / 255;
      }
    };
    for (const raw of rawTracks) {
      const tr = new RemTrack(raw);
      const events = raw.events || {};
      for (const [key, arr] of Object.entries(events)) {
        if (!Array.isArray(arr)) continue;
        if (key === 'color') {
          for (const e of arr) {
            const ev = {
              startMs: this.beatToMs(e.startTime),
              endMs: this.beatToMs(e.endTime),
              easing: num(e, 'easing', 0) | 0,
              r0: 1, g0: 1, b0: 1, r1: 1, g1: 1, b1: 1
            };
            parseColor(e.startValue, [ev.r0, ev.g0, ev.b0]);
            parseColor(e.endValue, [ev.r1, ev.g1, ev.b1]);
            const c0 = Array.isArray(e.startValue) ? e.startValue : [255, 255, 255];
            const c1 = Array.isArray(e.endValue) ? e.endValue : [255, 255, 255];
            ev.r0 = num(c0, 0, 255) / 255; ev.g0 = num(c0, 1, 255) / 255; ev.b0 = num(c0, 2, 255) / 255;
            ev.r1 = num(c1, 0, 255) / 255; ev.g1 = num(c1, 1, 255) / 255; ev.b1 = num(c1, 2, 255) / 255;
            tr.colorEvents.push(ev);
          }
          tr.colorEvents.sort((a, b) => a.startMs - b.startMs);
          continue;
        }
        const isSpeed = key === 'speedEvent';
        const list = isSpeed ? tr.speedEvents : (tr.props.get(key) || []);
        if (!isSpeed) tr.props.set(key, list);
        for (const e of arr) {
          list.push({
            startMs: this.beatToMs(e.startTime),
            endMs: this.beatToMs(e.endTime),
            sv: num(e, 'startValue', isSpeed ? 1 : 0),
            tv: num(e, 'endValue', isSpeed ? 1 : 0),
            easing: num(e, 'easing', 0) | 0,
            linked: bool(e, 'linked', false)
          });
        }
        list.sort((a, b) => a.startMs - b.startMs);
      }
      if (Array.isArray(raw.notes)) {
        for (const rawNote of raw.notes) {
          const t0 = Array.isArray(rawNote.startTime) ? rawNote.startTime : [1, 0, 1];
          const t1 = Array.isArray(rawNote.endTime) ? rawNote.endTime : t0;
          const startMs = this.beatToMs(t0);
          const endMs = this.beatToMs(t1);
          tr.notes.push({
            type: num(rawNote, 'type', 0) | 0,
            startMs, endMs,
            positionX: num(rawNote, 'positionX', 0),
            sizeFactor: 1.2 * num(rawNote, 'size', 1),
            speedMult: num(rawNote, 'speed', 1),
            isFake: bool(rawNote, 'isFake', false),
            isAlwaysPerfect: bool(rawNote, 'isAlwaysPerfect', false),
            isActive: true,
            hasHit: false,
            isHolding: false,
            holdProgress: 0,
            floorPosition: -1,
            holdLength: 0,
            cachedDisplacement: 0,
            head: { x: 0, y: 0 },
            tail: { x: 0, y: 0 },
            rotation: 0,
            scale: { x: 1, y: 1 },
            color: 1
          });
        }
      }
      this.tracks.push(tr);
    }
  }

  resize(w, h) {
    this.screenWidth = w;
    this.screenHeight = h;
  }

  uniformScale() {
    return Math.min(this.screenWidth / 1500, this.screenHeight / 900);
  }

  axisScale(isX) {
    return this.uniformScale();
  }

  trackScreenPos(tr) {
    const u = this.uniformScale();
    return {
      x: this.screenWidth / 2 + (tr.x - 750) * u,
      y: this.screenHeight / 2 + (tr.y - 450) * u
    };
  }

  noteScreenPos(n, tr) {
    const tp = this.trackScreenPos(tr);
    const rot = tr.rotationDeg * PI / 180;
    const lx = n.positionX * this.axisScale(true);
    const ly = -n.cachedDisplacement * this.axisScale(false);
    const s = tr.bindNoteSize ? tr.scale : 1;
    return {
      x: tp.x + Math.cos(rot) * lx * s - Math.sin(rot) * ly * s,
      y: tp.y + Math.sin(rot) * lx * s + Math.cos(rot) * ly * s
    };
  }

  resetNotes() {
    for (const tr of this.tracks) {
      for (const n of tr.notes) {
        n.isActive = true;
        n.hasHit = false;
        n.isHolding = false;
        n.floorPosition = -1;
        n.holdLength = 0;
        n.cachedDisplacement = 0;
        n.holdProgress = 0;
      }
    }
  }

  seek(tMs) {
    this.currentTimeMs = tMs;
    for (const tr of this.tracks) this.#settleTrack(tr, tMs);
  }

  #settleTrack(tr, t) {
    const get = (k, dflt) => {
      const list = tr.props.get(k);
      if (!list || !list.length) return dflt;
      const v = evalProp(list, t);
      return Number.isNaN(v) ? dflt : v;
    };
    tr.x = get('x', 0);
    tr.y = get('y', 0);
    tr.rotationDeg = get('rotation', 0);
    tr.scale = get('scale', 1);
    tr.noteAlpha = get('noteAlpha', 1);
    tr.trackAlpha = get('trackAlpha', 255);
    tr.lineAlpha = get('lineAlpha', 255);
    const col = evalColor(tr.colorEvents, t);
    if (col) tr.color = col;
    tr.screenPosition = this.trackScreenPos(tr);
    tr.screenScale = tr.scale * this.uniformScale();
    for (const n of tr.notes) {
      if (!n.isActive) continue;
      if (n.floorPosition < 0) {
        n.floorPosition = tr.getFloorPosition(n.startMs);
        if (n.type === 2) n.holdLength = tr.getFloorPosition(n.endMs) - n.floorPosition;
      }
      const cur = tr.getFloorPosition(t);
      if (n.type === 2 && n.hasHit) n.cachedDisplacement = 0;
      else n.cachedDisplacement = (n.floorPosition - cur) * n.speedMult;
      if (n.type === 2) {
        n.holdProgress = Math.max(0, Math.min(1, (t - n.startMs) / Math.max(n.endMs - n.startMs, 1)));
      }
      if (t >= n.startMs && !n.hasHit) {
        n.hasHit = true;
        if (n.type === 0 || n.type === 1 || n.type === 3) n.isActive = false;
        else if (n.type === 2) n.isHolding = true;
      }
      if (n.type === 2 && n.isHolding && t >= n.endMs) { n.isHolding = false; n.isActive = false; }
      if (t >= n.endMs && n.type !== 2) n.isActive = false;
      n.head = this.noteScreenPos(n, tr);
      if (n.type === 2 && n.holdLength > 0) {
        const saved = n.cachedDisplacement;
        n.cachedDisplacement = (n.floorPosition + n.holdLength - cur) * n.speedMult;
        n.tail = this.noteScreenPos(n, tr);
        n.cachedDisplacement = saved;
      } else {
        n.tail = { ...n.head };
      }
      n.rotation = -tr.rotationDeg;
      n.scale = { x: tr.scale * n.sizeFactor, y: tr.scale * n.sizeFactor };
      n.color = tr.noteAlpha * (tr.trackAlpha / 255);
    }
  }
}

export default RemChart;
