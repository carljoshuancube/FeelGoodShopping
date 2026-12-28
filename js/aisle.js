/* The walk-through aisle. A 2D canvas with real perspective: light on data and battery, no 3D library.
   World is in metres. x: left/right, y: up, z: forward down the aisle. */
class AisleView {
  constructor(canvas, opt) {
    Object.assign(this, { cv: canvas, g: canvas.getContext('2d'), opt, z: opt.auto ? .2 : 0, tz: .4, yaw: 0, tyaw: 0, cx: 0, hits: [], pics: {}, tags: {}, on: true, t0: 0 });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(canvas);
    this.size(); this.dirty = true;
    this.loop = t => { if (!this.on) return; this.tick(t); this.raf = requestAnimationFrame(this.loop); };
    this.raf = requestAnimationFrame(this.loop);
  }
  stop() { this.on = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); }
  size() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75);
    if (!r.width) return;
    this.w = r.width; this.h = r.height; this.d = d; this.cv.width = r.width * d; this.cv.height = r.height * d;
    this.f = Math.max(this.h * (this.w > this.h ? .92 : .74), this.w * .52); this.hor = this.h * (this.opt.auto ? .47 : .43); this.dirty = true;
  }
  /* items: product objects of one aisle */
  setAisle(aisle, items, next) {
    const same = this.aisle && this.aisle.n === aisle.n;
    this.aisle = aisle; this.next = next;
    this.side = [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2)];
    this.bays = Math.max(6, this.side[0].length, this.side[1].length);
    this.L = 1 + this.bays * 1.2 + 1.4;
    if (!same) { this.z = this.opt.auto ? .2 : -.2; this.tz = .4; this.yaw = this.tyaw = 0; }
    items.forEach(p => this.pic(p)); this.signs = null; this.dirty = true;
  }
  pic(p) {
    const key = p.id + (p.img || '') + p.c1 + p.c2 + p.label + p.shape;
    if (this.pics[p.id]?.key === key) return;
    const rec = this.pics[p.id] = { key, c: null }, im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 170; c.height = 221;
      if (p.cut) { rec.asp = im.width / im.height; c.width = Math.round(240 * Math.min(1, rec.asp)); c.height = Math.round(c.width / rec.asp); x.drawImage(im, 0, 0, c.width, c.height); rec.c = c; this.dirty = true; return; }
      if (p.img) { x.fillStyle = '#fff'; x.fillRect(0, 0, 170, 221); const k = Math.max(170 / im.width, 221 / im.height); x.drawImage(im, 85 - im.width * k / 2, 110 - im.height * k / 2, im.width * k, im.height * k); }
      else x.drawImage(im, 0, 0, 170, 221);
      rec.c = c; this.dirty = true;
    };
    im.src = p.img || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pack(p));
  }
  /* where a product sits: used to walk to it */
  spot(id) {
    for (const s of [0, 1]) { const i = this.side[s].findIndex(p => p.id === id); if (i >= 0) return { s, z: 1 + i * 1.2 + .6 }; }
  }
  goTo(id) { const p = this.spot(id); if (!p) return false; this.tz = p.z; this.tyaw = p.s ? Math.PI / 2 : -Math.PI / 2; this.focus = id; this.jump(); return true; }
  walk(m) {
    const a = Math.cos(this.tyaw), dir = Math.abs(a) > .3 ? Math.sign(a) : (this.tyaw > 0 ? -1 : 1);
    const to = this.tz + m * dir;
    if (to > this.L + .2 && this.opt.onEnd) { this.opt.onEnd(1); return; }
    if (to < -1 && this.aisle.n > 1 && this.opt.onEnd) { this.opt.onEnd(-1); return; }
    this.tz = Math.max(-.4, Math.min(this.L - .5 + (m * dir > 0 && this.tz > this.L - .7 ? 1 : 0), to)); this.focus = null; this.jump();
  }
  turn(d) { const q = Math.PI / 2; this.tyaw = Math.max(-q, Math.min(q, (Math.round(this.tyaw / q) + d) * q)); this.jump(); }
  look(a) { this.tyaw = Math.max(-1.75, Math.min(1.75, this.tyaw + a)); this.jump(); }
  /* facing a shelf, stay where shelves fill the view */
  jump() { if (Math.abs(this.tyaw) > 1.2 && this.f) { const half = Math.min(this.bays * .6, this.w / this.f * (1.5 + (this.w > this.h ? .95 : .55)) / 2 * .92); this.tz = Math.max(1 + half, Math.min(1 + this.bays * 1.2 - half, this.tz)); }
    if (this.calm) { this.z = this.tz; this.yaw = this.tyaw; } this.dirty = true; this.opt.onMove && this.opt.onMove(); }
  /* nearest products to the shopper, in the direction they face */
  near(n = 4) {
    if (!this.side) return [];
    const face = this.tyaw < -.6 ? [0] : this.tyaw > .6 ? [1] : [0, 1], at = this.tz + (face.length > 1 ? 1.5 : 0);
    return face.flatMap(s => this.side[s].map((p, i) => ({ p, d: Math.abs(1.6 + i * 1.2 - at) }))).sort((a, b) => a.d - b.d).slice(0, n).map(o => o.p);
  }
  tick(t) {
    const dt = Math.min(50, t - this.t0); this.t0 = t;
    if (!this.side || !this.w) return;
    if (this.opt.auto && !this.calm) { this.z += dt * .00062; this.tz = this.z; this.yaw = this.tyaw = Math.sin(t / 5200) * .13; if (this.z > this.L - 2.2) this.opt.onEnd(1); this.dirty = true; }
    else {
      const k = 1 - Math.pow(.0022, dt / 1000), a = this.tz - this.z, b = this.tyaw - this.yaw;
      if (Math.abs(a) > .002 || Math.abs(b) > .002) { this.z += a * k; this.yaw += b * k; this.dirty = true; }
      if (this.hasMark && !this.calm) this.dirty = true;
    }
    if (this.dirty) { this.dirty = false; this.draw(t); }
  }
  cam(x, y, z) { const dx = x - this.cx, dz = z - this.z; return [dx * this.co - dz * this.si, y - this.ey, dx * this.si + dz * this.co]; }
  px(c) { return [this.w / 2 + this.f * c[0] / c[2], this.hor - this.f * c[1] / c[2]]; }
  poly(pts, fill) {
    const N = .12, c = pts.map(p => this.cam(...p)), o = [];
    for (let i = 0; i < c.length; i++) {
      const a = c[i], b = c[(i + 1) % c.length];
      if (a[2] >= N) o.push(a);
      if ((a[2] >= N) !== (b[2] >= N)) { const k = (N - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, N]); }
    }
    if (o.length < 3) return;
    const g = this.g; g.beginPath(); o.forEach((p, i) => { const q = this.px(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = fill; g.fill();
  }
  /* put a flat picture on a plane given top-left, top-right and bottom-left points */
  plane(im, A, B, C) {
    const a = this.cam(...A), b = this.cam(...B), c = this.cam(...C); if (a[2] < .35 || b[2] < .35 || c[2] < .35) return;
    const p = this.px(a), q = this.px(b), r = this.px(c), g = this.g, d = this.d;
    if (q[0] - p[0] < 2) return;
    g.save(); g.setTransform(d * (q[0] - p[0]) / im.width, d * (q[1] - p[1]) / im.width, d * (r[0] - p[0]) / im.height, d * (r[1] - p[1]) / im.height, d * p[0], d * p[1]); g.drawImage(im, 0, 0); g.restore();
  }
  tag(p) {
    const txt = this.opt.price(p), key = txt + p.was + p.stock;
    if (this.tags[p.id]?.key === key) return this.tags[p.id].c;
    const c = document.createElement('canvas'); c.width = 190; c.height = 66; const g = c.getContext('2d');
    g.fillStyle = p.was ? '#FFCC00' : '#FFFFFF'; g.fillRect(0, 0, 190, 66); g.fillStyle = '#181A18'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = 46; do g.font = `800 ${s}px Outfit, Arial, sans-serif`; while (g.measureText(txt).width > 176 && --s > 18); g.fillText(txt, 95, 35);
    this.tags[p.id] = { key, c }; return c;
  }
  sign(a, w, h, big) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    g.fillStyle = '#0E3B2E'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFCC00'; g.fillRect(0, 0, h, h);
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#181A18'; g.font = `700 ${h * .62}px Outfit, Arial, sans-serif`; g.fillText(pad2(a.n), h / 2, h * .54);
    g.fillStyle = '#FAF9F5'; let s = h * .5; do g.font = `600 ${s}px Outfit, Arial, sans-serif`; while (g.measureText(a.name).width > w - h - 40 && --s > 10); g.fillText(a.name, h + (w - h) / 2, h * .54);
    return c;
  }
  draw(t) {
    const { g, w, h, d, L } = this;
    this.co = Math.cos(this.yaw); this.si = Math.sin(this.yaw); this.cx = -this.si * (w > h ? .95 : .55); this.ey = 1.36; this.hits = []; this.hasMark = false;
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#EFEADC'; g.fillRect(0, 0, w, h);
    const Z0 = -3, W = 1.5, B = 2.05, H = 2.18, T = 3.3;
    /* ceiling, floor */
    this.poly([[-3, T, Z0], [3, T, Z0], [3, T, L + 5], [-3, T, L + 5]], '#E4DFCF');
    for (let z = -1.6; z < L + 4; z += 2.2) this.poly([[-.75, T, z], [.75, T, z], [.75, T, z + 1.3], [-.75, T, z + 1.3]], '#FFFFFF');
    this.poly([[-B, 0, Z0], [B, 0, Z0], [B, 0, L + 5], [-B, 0, L + 5]], '#E7E1D1');
    for (let z = Z0, i = 0; z < L + 5; z += .75, i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) this.poly([[-1.5 + k * .75, 0, z], [-.75 + k * .75, 0, z], [-.75 + k * .75, 0, z + .75], [-1.5 + k * .75, 0, z + .75]], '#F6F2E7');
    for (let z = -1.6; z < L + 4; z += 2.2) this.poly([[-.4, 0, z], [.4, 0, z], [.4, 0, z + 1.5], [-.4, 0, z + 1.5]], 'rgba(255,255,255,.42)');
    /* end wall with a green archway into the next aisle */
    const E = L + .6;
    this.poly([[-3, 0, L + 5], [3, 0, L + 5], [3, T, L + 5], [-3, T, L + 5]], this.next.tint);
    for (const x of [-1.05, .45]) for (let y = .3; y < 2; y += .5) this.poly([[x, y, L + 4.8], [x + .6, y, L + 4.8], [x + .6, y + .38, L + 4.8], [x, y + .38, L + 4.8]], 'rgba(14,59,46,.2)');
    const G = '#0E3B2E';
    this.poly([[-3, 0, E], [-1.1, 0, E], [-1.1, T, E], [-3, T, E]], G); this.poly([[1.1, 0, E], [3, 0, E], [3, T, E], [1.1, T, E]], G);
    const arc = [[-1.1, T, E]]; for (let i = 0; i <= 12; i++) { const a = Math.PI - i * Math.PI / 12; arc.push([Math.cos(a) * 1.1, 1.6 + Math.sin(a) * .62, E]); } arc.push([1.1, T, E]); this.poly(arc, G);
    if (!this.signs) this.signs = [this.sign(this.aisle, 900, 170), this.sign(this.next, 760, 130)];
    this.plane(this.signs[1], [-1, 2.78, E - .02], [1, 2.78, E - .02], [-1, 2.44, E - .02]);
    /* shelves */
    const Y = [.2, .7, 1.2, 1.68], z1 = 1 + this.bays * 1.2;
    for (const s of [0, 1]) {
      const m = s ? 1 : -1, X = v => v * m;
      this.poly([[X(B), 0, .9], [X(B), 0, z1 + .1], [X(B), T, z1 + .1], [X(B), T, .9]], '#D9D2BF');
      this.poly([[X(B - .02), 0, .95], [X(B - .02), 0, z1 + .05], [X(B - .02), H, z1 + .05], [X(B - .02), H, .95]], '#CDB48D');
      this.poly([[X(W - .06), 0, z1 + .06], [X(B), 0, z1 + .06], [X(B), H + .3, z1 + .06], [X(W - .06), H + .3, z1 + .06]], '#8F6A40');
      for (const y of Y) {
        this.poly([[X(W - .05), y, 1], [X(B), y, 1], [X(B), y, z1], [X(W - .05), y, z1]], y < 1.36 ? '#C9A06C' : '#8F6A40');
        this.poly([[X(B - .03), y + .42, 1], [X(B - .03), y + .42, z1], [X(B - .03), y + .34, z1], [X(B - .03), y + .34, 1]], 'rgba(255,250,230,.5)');
      }
      this.poly([[X(W - .05), 0, 1], [X(W - .05), 0, z1], [X(W - .05), .17, z1], [X(W - .05), .17, 1]], '#123F32');
      const list = this.side[s], n = list.length; if (!n) continue;
      const order = [...Array(this.bays).keys()].sort((a, b) => Math.abs(1.6 + b * 1.2 - this.z) - Math.abs(1.6 + a * 1.2 - this.z));
      const marks = [];
      for (const bay of order) {
        const zb = 1 + bay * 1.2; if (Math.max(this.cam(X(W), 1, zb)[2], this.cam(X(W), 1, zb + 1.2)[2]) < .3) continue;
        Y.forEach((y, r) => {
          const p = list[(bay + [2, 0, 0, 1][r]) % n], rec = this.pics[p.id], asp = rec?.asp || .77, ww = Math.min(.38, (SHAPES[p.shape] || .27) * asp), wh = ww / asp, tall = Math.max(1, Math.min(3, Math.floor(.465 / wh))), cnt = Math.max(2, Math.min(6, Math.floor(1.17 / (ww + .012)))), gap = 1.14 / cnt;
          const onList = this.opt.marked(p), focus = this.focus === p.id;
          const zs = [...Array(cnt).keys()].map(i => zb + .03 + gap * (i + .5)).sort((a, b) => Math.abs(b - this.z) - Math.abs(a - this.z));
          let mid = null;
          for (const z of zs) {
            const c = this.cam(X(W + .07), y, z); if (c[2] < .42) continue;
            const q = this.px(c), k = this.f / c[2], pw = ww * k, ph = wh * k; if (q[0] < -pw || q[0] > w + pw || pw < 1.5) continue;
            if (rec && rec.c) for (let u = 0; u < tall; u++) g.drawImage(rec.c, q[0] - pw / 2, q[1] - ph * (u + 1) + u * ph * .03, pw, ph);
            else { g.fillStyle = p.c1; g.fillRect(q[0] - pw / 2, q[1] - ph, pw, ph); }
            this.hits.push([q[0] - pw / 2, q[1] - ph * tall, pw, ph * tall, p]);
            if (!mid || Math.abs(z - zb - .6) < Math.abs(mid[4] - zb - .6)) mid = [q[0], q[1] - ph * tall, k, c[2], z];
          }
          this.poly([[X(W - .06), y + .012, zb], [X(W - .06), y + .012, zb + 1.2], [X(W - .06), y - .075, zb + 1.2], [X(W - .06), y - .075, zb]], '#B98B56');
          const cz = this.cam(X(W - .07), y, zb + .6)[2];
          if (cz > .4 && cz < 6.5) { const a = zb + .43, b = zb + .77, x = X(W - .07); this.plane(this.tag(p), [x, y + .02, s ? b : a], [x, y + .02, s ? a : b], [x, y - .1, s ? b : a]); }
          if (onList && r && mid) marks.push([mid, focus]);
        });
        this.poly([[X(W - .055), 0, zb - .02], [X(W - .055), 0, zb + .02], [X(W - .055), H, zb + .02], [X(W - .055), H, zb - .02]], '#A87A48');
      }
      this.poly([[X(W - .07), H, 1], [X(W - .07), H, z1], [X(W - .07), H + .28, z1], [X(W - .07), H + .28, 1]], '#0E3B2E');
      this.poly([[X(W - .075), H, 1], [X(W - .075), H, z1], [X(W - .075), H + .03, z1], [X(W - .075), H + .03, 1]], '#FFCC00');
      for (const [m, foc] of marks) {
        this.hasMark = true; const R = Math.max(5, Math.min(17, m[2] * .055)) * (foc ? 1.25 : 1), y = m[1] + R * .9 - (this.calm ? 0 : Math.sin(t / 260 + m[4]) * R * .22);
        g.beginPath(); g.arc(m[0], y, R, 2.5, .64); g.lineTo(m[0], y + R * 1.75); g.closePath(); g.fillStyle = '#FFCC00'; g.fill(); g.lineWidth = Math.max(1.2, R * .16); g.strokeStyle = '#181A18'; g.stroke();
        g.beginPath(); g.moveTo(m[0] - R * .42, y); g.lineTo(m[0] - R * .1, y + R * .34); g.lineTo(m[0] + R * .46, y - R * .36); g.lineWidth = Math.max(1.4, R * .24); g.stroke();
      }
    }
    /* hanging aisle signs */
    for (const z of [1 + this.bays * .6, 1.9]) {
      const c = this.cam(0, 2.7, z); if (c[2] < (w > h ? 1.2 : 2)) continue;
      for (const x of [-.7, .7]) this.poly([[x - .012, 2.86, z], [x + .012, 2.86, z], [x + .012, T, z], [x - .012, T, z]], '#7D7A70');
      this.plane(this.signs[0], [-1, 2.87, z], [1, 2.87, z], [-1, 2.49, z]);
    }
    const v = g.createLinearGradient(0, h * .7, 0, h); v.addColorStop(0, 'rgba(24,26,24,0)'); v.addColorStop(1, 'rgba(24,26,24,.3)'); g.fillStyle = v; g.fillRect(0, h * .7, w, h * .3);
  }
  hit(x, y) { for (let i = this.hits.length - 1; i >= 0; i--) { const r = this.hits[i], p = r[2] < 26 ? 6 : 0; if (x > r[0] - p && x < r[0] + r[2] + p && y > r[1] - p && y < r[1] + r[3] + p) return r[4]; } }
}
