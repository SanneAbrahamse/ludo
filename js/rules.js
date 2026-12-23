/* Spelregels. Geen DOM en geen netwerk, zodat dit los te testen is.
 *
 * Positie van een pion, gezien vanuit de eigen kleur:
 *   -1       in het kasteel
 *   0..62    op het pad (0 = eigen startveld, 62 = pijlveld)
 *   63..67   gekleurde thuisbaan
 *   68       brug
 *   69       bij de kroon (klaar)
 * Het hele pad is 64 velden; elke kleur start 16 velden verder.
 */
(function (root) {
  'use strict';
  const BASE = -1, TRACK = 64, LAST = 62, CROWN = 69, QUARTER = 16, FX = 4;
  const SAFE_CELL = 11; // binnen elk kwart

  // Eerste kwart van het pad, in bordcoordinaten (u naar rechtsonder, v naar rechtsboven)
  const Q = [[-1, -7], [-1, -6], [-1, -5], [-1, -4], [-1, -3], [-2, -3], [-3, -3], [-3, -2],
    [-3, -1], [-4, -1], [-5, -1], [-6, -1], [-7, -1], [-8, -1], [-8, 0], [-8, 1]];
  const rot = ([u, v], n) => { for (let i = 0; i < n; i++) [u, v] = [v, -u]; return [u + 0, v + 0]; };
  const PATH = [];
  for (let s = 0; s < 4; s++) for (const c of Q) PATH.push(rot(c, s));

  const absCell = (seat, pos) => (pos + QUARTER * seat) % TRACK;
  function cellOf(seat, pos) {
    if (pos <= LAST) return PATH[absCell(seat, pos)];
    return rot([0, pos - 70], seat); // 63 -> v=-7 ... 68 -> v=-2
  }
  const onTrack = p => p >= 0 && p <= LAST;

  function newGame(seats, opts) {
    const g = {
      pawns: seats.map(s => s.kind === 'none' ? [] : Array(opts.pawns).fill(BASE)),
      dice: [1, 1, 1, 1], stage: 'roll', moves: [], tries: 0, rank: [], turn: 0,
      ev: { n: 1, type: 'start' }
    };
    const playing = [0, 1, 2, 3].filter(i => g.pawns[i].length);
    g.turn = playing[Math.floor(Math.random() * playing.length)];
    return g;
  }

  function isSafe(opts, seat, pos) {
    if (!opts.safe) return false;
    const c = absCell(seat, pos) % QUARTER;
    return c === 0 || c === SAFE_CELL; // elk startveld en elk licht schildje, voor iedereen
  }

  function target(g, opts, seat, pawn, die) {
    const pos = g.pawns[seat][pawn];
    if (pos === CROWN) return null;
    if (pos === BASE) return die === 6 ? 0 : null;
    let to = pos + die;
    if (to > CROWN) { if (opts.exact) return null; to = CROWN; }
    return to;
  }

  // Pionnen op hetzelfde veld zijn gelijkwaardig: die tellen als een keuze
  function legalMoves(g, opts, seat, die) {
    const ps = g.pawns[seat];
    return ps.map((_, i) => i).filter(i => target(g, opts, seat, i, die) !== null && ps.indexOf(ps[i]) === i);
  }

  // Met geen of een pion op het bord valt er niets te kiezen: dan rolt de dobbelsteen vanzelf
  const autoRoll = g => g.stage === 'roll' && g.pawns[g.turn].filter(p => p !== BASE && p !== CROWN).length <= 1;

  function hitsAt(g, opts, seat, to) {
    const hits = [];
    if (!onTrack(to)) return hits;
    const a = absCell(seat, to);
    g.pawns.forEach((ps, s) => s !== seat && ps.forEach((p, i) => {
      if (onTrack(p) && absCell(s, p) === a && !isSafe(opts, s, p)) hits.push([s, i]);
    }));
    return hits;
  }

  const active = g => [0, 1, 2, 3].filter(i => g.pawns[i].length && !g.rank.includes(i));

  function nextTurn(g) {
    g.tries = 0; g.stage = 'roll'; g.moves = [];
    const a = active(g);
    if (!a.length) return;
    do { g.turn = (g.turn + 1) % 4; } while (!a.includes(g.turn));
  }

  function roll(g, opts, die) {
    if (g.stage !== 'roll') return false;
    const seat = g.turn;
    g.dice[seat] = die; g.tries++;
    const moves = legalMoves(g, opts, seat, die);
    g.ev = { n: g.ev.n + 1, type: 'roll', seat, die, none: !moves.length, again: false };
    if (moves.length) { g.stage = 'move'; g.moves = moves; return true; }
    const stuck = g.pawns[seat].every(p => p === BASE || p === CROWN);
    if (die === 6 || (stuck && g.tries < 3)) { g.ev.again = true; return true; }
    nextTurn(g);
    return true;
  }

  // g.moves noemt een pion per veld; elke andere eigen pion op dat veld mag net zo goed
  const canMove = (g, pawn) => g.moves.some(i => g.pawns[g.turn][i] === g.pawns[g.turn][pawn]);

  function move(g, opts, pawn) {
    if (g.stage !== 'move' || !canMove(g, pawn)) return false;
    const seat = g.turn, die = g.dice[seat], from = g.pawns[seat][pawn];
    const to = target(g, opts, seat, pawn, die);
    const hits = hitsAt(g, opts, seat, to);
    g.pawns[seat][pawn] = to;
    hits.forEach(([s, i]) => { g.pawns[s][i] = BASE; });
    g.ev = { n: g.ev.n + 1, type: 'move', seat, pawn, from, to, hits };
    if (hits.length) { // welke slag-animatie? Nooit twee keer achter elkaar dezelfde
      g.fx = g.fx === undefined ? Math.floor(Math.random() * FX) : (g.fx + 1 + Math.floor(Math.random() * (FX - 1))) % FX;
      g.ev.fx = g.fx;
    }
    g.stage = 'roll'; g.moves = [];
    if (g.pawns[seat].every(p => p === CROWN)) {
      g.rank.push(seat); g.ev.finished = true;
      const left = active(g);
      if (left.length <= 1) { g.rank.push(...left); g.over = true; return true; }
      nextTurn(g);
    } else if (die === 6 || hits.length) g.tries = 0; // na een 6 of na slaan nog een keer
    else nextTurn(g);
    return true;
  }

  // Hoeveel tegenstanders staan 1 t/m 6 velden achter dit veld?
  function danger(g, opts, seat, pos) {
    if (!onTrack(pos) || isSafe(opts, seat, pos)) return 0;
    const a = absCell(seat, pos);
    let n = 0;
    g.pawns.forEach((ps, s) => s !== seat && ps.forEach(p => {
      if (!onTrack(p)) return;
      const d = (a - absCell(s, p) + TRACK) % TRACK;
      if (d >= 1 && d <= 6 && p + d <= LAST) n++;
    }));
    return n;
  }

  function botMove(g, opts) {
    const seat = g.turn, die = g.dice[seat];
    let best = g.moves[0], top = -Infinity;
    for (const i of g.moves) {
      const from = g.pawns[seat][i], to = target(g, opts, seat, i, die);
      let sc = from * 0.15 + Math.random();
      for (const [s, p] of hitsAt(g, opts, seat, to)) sc += 30 + g.pawns[s][p] * 0.5;
      if (to === CROWN) sc += 25;
      if (from <= LAST && to > LAST) sc += 22;
      if (isSafe(opts, seat, to)) sc += 10;
      if (from === BASE) sc += 14;
      if (from === 0) sc += 6; // startveld vrijmaken
      sc += 12 * danger(g, opts, seat, from) - 12 * danger(g, opts, seat, to);
      if (sc > top) { top = sc; best = i; }
    }
    return best;
  }

  const api = { BASE, LAST, CROWN, QUARTER, SAFE_CELL, PATH, rot, cellOf, absCell, newGame, legalMoves, canMove, autoRoll, target, hitsAt, isSafe, roll, move, botMove, active };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(this);
