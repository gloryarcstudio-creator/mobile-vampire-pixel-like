// Reference results of V8's Math functions for the C# JsMath check: node js/mathgen.js out.bin
// Each record: 4 inputs (a, b, c, d) then sin(a) cos(a) atan2(a,b) exp(-c) pow(c, 3d) asin(d) hypot(a,b) hypot(b,d)
// round(a*7.3) imul(a*1e4,b*1e4) (as a double), all little-endian doubles
const N = 400000, K = 14, buf = Buffer.alloc(N * 8 * K);
let s = 12345; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
let o = 0; const w = v => { buf.writeDoubleLE(v, o); o += 8; };
const scales = [3, 20, 2000, 1e6, 1e9, 1e15, 1e100, 1e-5, 1e-9, 0.75];
for (let i = 0; i < N; i++) {
  const sc = scales[i % scales.length];
  const a = (r() - 0.5) * sc, b = (r() - 0.5) * (i % 2 ? 300 : 3) * (i % 7 === 0 ? 1e-12 : 1), c = r() * (i % 5 === 0 ? 800 : 50), d = (r() - 0.5) * 2 * (i % 9 === 0 ? 1e-9 : 1);
  w(a); w(b); w(c); w(d);
  w(Math.sin(a)); w(Math.cos(a)); w(Math.atan2(a, b)); w(Math.exp(-c)); w(Math.pow(c, d * 3)); w(Math.asin(d)); w(Math.hypot(a, b)); w(Math.hypot(b, d));
  w(Math.round(a * 7.3)); w(Math.imul(a * 1e4, b * 1e4));
}
require('fs').writeFileSync(process.argv[2] || 'math.bin', buf);
console.log('node', process.version, 'records', N);
