/* 읽기 모드 — 앱과 내보낸 HTML 파일이 같이 쓰는 모듈 */
(function (g) {
  'use strict';
  const A = g.Assets;
  const h = (t, c, html) => { const e = document.createElement(t); if (c) e.className = c; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--w', e.contentRect.width + 'px'))) : null;

  function applySticker(e, st) {
    e.style.left = st.x * 100 + '%'; e.style.top = st.y * 100 + '%';
    e.style.setProperty('--s', st.s);
    e.style.transform = 'translate(-50%,-50%) rotate(' + st.r + 'deg)';
  }
  function stickerEl(st) { const e = h('div', 'st-sticker'); e.textContent = st.e; e.dataset.id = st.id; applySticker(e, st); return e; }
  function stage(page) {
    const s = h('div', 'stage');
    s.appendChild(h('div', 'st-bg', A.bgSvg(page.bg)));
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
    top.append(ttl, pg);
    const main = h('div', 'rd-main');
    const prev = h('button', 'rd-btn', '◀'); prev.setAttribute('aria-label', '이전 쪽');
    const next = h('button', 'rd-btn', '▶'); next.setAttribute('aria-label', '다음 쪽');
    const view = h('div', 'rd-view'); const track = h('div', 'rd-track'); view.appendChild(track);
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
      sl.appendChild(h('div', 'rd-textwrap', '<p class="rd-text">▶ 옆으로 밀거나 화살표를 눌러 넘겨요</p>'));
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
      tw.style.alignItems = 'center'; tw.style.maxWidth = '90vw'; tw.appendChild(b);
      sl.appendChild(tw); track.appendChild(sl);
    }

    let cur = Math.min(Math.max(opts.start || 0, 0), total - 1);
    let audio = null, playing = null;
    function resetPlay() {
      if (audio) { audio.pause(); audio = null; }
      stopSpeak();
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
      playing = info; info._tts = !!forceTts;
      const btn = forceTts ? info.b2 : info.b1; btn.textContent = '⏹ 멈추기';
      info.tx.classList.add('reading');
      if (info.p.audio && !forceTts) {
        audio = new Audio(info.p.audio);
        const n = info.ss.length;
        audio.ontimeupdate = () => { if (audio && audio.duration && n) hi(info, Math.min(n - 1, Math.floor(audio.currentTime / audio.duration * n))); };
        audio.onended = () => resetPlay();
        audio.onerror = () => resetPlay();
        audio.play().catch(() => resetPlay());
      } else if (TTS.ok) {
        let k = 0; const me = info;
        const step = () => {
          if (playing !== me) return;
          if (k >= me.ss.length) { resetPlay(); return; }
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

    function go(i, noAnim) {
      cur = Math.min(Math.max(i, 0), total - 1);
      resetPlay();
      track.style.transition = noAnim ? 'none' : '';
      track.style.transform = 'translateX(' + (-cur * 100) + '%)';
      pg.textContent = cur === 0 ? '표지' : cur === total - 1 ? '끝' : cur + ' / ' + pages.length;
      prev.disabled = cur === 0; next.disabled = cur === total - 1;
    }
    prev.onclick = () => go(cur - 1); next.onclick = () => go(cur + 1);
    // 밀어서 넘기기
    let d = null;
    view.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; d = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; });
    view.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { d.moved = true; try { view.setPointerCapture(e.pointerId); } catch (x) { } track.style.transition = 'none'; }
      if (d.moved) track.style.transform = 'translateX(calc(' + (-cur * 100) + '% + ' + dx + 'px))';
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, mv = d.moved; d = null;
      if (mv) { go(cur + (dx < -60 ? 1 : dx > 60 ? -1 : 0)); }
    };
    view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
    const key = e => { if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1); };
    document.addEventListener('keydown', key);
    go(cur, true);
    return { go, get index() { return cur; }, destroy() { resetPlay(); document.removeEventListener('keydown', key); root.innerHTML = ''; } };
  }

  g.Reader = { mount, stage, stickerEl, applySticker, sents, speak, stopSpeak, ttsInit, TTS, esc, h };
})(typeof window !== 'undefined' ? window : this);
