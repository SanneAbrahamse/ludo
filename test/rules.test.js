// Draaien met: node test/rules.test.js
const assert = require('assert');
const R = require('../js/rules.js');
const opts = { pawns: 4, safe: true, exact: true };
const seats = n => [0, 1, 2, 3].map(i => ({ kind: i < n ? 'bot' : 'none' }));
const die = () => 1 + Math.floor(Math.random() * 6);

// Het pad is een gesloten lus van 64 unieke, aangrenzende velden
assert.strictEqual(new Set(R.PATH.map(String)).size, 64);
R.PATH.forEach((c, i) => {
  const n = R.PATH[(i + 1) % 64];
  assert.strictEqual(Math.abs(c[0] - n[0]) + Math.abs(c[1] - n[1]), 1);
});
// Ook de route naar huis sluit voor elke kleur aan
for (let s = 0; s < 4; s++) for (let p = 0; p < 68; p++) {
  const a = R.cellOf(s, p), b = R.cellOf(s, p + 1);
  assert.strictEqual(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), 1);
}

// Alles in het kasteel: een worp per beurt
let g = R.newGame(seats(2), opts); g.turn = 0;
R.roll(g, opts, 1); assert.strictEqual(g.turn, 1);

// Een 6 zet een pion op en geeft nog een beurt
g = R.newGame(seats(2), opts); g.turn = 0;
assert(R.autoRoll(g));
R.roll(g, opts, 6); assert.deepStrictEqual(g.moves, [0]);
R.move(g, opts, 0); assert.strictEqual(g.pawns[0][0], 0); assert.strictEqual(g.turn, 0);
assert(R.autoRoll(g));

// Loopt er al een pion, dan is opzetten een keuze
R.roll(g, opts, 6); assert.deepStrictEqual(g.moves, [0, 1]);
R.move(g, opts, 3); assert.deepStrictEqual(g.pawns[0], [0, -1, -1, 0]); // samen op een veld mag
assert(!R.autoRoll(g));
R.roll(g, opts, 3); assert.deepStrictEqual(g.moves, [0]); // gestapeld = een keuze
g = R.newGame(seats(2), opts);

// Een hele stapel wordt in een keer geslagen
g.turn = 0; g.pawns[0][0] = 15; g.pawns[1] = [2, 2, 2, -1];
R.roll(g, opts, 3); R.move(g, opts, 0); assert.deepStrictEqual(g.pawns[1], [-1, -1, -1, -1]);
assert(g.ev.fx >= 0 && g.ev.fx < 4);
assert.strictEqual(g.turn, 0); assert.strictEqual(g.stage, 'roll'); // na slaan nog een keer

// Slaan: rood 17 is blauw 1. Op een schild ben je veilig.
g.pawns[0][0] = 14; g.pawns[1][0] = 1;
R.roll(g, opts, 3); R.move(g, opts, 0); assert.strictEqual(g.pawns[1][0], -1);
g.turn = 0; g.pawns[0][0] = 10; g.pawns[1][0] = 59; // blauw 59 = veld 11 = schild
R.roll(g, opts, 1); R.move(g, opts, 0); assert.strictEqual(g.pawns[1][0], 59);

// Het startveld van een ander is ook veilig, zelfs als die daar opzet
g = R.newGame(seats(2), opts); g.turn = 0; g.pawns[1][0] = 48; // blauw 48 = rood startveld
R.roll(g, opts, 6); R.move(g, opts, 0);
assert.strictEqual(g.pawns[0][0], 0); assert.strictEqual(g.pawns[1][0], 48);

// Precies uitkomen bij de kroon
g = R.newGame(seats(2), opts); g.pawns[0] = [67, 69, 69, 69];
assert.deepStrictEqual(R.legalMoves(g, opts, 0, 3), []);
assert.deepStrictEqual(R.legalMoves(g, opts, 0, 2), [0]);
assert.deepStrictEqual(R.legalMoves(g, { ...opts, exact: false }, 0, 3), [0]);

// Een ridder binnen geeft nog een beurt, behalve als het de laatste was
g = R.newGame(seats(3), opts); g.turn = 0; g.pawns[0] = [67, 5, -1, -1];
R.roll(g, opts, 2); R.move(g, opts, 0); assert.strictEqual(g.pawns[0][0], 69); assert.strictEqual(g.turn, 0); assert.strictEqual(g.stage, 'roll');
g.pawns[0] = [67, 69, 69, 69]; R.roll(g, opts, 2); R.move(g, opts, 0); assert.deepStrictEqual(g.rank, [0]); assert.strictEqual(g.turn, 1);

// Duizenden complete potjes: nooit vastlopen
let turns = 0, games = 0;
for (let k = 0; k < 2000; k++) {
  const o = { pawns: k % 2 ? 4 : 2, safe: k % 3 > 0, exact: k % 5 > 0 }, n = 2 + k % 3;
  g = R.newGame(seats(n), o);
  let i = 0;
  while (!g.over) {
    assert(++i < 20000, 'spel eindigt niet');
    assert(g.stage === 'roll' ? R.roll(g, o, die()) : R.move(g, o, R.botMove(g, o)));
  }
  assert.strictEqual(new Set(g.rank).size, n);
  if (n === 4 && o.pawns === 4) { turns += i; games++; }
}
console.log('Alles goed. Gemiddeld', Math.round(turns / games), 'acties per potje met 4x4 pionnen.');
