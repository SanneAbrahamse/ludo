/* Alle geluiden, live gemaakt in de stijl van de trompet: koper, trommel, hout en staal. */
(function () {
  'use strict';
  let audio = null, on = true;
  const wake = () => { if (!audio && window.AudioContext) { audio = new AudioContext(); loadClips(); } if (audio && audio.state === 'suspended') audio.resume(); };
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);

  function env(at, len, vol, attack = .004) { // volumeverloop, direct op de uitgang
    const g = audio.createGain(), t = audio.currentTime + at;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    g.connect(audio.destination); return g;
  }
  function osc(type, f, to, at, len, out) {
    const o = audio.createOscillator(), t = audio.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
    o.connect(out); o.start(t); o.stop(t + len); return o;
  }
  // Koper: twee licht ontstemde zaagtanden waarvan de klank openspringt; kan van toon glijden
  function brass(f, at, len, vol = .13, to = f, wobble = 0) {
    const t = audio.currentTime + at, b = audio.createBiquadFilter(), g = audio.createGain();
    b.type = 'lowpass'; b.Q.value = 2; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * 5, t + .05); b.frequency.linearRampToValueAtTime(f * 3, t + len);
    g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol * .8, t + len * .7); g.gain.linearRampToValueAtTime(.001, t + len);
    for (const d of [-5, 5]) {
      const o = osc('sawtooth', f, to, at, len, b); o.detune.value = d;
      if (wobble) { const w = audio.createGain(); w.gain.value = wobble; osc('sine', 6, 6, at, len, w); w.connect(o.detune); }
    }
    b.connect(g).connect(audio.destination);
  }
  const drum = (f, at, len, vol) => { osc('sine', f * 2.2, f, at, len, env(at, len, vol)); hiss(at, .03, 'lowpass', 1800, 600, vol * .4); };
  const wood = (f, at, vol) => { osc('sine', f, f * .92, at, .07, env(at, .07, vol)); osc('sine', f * 2.7, f * 2.6, at, .03, env(at, .03, vol * .4)); };
  const steel = (at, vol) => [1870, 2790, 4130, 5480].forEach((f, i) => osc('sine', f, f, at, .7 - i * .12, env(at, .7 - i * .12, vol / (i + 1))));
  function hiss(at, len, type, f, to, vol) { // ruis: zwiep, plons, tik
    const n = Math.ceil(audio.sampleRate * len), buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0), t = audio.currentTime + at;
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = audio.createBufferSource(), b = audio.createBiquadFilter(); s.buffer = buf;
    b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
    s.connect(b).connect(env(at, len, vol, len * .15)); s.start(t);
  }

  // Dobbelsteen op een houten tafel: tikken die steeds sneller en zachter op elkaar volgen
  function dice() {
    let at = 0, gap = .13 + Math.random() * .03, vol = .55;
    for (let i = 0; i < 9; i++) {
      const f = 1900 + Math.random() * 1300;
      hiss(at, .014, 'bandpass', 3200 + Math.random() * 1500, 2400, vol * 1.5);
      osc('sine', f, f, at, .022, env(at, .022, vol * .45, .001)); osc('sine', f * 1.63, f * 1.63, at, .014, env(at, .014, vol * .25, .001));
      osc('sine', 230, 170, at, .05, env(at, .05, vol * .5, .002)); // het hout van de tafel
      at += gap * (.85 + Math.random() * .3); gap *= .78; vol *= .82;
    }
  }
  // Opgenomen geluiden naast index.html. Ontbreekt een bestand, dan klinkt het gemaakte geluid.
  const FILES = { dice: ['dobbelsteen.mp3', .6], stab: ['gespiesd.mp3', .9] }, clips = {};
  function loadClips() {
    for (const k in FILES) fetch(FILES[k][0]).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => audio.decodeAudioData(b)).then(c => { clips[k] = c; }).catch(() => {});
  }
  function playClip(k) {
    // stilte aan het begin overslaan, en na anderhalve seconde uitdoven
    const c = clips[k], vol = FILES[k][1], d = c.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .02) i++;
    const s = audio.createBufferSource(), g = audio.createGain(), t = audio.currentTime;
    s.buffer = c; g.gain.value = vol; g.gain.setValueAtTime(vol, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 1.5);
    s.connect(g).connect(audio.destination); s.start(t, i / c.sampleRate, 1.5);
  }

  const SOUNDS = {
    step: () => { const f = 210 + Math.random() * 40; wood(f, 0, .3); },                         // hoefje op hout
    dice,
    six: () => { brass(523, 0, .1); brass(784, .11, .28); },                                     // ta-daa
    horn: () => [[392, 0, .13], [392, .15, .13], [523, .3, .2], [659, .52, .55], [523, .52, .55]].forEach(n => brass(...n)), // uit het kasteel
    crown: () => { [[523, 0, .12], [523, .14, .12], [523, .28, .12], [698, .42, .3], [659, .74, .14], [698, .9, .7], [523, .9, .7], [880, .9, .7]].forEach(n => brass(...n, .1)); drum(75, .9, .5, .5); },
    stab: () => { hiss(0, .16, 'bandpass', 900, 4500, .5); steel(.1, .1); drum(110, .12, .2, .4); }, // zwiep, kling
    kick: () => { drum(95, 0, .25, .6); hiss(.03, .3, 'bandpass', 700, 2600, .3); },
    splash: () => { hiss(0, .7, 'lowpass', 3500, 300, .7); hiss(.05, .5, 'highpass', 2500, 5000, .15); [420, 560, 480, 690].forEach((f, i) => osc('sine', f, f * 1.8, .4 + i * .09, .08, env(.4 + i * .09, .08, .14))); },
    launch: () => { drum(80, 0, .25, .6); brass(147, .03, .7, .12, 698); },                      // omhoog glijdende trombone
    fall: () => brass(698, 0, .46, .08, 131),                                                     // en weer omlaag
    thud: () => { drum(58, 0, .4, .8); drum(82, .09, .2, .3); },                                  // pauk
    squash: () => { drum(70, 0, .2, .6); brass(110, 0, .34, .2, 73); },                           // platte tuba
    pop: () => { wood(420, 0, .25); wood(630, .08, .25); },
    moan: () => { brass(233, 0, .24, .12, 226); brass(220, .26, .24, .12, 213); brass(208, .52, .75, .13, 175, 45); } // wah, wah, waaah
  };
  window.Sound = { get on() { return on; }, set on(v) { on = v; }, names: Object.keys(SOUNDS), play(kind = 'step') { if (on && audio) clips[kind] ? playClip(kind) : SOUNDS[kind](); } };
})();
