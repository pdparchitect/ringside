// The two stretches. Everything that belongs to one place along a way is written here, and nowhere else.
/* a smooth curve through hand-set points: [distance, sideways] */
function curve(K) {
  const n = K.length, h = [], a = [0], b = [1], c = [0], d = [0], m = Array(n).fill(0); for (let i = 0; i < n - 1; i++) h.push(K[i + 1][0] - K[i][0]);
  for (let i = 1; i < n - 1; i++) { a[i] = h[i - 1]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i]; d[i] = 6 * ((K[i + 1][1] - K[i][1]) / h[i] - (K[i][1] - K[i - 1][1]) / h[i - 1]); } b.push(1); c.push(0); d.push(0); a.push(0);
  for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; } for (let i = n - 2; i >= 0; i--) m[i] = (d[i] - c[i] * m[i + 1]) / b[i];
  let l = 0; const seg = (z) => { while (l < n - 2 && z >= K[l + 1][0]) l++; while (l > 0 && z < K[l][0]) l--; return l; };
  return { at(z) { z = Math.max(K[0][0], Math.min(K[n - 1][0], z)); const i = seg(z), H = h[i], u = (K[i + 1][0] - z) / H, v = 1 - u; return u * K[i][1] + v * K[i + 1][1] + ((u * u * u - u) * m[i] + (v * v * v - v) * m[i + 1]) * H * H / 6; }, bend(z) { const i = seg(z), v = (z - K[i][0]) / h[i]; return (1 - v) * m[i] + v * m[i + 1]; } };
}
// the same points as scripts/way.py, which the ice was made from
const N = curve([[-100,0],[0,0],[110,2],[200,16],[280,40],[360,48],[440,36],[520,24],[590,24],[660,42],[730,62],[800,60],[870,36],[940,12],[1010,8],[1080,22],[1150,40],[1220,38],[1300,26],[1380,18],[1470,10],[1560,3],[1630,6],[1700,32],[1770,64],[1840,66],[1910,36],[1980,6],[2050,-6],[2120,-8],[2190,2],[2260,26],[2330,36],[2400,28],[2470,18],[2540,6],[2610,-20],[2680,-42],[2750,-42],[2820,-34],[3000,-30]]);
export const STAGES = [
  { id: "day", name: "Day side", files: ["land.json", "near", "far"], sat: [.40, .31, .86], start: 24, fin: 2290, best: "best",
    mid: (z) => 58 * Math.sin(z * .0042) + 22 * Math.sin(z * .0101 + 1), bend: (z) => -.0010231 * Math.sin(z * .0042) - .0022442 * Math.sin(z * .0101 + 1), tight: [.0024, .0024], len: 2300, end: 2500,
    vents: [[-9, 1862, 88], [1, 1861, 150], [10, 1863, 110], [-26, 1864, 60], [27, 1859, 70]], sigK: .85,
    far: [[-62, 1330, 70], [74, 1368, 95], [-150, 1312, 120], [170, 1400, 140], [-300, 1900, 210], [330, 1820, 240], [120, 1846, 120], [-110, 1876, 100], [-700, 2700, 380], [620, 2900, 420], [150, 3300, 460], [-250, 3500, 520], [900, 2400, 300]], farZ: 2600, clampX: 395, clampZ: 2570,
    jets: [[1285, 1350], [1800, 1866]], traps: [[1290, 1366, 1240], [1790, 1874, 1730]], deep: -24, wide: 330, slick: .16, lean: [5, .30, 2.6],
    posts: { off: 10.4, step: 46, gaps: [[1345, 30], [1862, 20]], extra: [] }, rocks: { n: 620, len: 2450, off: 11.5, gaps: [[1345, 34], [1862, 22]], set: [] }, rutK: .30, way: 13,
    notes: [{ z: 408, kind: "crest", say: ["CREST", "goes light"] }, { z: 748, kind: "crater", say: ["CRATER", "drop in"] }, { z: 1268, kind: "crack", say: ["CRACK", "boost at 1290"] }, { z: 1782, kind: "vents", say: ["GEYSERS", "boost at 1810"] }, { z: 2290, kind: "end", say: ["HOME", ""] }] },
  { id: "night", name: "Night side", files: ["land-night.json", "near-night", "far-night"], sat: [.10, .31, .94], start: 24, fin: 2780, best: "bestNight",
    mid: N.at, bend: N.bend, tight: [.0040, .0062], len: 2800, end: 2990,
    vents: [[-1.5, 2012, 40], [2, 2052, 52], [-1, 2084, 44], [8.5, 1996, 46], [-9, 2018, 70], [9.5, 2046, 84], [-8.5, 2070, 60], [10, 2094, 74], [-17, 2040, 90], [19, 2072, 80], [20, 2010, 66]], sigK: .5,
    far: [[-60, 1120, 90], [70, 1760, 110], [-90, 2300, 120], [110, 2560, 140], [-300, 2900, 260], [240, 3000, 300]], farZ: 2900, clampX: 170, clampZ: 2960,
    jets: [[1412, 1436]], traps: [[1395, 1462, 1330]], deep: -1e4, wide: 130, slick: .30, lean: [7, .42, 2.6],
    posts: { off: 7.9, step: 38, gaps: [[1440, 14]], extra: [[1396, 5.4], [1404, 5.4], [1412, 5.4], [1420, 5.4], [1064, 6.2], [1986, 6.4]] }, rocks: { n: 760, len: 2880, off: 9.2, gaps: [[1440, 24], [1530, 60], [2040, 62], [525, 40], [2495, 45]], set: [[1078, 5.3, 1.5], [1112, -5.2, 1.9], [1147, 5.4, 1.7], [1181, -5.3, 2.2], [1216, 5.6, 1.6], [1098, 8.4, 1.1], [1130, -8.6, 1.3], [1166, 8.8, 2.4], [1200, -9, 1.4]] }, rutK: .22, way: 9,
    notes: [{ z: 412, kind: "crest", say: ["CREST", "blind, straight on"] }, { z: 604, kind: "bumps", say: ["ROLLERS", "keep it loose"] }, { z: 1040, kind: "blocks", say: ["BLOCKS", "stay in the middle"] }, { z: 1362, kind: "crack", say: ["CREVASSE", "flat out, straight"] }, { z: 1672, kind: "ice", say: ["BLACK ICE", "slow before it"] }, { z: 1948, kind: "vents", say: ["GEYSERS", "blind, hold the line"] }, { z: 2212, kind: "ice", say: ["BLACK ICE", "easy"] }, { z: 2380, kind: "crest", say: ["CREST", "then right, tight"] }, { z: 2780, kind: "end", say: ["HOME", ""] }] },
];
export const now = { s: STAGES[0], k: 0 };
export const mid = (z) => now.s.mid(z);
export const setNow = (k) => { now.k = k; now.s = STAGES[k]; return now.s; };
