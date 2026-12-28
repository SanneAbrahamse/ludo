/* De spelleider: de browser van degene die het spel start. Hier wordt gegooid en
 * gecontroleerd of een zet mag; alle anderen krijgen steeds de nieuwe stand. */
(function () {
  'use strict';
  const R = window.Rules;
  const cleanName = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Speler';
  const throwDie = () => { const b = new Uint8Array(1); do crypto.getRandomValues(b); while (b[0] >= 252); return b[0] % 6 + 1; };

  class Host {
    constructor({ room, cid, name, color = 0, second, saved, local, onState }) {
      this.cid = cid; this.onState = onState; this.local = local;
      this.met = new Set(); this.due = 0; this.beat = 0;
      this.s = saved || {
        room, local: !!local, phase: 'lobby', seq: 0, hostCid: cid, kicked: [],
        opts: { pawns: 4, safe: true, exact: true }, // vaste regels
        seats: [0, 1, 2, 3].map(i => i === color ? { kind: 'human', cid, name: cleanName(name) } : { kind: 'bot', name: '' }),
        g: null
      };
      if (second) this.s.seats[color ? 0 : 1] = { kind: 'human', cid, name: second, extra: true }; // tweede speler op dit apparaat
      if (!local) this.net = new Net(room, true, m => this.message(m), () => this.onStatus && this.onStatus(this.net.online));
      if (this.net) this.net.onready = () => this.broadcast();
    }

    broadcast() { this.beat = Date.now(); if (this.net) this.net.send({ t: 'state', s: this.s }); }

    commit() {
      if (this.s.phase === 'lobby') { let k = 0; this.s.seats.forEach(x => { if (x.kind === 'bot') x.name = 'Computer ' + ++k; }); }
      this.s.seq = Math.max(this.s.seq + 1, Date.now());
      try { if (!this.local) localStorage.setItem('ludo-spel', JSON.stringify(this.s)); } catch {}
      this.broadcast(); this.schedule();
      this.onState(JSON.parse(JSON.stringify(this.s)));
    }

    // Moet er vanzelf iets gebeuren (computer, vanzelf gooien, maar een mogelijke zet)?
    schedule() {
      const { g, phase, seats } = this.s; this.due = 0;
      if (phase !== 'play') return;
      const seat = seats[g.turn], t = Date.now() + Board.duration(g.ev);
      if (seat.kind === 'bot') this.due = t + 550;
      else if (g.stage === 'move' && g.moves.length === 1) this.due = t + 250;
      else if (R.autoRoll(g)) this.due = t + 650;
    }

    tick() {
      const now = Date.now();
      if (this.due && now >= this.due) {
        this.due = 0;
        const { g, opts } = this.s;
        if (g.stage === 'roll') return this.roll();
        return this.move(R.botMove(g, opts));
      }
      if (now - this.beat > 4000) this.broadcast();
    }

    roll() { if (R.roll(this.s.g, this.s.opts, throwDie())) this.commit(); }
    move(p) {
      if (!R.move(this.s.g, this.s.opts, p)) return;
      if (this.s.g.over) this.s.phase = 'done';
      this.commit();
    }

    message(m) {
      const cid = m.cid, s = this.s;
      if (typeof cid !== 'string' || cid.length > 24 || cid === this.cid) return;
      const known = this.met.has(cid); this.met.add(cid);
      const mine = s.seats.findIndex(x => x.cid === cid);
      if (m.t === 'hi') {
        if (mine >= 0) {
          const n = cleanName(m.name);
          if (s.seats[mine].name !== n) { s.seats[mine].name = n; return this.commit(); }
        } else if (s.phase === 'lobby' && !s.kicked.includes(cid)) {
          // liefst de kleur die deze speler de vorige keer koos
          const free = k => s.seats.findIndex(x => x.kind === k), want = s.seats[m.color];
          const i = want && want.kind !== 'human' ? m.color : free('bot') >= 0 ? free('bot') : free('none');
          if (i >= 0) return this.sit(i, cid, m.name);
        }
        if (!known) this.broadcast();
      } else this.act(cid, m);
    }

    sit(i, cid, name) {
      this.s.seats[i] = { kind: 'human', cid, name: cleanName(name) };
      this.commit();
    }

    // Acties van spelers, ook die van de spelleider zelf
    act(cid, m) {
      const s = this.s, mine = s.seats.findIndex(x => x.cid === cid && !x.extra);
      if (m.t === 'sit') {
        const x = s.seats[m.seat];
        if (mine < 0 && x && x.kind === 'bot' && s.phase !== 'done' && !s.kicked.includes(cid)) this.sit(m.seat, cid, m.name);
      } else if (mine < 0) return;
      else if (m.t === 'leave') this.toBot(mine);
      else if (m.t === 'color') {
        const x = s.seats[m.seat];
        if (s.phase !== 'lobby' || !x || m.seat === mine || (x.kind === 'human' && x.cid !== cid)) return;
        s.seats[m.seat] = s.seats[mine]; s.seats[mine] = x; this.commit();
      } else if (s.phase === 'play' && s.seats[s.g.turn].cid === cid && m.n === s.g.ev.n) {
        if (m.t === 'roll') this.roll();
        if (m.t === 'move') this.move(m.p);
      }
    }

    toBot(i, kick) {
      const x = this.s.seats[i];
      if (kick && x.cid) this.s.kicked.push(x.cid);
      let k = 1; while (this.s.seats.some(q => q.name === 'Computer ' + k)) k++;
      this.s.seats[i] = { kind: 'bot', name: 'Computer ' + k }; this.commit();
    }
    // kind: bot, none of extra (nog een speler op dit apparaat)
    setSeat(i, kind, name = '') { this.s.seats[i] = kind === 'extra' ? { kind: 'human', cid: this.cid, name: cleanName(name), extra: true } : { kind, name }; this.commit(); }
    rename(i, name) { this.s.seats[i].name = cleanName(name); this.commit(); }
    start() {
      if (this.s.seats.filter(x => x.kind !== 'none').length < 2) return;
      this.s.g = R.newGame(this.s.seats, this.s.opts); this.s.phase = 'play'; this.commit();
    }
    again() { this.s.g = null; this.s.phase = 'lobby'; this.commit(); }
    stop() {
      if (this.net) { this.net.send({ t: 'end' }); const n = this.net; setTimeout(() => n.close(), 400); }
      try { if (!this.local) localStorage.removeItem('ludo-spel'); } catch {}
    }
  }
  window.Host = Host;
})();
