// Moteur Puissance 5 : 9 colonnes x 7 lignes, aligner 5 jetons (5 ou plus).
// Recherche PVS alpha-beta + approfondissement iteratif, table de transposition,
// coups killer + historique, evaluation incrementale avec parite des menaces.
var W = 9, H = 7, N = W * H, WIN = 100000, MT = WIN - 1000;
var b = new Int8Array(N), ht = new Int8Array(W), cnt = 0;
var ORDER = [4, 3, 5, 2, 6, 1, 7, 0, 8];
var zl = new Uint32Array(N * 3), zh = new Uint32Array(N * 3), hl = 0, hh = 0;
(function () { var s = 123456789; function r() { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s >>> 0; }
  for (var i = 0; i < N * 3; i++) { zl[i] = r(); zh[i] = r(); } })();
var TS = 1 << 21, TM = TS - 1;
var tK = new Uint32Array(TS), tV = new Int32Array(TS), tD = new Int8Array(TS), tF = new Int8Array(TS), tB = new Int8Array(TS);
// fenetres de 5 cases
var WINS = [], CW = [];
(function () { var d = [[1, 0], [0, 1], [1, 1], [1, -1]], i;
  for (i = 0; i < N; i++) CW.push([]);
  for (var c = 0; c < W; c++) for (var r = 0; r < H; r++) for (var k = 0; k < 4; k++) {
    var ec = c + 4 * d[k][0], er = r + 4 * d[k][1];
    if (ec < 0 || ec >= W || er < 0 || er >= H) continue;
    var w = []; for (i = 0; i < 5; i++) w.push((c + i * d[k][0]) * H + r + i * d[k][1]);
    for (i = 0; i < 5; i++) CW[w[i]].push(WINS.length);
    WINS.push(w); } })();
var NW = WINS.length, c1 = new Int8Array(NW), c2 = new Int8Array(NW), sc = 0; // sc : point de vue joueur 1
var WT = [0, 2, 8, 30, 90];
function wv(a, o) { return o === 0 ? WT[a] : a === 0 ? -WT[o] : 0; }
function play(c, p) { var i = c * H + ht[c], L = CW[i], k, w;
  for (k = 0; k < L.length; k++) { w = L[k]; sc -= wv(c1[w], c2[w]); if (p === 1) c1[w]++; else c2[w]++; sc += wv(c1[w], c2[w]); }
  b[i] = p; ht[c]++; cnt++; hl ^= zl[i * 3 + p]; hh ^= zh[i * 3 + p]; }
function undo(c) { ht[c]--; var i = c * H + ht[c], p = b[i], L = CW[i], k, w;
  for (k = 0; k < L.length; k++) { w = L[k]; sc -= wv(c1[w], c2[w]); if (p === 1) c1[w]--; else c2[w]--; sc += wv(c1[w], c2[w]); }
  b[i] = 0; cnt--; hl ^= zl[i * 3 + p]; hh ^= zh[i * 3 + p]; }
function wins(c, r, p) {
  var L = CW[c * H + r], k, w;
  for (k = 0; k < L.length; k++) { w = L[k]; if ((p === 1 ? c1[w] : c2[w]) === 4) return true; }
  return false; }
var starter = 1; // joueur qui a commence (parite : lignes impaires pour lui)
function evalPos(p) {
  var s = sc, w, j, cell, r, mine, t1o = 0, t1e = 0, t2o = 0, t2e = 0;
  // menaces (4 sur 5 + case vide non jouable tout de suite)
  for (w = 0; w < NW; w++) {
    var a = c1[w], o = c2[w]; if (a + o !== 4 || (a !== 4 && o !== 4)) continue;
    var ww = WINS[w];
    for (j = 0; j < 5; j++) { cell = ww[j]; if (b[cell] === 0) break; }
    r = cell % H; if (r === ht[(cell - r) / H]) continue;
    var odd = (r & 1) === 0; // ligne 1,3,5,7 (numerotee depuis 1)
    if (a === 4) { if (odd) t1o++; else t1e++; } else { if (odd) t2o++; else t2e++; } }
  var g1 = starter === 1 ? t1o : t1e, g2 = starter === 2 ? t2o : t2e; // menaces de bonne parite
  s += 25 * (t1o + t1e - t2o - t2e) + 60 * (g1 > 0 ? 1 : 0) - 60 * (g2 > 0 ? 1 : 0) + 20 * (g1 - g2);
  return p === 1 ? s : -s; }
