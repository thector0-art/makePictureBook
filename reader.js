/* 읽기 모드 — 앱과 내보낸 HTML 파일이 같이 쓰는 모듈 */
(function (g) {
  'use strict';
  const A = g.Assets, Fx = g.Fx || null;
  const h = (t, c, html) => { const e = document.createElement(t); if (c) e.className = c; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--w', e.contentRect.width + 'px'))) : null;

  function applySticker(e, st) {
    e.style.left = st.x * 100 + '%'; e.style.top = st.y * 100 + '%';
    e.style.setProperty('--s', st.s);
    e.style.transform = 'translate(-50%,-50%) rotate(' + st.r + 'deg)';
  }
  function stickerEl(st) { const e = h('div', 'st-sticker'); if (st.img) { const im = document.createElement('img'); im.src = st.img; im.alt = ''; im.draggable = false; e.appendChild(im); } else e.textContent = st.e;
    e.dataset.id = st.id; applySticker(e, st); return e; }
  function stage(page, lite) {
    const s = h('div', 'stage');
    s.appendChild(h('div', 'st-bg', A.bgSvg(page.bg, lite)));
    if (page.drawing) { const im = h('img', 'st-draw'); im.src = page.drawing; im.alt = ''; im.draggable = false; s.appendChild(im); }
    const L = h('div', 'st-layer');
    (page.stickers || []).forEach(st => L.appendChild(stickerEl(st)));
    s.appendChild(L);
    if (RO) RO.observe(s);
    return s;
  }
  function sents(t) {
    const m = String(t || '').match(/[^.!?。…\n]+[.!?。…]*\s*/g);
    return m ? m.map(x => x.trim()).filter(Boolean) : [];
  }

  /* 음성 합성 */
  const TTS = { ok: null, voice: null, cbs: [] };
  function ttsInit(cb) {
    if (cb) { TTS.cbs.push(cb); if (TTS.ok !== null) cb(TTS.ok); }
    if (TTS.started) return; TTS.started = true;
    const fire = () => TTS.cbs.forEach(f => f(TTS.ok));
    if (!('speechSynthesis' in g) || typeof g.SpeechSynthesisUtterance === 'undefined') { TTS.ok = false; fire(); return; }
    const pick = () => {
      const k = speechSynthesis.getVoices().filter(v => /^ko/i.test(String(v.lang).replace('_', '-')));
      if (k.length) { TTS.voice = k[0]; if (TTS.ok !== true) { TTS.ok = true; fire(); } return true; }
      return false;
    };
    if (pick()) return;
    speechSynthesis.addEventListener('voiceschanged', pick);
    setTimeout(() => { if (TTS.ok === null) { TTS.ok = false; fire(); } }, 2500);
  }
  let keep = [];
  function speak(text, o) {
    o = o || {};
    if (!TTS.ok) { o.onend && o.onend(); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; if (TTS.voice) u.voice = TTS.voice; u.rate = o.rate || 0.9; u.pitch = 1.1;
    u.onstart = () => o.onstart && o.onstart();
    u.onend = u.onerror = () => { keep = keep.filter(x => x !== u); o.onend && o.onend(); };
    keep.push(u); speechSynthesis.speak(u);
  }
  function stopSpeak() { try { speechSynthesis.cancel(); } catch (e) { } keep = []; }

  /* book: {title, authors[], coverPage, pages:[{bg,stickers,text,drawing(url),audio(url)}]} */
  function mount(root, book, opts) {
    opts = opts || {};
    root.innerHTML = '';
    const rd = h('div', 'rd');
    const top = h('div', 'rd-top');
    if (opts.onClose) { const c = h('button', 'rd-btn', '✕'); c.setAttribute('aria-label', '닫기'); c.onclick = () => opts.onClose(); top.appendChild(c); }
    const ttl = h('div', 'rd-title', esc(book.title || '이름 없는 책'));
    const pg = h('div', 'rd-pg');
    const auto = h('button', 'rd-btn rd-mini', '🎬'); auto.setAttribute('aria-label', '자동으로 읽기'); auto.title = '자동으로 읽기';
    const snd = h('button', 'rd-btn rd-mini', '🎵'); snd.setAttribute('aria-label', '음악 켜기·끄기'); snd.title = '음악 켜기·끄기';
    top.append(ttl, pg, auto); if (Fx) top.appendChild(snd);
    const main = h('div', 'rd-main');
    const prev = h('button', 'rd-btn', '◀'); prev.setAttribute('aria-label', '이전 쪽');
    const next = h('button', 'rd-btn', '▶'); next.setAttribute('aria-label', '다음 쪽');
    const at = e => g.Rot ? g.Rot.pt(e) : { x: e.clientX, y: e.clientY }; // 화면을 돌려 보여 줄 때의 손가락 자리
    const view = h('div', 'rd-view'); const track = h('div', 'rd-book'); view.appendChild(track);
    main.append(prev, view, next);
    rd.append(top, main);
    if (opts.note) rd.appendChild(h('div', 'rd-ro', esc(opts.note)));
    root.appendChild(rd);

    const pages = book.pages || [];
    const total = pages.length + 2;
    const playBtns = [];
    // 표지
    {
      const cp = pages[book.coverPage || 0] || { bg: 'blank', stickers: [] };
      const sl = h('div', 'rd-slide'); const w = h('div', 'rd-stagewrap'); w.appendChild(stage(cp));
      w.appendChild(h('div', 'rd-cover-title', esc(book.title || '이름 없는 책') + '<small>' + esc((book.authors || []).join(' · ')) + '</small>'));
      sl.appendChild(w);
      sl.appendChild(h('div', 'rd-textwrap', '<p class="rd-text">▶ 책장을 밀거나 화살표를 눌러 넘겨요</p>'));
      track.appendChild(sl);
    }
    pages.forEach((p, i) => {
      const sl = h('div', 'rd-slide'); const w = h('div', 'rd-stagewrap'); w.appendChild(stage(p));
      const tw = h('div', 'rd-textwrap');
      const ss = sents(p.text);
      const tx = h('p', ss.length ? 'rd-text' : 'rd-empty');
      if (ss.length) ss.forEach((s, k) => { const sp = h('span', 'sent'); sp.textContent = s + ' '; tx.appendChild(sp); }); else tx.textContent = '(글이 아직 없어요)';
      tw.appendChild(tx);
      const pl = h('div', 'rd-play');
      const b1 = h('button', 'rd-btn', '🔊 읽어 주기'); pl.appendChild(b1);
      let b2 = null;
      if (p.audio && p.text) { b2 = h('button', 'rd-btn', '🗣️ 글 읽기'); pl.appendChild(b2); }
      tw.appendChild(pl);
      const note = h('div', 'rd-note'); note.hidden = true; tw.appendChild(note);
      sl.append(w, tw); track.appendChild(sl);
      const info = { i: i + 1, p, b1, b2, note, tx, ss };
      playBtns.push(info);
      b1.onclick = () => togglePlay(info, false);
      if (b2) b2.onclick = () => togglePlay(info, true);
    });
    {
      const sl = h('div', 'rd-slide');
      const b = h('button', 'rd-btn', '처음으로 ↺'); b.onclick = () => go(0);
      const tw = h('div', 'rd-textwrap', '<div class="rd-end">끝 🎉<br><small style="font-size:.4em;font-weight:700">지은이: ' + esc((book.authors || []).join(' · ')) + '</small></div>');
      tw.style.alignItems = 'center'; tw.style.maxWidth = 'calc(90 * var(--vw,1vw))'; if (opts.ending) tw.appendChild(h('div', 'rd-ending', opts.ending));
      const bt = h('div', 'rd-play'); bt.style.justifyContent = 'center'; bt.appendChild(b);
      (opts.endActions || []).forEach(a => { const x = h('button', 'rd-btn ' + (a.cls || ''), esc(a.label)); x.onclick = () => { stopAuto(); resetPlay(); a.onClick(); }; bt.appendChild(x); });
      tw.appendChild(bt);
      sl.appendChild(tw); track.appendChild(sl);
    }

    let cur = Math.min(Math.max(opts.start || 0, 0), total - 1);
    let audio = null, playing = null;
    function resetPlay() {
      if (audio) { audio.pause(); audio = null; }
      stopSpeak(); if (Fx) Fx.duck(false);
      if (playing) {
        playing.b1.textContent = '🔊 읽어 주기'; if (playing.b2) playing.b2.textContent = '🗣️ 글 읽기';
        playing.tx.classList.remove('reading'); playing.tx.querySelectorAll('.sent.on').forEach(e => e.classList.remove('on'));
        playing = null;
      }
    }
    function hi(info, k) { const sp = info.tx.querySelectorAll('.sent'); sp.forEach((e, n) => e.classList.toggle('on', n === k)); }
    function togglePlay(info, forceTts) {
      const was = playing === info && playing._tts === !!forceTts;
      resetPlay(); if (was) return;
      playing = info; info._tts = !!forceTts; if (Fx) Fx.duck(true);
      const btn = forceTts ? info.b2 : info.b1; btn.textContent = '⏹ 멈추기';
      info.tx.classList.add('reading');
      if (info.p.audio && !forceTts) {
        audio = new Audio(info.p.audio);
        const n = info.ss.length;
        audio.ontimeupdate = () => { if (audio && audio.duration && n) hi(info, Math.min(n - 1, Math.floor(audio.currentTime / audio.duration * n))); };
        audio.onended = () => { resetPlay(); autoNext(); };
        audio.onerror = () => resetPlay();
        audio.play().catch(() => resetPlay());
      } else if (TTS.ok) {
        let k = 0; const me = info;
        const step = () => {
          if (playing !== me) return;
          if (k >= me.ss.length) { resetPlay(); autoNext(); return; }
          const idx = k++; speak(me.ss[idx], { onstart: () => playing === me && hi(me, idx), onend: step });
        };
        if (!me.ss.length) resetPlay(); else step();
      } else resetPlay();
    }
    function updTts() {
      playBtns.forEach(x => {
        const noAudio = !x.p.audio;
        x.b1.hidden = noAudio && !TTS.ok;
        if (x.b2) x.b2.hidden = !TTS.ok;
        x.note.hidden = !(noAudio && !TTS.ok) || !x.ss.length;
        x.note.textContent = '이 기기에는 읽어 주는 목소리가 없어요. 직접 읽어 주세요.';
      });
    }
    ttsInit(updTts); updTts();

    /* 자동으로 읽기: 한 쪽을 다 읽으면 스스로 넘겨요 */
    let autoOn = false, autoT = null;
    function stopAuto() { autoOn = false; clearTimeout(autoT); auto.classList.remove('on'); }
    function autoNext() { if (!autoOn) return; clearTimeout(autoT); autoT = setTimeout(() => { if (!autoOn) return; if (cur >= total - 1) { stopAuto(); return; } go(cur + 1); autoRead(); }, 1100); }
    function autoRead() {
      clearTimeout(autoT);
      autoT = setTimeout(() => {
        if (!autoOn) return; const info = playBtns[cur - 1];
        if (cur >= total - 1) { stopAuto(); return; }
        if (info && (info.p.audio || (TTS.ok && info.ss.length))) togglePlay(info, false);
        else autoT = setTimeout(autoNext, info ? 3500 : 1200);
      }, 1000);
    }
    auto.onclick = () => { if (autoOn) { stopAuto(); resetPlay(); return; } autoOn = true; auto.classList.add('on'); if (cur >= total - 1) go(0); resetPlay(); autoRead(); };
    const updSnd = () => { snd.classList.toggle('off', !(Fx && Fx.Sound.on)); };
    snd.onclick = () => { Fx.setOn(!Fx.Sound.on); updSnd(); }; updSnd();

    /* 책장 넘기기: 낱장이 왼쪽 묶음을 축으로 돌아가요 */
    const slides = Array.from(track.children);
    slides.forEach((sl, i) => { sl.style.zIndex = total - i; sl.appendChild(h('div', 'rd-shade')); });
    let live = null, liveI = -1, settle = null, ended = false;
    const bgOf = i => (i > 0 && i < total - 1 ? pages[i - 1] : pages[book.coverPage || 0] || {}).bg || 'blank';
    function pose(i, a) { // a: 0 펼침 ~ 1 넘어감
      const sl = slides[i]; sl.style.transform = a <= 0 ? 'none' : `rotateY(${-180 * a}deg)`;
      sl.lastChild.style.opacity = a > 0 && a < 1 ? Math.sin(a * Math.PI) * .55 : 0;
    }
    function shown(set) { slides.forEach((sl, i) => { sl.style.visibility = set.includes(i) ? 'visible' : 'hidden'; }); }
    function enliven() {
      if (liveI === cur) return; if (live) live.stop(); live = null; liveI = cur;
      slides.forEach((sl, i) => sl.classList.toggle('live', i === cur));
      const st = slides[cur].querySelector('.stage'); if (Fx && st) live = Fx.alive(st, bgOf(cur));
      if (cur === total - 1 && !ended) { ended = true; if (Fx) { Fx.sfx('end'); Fx.confetti(rd); } }
    }
    function rest() { clearTimeout(settle); slides.forEach((sl, i) => { sl.style.transition = 'none'; pose(i, i < cur ? 1 : 0); }); shown([cur]); enliven(); }
    function go(i, noAnim) {
      const from = cur; cur = Math.min(Math.max(i, 0), total - 1);
      resetPlay();
      pg.textContent = cur === 0 ? '표지' : cur === total - 1 ? '끝' : cur + ' / ' + pages.length;
      prev.disabled = cur === 0; next.disabled = cur === total - 1;
      if (Fx && !noAnim) Fx.play(bgOf(cur));
      const flat = noAnim || (g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (flat || from === cur) { if (from === cur && !noAnim) snapBack(); else rest(); return; }
      if (Fx) Fx.sfx('page');
      const leaf = cur > from ? from : cur; // 돌아가는 낱장
      turn(leaf, cur > from ? 1 : 0, from);
    }
    function turn(leaf, to, from) {
      clearTimeout(settle);
      slides.forEach((sl, i) => { if (i !== leaf) { sl.style.transition = 'none'; pose(i, i < Math.max(cur, leaf + 1) && i !== cur ? 1 : 0); } });
      const sl = slides[leaf]; if (!sl._drag) { sl.style.transition = 'none'; pose(leaf, to ? 0 : 1); } sl._drag = false;
      shown([leaf, cur, from]); void sl.offsetWidth;
      sl.style.transition = 'transform .75s cubic-bezier(.35,.1,.25,1)'; sl.lastChild.style.transition = 'opacity .37s'; sl.lastChild.style.opacity = .45;
      sl.style.transform = to ? 'rotateY(-180deg)' : 'rotateY(0deg)';
      setTimeout(() => { sl.lastChild.style.opacity = 0; }, 380);
      settle = setTimeout(rest, 780);
    }
    function snapBack() { [cur, cur - 1].forEach(i => { const sl = slides[i]; if (!sl || !sl._drag) return; sl._drag = false; sl.style.transition = 'transform .3s'; sl.style.transform = i === cur ? 'rotateY(0deg)' : 'rotateY(-180deg)'; }); clearTimeout(settle); settle = setTimeout(rest, 320); }
    prev.onclick = () => { stopAuto(); go(cur - 1); }; next.onclick = () => { stopAuto(); go(cur + 1); };
    // 손가락으로 책장을 잡고 넘기기
    let d = null;
    view.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; d = { x: at(e).x, y: at(e).y, id: e.pointerId, moved: false, w: view.clientWidth || 1 }; });
    view.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = at(e).x - d.x;
      if (!d.moved && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(at(e).y - d.y)) { d.moved = true; stopAuto(); rest(); try { view.setPointerCapture(e.pointerId); } catch (x) { } }
      if (!d.moved) return;
      const f = Math.min(.98, Math.abs(dx) / d.w * 1.2);
      if (dx < 0 && cur < total - 1) { shown([cur, cur + 1]); pose(cur, f); slides[cur]._drag = true; }
      else if (dx > 0 && cur > 0) { pose(cur, 0); shown([cur, cur - 1]); pose(cur - 1, 1 - f); slides[cur - 1]._drag = true; }
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.type === 'pointercancel' ? 0 : at(e).x - d.x, mv = d.moved; d = null;
      if (mv) go(cur + (dx < -60 ? 1 : dx > 60 ? -1 : 0));
    };
    view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
    const key = e => { if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1); };
    document.addEventListener('keydown', key);
    go(cur, true); if (Fx) Fx.play(bgOf(cur));
    return { go, get index() { return cur; }, destroy() { stopAuto(); resetPlay(); clearTimeout(settle); if (live) live.stop(); if (Fx) Fx.hush(); document.removeEventListener('keydown', key); root.innerHTML = ''; } };
  }

  g.Reader = { mount, stage, stickerEl, applySticker, sents, speak, stopSpeak, ttsInit, TTS, esc, h };
})(typeof window !== 'undefined' ? window : this);
