/* 살아 움직이는 책: 배경마다 다른 움직임(캔버스)과 기기 안에서 만드는 음악·효과음. 앱과 내보낸 책 파일이 같이 써요. */
(function (g) {
  'use strict';
  const calm = () => g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  /* ---------- 움직이는 배경 ---------- */
  // 종류: [모양, 개수]
  const KINDS = {
    forest: [['leaf', 7, ['#8fcf7a', '#b9dc7c']], ['glow', 6, ['#fff3b0']]], sea: [['glint', 16], ['gull', 3]], space: [['twinkle', 26], ['shoot', 1]],
    room: [['dust', 16]], school: [['petal', 9, ['#ffc3d8', '#ffdbe8']]], castle: [['petal', 6, ['#ffd98a', '#ffc3d8']], ['twinkle', 8]],
    meadow: [['fly', 4, ['#ff9fc0', '#ffcf5c', '#b9a2f5', '#8fd0f5']], ['petal', 6, ['#fff', '#ffc3d8']]], snow: [['snow', 46]], city: [['gull', 3], ['dust', 6]],
    undersea: [['bubble', 18], ['glow', 5, ['#d8fbff']]], cave: [['twinkle', 14], ['glow', 9, ['#c9f7ff', '#f8d4ff']]], jungle: [['glow', 9, ['#f4ffb0']], ['leaf', 6, ['#7cc98a', '#cfe88a']]],
    desert: [['sand', 26]], candy: [['sprinkle', 20, ['#ff9fc0', '#8ec9ff', '#ffd35c', '#a8e08f']]], night: [['twinkle', 20], ['glow', 10, ['#fff2a0']], ['shoot', 1]],
    cloud: [['puff', 5], ['twinkle', 8]], farm: [['fly', 3, ['#fff', '#ffcf5c', '#ff9fc0']], ['dust', 8]], volcano: [['ember', 24]], park: [['petal', 8, ['#ffc3d8', '#fff']], ['fly', 2, ['#b9a2f5', '#ffcf5c']]],
    station: [['steam', 7], ['twinkle', 10]], kitchen: [['steam', 6], ['dust', 6]], library: [['dust', 18], ['glow', 4, ['#fff0b8']]], autumn: [['leaf', 16, ['#e8824f', '#f0b04c', '#d9634c']]],
  };
  const make = {
    any(k, c) { return { k, c, x: rand(0, 400), y: rand(0, 300), r: rand(.6, 1.4), a: rand(0, TAU), v: rand(.6, 1.4), t: rand(0, 20) }; },
  };
  const wrap = p => { if (p.x < -20) p.x = 420; if (p.x > 420) p.x = -20; if (p.y > 312) { p.y = -12; p.x = rand(0, 400); } if (p.y < -14) { p.y = 312; p.x = rand(0, 400); } };
  const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  function soft(c, x, y, r, col, a) { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
  const full = h => h.length === 4 ? '#' + h.slice(1).split('').map(x => x + x).join('') : h;
  function star4(c, x, y, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * TAU / 8, R = i % 2 ? r * .28 : r; c.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } c.closePath(); c.fill(); }
  const draw = {
    snow(c, p, d) { p.y += d * 16 * p.v; p.x += Math.sin(p.t) * d * 9; c.fillStyle = '#fff'; c.globalAlpha = .85; dot(c, p.x, p.y, 1.9 * p.r); },
    petal(c, p, d) { p.y += d * 13 * p.v; p.x += (6 + Math.sin(p.t) * 12) * d; c.globalAlpha = .85; c.fillStyle = p.c; c.save(); c.translate(p.x, p.y); c.rotate(p.a + p.t); c.scale(1, .55 + .4 * Math.sin(p.t * 1.7)); c.beginPath(); c.ellipse(0, 0, 4.2 * p.r, 2.6 * p.r, 0, 0, TAU); c.fill(); c.restore(); },
    leaf(c, p, d) { p.y += d * 15 * p.v; p.x += Math.sin(p.t) * d * 20; c.globalAlpha = .9; c.fillStyle = p.c; c.save(); c.translate(p.x, p.y); c.rotate(Math.sin(p.t) * 1.1 + p.a); c.beginPath(); c.moveTo(-6 * p.r, 0); c.quadraticCurveTo(0, -5 * p.r, 6 * p.r, 0); c.quadraticCurveTo(0, 5 * p.r, -6 * p.r, 0); c.fill(); c.restore(); },
    glow(c, p, d) { p.x += Math.sin(p.t * .7 + p.a) * d * 9; p.y += Math.cos(p.t * .5 + p.a) * d * 7; soft(c, p.x, p.y, 9 * p.r, full(p.c), .35 + .5 * Math.abs(Math.sin(p.t * .9))); },
    twinkle(c, p) { if (!p.s) { p.s = 1; p.y = rand(6, 170); } c.globalAlpha = Math.pow(Math.abs(Math.sin(p.t * .8)), 3); c.fillStyle = '#fffbe0'; star4(c, p.x, p.y, 4.4 * p.r); },
    shoot(c, p, d) { if (p.w == null) p.w = rand(1, 5); p.w -= d; if (p.w > 0) return; const q = -p.w / 1.1; if (q > 1) { p.w = rand(4, 10); p.sx = rand(150, 380); p.sy = rand(10, 70); return; } const x = (p.sx || 330) - q * 150, y = (p.sy || 26) + q * 62; c.globalAlpha = Math.sin(q * Math.PI); const l = c.createLinearGradient(x, y, x + 46, y - 19); l.addColorStop(0, '#fff'); l.addColorStop(1, '#ffffff00'); c.strokeStyle = l; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 46, y - 19); c.stroke(); },
    dust(c, p, d) { p.y -= d * 3 * p.v; p.x += Math.sin(p.t * .4) * d * 5; c.globalAlpha = .25 + .35 * Math.abs(Math.sin(p.t * .6)); c.fillStyle = '#fffbe6'; dot(c, p.x, p.y, 1.5 * p.r); },
    bubble(c, p, d) { p.y -= d * 20 * p.v; p.x += Math.sin(p.t * 1.6) * d * 9; c.globalAlpha = .75; c.strokeStyle = '#fff'; c.lineWidth = .9; c.beginPath(); c.arc(p.x, p.y, 4 * p.r, 0, TAU); c.stroke(); c.fillStyle = '#fff'; dot(c, p.x - 1.3 * p.r, p.y - 1.4 * p.r, .8 * p.r); },
    glint(c, p) { if (!p.s) { p.s = 1; p.y = rand(152, 292); } p.x += Math.sin(p.t * .5) * .08; c.globalAlpha = .75 * Math.pow(Math.abs(Math.sin(p.t)), 2); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(p.x, p.y, 9 * p.r, 1.1, 0, 0, TAU); c.fill(); },
    gull(c, p, d) { if (!p.s) { p.s = 1; p.y = rand(24, 92); } p.x += d * 11 * p.v; const f = Math.sin(p.t * 5) * 4, r = p.r; c.globalAlpha = .8; c.strokeStyle = '#6b7488'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x - 8 * r, p.y - f); c.quadraticCurveTo(p.x - 3 * r, p.y - 4, p.x, p.y); c.quadraticCurveTo(p.x + 3 * r, p.y - 4, p.x + 8 * r, p.y - f); c.stroke(); },
    fly(c, p, d) { if (!p.s) { p.s = 1; p.y = rand(130, 270); p.y0 = p.y; } p.x += d * 14 * p.v; p.y = p.y0 + Math.sin(p.t * 1.3) * 22; const w = .25 + .75 * Math.abs(Math.sin(p.t * 7)); c.globalAlpha = .95; c.save(); c.translate(p.x, p.y); c.rotate(.25); c.fillStyle = p.c; for (const s of [-1, 1]) { c.save(); c.scale(s * w, 1); c.beginPath(); c.ellipse(4.4, -2.4, 4.6, 3.6, -.5, 0, TAU); c.ellipse(3.6, 3, 3.2, 2.6, .5, 0, TAU); c.fill(); c.restore(); } c.fillStyle = '#6b5443'; c.beginPath(); c.ellipse(0, 0, .9, 4.6, 0, 0, TAU); c.fill(); c.restore(); },
    sand(c, p, d) { if (!p.s) { p.s = 1; p.y = rand(170, 295); } p.x += d * 46 * p.v; c.globalAlpha = .4; c.fillStyle = '#fff0cc'; c.beginPath(); c.ellipse(p.x, p.y + Math.sin(p.t) * 3, 6 * p.r, .8, 0, 0, TAU); c.fill(); },
    sprinkle(c, p, d) { p.y += d * 17 * p.v; c.globalAlpha = .9; c.strokeStyle = p.c; c.lineWidth = 2.4; c.lineCap = 'round'; const a = p.a + p.t; c.beginPath(); c.moveTo(p.x - Math.cos(a) * 3, p.y - Math.sin(a) * 3); c.lineTo(p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3); c.stroke(); },
    puff(c, p, d) { if (!p.s) { p.s = 1; p.y = rand(40, 250); } p.x += d * 6 * p.v; soft(c, p.x, p.y, 42 * p.r, '#ffffff', .6); soft(c, p.x + 26, p.y + 6, 30 * p.r, '#ffffff', .5); },
    ember(c, p, d) { if (!p.s || p.l <= 0) { p.l = rand(1.5, 4); p.l0 = p.l; p.x = 200 + rand(-22, 22); p.y = 80; p.vx = rand(-18, 18); p.s = 1; } p.l -= d; p.x += p.vx * d; p.y -= d * 20 * p.v; c.globalAlpha = Math.max(0, p.l / p.l0); c.fillStyle = p.r > 1 ? '#ffb347' : '#ff6b3d'; dot(c, p.x, p.y, 2.1 * p.r); },
    steam(c, p, d) { if (!p.s || p.l <= 0) { p.l = rand(2, 5); p.l0 = p.l; p.s = 1; p.x = 273 + rand(-26, 26); p.y = 154; } p.l -= d; p.y -= d * 14 * p.v; p.x += Math.sin(p.t) * d * 6; soft(c, p.x, p.y, 13 * p.r * (1.5 - p.l / p.l0 * .7), '#ffffff', .4 * Math.sin(Math.PI * p.l / p.l0)); },
  };
  function alive(stageEl, bg) {
    const spec = KINDS[bg]; if (!spec || calm()) return { stop() { } };
    const cv = document.createElement('canvas'); cv.className = 'st-fx'; cv.width = 800; cv.height = 600;
    const after = stageEl.querySelector('.st-bg'); after.after(cv);
    const c = cv.getContext('2d'); const ps = [];
    spec.forEach(([k, n, cols]) => { for (let i = 0; i < n; i++) ps.push(make.any(k, cols && cols[i % cols.length])); });
    let raf, last = 0, on = true;
    const step = t => {
      if (!on) return; raf = requestAnimationFrame(step);
      if (t - last < 32) return; // 초당 30장이면 충분해요
      const d = Math.min(.1, (t - last) / 1000 || .03); last = t;
      c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 400, 300);
      ps.forEach(p => { p.t += d; wrap(p); draw[p.k](c, p, d); }); c.globalAlpha = 1;
    };
    raf = requestAnimationFrame(step);
    return { stop() { on = false; cancelAnimationFrame(raf); cv.remove(); } };
  }

  /* ---------- 소리 ---------- */
  const Sound = { on: true };
  try { Sound.on = localStorage.getItem('pb-sound') !== '0'; } catch (e) { }
  let ac, master, music, noiseBuf;
  function ctx() {
    if (!ac) {
      const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return null;
      try { ac = new AC(); } catch (e) { return null; }
      master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
      music = ac.createGain(); music.gain.value = .5; music.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => { });
    return ac;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function note(m, t, len, vol, type, out) {
    const o = ac.createOscillator(), v = ac.createGain(); o.type = type || 'triangle'; o.frequency.value = hz(m);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vol, t + .012); v.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(v); v.connect(out || master); o.start(t); o.stop(t + len + .05);
  }
  function pad(ms, t, len, vol) {
    ms.forEach(m => { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(m); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + len * .35); v.gain.linearRampToValueAtTime(0, t + len * 1.1); o.connect(v); v.connect(music); o.start(t); o.stop(t + len * 1.15); });
  }
  function swish(t, len, vol, f0, f1) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vol, t + len * .3); v.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(v); v.connect(master); s.start(t); s.stop(t + len);
  }
  function sfx(k) {
    if (!Sound.on || !ctx()) return; const t = ac.currentTime + .01;
    if (k === 'page') { swish(t, .38, .28, 700, 3200); swish(t + .26, .14, .14, 2400, 900); }
    else if (k === 'pop') { note(76, t, .12, .22, 'sine'); note(83, t + .05, .14, .18, 'sine'); }
    else if (k === 'good') [72, 76, 79, 84].forEach((m, i) => note(m, t + i * .08, .4, .2));
    else if (k === 'no') { note(62, t, .22, .16, 'sine'); note(59, t + .14, .3, .14, 'sine'); }
    else if (k === 'magic') [84, 88, 91, 96, 100, 103].forEach((m, i) => note(m, t + i * .055, .5, .1, 'sine'));
    else if (k === 'end') [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => note(m, t + i * .11, .9, .17));
  }
  // 분위기마다 화음 네 개를 돌리고, 그 위에 오르골처럼 음을 골라 얹어요
  const MOODS = {
    calm: { bpm: 72, ch: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], up: 12, dens: .5 },
    happy: { bpm: 104, ch: [[60, 64, 67], [65, 69, 72], [55, 59, 62], [60, 64, 67]], up: 12, dens: .72 },
    adv: { bpm: 96, ch: [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]], up: 12, dens: .66 },
    night: { bpm: 60, ch: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], up: 24, dens: .42 },
    sea: { bpm: 66, ch: [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], up: 12, dens: .5 },
  };
  const MOOD_OF = { forest: 'calm', sea: 'sea', undersea: 'sea', space: 'night', night: 'night', cave: 'night', station: 'night', room: 'calm', library: 'calm', snow: 'calm', autumn: 'calm', blank: 'calm', cloud: 'calm', school: 'happy', meadow: 'happy', candy: 'happy', farm: 'happy', park: 'happy', kitchen: 'happy', city: 'happy', castle: 'adv', jungle: 'adv', desert: 'adv', volcano: 'adv' };
  let mood = null, tm = null, nextT = 0, beat = 0;
  function tick() {
    if (!ac || !mood) return; const M = MOODS[mood], q = 60 / M.bpm / 2;
    if (nextT < ac.currentTime - .5) nextT = ac.currentTime + .1;
    while (nextT < ac.currentTime + .4) {
      const i = beat % 32, ch = M.ch[Math.floor(i / 8)];
      if (i % 8 === 0) { pad(ch.map(m => m - 12), nextT, q * 8, .055); note(ch[0] - 24, nextT, q * 6, .1, 'sine', music); }
      if (i % 4 === 0 || Math.random() < M.dens) { const m = ch[[0, 1, 2, 1, 2, 0, 2, 1][i % 8]] + M.up; note(m, nextT, 1.3, i % 4 ? .07 : .11, 'triangle', music); if (i % 8 === 0) note(m + 12, nextT, 1.6, .035, 'sine', music); }
      beat++; nextT += q;
    }
  }
  function play(bg) {
    const m = MOOD_OF[bg] || 'calm'; Sound.want = bg;
    if (!Sound.on || !ctx()) return;
    if (m !== mood) { mood = m; beat = 0; nextT = ac.currentTime + .15; }
    if (!tm) tm = setInterval(tick, 120);
  }
  function hush() { mood = null; clearInterval(tm); tm = null; Sound.want = null; }
  function duck(d) { if (ac && music) music.gain.setTargetAtTime(d ? .13 : .5, ac.currentTime, .25); }
  function setOn(v) { Sound.on = v; try { localStorage.setItem('pb-sound', v ? '1' : '0'); } catch (e) { } const w = Sound.want; if (!v) { hush(); Sound.want = w; } else if (w) play(w); }
  // 화면이 꺼지거나 다른 앱으로 가면 음악도 쉬어요
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => { }); else if (Sound.want) ac.resume().catch(() => { }); });
  document.addEventListener('pointerdown', () => { if (ac && ac.state === 'suspended') ac.resume().catch(() => { }); }, true);

  function confetti(root) {
    if (calm()) return; const b = document.createElement('div'); b.className = 'fx-conf'; const cs = ['#f6a9c9', '#f9d77e', '#93d3e6', '#bde38f', '#b89cf0', '#f7a978'];
    for (let i = 0; i < 46; i++) { const e = document.createElement('i'); e.style.cssText = `left:${rand(0, 100)}%;background:${cs[i % 6]};animation-delay:${rand(0, .9)}s;animation-duration:${rand(2, 3.8)}s;--dx:${rand(-90, 90)}px;border-radius:${i % 3 ? '3px' : '50%'}`; b.appendChild(e); }
    root.appendChild(b); setTimeout(() => b.remove(), 5000);
  }
  g.Fx = { alive, Sound, sfx, play, hush, duck, setOn, confetti, KINDS };
})(typeof window !== 'undefined' ? window : this);
