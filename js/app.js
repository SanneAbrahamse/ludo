/* Schermen, bediening en het afspelen van wat er in het spel gebeurt. */
(function () {
  'use strict';
  const R = window.Rules, C = Board.COLORS;
  const $ = id => document.getElementById(id);
  const store = { get(k) { try { return localStorage.getItem('ludo-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('ludo-' + k, v); } catch {} } };
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

  const board = new Board($('board'), pick);
  let cid, host = null, net = null, room = '', state = null, queue = [], busy = false, shown = null, sent = 0;
  let lastState = 0, joinedAt = 0, lastHi = 0, online = true;

  /* ---------- wie ben ik ----------
   * Elke tab krijgt een eigen identiteit die na verversen terugkomt. Een slot voorkomt
   * dat twee tabbladen in dezelfde browser dezelfde speler worden. */
  function lock(name) {
    if (!navigator.locks) return Promise.resolve(true);
    return new Promise(ok => navigator.locks.request('ludo-' + name, { ifAvailable: true }, l => { ok(!!l); return l ? new Promise(() => {}) : undefined; }).catch(() => ok(true)));
  }
  async function identity() {
    let ids = []; try { ids = JSON.parse(store.get('ids')) || []; } catch {}
    for (let round = 0; round < 2; round++) {
      for (const id of ids) if (await lock(id)) return id;
      if (ids.length) await new Promise(r => setTimeout(r, 250)); // vorige versie van deze tab sluit nog
    }
    const id = rid(16); await lock(id);
    store.set('ids', JSON.stringify([...ids, id].slice(-6)));
    return id;
  }

  /* ---------- geluid ---------- */
  let audio = null, sound = store.get('sound') !== 'uit';
  function beep(f, len = .07, type = 'triangle', vol = .12, slide = 0) {
    if (!sound || !audio) return;
    const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  }
  addEventListener('pointerdown', () => { if (!audio && window.AudioContext) audio = new AudioContext(); if (audio && audio.state === 'suspended') audio.resume(); });
  // Een stem: zaagtand door twee klankfilters, zodat het als "oeh" of "aah" klinkt
  function voice(from, to, len, f1 = 650, f2 = 1050, vol = .5) {
    if (!sound || !audio) return;
    const t = audio.currentTime, o = audio.createOscillator(), wob = audio.createOscillator(), wg = audio.createGain(), g = audio.createGain();
    const p = .85 + Math.random() * .35; // elke ridder klinkt anders
    o.type = 'sawtooth'; o.frequency.setValueAtTime(from * p, t); o.frequency.exponentialRampToValueAtTime(to * p, t + len);
    wob.frequency.value = 11; wg.gain.value = from * .05; wob.connect(wg).connect(o.frequency);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol, t + len * .55); g.gain.exponentialRampToValueAtTime(.001, t + len);
    for (const [f, q] of [[f1, 5], [f2, 8]]) { const b = audio.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; o.connect(b).connect(g); }
    g.connect(audio.destination); o.start(t); wob.start(t); o.stop(t + len); wob.stop(t + len);
  }
  function noise(len, f, to, vol = .35) {
    if (!sound || !audio) return;
    const t = audio.currentTime, n = Math.floor(audio.sampleRate * len), buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = audio.createBufferSource(), b = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = buf; g.gain.value = vol;
    b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
    s.connect(b).connect(g).connect(audio.destination); s.start(t);
  }
  // Koperblazers: twee licht ontstemde zaagtanden waarvan de klank openspringt
  function brass(f, at, len, vol = .13) {
    const t = audio.currentTime + at, b = audio.createBiquadFilter(), g = audio.createGain();
    b.type = 'lowpass'; b.Q.value = 2; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * 5, t + .05); b.frequency.linearRampToValueAtTime(f * 3, t + len);
    g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol * .8, t + len * .7); g.gain.linearRampToValueAtTime(.001, t + len);
    for (const d of [-5, 5]) { const o = audio.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(b); o.start(t); o.stop(t + len); }
    b.connect(g).connect(audio.destination);
  }
  const SOUNDS = {
    horn: () => { if (sound && audio) [[392, 0, .13], [392, .15, .13], [523, .3, .2], [659, .52, .55], [523, .52, .55]].forEach(n => brass(...n)); }, // uit het kasteel
    stab: () => { noise(.12, 5000, 900); voice(260, 85, .95); },       // "aaargh"
    moan: () => voice(150, 95, .6, 400, 800),                          // "oeh"
    kick: () => { beep(150, .14, 'square', .16, 50); voice(330, 210, .6); },
    splash: () => { noise(.75, 4200, 350, .6); setTimeout(() => [500, 640, 420].forEach((f, i) => setTimeout(() => beep(f, .08, 'sine', .12, f * 1.7), i * 110)), 350); },
    launch: () => { beep(120, .12, 'square', .16, 60); voice(240, 720, .8, 750, 1250); },
    fall: () => beep(1300, .4, 'sine', .08, 260),
    thud: () => { noise(.16, 420, 80, .7); voice(170, 100, .35, 450, 850); },
    squash: () => { beep(420, .22, 'sawtooth', .1, 60); noise(.15, 900, 150); voice(210, 120, .5, 350, 750); },
    pop: () => beep(300, .12, 'sine', .15, 900)
  };
  const tock = kind => SOUNDS[kind] ? SOUNDS[kind]() : beep(330 + Math.random() * 60);
  function drawSound() {
    $('btn-sound').innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z" fill="#fff"/>${sound ? '<path d="M16 8q3 4 0 8M18.500 5.500q5 6.500 0 13" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>' : '<path d="M16 9l6 6M22 9l-6 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'}</svg>`;
    $('btn-sound').setAttribute('aria-label', T(sound ? 'Geluid uitzetten' : 'Geluid aanzetten'));
  }

  /* ---------- kleine hulpjes ---------- */
  let toastTimer;
  function toast(text, ms = 2600) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms); }
  function ask(text, yes, fn) {
    $('ask-text').textContent = text; $('ask-yes').textContent = yes;
    $('ask-yes').onclick = () => { $('ask').close(); fn(); }; $('ask-no').onclick = () => $('ask').close(); $('ask').showModal();
  }
  function screen(name) {
    for (const s of ['start', 'wait', 'lobby', 'done']) $('screen-' + s).hidden = s !== name;
    $('overlay').hidden = !name; $('hud').hidden = !(name === null || name === 'done');
  }
  const mySeat = () => state ? state.seats.findIndex(x => x.cid === cid) : -1;
  const isHost = () => !!host;
  const send = m => host ? host.act(cid, m) : net && net.send({ ...m, cid });

  /* ---------- starten, meedoen, verlaten ---------- */
  const myName = () => $('name').value.trim() || store.get('name') || 'Speler';
  function named() { // zonder naam niet beginnen
    const i = $('name'), n = i.value.trim();
    if (n) { store.set('name', n); return true; }
    i.classList.remove('missing'); void i.offsetWidth; i.classList.add('missing'); i.focus();
    toast(T('Vul eerst je naam in.')); return false;
  }
  function newCode() { return Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ALPHA[b % 32]).join(''); }
  const setHash = c => history.replaceState(null, '', location.pathname + location.search + (c ? '#' + c : ''));

  function startHost(opts) {
    reset(); room = opts.room || '';
    if (!opts.local) { setHash(room); lock('leiding-' + room); }
    host = new Host({ ...opts, cid, name: myName(), onState: receive });
    online = !!opts.local || host.net.online;
    host.onStatus = o => { online = o; status(); lobbyNote(); };
    host.commit();
  }
  function join(code) {
    if (!named()) return;
    code = cleanCode(code);
    if (code.length !== 5) return toast(T('Vul de code van vijf tekens in.'));
    reset(); room = code; setHash(code); const name = myName();
    joinedAt = Date.now(); $('wait-code').textContent = code; $('wait-text').textContent = T('Even geduld.'); screen('wait');
    online = false;
    net = new Net(code, false, m => {
      if (m.t === 'state' && m.s && m.s.room === room) { lastState = Date.now(); receive(m.s); }
      else if (m.t === 'end') { reset(); setHash(''); home(); toast(T('De spelleider heeft het spel gestopt.'), 5000); }
    }, o => { online = o; status(); });
    const hi = () => { lastHi = Date.now(); net && net.send({ t: 'hi', cid, name }); };
    net.onready = hi; net.hi = hi;
  }
  function reset() {
    $('toast').hidden = true;
    if (net) net.close();
    net = null; host = null; state = null; shown = null; queue = []; lastState = 0; sent = 0;
    board.setPawns([[], [], [], []]); $('badges').textContent = '';
  }
  function leave() {
    if (host) host.stop(); else if (net) { const n = net; n.send({ t: 'leave', cid }); net = null; setTimeout(() => n.close(), 400); }
    reset(); setHash(''); home();
  }
  function home(code) {
    room = ''; $('invited').hidden = !code; $('choices').hidden = !!code;
    if (code) $('btn-join-link').textContent = T('Meedoen met spel {code}', { code });
    screen('start');
  }

  /* ---------- nieuwe stand ontvangen ---------- */
  function receive(s) {
    if (state && s.seq <= state.seq) return;
    const newGame = s.g && (!state || !state.g || s.g.ev.n < state.g.ev.n);
    state = s;
    if (s.phase === 'lobby') { queue = []; shown = null; board.setPawns(s.seats.map(x => x.kind === 'none' ? [] : Array(s.opts.pawns).fill(-1))); drawLobby(); screen('lobby'); return; }
    if (newGame) { queue = []; shown = null; screen(null); }
    queue.push(s); if (!busy) play();
  }
  async function play() {
    busy = true;
    while (queue.length) {
      const s = queue.shift(), g = s.g;
      if (state && state.phase === 'lobby') { queue = []; break; }
      board.setMovable(-1, []);
      if (shown !== null && g.ev.n === shown + 1 && !document.hidden && queue.length < 4) {
        if (g.ev.type === 'roll') await rollAnim(s); else if (g.ev.type === 'move') { await board.animateMove(g.ev, tock); moveNote(s); }
        board.setPawns(g.pawns);
      } else if (g.ev.n !== shown) { board.setPawns(g.pawns); for (let i = 0; i < 4; i++) drawDie(i, g.dice[i]); }
      shown = g.ev.n; drawBadges(s);
    }
    busy = false;
    if (state && state.g) ready();
  }
  function ready() { // animaties klaar: wie mag er iets doen?
    const g = state.g, me = mySeat();
    if (state.phase === 'done') return drawDone();
    if (!$('overlay').hidden) screen(null);
    board.setMovable(me, g.turn === me && g.stage === 'move' && g.moves.length > 1 ? g.moves : []);
    drawBadges(state); status();
  }
  const myRoll = () => state && state.phase === 'play' && !busy && state.g.turn === mySeat() && state.g.stage === 'roll';
  // sent onthoudt welke beurt al verstuurd is; na 2,5 seconde zonder antwoord mag het opnieuw
  function once() { const n = state.g.ev.n; if (sent && sent.n === n && Date.now() - sent.t < 2500) return false; sent = { n, t: Date.now() }; return true; }
  function rollDie() { if (myRoll() && once()) send({ t: 'roll', n: state.g.ev.n }); }
  function pick(p) { if (!busy && state && state.g.moves.includes(p) && once()) send({ t: 'move', p, n: state.g.ev.n }); }

  /* ---------- spelbeeld ---------- */
  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function drawDie(seat, n) {
    const d = document.querySelector(`#badges [data-seat="${seat}"] .die`); if (!d) return;
    d.textContent = ''; for (let i = 0; i < 9; i++) d.append(el('i', PIPS[n].includes(i) ? 'on' : ''));
  }
  async function rollAnim(s) {
    const { seat, die, none, again } = s.g.ev;
    drawBadges({ ...s, g: { ...s.g, turn: seat, stage: 'busy' } });
    const box = document.querySelector(`#badges [data-seat="${seat}"]`); box.classList.add('rolling');
    for (let i = 0; i < 7; i++) { drawDie(seat, 1 + Math.floor(Math.random() * 6)); beep(180 + Math.random() * 160, .04, 'square', .05); await new Promise(r => setTimeout(r, 70)); }
    box.classList.remove('rolling'); drawDie(seat, die); if (die === 6) { beep(660, .12); setTimeout(() => beep(880, .18), 110); }
    if (none && seat === mySeat()) toast(T(again ? (die === 6 ? 'Geen zet mogelijk. Wel nog een keer gooien.' : 'Geen 6. Je mag nog een keer.') : 'Geen zet mogelijk.'), 1700);
    await new Promise(r => setTimeout(r, none ? 750 : 400)); // even laten zien wat er gegooid is
  }
  const HITS = ['spiest {wie} aan de speer!', 'trapt {wie} het water in!', 'slaat {wie} de lucht in!', 'plet {wie} als een pannenkoek!'];
  function moveNote(s) {
    const { seat, hits, to, finished } = s.g.ev, me = mySeat(), n = i => s.seats[i].name;
    if (hits.length) { const v = hits[0][0]; toast(T((seat === me ? 'Je ' : '{doe} ') + HITS[s.g.ev.fx || 0], { doe: n(seat), wie: v === me ? T('jou') : n(v) }), 3000); }
    else if (finished) toast(seat === me ? T('Al je ridders zijn binnen!') : T('{naam} heeft alle ridders binnen.', { naam: n(seat) }));
    if (to === R.CROWN) [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, .16), i * 100));
  }
  function drawBadges(s) {
    const g = s.g, me = s.seats.findIndex(x => x.cid === cid), wrap = $('badges');
    s.seats.forEach((x, i) => {
      let b = wrap.querySelector(`[data-seat="${i}"]`);
      if (x.kind === 'none') { if (b) b.remove(); return; }
      if (!b) {
        b = el('div', 'badge'); b.dataset.seat = i; b.style.setProperty('--c', C[i].main);
        const d = el('button', 'disc'); d.append(el('span', 'die')); d.onclick = () => clickBadge(i);
        b.append(el('div', 'tag'), d); wrap.append(b); drawDie(i, g.dice[i]);
      }
      const turn = s.phase === 'play' && g.turn === i;
      b.classList.toggle('turn', turn);
      const can = turn && i === me && g.stage === 'roll' && !busy; b.classList.toggle('go', can);
      b.classList.toggle('mine', i === me);
      b.querySelector('.tag').textContent = x.name;
      b.querySelector('.disc').setAttribute('aria-label', can ? T('Gooi de dobbelsteen') : T('Dobbelsteen van {naam}: {n}', { naam: x.name, n: g.dice[i] }));
    });
  }
  function clickBadge(i) {
    if (i === mySeat()) return rollDie();
    const x = state.seats[i];
    if (mySeat() < 0 && x.kind === 'bot' && !state.local) ask(T('Wil je de plek van {naam} overnemen?', { naam: x.name }), T('Overnemen'), () => send({ t: 'sit', seat: i, name: myName() }));
  }
  function status() {
    if (!state || !state.g || state.phase !== 'play') return;
    const g = state.g, me = mySeat(), x = state.seats[g.turn], p = $('status'); let t;
    if (!online && !state.local) t = T('Verbinding kwijt. We proberen het opnieuw.');
    else if (!host && Date.now() - lastState > 14000) t = T('De spelleider is even weg. Het spel gaat verder zodra die terug is.');
    else if (g.turn === me) t = R.autoRoll(g) ? T('Jij bent. De dobbelsteen rolt vanzelf') : g.stage === 'roll' ? (g.ev.seat === me && g.ev.n > 1 ? T('Gooi nog een keer') : T('Jij bent. Klik op je dobbelsteen')) : g.moves.length > 1 ? T('Kies een ridder') : '';
    else if (me < 0) t = state.seats.some(q => q.kind === 'bot') ? T('Je kijkt mee. Tik op een computer om mee te spelen.') : T('Je kijkt mee.');
    else t = T('{naam} is aan de beurt', { naam: x.name });
    if (p.textContent !== t) p.textContent = t;
    p.hidden = !t; p.classList.toggle('me', g.turn === me);
  }

  /* ---------- lobby en einde ---------- */
  function drawLobby() {
    const s = state, h = isHost(), me = mySeat();
    $('invite').hidden = s.local; $('room-code').textContent = s.room;
    const ul = $('seats'); ul.textContent = '';
    s.seats.forEach((x, i) => {
      const li = el('li', x.kind === 'none' ? 'empty' : ''); li.style.setProperty('--c', C[i].main);
      li.append(el('span', 'dot'), el('span', 'who', (x.kind === 'none' ? T('Leeg') : x.name) + (i === me ? ` (${T('jij')})` : '')));
      if (h && x.kind === 'human' && i !== me) { const b = el('button', 'small', T('Verwijder')); b.onclick = () => host.toBot(i, true); li.append(b); }
      else if (h && x.kind !== 'human') { const b = el('button', 'small', T(x.kind === 'bot' ? 'Maak leeg' : 'Computer erbij')); b.onclick = () => host.setSeat(i, x.kind === 'bot' ? 'none' : 'bot'); li.append(b); }
      ul.append(li);
    });
    $('btn-start').hidden = !h; $('btn-start').disabled = s.seats.filter(x => x.kind !== 'none').length < 2;
    lobbyNote();
  }
  function lobbyNote() {
    if (!state || state.phase !== 'lobby') return;
    const hs = state.seats.find(x => x.cid === state.hostCid);
    $('lobby-wait').textContent = !online && !state.local ? T('Verbinding maken…') : isHost() ? (state.local ? '' : T('Wie de link opent, neemt de plek van een computer in. Laat dit tabblad open: jouw browser leidt het spel.'))
      : mySeat() < 0 ? T('Er is geen plek vrij. Je kunt wel meekijken.') : T('Wachten tot {naam} start.', { naam: hs ? hs.name : T('de spelleider') });
  }
  function drawDone() {
    const s = state, me = mySeat(), w = s.g.rank[0];
    $('done-title').textContent = w === me ? T('Je hebt gewonnen!') : T('{naam} wint!', { naam: s.seats[w].name });
    const ol = $('ranking'); ol.textContent = '';
    s.g.rank.forEach(i => { const li = el('li'); li.style.setProperty('--c', C[i].main); li.append(el('span', 'dot'), el('span', 'who', s.seats[i].name)); ol.append(li); });
    $('btn-again').hidden = !isHost(); $('done-wait').textContent = isHost() ? '' : T('Wachten tot de spelleider een nieuw spel start.');
    $('status').hidden = true; screen('done');
  }
  async function share() {
    const url = location.origin + location.pathname + '#' + room;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'Ludo', text: T('Doe je mee met Ludo? Code {code}', { code: room }), url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); toast(T('Link gekopieerd.')); } catch { toast(url, 9000); }
  }

  /* ---------- knoppen ---------- */
  $('name').oninput = () => $('name').classList.remove('missing');
  $('btn-create').onclick = () => named() && startHost({ room: newCode() });
  $('btn-local').onclick = () => named() && startHost({ local: true });
  $('join-form').onsubmit = e => { e.preventDefault(); join($('code').value); };
  $('btn-join-link').onclick = () => join(location.hash.slice(1));
  $('btn-not-link').onclick = () => { setHash(''); home(); };
  $('btn-wait-back').onclick = leave;
  $('btn-share').onclick = share; $('btn-start').onclick = () => host && host.start(); $('btn-again').onclick = () => host && host.again();
  const askLeave = () => isHost() && !state.local ? ask(T('Als jij weggaat, stopt het spel voor iedereen.'), T('Spel stoppen'), leave) : ask(T('Wil je dit spel verlaten?'), T('Verlaten'), leave);
  $('btn-home').onclick = askLeave; $('btn-lobby-leave').onclick = askLeave; $('btn-done-leave').onclick = askLeave;
  $('btn-sound').onclick = () => { sound = !sound; store.set('sound', sound ? 'aan' : 'uit'); drawSound(); };
  addEventListener('keydown', e => { if (e.key === ' ' && myRoll() && !$('ask').open && !/^(BUTTON|INPUT|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); rollDie(); } });
  addEventListener('hashchange', () => { const c = cleanCode(location.hash.slice(1)); if (c.length === 5 && c !== room && !state) home(c); });

  document.querySelectorAll('[data-pic]').forEach(p => {
    const k = p.dataset.pic;
    if (Board.pics[k]) { p.innerHTML = Board.pics[k]; return; }
    const d = el('span', 'die'); for (let i = 0; i < 9; i++) d.append(el('i', PIPS[k === 'die' ? 5 : 6].includes(i) ? 'on' : '')); p.append(d);
  });
  document.querySelectorAll('[data-help]').forEach(b => { b.onclick = () => { $('help').showModal(); $('help').querySelector('ul').scrollTop = 0; }; });
  $('help-close').onclick = () => $('help').close();
  $('help').onclick = e => { if (e.target === $('help')) $('help').close(); }; // naast het venster klikken

  /* ---------- hartslag: loopt in een worker, zodat een tabblad op de achtergrond doorspeelt ---------- */
  function heartbeat() {
    if (host) host.tick();
    else if (net) {
      const now = Date.now();
      if (now - lastHi > 4000) net.hi();
      if (!state && now - joinedAt > 9000) $('wait-text').textContent = online ? T('Nog geen spel gevonden. Klopt de code, en heeft de spelleider het spel open?') : T('Geen verbinding met de server. Controleer je internet.');
      status();
    }
  }
  try {
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)'], { type: 'text/javascript' })));
    w.onmessage = heartbeat; w.onerror = () => setInterval(heartbeat, 250);
  } catch { setInterval(heartbeat, 250); }

  /* ---------- taal: alleen te wisselen op het beginscherm ---------- */
  function setLang(l) {
    Lang.set(l); store.set('taal', l); drawSound();
    $('btn-lang').className = l === 'en' ? 'to-nl' : 'to-en';
    $('btn-lang').setAttribute('aria-label', l === 'en' ? 'Naar het Nederlands' : 'Switch to English');
    $('btn-lang').title = $('btn-lang').getAttribute('aria-label');
    board.svg.setAttribute('aria-label', T('Speelbord'));
  }
  $('btn-lang').onclick = () => { setLang(Lang.get() === 'en' ? 'nl' : 'en'); $('toast').hidden = true; const c = cleanCode(location.hash.slice(1)); home(c.length === 5 ? c : ''); };

  /* ---------- begin ---------- */
  (async () => {
    setLang(store.get('taal') || 'nl'); $('name').value = store.get('name') || '';
    const code = cleanCode(location.hash.slice(1)); home(code.length === 5 ? code : '');
    cid = await identity();
    let saved = null; try { saved = JSON.parse(store.get('spel')); } catch {}
    if (saved && saved.room === code && saved.hostCid === cid) startHost({ room: code, saved }); // spelleider ververst de pagina
  })();
})();