var nodes = 0, deadline = 0, ABORT = {}, killers = new Int8Array(128), hist = new Int32Array(3 * W);
function search(p, depth, alpha, beta, ply) {
  if ((++nodes & 4095) === 0 && Date.now() > deadline) throw ABORT;
  var q = 3 - p, c, i;
  for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] < H && wins(c, ht[c], p)) return WIN - 1; }
  var forced = -1, nt = 0;
  for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] < H && wins(c, ht[c], q)) { nt++; forced = c; } }
  if (nt >= 2) return -(WIN - 2);
  if (cnt >= N - 1) return 0;
  // borne de distance au mat
  if (beta > WIN - 3) { beta = WIN - 3; if (alpha >= beta) return beta; }
  if (forced >= 0) { // coup force : ne consomme pas de profondeur
    play(forced, p); var fv = -search(q, depth, -beta, -alpha, ply + 1); undo(forced);
    if (fv > MT) fv--; else if (fv < -MT) fv++; return fv; }
  if (depth <= 0) return evalPos(p);
  var a0 = alpha, slot = (hl & TM), bm = -1;
  if (tK[slot] === hh && tD[slot] !== 0) {
    bm = tB[slot];
    if (tD[slot] - 1 >= depth) { var tv = tV[slot], f = tF[slot];
      if (f === 0) return tv; if (f === 1 && tv >= beta) return tv; if (f === 2 && tv <= alpha) return tv; } }
  // tri des coups
  var mv = [], key = [], kl = killers[ply] - 1;
  for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] >= H) continue;
    var k = hist[p * W + c] - i;
    if (c === bm) k += 1e9; else if (c === kl) k += 1e8;
    if (ht[c] + 1 < H && wins(c, ht[c] + 1, q)) k -= 2e9; // donne la case gagnante a l'adversaire
    else if (ht[c] + 1 < H && wins(c, ht[c] + 1, p)) k -= 1e7; // gache sa propre menace
    mv.push(c); key.push(k); }
  for (i = 1; i < mv.length; i++) { var x = mv[i], y = key[i], j = i - 1;
    while (j >= 0 && key[j] < y) { mv[j + 1] = mv[j]; key[j + 1] = key[j]; j--; } mv[j + 1] = x; key[j + 1] = y; }
  var best = -WIN * 2, bestc = mv[0], v;
  for (i = 0; i < mv.length; i++) { c = mv[i]; play(c, p);
    if (i === 0) v = -search(q, depth - 1, -beta, -alpha, ply + 1);
    else { v = -search(q, depth - 1, -alpha - 1, -alpha, ply + 1);
      if (v > alpha && v < beta) v = -search(q, depth - 1, -beta, -alpha, ply + 1); }
    undo(c);
    if (v > MT) v--; else if (v < -MT) v++;
    if (v > best) { best = v; bestc = c; }
    if (v > alpha) alpha = v;
    if (alpha >= beta) { killers[ply] = c + 1; hist[p * W + c] += depth * depth; break; } }
  tK[slot] = hh; tV[slot] = best; tD[slot] = depth + 1; tB[slot] = bestc;
  tF[slot] = best <= a0 ? 2 : best >= beta ? 1 : 0;
  return best; }
function analyse(cells, toMove, ms, report) {
  b.fill(0); ht.fill(0); c1.fill(0); c2.fill(0); cnt = 0; hl = 0; hh = 0; sc = 0; hist.fill(0); killers.fill(0);
  var c, r, i, n1 = 0, n2 = 0;
  for (c = 0; c < W; c++) for (r = 0; r < H; r++) { var v = cells[c * H + r]; if (v) { if (r !== ht[c]) throw new Error('grille invalide'); play(c, v); if (v === 1) n1++; else n2++; } }
  starter = n1 === n2 ? toMove : (n1 > n2 ? 1 : 2);
  deadline = Date.now() + ms; nodes = 0;
  var empty = N - cnt, res = null, p = toMove, q = 3 - p;
  for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] < H && wins(c, ht[c], p)) { res = { best: c, score: WIN - 1, depth: 1, proven: true, nodes: 0 }; report(res); return res; } }
  var prev = -1, scores = new Array(W);
  for (var d = 1; d <= empty; d++) {
    try {
      var cols = []; if (prev >= 0) cols.push(prev);
      for (i = 0; i < W; i++) { c = ORDER[i]; if (ht[c] < H && c !== prev) cols.push(c); }
      var alpha = -WIN * 2, beta = WIN * 2, bc = cols[0], bv = -WIN * 2, sv = new Array(W).fill(null);
      for (i = 0; i < cols.length; i++) { c = cols[i]; play(c, p);
        var vv;
        if (i === 0) vv = -search(q, d - 1, -beta, -alpha, 1);
        else { vv = -search(q, d - 1, -alpha - 1, -alpha, 1); if (vv > alpha) vv = -search(q, d - 1, -beta, -alpha, 1); }
        undo(c);
        if (vv > MT) vv--; else if (vv < -MT) vv++;
        sv[c] = vv;
        if (vv > bv) { bv = vv; bc = c; } if (vv > alpha) alpha = vv; }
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
