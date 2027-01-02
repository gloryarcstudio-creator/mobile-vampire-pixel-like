// pixelforge.js — a tiny procedural pixel-art kit.
// Shapes are filled per pixel with a lit normal (light from the top-left), quantized into a
// colour ramp with ordered dithering. Overlapping shapes get a dark rim, and a final pass adds
// a selective (colour-tinted) outline. Output is plain pixel data, so it can be exported to PNG
// sprite sheets for any engine.

const PF = (() => {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.47);
  const L = (() => { const v = [-0.55, -0.72, 0.6], l = Math.hypot(...v); return v.map(c => c / l); })();
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function create(w, h) { return { w, h, px: new Array(w * h).fill(null) }; }
  function get(p, x, y) { return (x < 0 || y < 0 || x >= p.w || y >= p.h) ? null : p.px[y * p.w + x]; }
  function set(p, x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
    p.px[y * p.w + x] = c;
  }

  // ---- colour helpers ----
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function toHex(r, g, b) { return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); }
  function mix(a, b, t) { const A = hex(a), B = hex(b); return toHex(...A.map((v, i) => Math.round(v + (B[i] - v) * t))); }

  function tone(ramp, t, x, y, dither) {
    const n = ramp.length;
    let v = t * (n - 1) + 0.5 + BAYER[(y & 3) * 4 + (x & 3)] * dither;
    v = Math.max(0, Math.min(n - 1, Math.floor(v)));
    return ramp[v];
  }

  // Generic filler: normalAt(x, y) returns [nx, ny, nz] inside the shape or null outside.
  function fill(p, x0, y0, x1, y1, normalAt, ramp, o = {}) {
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(p.w - 1, Math.ceil(x1)); y1 = Math.min(p.h - 1, Math.ceil(y1));
    const cells = [], inside = new Set();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (o.clip && !o.clip(x, y)) continue;
      const n = normalAt(x + 0.5, y + 0.5);
      if (!n) continue;
      cells.push([x, y, n]); inside.add(y * 4096 + x);
    }
    const contrast = o.contrast ?? 0.7, bias = o.bias ?? 0.42, dither = o.dither ?? 0.5;
    for (const [x, y, n] of cells) {
      let t;
      if (o.flat !== undefined) t = o.flat;
      else t = Math.max(0, Math.min(1, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) * contrast + bias));
      let c = tone(ramp, t, x, y, dither);
      if (o.rim !== false) {
        for (const [dx, dy] of N4) {
          const nx = x + dx, ny = y + dy;
          if (!inside.has(ny * 4096 + nx) && get(p, nx, ny)) { c = o.rimColor || ramp[0]; break; }
        }
      }
      set(p, x, y, c);
    }
  }

  function ellipse(p, cx, cy, rx, ry, ramp, o) {
    fill(p, cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny;
      return d > 1 ? null : [nx, ny, Math.sqrt(1 - d)];
    }, ramp, o);
  }

  // tapered tube between two points (limbs, bones, handles)
  function capsule(p, x0, y0, x1, y1, r0, r1, ramp, o) {
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1e-6, R = Math.max(r0, r1);
    fill(p, Math.min(x0, x1) - R - 1, Math.min(y0, y1) - R - 1, Math.max(x0, x1) + R + 1, Math.max(y0, y1) + R + 1, (x, y) => {
      let t = ((x - x0) * dx + (y - y0) * dy) / len2; t = Math.max(0, Math.min(1, t));
      const qx = x0 + dx * t, qy = y0 + dy * t, r = r0 + (r1 - r0) * t;
      const vx = x - qx, vy = y - qy, d = Math.hypot(vx, vy);
      if (d > r) return null;
      const k = d / r;
      return [vx / r, vy / r, Math.sqrt(Math.max(0, 1 - k * k))];
    }, ramp, o);
  }

  // rounded, bevelled box (stone blocks, chests, shields)
  function box(p, x, y, w, h, ramp, o = {}) {
    const r = o.r ?? 2;
    const ix0 = x + r, iy0 = y + r, ix1 = x + w - r, iy1 = y + h - r;
    fill(p, x - 1, y - 1, x + w + 1, y + h + 1, (px, py) => {
      if (px < x || py < y || px > x + w || py > y + h) return null;
      const qx = Math.max(ix0, Math.min(ix1, px)), qy = Math.max(iy0, Math.min(iy1, py));
      const vx = px - qx, vy = py - qy, d = Math.hypot(vx, vy);
      if (d > r) return null;
      const k = r ? d / r : 0;
      return r ? [vx / r, vy / r, Math.sqrt(Math.max(0, 1 - k * k))] : [0, 0, 1];
    }, ramp, o);
  }

  // polygon with a soft top-to-bottom gradient (cloaks, wings, blades)
  function poly(p, pts, ramp, o = {}) {
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const minY = Math.min(...ys), maxY = Math.max(...ys), minX = Math.min(...xs), maxX = Math.max(...xs);
    fill(p, minX - 1, minY - 1, maxX + 1, maxY + 1, (x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (!inside) return null;
      const ty = (y - minY) / (maxY - minY || 1) * 2 - 1, tx = (x - minX) / (maxX - minX || 1) * 2 - 1;
      return [tx * (o.sideShade ?? 0.3), ty * (o.vShade ?? 0.6), 0.75];
    }, ramp, o);
  }

  function px(p, x, y, c) { set(p, x, y, c); }
  function line(p, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      set(p, x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // selective outline: each empty pixel touching the sprite gets a darkened version of its neighbour
  function outline(p, o = {}) {
    const ink = o.ink || '#120a1c', amt = o.amount ?? 0.72;
    const add = [];
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      if (get(p, x, y)) continue;
      let nb = null;
      for (const [dx, dy] of N4) { const c = get(p, x + dx, y + dy); if (c && !(o.skip && o.skip.has(c))) { nb = c; break; } }
      if (nb) add.push([x, y, o.color || mix(nb, ink, amt)]);
    }
    for (const [x, y, c] of add) set(p, x, y, c);
    return p;
  }

  function toCanvas(p, { flip = false, white = false } = {}) {
    const c = document.createElement('canvas'); c.width = p.w; c.height = p.h;
    const x = c.getContext('2d'), img = x.createImageData(p.w, p.h);
    for (let y = 0; y < p.h; y++) for (let i = 0; i < p.w; i++) {
      const col = p.px[y * p.w + i];
      if (!col) continue;
      const [r, g, b] = white ? [255, 255, 255] : hex(col);
      const k = (y * p.w + (flip ? p.w - 1 - i : i)) * 4;
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];   // -0.47 … 0.47
  return { create, get, set, px, line, ellipse, capsule, box, poly, fill, outline, toCanvas, mix, hex, dither };
})();
