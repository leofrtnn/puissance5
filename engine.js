// Puissance 5 engine: 9 columns x 7 rows, 5 in a row (5+ counts).
var W = 9, H = 7, N = W * H, WIN = 100000, MT = WIN - 1000;
var b = new Int8Array(N), ht = new Int8Array(W), cnt = 0;
var ORDER = [4, 3, 5, 2, 6, 1, 7, 0, 8];
var zl = new Uint32Array(N * 3), zh = new Uint32Array(N * 3), hl = 0, hh = 0;
(function () { var s = 123456789; function r() { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s >>> 0; }
  for (var i = 0; i < N * 3; i++) { zl[i] = r(); zh[i] = r(); } })();
var TS = 1 << 21, TM = TS - 1;
var tK = new Uint32Array(TS), tV = new Int32Array(TS), tD = new Int8Array(TS), tF = new Int8Array(TS), tB = new Int8Array(TS);
var WINS = [];
(function () { var d = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (var c = 0; c < W; c++) for (var r = 0; r < H; r++) for (var k = 0; k < 4; k++) {
    var ec = c + 4 * d[k][0], er = r + 4 * d[k][1];
    if (ec < 0 || ec >= W || er < 0 || er >= H) continue;
    var w = []; for (var i = 0; i < 5; i++) w.push((c + i * d[k][0]) * H + r + i * d[k][1]); WINS.push(w); } })();
var WT = [0, 1, 4, 16, 60];
function play(c, p) { var i = c * H + ht[c]; b[i] = p; ht[c]++; cnt++; hl ^= zl[i * 3 + p]; hh ^= zh[i * 3 + p]; }
function undo(c) { ht[c]--; var i = c * H + ht[c], p = b[i]; b[i] = 0; cnt--; hl ^= zl[i * 3 + p]; hh ^= zh[i * 3 + p]; }
function wins(c, r, p) { // would p win by occupying (c,r)?
  var d = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (var k = 0; k < 4; k++) { var dc = d[k][0], dr = d[k][1], n = 1, x, y;
    x = c + dc; y = r + dr; while (x >= 0 && x < W && y >= 0 && y < H && b[x * H + y] === p) { n++; x += dc; y += dr; }
    x = c - dc; y = r - dr; while (x >= 0 && x < W && y >= 0 && y < H && b[x * H + y] === p) { n++; x -= dc; y -= dr; }
    if (n >= 5) return true; }
  return false; }
function evalPos(p) { var s = 0, q = 3 - p;
  for (var i = 0; i < WINS.length; i++) { var w = WINS[i], a = 0, o = 0;
    for (var j = 0; j < 5; j++) { var v = b[w[j]]; if (v === p) a++; else if (v === q) o++; }
    if (o === 0) s += WT[a]; else if (a === 0) s -= WT[o]; }
  return s; }
var nodes = 0, deadline = 0, ABORT = {};
function search(p, depth, alpha, beta) {
  if ((++nodes & 4095) === 0 && Date.now() > deadline) throw ABORT;
  var q = 3 - p, c, i;
  if (cnt === N) return 0;
  for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] < H && wins(c, ht[c], p)) return WIN - 1; }
  var forced = -1, nt = 0;
  for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] < H && wins(c, ht[c], q)) { nt++; forced = c; } }
  if (nt >= 2) return -(WIN - 2);
  if (cnt === N - 1) return 0; // last cell filled by us, no win -> draw
  if (depth <= 0) return evalPos(p);
  var a0 = alpha, slot = (hl & TM), bm = -1;
  if (tK[slot] === hh && tD[slot] !== 0) {
    bm = tB[slot];
    if (tD[slot] - 1 >= depth) { var tv = tV[slot], f = tF[slot];
      if (f === 0) return tv; if (f === 1 && tv >= beta) return tv; if (f === 2 && tv <= alpha) return tv; } }
  var mv = [], bad = [];
  if (forced >= 0) mv.push(forced);
  else {
    if (bm >= 0 && ht[bm] < H) mv.push(bm);
    for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] >= H || c === bm) continue;
      if (ht[c] + 1 < H && wins(c, ht[c] + 1, q)) bad.push(c); else mv.push(c); }
    if (bm >= 0 && mv.length && mv[0] === bm && ht[bm] + 1 < H && wins(bm, ht[bm] + 1, q)) { mv.shift(); bad.unshift(bm); }
    mv = mv.concat(bad); }
  var best = -WIN * 2, bestc = mv[0];
  for (i = 0; i < mv.length; i++) { c = mv[i]; play(c, p);
    var v = -search(q, depth - 1, -beta, -alpha); undo(c);
    if (v > MT) v--; else if (v < -MT) v++;
    if (v > best) { best = v; bestc = c; }
    if (v > alpha) alpha = v;
    if (alpha >= beta) break; }
  tK[slot] = hh; tV[slot] = best; tD[slot] = depth + 1; tB[slot] = bestc;
  tF[slot] = best <= a0 ? 2 : best >= beta ? 1 : 0;
  return best; }
function analyse(cells, toMove, ms, report) {
  b.fill(0); ht.fill(0); cnt = 0; hl = 0; hh = 0;
  for (var c = 0; c < W; c++) for (var r = 0; r < H; r++) { var v = cells[c * H + r]; if (v) { if (r !== ht[c]) throw new Error('bad'); play(c, v); } }
  deadline = Date.now() + ms; nodes = 0;
  var empty = N - cnt, res = null, p = toMove;
  // immediate win
  for (var i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] < H && wins(c, ht[c], p)) { res = { best: c, score: WIN - 1, depth: 1, proven: true, nodes: 0 }; report(res); return res; } }
  var prev = -1;
  for (var d = 1; d <= empty; d++) {
    try {
      var cols = []; if (prev >= 0) cols.push(prev);
      for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] < H && c !== prev) cols.push(c); }
      var alpha = -WIN * 2, beta = WIN * 2, bc = cols[0], bv = -WIN * 2, scores = {};
      for (i = 0; i < cols.length; i++) { c = cols[i]; play(c, p);
        var v = wins(c, ht[c] - 1, p) ? WIN : -search(3 - p, d - 1, -beta, -alpha); undo(c);
        if (v > MT) v--; else if (v < -MT) v++;
        if (v > bv) { bv = v; bc = c; } if (v > alpha) alpha = v; }
      prev = bc;
      res = { best: bc, score: bv, depth: d, proven: Math.abs(bv) > MT || d >= empty, nodes: nodes };
      report(res);
      if (res.proven) break;
    } catch (e) { if (e === ABORT) break; throw e; } }
  return res; }
if (typeof module !== 'undefined') module.exports = { analyse: analyse, W: W, H: H, WIN: WIN };
if (typeof self !== 'undefined' && typeof module === 'undefined') self.onmessage = function (e) {
  var m = e.data; var r = analyse(m.cells, m.toMove, m.ms, function (x) { self.postMessage(x); });
  self.postMessage({ done: true, res: r }); };
