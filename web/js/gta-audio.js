/* WebAudio synth sound effects, continuous engine/skid/siren loops and a streaming radio. */
(function () {
  const GTA = window.GTA, C = GTA.CFG;
  const A = { ctx: null, master: null, muted: false, started: false };
  let noiseBuf = null;

  A.init = function () {
    if (A.started) { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { A.ctx = new AC(); } catch (e) { return; }
    A.master = A.ctx.createGain(); A.master.gain.value = 0.55; A.master.connect(A.ctx.destination);
    noiseBuf = A.ctx.createBuffer(1, A.ctx.sampleRate * 1.2, A.ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // continuous loops
    A.engine = makeEngine();
    A.skid = makeSkid();
    A.siren = makeSiren();
    A.started = true;
  };

  function makeEngine() {
    const o1 = A.ctx.createOscillator(), o2 = A.ctx.createOscillator();
    const f = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 9;
    f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 1.2;
    g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(A.master);
    o1.start(); o2.start();
    return { o1, o2, f, g };
  }
  function makeSkid() {
    const s = A.ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = A.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 2.4;
    const g = A.ctx.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(A.master); s.start();
    return { g, f };
  }
  function makeSiren() {
    const o = A.ctx.createOscillator(), lfo = A.ctx.createOscillator(), lg = A.ctx.createGain(), g = A.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 720;
    lfo.type = 'sine'; lfo.frequency.value = 0.7; lg.gain.value = 240;
    lfo.connect(lg); lg.connect(o.frequency);
    g.gain.value = 0;
    o.connect(g); g.connect(A.master); o.start(); lfo.start();
    return { g, o, lfo };
  }
  A.setEngine = function (on, rpm, load) {
    if (!A.started) return;
    const t = A.ctx.currentTime;
    const g = on ? 0.06 + 0.05 * (load || 0) : 0;
    A.engine.g.gain.setTargetAtTime(g, t, 0.08);
    if (on) {
      A.engine.o1.frequency.setTargetAtTime(55 + rpm * 165, t, 0.05);
      A.engine.o2.frequency.setTargetAtTime(28 + rpm * 82, t, 0.05);
      A.engine.f.frequency.setTargetAtTime(300 + rpm * 1400, t, 0.08);
    }
  };
  A.setSkid = function (amt) {
    if (!A.started) return;
    A.skid.g.gain.setTargetAtTime(Math.max(0, Math.min(1, amt)) * 0.11, A.ctx.currentTime, 0.06);
  };
  A.setSiren = function (amt) {
    if (!A.started) return;
    A.siren.g.gain.setTargetAtTime(Math.max(0, Math.min(1, amt)) * 0.07, A.ctx.currentTime, 0.15);
  };

  function env(g, t, a, d, peak) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function noiseHit(dur, type, freq, peak, q) {
    const t = A.ctx.currentTime;
    const s = A.ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = A.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    const g = A.ctx.createGain();
    s.connect(f); f.connect(g); g.connect(A.master);
    env(g, t, 0.004, dur, peak);
    s.start(t); s.stop(t + dur + 0.05);
    return { f, g };
  }
  function tone(freq, dur, type, peak, when, slideTo) {
    const t = A.ctx.currentTime + (when || 0);
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    o.connect(g); g.connect(A.master);
    env(g, t, 0.008, dur, peak || 0.15);
    o.start(t); o.stop(t + dur + 0.06);
  }

  A.sfx = function (name, vol) {
    if (!A.started || A.muted) return;
    const v = vol === undefined ? 1 : vol;
    switch (name) {
      case 'pistol': noiseHit(0.11, 'bandpass', 1100, 0.5 * v, 0.8); tone(160, 0.09, 'square', 0.2 * v, 0, 60); break;
      case 'smg': noiseHit(0.06, 'bandpass', 1500, 0.34 * v, 0.9); tone(190, 0.05, 'square', 0.1 * v, 0, 90); break;
      case 'shotgun': noiseHit(0.3, 'lowpass', 900, 0.8 * v, 0.7); tone(90, 0.22, 'square', 0.32 * v, 0, 38); break;
      case 'punch': noiseHit(0.09, 'lowpass', 240, 0.5 * v, 1); tone(95, 0.08, 'sine', 0.3 * v, 0, 55); break;
      case 'hit': noiseHit(0.05, 'bandpass', 2600, 0.22 * v, 2); break;
      case 'hurt': tone(210, 0.14, 'sawtooth', 0.22 * v, 0, 110); break;
      case 'explosion': noiseHit(1.1, 'lowpass', 380, 0.95 * v, 0.7); tone(70, 0.7, 'sawtooth', 0.45 * v, 0, 28); break;
      case 'crash': noiseHit(0.22, 'lowpass', 600, 0.55 * v, 1); tone(120, 0.15, 'square', 0.22 * v, 0, 50); break;
      case 'horn': tone(392, 0.32, 'square', 0.16 * v); tone(494, 0.32, 'square', 0.14 * v); break;
      case 'pickup': tone(660, 0.09, 'sine', 0.2 * v, 0); tone(990, 0.12, 'sine', 0.2 * v, 0.08); break;
      case 'cash': tone(880, 0.07, 'triangle', 0.18 * v, 0); tone(1320, 0.12, 'triangle', 0.18 * v, 0.06); break;
      case 'star': tone(520, 0.12, 'square', 0.16 * v); tone(392, 0.16, 'square', 0.14 * v, 0.12); break;
      case 'click': tone(420, 0.04, 'square', 0.1 * v); break;
      case 'door': noiseHit(0.08, 'lowpass', 320, 0.3 * v, 1); break;
      case 'step': noiseHit(0.045, 'lowpass', 420, 0.1 * v, 1); break;
      case 'land': noiseHit(0.1, 'lowpass', 260, 0.3 * v, 1); break;
      case 'reload': tone(300, 0.05, 'square', 0.12 * v); tone(520, 0.06, 'square', 0.12 * v, 0.14); break;
      case 'pass': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.22 * v, i * 0.14)); break;
      case 'fail': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.26, 'sawtooth', 0.16 * v, i * 0.17)); break;
      case 'siren2': tone(720, 0.3, 'triangle', 0.14 * v, 0, 980); tone(980, 0.3, 'triangle', 0.14 * v, 0.32, 720); break;
      case 'heli': noiseHit(0.1, 'lowpass', 200, 0.18 * v, 1); break;
      case 'radio': noiseHit(0.16, 'bandpass', 2200, 0.2 * v, 3); break;
      default: break;
    }
  };

  // ---------- radio ----------
  const Radio = { el: null, idx: 0, playing: false, vol: 0.5, inCar: false };
  Radio.set = function (i, announce) {
    const list = GTA.RADIO;
    Radio.idx = ((i % list.length) + list.length) % list.length;
    const st = list[Radio.idx];
    if (!Radio.el) { Radio.el = new Audio(); Radio.el.loop = true; Radio.el.preload = 'none'; }
    Radio.el.pause();
    if (st.file) {
      Radio.el.src = st.file;
      Radio.el.volume = Radio.vol * (A.muted ? 0 : 1);
      Radio.el.play().catch(() => {});
    }
    if (announce && GTA.UI) GTA.UI.notify(st.name, 'radio');
    if (GTA.Audio) A.sfx('radio', 0.6);
  };
  Radio.next = function () { Radio.set(Radio.idx + 1, true); };
  Radio.setInCar = function (inCar) {
    if (inCar === Radio.inCar) return;
    Radio.inCar = inCar;
    if (!inCar) { if (Radio.el) Radio.el.pause(); return; }
    const st = GTA.RADIO[Radio.idx];
    if (!st.file && Radio.idx === 0) Radio.set(1, true);
    else Radio.set(Radio.idx, true);
  };
  Radio.toggleMute = function () {
    A.muted = !A.muted;
    if (A.master) A.master.gain.value = A.muted ? 0 : 0.55;
    if (Radio.el) Radio.el.volume = Radio.vol * (A.muted ? 0 : 1);
    return A.muted;
  };
  A.Radio = Radio;
  GTA.Audio = A;
})();
