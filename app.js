/* 함께 만드는 그림책 — 핵심: 저장, 책장, 만들기 화면 */
(function (g) {
  'use strict';
  const A = g.Assets, Rd = g.Reader;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const h = Rd.h, esc = Rd.esc;
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const pick = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  const COLORS = ['#5b4636', '#b07d5b', '#f08a84', '#f7a978', '#f9d77e', '#bde38f', '#7cc4a0', '#93d3e6', '#8eaaf0', '#b89cf0', '#f6a9c9', '#ffffff'];
  const SIZES = [6, 14, 28];
  const BASE = ['write', 'idea', 'draw'];
  const ROLES = { idea: { icon: '💡', name: '이야기' }, draw: { icon: '🎨', name: '그림' }, write: { icon: '✍️', name: '글' } };
  const ORDER = ['idea', 'draw', 'write'];
  const DEFAULTS = { players: [{ name: '시우', age: 10, color: '#7fa6e6' }, { name: '연우', age: 6, color: '#ee99bd' }, { name: '린우', age: 5, color: '#f2b36b' }], voiceGuide: true, longBook: false, aiUrl: '', aiPass: '', magicPerDay: 15, magicUse: { d: '', n: 0 } };
  const OLD_COLORS = { '#3b82f6': '#7fa6e6', '#ec4899': '#ee99bd', '#f59e0b': '#f2b36b' };

  const S = { settings: null, books: [], book: null, pi: 0, turn: 'idea', tool: 'brush', size: 1, color: COLORS[0], ops: [], redo: [], baseInk: false, inkDirty: false, dirty: false, selId: null, rec: null, audio: null, loadTok: 0 };

  /* ---------- IndexedDB ---------- */
  let _db;
  function db() {
    if (_db) return _db;
    _db = new Promise((res, rej) => {
      const r = indexedDB.open('ourbook', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('books', { keyPath: 'id' }); d.createObjectStore('meta', { keyPath: 'k' }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return _db;
  }
  async function dbReq(store, mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); const r = fn(t.objectStore(store));
      t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error || (r && r.error)); t.onabort = () => rej(t.error);
    });
  }
  const dbAll = s => dbReq(s, 'readonly', o => o.getAll());
  const dbPut = (s, v) => dbReq(s, 'readwrite', o => o.put(v));
  const dbDel = (s, k) => dbReq(s, 'readwrite', o => o.delete(k));
  async function loadSettings() {
    const r = await dbReq('meta', 'readonly', o => o.get('settings'));
    S.settings = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), r ? r.v : {});
    delete S.settings.aiKey; delete S.settings.aiModel; delete S.settings.aiOn; // 예전 유료(Claude API) 설정은 지워요
    S.settings.players.forEach(p => { if (OLD_COLORS[p.color]) p.color = OLD_COLORS[p.color]; });
  }
  const saveSettings = () => dbPut('meta', { k: 'settings', v: S.settings });

  /* ---------- 공통 도구 ---------- */
  const urls = new WeakMap();
  const urlOf = b => { if (!b) return null; if (!urls.has(b)) urls.set(b, URL.createObjectURL(b)); return urls.get(b); };
  const rdPage = p => ({ bg: p.bg, stickers: p.stickers, text: p.text, drawing: urlOf(p.drawing), audio: urlOf(p.audio) });
  const toReader = b => ({ title: b.title, authors: b.authors, coverPage: b.coverPage || 0, pages: b.pages.map(rdPage) });
  function modal(html, cls) {
    const back = h('div', 'mback'); const m = h('div', 'modal ' + (cls || ''), html);
    back.appendChild(m); $('#modal-root').appendChild(back);
    return { el: m, close: () => back.remove(), back };
  }
  function confirmBox(title, msg, ok, cb, cancel) {
    const m = modal(`<h2>${title}</h2><p>${msg}</p><div class="acts"><button class="btn" data-n>${cancel || '취소'}</button><button class="btn primary" data-y>${ok}</button></div>`);
    $('[data-n]', m.el).onclick = m.close; $('[data-y]', m.el).onclick = () => { m.close(); cb(); };
    return m;
  }
  let toastT;
  function toast(msg, ms) { $$('.toast').forEach(e => e.remove()); const t = h('div', 'toast'); t.textContent = msg; document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), ms || 3000); }
  function show(name) { $$('.screen').forEach(s => s.hidden = s.id !== 'screen-' + name); }
  const curPage = () => S.book.pages[S.pi];
  const nPages = () => S.book.pages.length;
  const isEasy = b => { b = b || S.book; return !!(b && b.mode === 'easy'); };
  const storyOf = b => (g.Stories || []).find(s => s.id === (b || S.book).story);
  const spage = (p, b) => { const s = storyOf(b); return s && s.pages[p.sp != null ? p.sp : 0]; };
  const Q = i => isEasy() ? { s: (spage(S.book.pages[i]) || { s: 1 }).s } : A.QS[nPages()][i];
  function playerFor(role, p) { const o = (p && p.offset) || 0; for (let i = 0; i < 3; i++) if (BASE[(i + o) % 3] === role) return S.settings.players[i]; }
  // 쉬운 모드: 쪽마다 그리는 사람이 한 명씩 돌아가요 (막내부터)
  function drawer(i) { const pl = S.settings.players, ord = [2, 1, 0]; const p = S.book.pages[i == null ? S.pi : i]; return pl[ord[((i == null ? S.pi : i) + ((p && p.offset) || 0)) % 3]]; }
  function newPage() { return { id: uid(), bg: 'blank', stickers: [], drawing: null, text: '', checks: [0, 0, 0], audio: null, audioType: '', idea: null, word: '', offset: 0, cards: null, cardPool: '' }; }
  function newBook(n) { return { id: uid(), title: '', authors: [], pageCount: n, created: Date.now(), updated: Date.now(), pages: Array.from({ length: n }, newPage), coverPage: 0, finished: false, dice: null }; }
  function newStoryBook(st) {
    const b = newBook(st.pages.length); b.mode = 'easy'; b.story = st.id; b.title = st.title;
    b.pages.forEach((p, i) => { p.sp = i; p.bg = st.pages[i].bg; p.choice = null; });
    return b;
  }

  /* ---------- 저장 ---------- */
  let saveChain = Promise.resolve(), debT;
  function canvasBlob() {
    const cv = $('#cv');
    return new Promise(res => cv.toBlob(b => res(b), 'image/webp', 0.85));
  }
  async function doSave() {
    const b = S.book; if (!b) return;
    const p = b.pages[S.pi];
    if (S.inkDirty && p) { S.inkDirty = false; p.drawing = (S.ops.length || S.baseInk) ? await canvasBlob() : null; }
    b.updated = Date.now();
    await dbPut('books', b);
    S.dirty = false;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    renderMap();
  }
  function saveNow() {
    saveChain = saveChain.then(doSave).catch(e => {
      console.warn('save failed', e);
      if (e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message)))) {
        const m = modal('<h2>저장 공간이 부족해요 😢</h2><p>오래된 책을 먼저 <b>나누기</b>로 내보낸 뒤 지워 주세요. 그러면 새 그림을 저장할 수 있어요.</p><div class="acts"><button class="btn primary">알겠어요</button></div>');
        $('button', m.el).onclick = m.close;
      } else toast('저장하지 못했어요: ' + (e && e.message));
    });
    return saveChain;
  }
  function markDirty() { S.dirty = true; clearTimeout(debT); debT = setTimeout(() => S.dirty && saveNow(), 5000); }
  setInterval(() => { if (S.dirty && S.book && !$('#screen-edit').hidden) saveNow(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.book && S.dirty) saveNow(); });
  addEventListener('pagehide', () => { if (S.book && S.dirty) saveNow(); });

  /* ---------- 말 안내 ---------- */
  function say(t) {
    if (!S.settings.voiceGuide || !S.book || $('#screen-edit').hidden) return;
    const pl = isEasy() ? drawer() : playerFor(S.turn, curPage()); if (!pl || pl.age > 7) return;
    if (Rd.TTS.ok) { Rd.stopSpeak(); Rd.speak(t, { rate: 1 }); }
  }
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-say]'); if (b) say(b.dataset.say); }, true);

  /* ---------- 책장 ---------- */
  async function renderShelf() {
    S.books = (await dbAll('books')).sort((a, b) => b.updated - a.updated);
    const sh = $('#shelf'); sh.innerHTML = '';
    if (!S.books.length) sh.appendChild(h('div', 'empty', '아직 책이 없어요.<br>✨ 새 책 만들기를 눌러 봐요!'));
    S.books.forEach(b => {
      const el = h('button', 'book');
      const c = h('div', 'cvr'); c.appendChild(Rd.stage(rdPage(b.pages[b.coverPage || 0] || newPage())));
      el.appendChild(c);
      el.appendChild(h('div', '', esc(b.title || '이름 없는 책') + `<small>${b.finished ? '완성 · ' : '만드는 중 · '}${b.pages.length}쪽${isEasy(b) ? ' · 이야기 고르기' : ''}</small>`));
      el.onclick = () => bookMenu(b);
      sh.appendChild(el);
    });
    show('shelf');
  }
  function bookMenu(b) {
    const m = modal(`<h2>${esc(b.title || '이름 없는 책')}</h2><div class="acts" style="justify-content:stretch;flex-wrap:wrap">
      <button class="btn primary grow" data-a="read">📖 읽기</button><button class="btn grow" data-a="edit">✏️ 이어 만들기</button>
      <button class="btn grow" data-a="share">📤 나누기</button><button class="btn grow" data-a="del">🗑 지우기</button></div><div class="acts"><button class="btn" data-a="x">닫기</button></div>`);
    m.el.onclick = e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return; m.close();
      if (a === 'read') openRead(b); else if (a === 'edit') editBook(b, 0);
      else if (a === 'share') g.App.openShare(b);
      else if (a === 'del') confirmBox('책을 지울까요?', '「' + esc(b.title || '이름 없는 책') + '」을(를) 지우면 되돌릴 수 없어요. 먼저 나누기로 내보내 두었나요?', '지울래요', async () => { await dbDel('books', b.id); renderShelf(); });
    };
  }

  /* ---------- 새 책 ---------- */
  function newBookFlow() {
    const m = modal(`<h2>어떻게 만들까요?</h2><div class="modes">
      <button class="mode easy" data-m="easy"><b>📚</b><span>이야기 골라서 만들기</span><small>준비된 이야기에서 문장을 고르고 그림만 그려요. 금방 완성돼요!</small></button>
      <button class="mode" data-m="free"><b>✏️</b><span>우리가 직접 만들기</span><small>주사위로 이야기를 정하고, 말하고, 글도 직접 써요.</small></button></div>
      <div class="acts"><button class="btn" data-m="x">취소</button></div>`);
    m.el.onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b) return; m.close();
      if (b.dataset.m === 'easy') storyPicker(); else if (b.dataset.m === 'free') freeBookFlow();
    };
  }
  function storyPicker() {
    let cat = 'all';
    const all = g.Stories || [], cats = [{ id: 'all', name: '모두', e: '✨' }].concat(g.StoryCats || []);
    const m = modal('<h2>📚 어떤 이야기를 만들까요?</h2><div class="cats"></div><div class="stories"></div><div class="acts"><button class="btn" data-x>취소</button><button class="btn primary" data-rnd>🎲 아무거나 골라 줘</button></div>', 'wide');
    const cbox = $('.cats', m.el), box = $('.stories', m.el);
    const start = async st => {
      m.close(); const bk = newStoryBook(st); await dbPut('books', bk).catch(() => { }); S.book = bk;
      await editBook(bk, 0);
      hint(`「${st.title}」 시작! 문장을 고르고 그림을 그려요 🎨`, 6000);
    };
    const list = () => all.filter(st => cat === 'all' || st.cat === cat);
    const drawCats = () => {
      cbox.innerHTML = '';
      cats.forEach(c => { const b = h('button', 'cat-chip' + (cat === c.id ? ' on' : ''), `${c.e} ${esc(c.name)}`); b.dataset.say = c.name; b.onclick = () => { cat = c.id; drawCats(); drawList(); }; cbox.appendChild(b); });
    };
    const drawList = () => {
      box.innerHTML = '';
      list().forEach(st => {
        const b = h('button', 'story', `<b>${st.e}</b><span>${esc(st.title)}</span>`); b.style.setProperty('--c', st.color);
        b.dataset.say = st.title; b.onclick = () => start(st);
        box.appendChild(b);
      });
    };
    drawCats(); drawList();
    $('[data-x]', m.el).onclick = m.close;
    $('[data-rnd]', m.el).onclick = () => start(pick(list(), 1)[0]);
  }
  async function freeBookFlow() {
    const b = newBook(S.settings.longBook ? 8 : 5); await dbPut('books', b).catch(() => { }); S.book = b;
    await editBook(b, 0);
    openDice(true);
  }
  function openDice(first) {
    const b = S.book;
    let cur = b.dice || { who: null, where: null, problem: null };
    const roll = k => { cur[k] = pick(A.POOLS[k], 1)[0]; };
    if (!cur.who) { roll('who'); roll('where'); roll('problem'); }
    const m = modal(`<h2>🎲 이야기 주사위</h2><p>카드를 눌러 하나씩 다시 굴리거나, 한꺼번에 굴려 봐요. 마음에 드는 카드로 이야기를 시작해요!</p>
      <div class="dice"></div><div class="acts"><button class="btn" data-r>🎲 모두 다시 굴리기</button><button class="btn primary" data-ok>${first ? '이걸로 시작!' : '닫기'}</button>${first ? '<button class="btn" data-skip>건너뛰기</button>' : ''}</div>`);
    const labels = { who: '누가', where: '어디서', problem: '무슨 일이' };
    const dd = $('.dice', m.el);
    const draw = (spin) => {
      dd.innerHTML = '';
      ['who', 'where', 'problem'].forEach(k => {
        const d = h('button', 'die' + (spin === true || spin === k ? ' roll' : ''), `<small>${labels[k]}</small><b>${cur[k].e}</b>${cur[k].t}`);
        d.onclick = () => { roll(k); draw(k); say('다시 굴려요'); };
        dd.appendChild(d);
      });
    };
    draw(true);
    $('[data-r]', m.el).onclick = () => { ['who', 'where', 'problem'].forEach(roll); draw(true); };
    $('[data-ok]', m.el).onclick = () => { b.dice = cur; m.close(); markDirty(); saveNow(); renderSide(); };
    const sk = $('[data-skip]', m.el); if (sk) sk.onclick = m.close;
  }

  /* ---------- 만들기 화면 ---------- */
  const cv = () => $('#cv');
  const ctx = () => cv().getContext('2d', { willReadFrequently: true });
  const base = document.createElement('canvas'); base.width = 1200; base.height = 900;
  const bctx = base.getContext('2d', { willReadFrequently: true });

  const firstTurn = () => isEasy() ? 'draw' : 'idea';
  async function editBook(b, i) {
    S.book = b; show('edit');
    $('#screen-edit').classList.toggle('easy', isEasy());
    $('#btn-done').textContent = isEasy() ? '📖 완성 보기' : '🎉 다 됐어요';
    if (isEasy() && !['brush', 'eraser'].includes(S.tool)) S.tool = 'brush';
    fitStage();
    await loadPage(i || 0); setTurn(firstTurn());
  }
  function fitStage() {
    const bx = $('#stage-box'); if (!bx) return;
    const W = Math.max(100, Math.min(bx.clientWidth, bx.clientHeight * 4 / 3));
    const st = $('#stage'); st.style.width = W + 'px'; st.style.height = (W * 3 / 4) + 'px';
  }
  addEventListener('resize', fitStage);
  new ResizeObserver(fitStage).observe($('#stage-box'));
  { const so = new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--w', e.contentRect.width + 'px'))); so.observe($('#stage')); }

  async function loadPage(i) {
    const tok = ++S.loadTok;
    S.pi = i; const p = S.book.pages[i];
    $('#stage .st-bg').innerHTML = A.bgSvg(p.bg);
    bctx.clearRect(0, 0, 1200, 900); S.baseInk = false; S.ops = []; S.redo = []; S.inkDirty = false; S.selId = null;
    if (p.drawing) {
      try { const bmp = await createImageBitmap(p.drawing); if (tok !== S.loadTok) return; bctx.drawImage(bmp, 0, 0, 1200, 900); S.baseInk = true; } catch (e) { console.warn(e); }
    }
    redraw(); renderStickers(); renderMap(); renderSide(); renderTurn(); renderRecUI(); updUndo();
  }
  async function goPage(i, turn) {
    if (i < 0 || i >= nPages()) return;
    stopRec(); stopAudio(); await saveNow();
    await loadPage(i); setTurn(isEasy() ? 'draw' : (turn || 'idea'));
  }

  /* 차례 */
  function setTurn(role) {
    const easy = isEasy();
    if (easy) role = 'draw';
    S.turn = role;
    const pl = easy ? drawer() : playerFor(role, curPage());
    $('#screen-edit').style.setProperty('--turn', pl.color);
    $('#bar-draw').hidden = role !== 'draw'; $('#bar-idea').hidden = role !== 'idea'; $('#bar-write').hidden = role !== 'write';
    $('#side-idea').hidden = easy || role !== 'idea'; $('#side-draw').hidden = easy || role !== 'draw'; $('#side-write').hidden = easy || role !== 'write';
    $('#side-easy').hidden = !easy;
    if (role !== 'draw') { S.selId = null; }
    renderTurn(); renderSide(); applyTool(); renderRecUI(); fitStage();
    const last = S.pi >= nPages() - 1;
    $('#btn-next').textContent = easy ? (last ? '🎉 완성!' : '다음 쪽 ▶') : role !== 'write' ? '다음 차례 ▶' : (!last ? '다음 쪽 ▶' : '🎉 마무리하기');
    $('#btn-swap').textContent = easy ? '🔄 다른 사람이 그릴래요' : '🔄 오늘은 바꿔서';
    $('#btn-prev').disabled = S.pi === 0;
  }
  function renderTurn() {
    const t = $('#turn'); t.innerHTML = '';
    if (isEasy()) {
      const pl = drawer(), b = h('div', 'tchip on');
      b.style.setProperty('--c', pl.color);
      b.innerHTML = `<span class="av">${esc(pl.name.slice(0, 1))}</span><span>${esc(pl.name)} 차례!<span class="rl">🎨 그림 그리기</span></span>`;
      t.appendChild(b); return;
    }
    ORDER.forEach(r => {
      const pl = playerFor(r, curPage()); const b = h('button', 'tchip' + (r === S.turn ? ' on' : ''));
      b.style.setProperty('--c', pl.color);
      b.innerHTML = `<span class="av">${esc(pl.name.slice(0, 1))}</span><span>${esc(pl.name)}${r === S.turn ? ' 차례' : ''}<span class="rl">${ROLES[r].icon} ${ROLES[r].name}</span></span>`;
      if (r !== S.turn) b.innerHTML = `<span class="av">${esc(pl.name.slice(0, 1))}</span>${esc(pl.name)}<span>${ROLES[r].icon}</span>`;
      b.onclick = () => { stopRec(); setTurn(r); };
      t.appendChild(b);
    });
  }

  /* 힌트 */
  let hintT;
  function hint(msg, ms) { const e = $('#hint'); e.textContent = msg; e.classList.add('show'); clearTimeout(hintT); hintT = setTimeout(() => e.classList.remove('show'), ms || 5000); }

  /* 이야기 지도 */
  function renderMap() {
    const m = $('#map'); if (!m || !S.book || $('#screen-edit').hidden) return;
    m.innerHTML = '';
    S.book.pages.forEach((p, i) => {
      const q = Q(i), st = A.STAGES[q.s];
      const first = i === 0 || Q(i - 1).s !== q.s;
      const b = h('button', 'mp' + (i === S.pi ? ' cur' : '')); b.dataset.i = i; b.style.setProperty('--sc', st.color);
      b.setAttribute('aria-label', (i + 1) + '쪽 ' + st.name);
      const th = h('div', 'th'); th.appendChild(Rd.stage(rdPage(p)));
      b.appendChild(th); b.appendChild(h('div', 'bar2', first ? (i + 1) + '·' + st.name : String(i + 1)));
      m.appendChild(b);
    });
  }
  (function initMap() {
    const m = $('#map'); let d = null;
    m.addEventListener('pointerdown', e => {
      const b = e.target.closest('.mp'); if (!b) return;
      d = { i: +b.dataset.i, x: e.clientX, y: e.clientY, moved: false, el: b, id: e.pointerId, rects: $$('.mp', m).map(x => x.getBoundingClientRect()) };
      try { m.setPointerCapture(e.pointerId); } catch (x) { }
    });
    m.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id || isEasy()) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) > 10) { d.moved = true; d.el.classList.add('lift'); }
      if (d.moved) d.el.style.transform = `translate(${dx}px,${dy}px)`;
    });
    const up = async e => {
      if (!d || e.pointerId !== d.id) return;
      const dd = d; d = null;
      if (!dd.moved) { goPage(dd.i, S.turn); return; }
      let to = dd.i, best = 1e9;
      dd.rects.forEach((r, k) => { const dist = Math.abs(e.clientX - (r.left + r.width / 2)); if (dist < best) { best = dist; to = k; } });
      dd.el.style.transform = ''; dd.el.classList.remove('lift');
      if (to === dd.i) return;
      stopRec(); await saveNow();
      const bk = S.book, curP = bk.pages[S.pi];
      const [mv] = bk.pages.splice(dd.i, 1); bk.pages.splice(to, 0, mv);
      S.pi = bk.pages.indexOf(curP);
      markDirty(); await saveNow();
      renderMap(); renderSide(); setTurn(S.turn);
      hint(`${dd.i + 1}쪽을 ${to + 1}쪽 자리로 옮겼어요. 이렇게 바꾸면 이야기가 어떻게 달라질까요? 🤔`, 9000);
    };
    m.addEventListener('pointerup', up); m.addEventListener('pointercancel', e => { if (d) { d.el.style.transform = ''; d.el.classList.remove('lift'); d = null; } });
  })();

  /* 오른쪽 패널 */
  function ensureCards(p, i) {
    const pool = Q(i).p;
    if (!p.cards || p.cardPool !== pool) { p.cards = pick(A.POOLS[pool], 3); p.cardPool = pool; }
  }
  function renderEasy() {
    const p = curPage(), i = S.pi, sp = spage(p), st = A.STAGES[sp.s];
    const qc = $('#qcard'); qc.style.setProperty('--sc', st.color);
    qc.innerHTML = `<span class="st">${i + 1}쪽 · ${st.name}</span><div class="q">어떤 이야기로 할까요?</div>`;
    const box = $('#easy-choices'); box.innerHTML = '';
    sp.c.forEach((t, k) => {
      const b = h('button', 'choice' + (p.choice === k ? ' on' : ''));
      b.innerHTML = `<span class="num">${'①②③'[k]}</span><span class="tx">${esc(t)}</span><span class="spk" aria-label="읽어 주기">🔊</span>`;
      b.onclick = e => {
        const spk = e.target.closest('.spk');
        if (!spk) { p.choice = k; p.text = t; markDirty(); renderEasy(); renderMap(); }
        if (Rd.TTS.ok) { Rd.stopSpeak(); Rd.speak(t, { rate: 1 }); }
      };
      box.appendChild(b);
    });
    const custom = p.choice == null && p.text;
    $('#easy-draw').innerHTML = `🎨 <b>${esc(drawer().name)}</b>, 그려 볼까요?<br><span class="big">${esc(sp.d)}</span><br><small>대충 그려도 괜찮아요. ✨ 마법 그림을 누르면 예쁘게 바뀌어요.</small>`;
    const ta = $('#easy-text'); if (ta !== document.activeElement) ta.value = p.text || '';
    $('#easy-mine').hidden = !custom;
    $('#btn-prev').disabled = i === 0;
  }
  $('#easy-edit').onclick = () => { const ta = $('#easy-text'); ta.hidden = !ta.hidden; if (!ta.hidden) { ta.value = curPage().text || ''; ta.focus(); } };
  $('#easy-text').addEventListener('input', e => { const p = curPage(); p.text = e.target.value; p.choice = null; markDirty(); });
  $('#easy-text').addEventListener('blur', () => { renderEasy(); if (S.dirty) saveNow(); });
  function renderSide() {
    if (!S.book || $('#screen-edit').hidden) return;
    if (isEasy()) { renderEasy(); return; }
    const p = curPage(), i = S.pi, q = Q(i), st = A.STAGES[q.s];
    const qc = $('#qcard'); qc.style.setProperty('--sc', st.color);
    const d = S.book.dice;
    qc.innerHTML = `<button class="btn small" id="q-say" aria-label="질문 읽어 주기">🔊</button><span class="st">${i + 1}쪽 · ${st.name}</span><div class="q">${esc(q.q)}</div>` +
      (d ? `<div class="dc">${d.who.e} ${d.who.t} · ${d.where.e} ${d.where.t} · ${d.problem.e} ${d.problem.t}</div>` : '');
    $('#q-say').onclick = () => { Rd.stopSpeak(); Rd.speak(q.q, { rate: 1 }); };
    ensureCards(p, i);
    const ic = $('#idea-cards'); ic.innerHTML = '';
    p.cards.forEach(c => {
      const b = h('button', 'icard' + (p.idea && p.idea.t === c.t ? ' on' : ''), `<b>${c.e}</b>${c.t}`);
      b.onclick = () => { p.idea = (p.idea && p.idea.t === c.t) ? null : c; markDirty(); renderSide(); if (p.idea) say(c.t); };
      ic.appendChild(b);
    });
    $('#word').value = p.word || '';
    const pidea = playerFor('idea', p), pdraw = playerFor('draw', p), pwr = playerFor('write', p);
    const ideaTxt = p.idea ? `${p.idea.e} ${esc(p.idea.t)}` : '아직 카드를 안 골랐어요';
    $('#draw-info').innerHTML = `💡 ${esc(pidea.name)}의 이야기: <b>${ideaTxt}</b>${p.word ? ' · “' + esc(p.word) + '”' : ''}<br>${p.audio ? '🎤 녹음이 있어요' : '🎤 녹음이 아직 없어요'}`;
    $('#write-info').innerHTML = `💡 ${esc(pidea.name)}의 카드: <b>${ideaTxt}</b>${p.word ? ' · “' + esc(p.word) + '”' : ''}<br>${p.audio ? '🎤 녹음을 들어 보고 써요' : '🎤 녹음이 없어요'}`;
    const ta = $('#text'); if (ta !== document.activeElement) ta.value = p.text || '';
    $$('.checks input').forEach(c => c.checked = !!p.checks[+c.dataset.c]);
    $('#btn-prev').disabled = i === 0;
  }
  $('#word').addEventListener('input', e => { curPage().word = e.target.value; markDirty(); });
  $('#text').addEventListener('input', e => { curPage().text = e.target.value; markDirty(); });
  $('#text').addEventListener('blur', () => { if (S.dirty) saveNow(); });
  $$('.checks input').forEach(c => c.addEventListener('change', () => { curPage().checks[+c.dataset.c] = c.checked ? 1 : 0; markDirty(); }));
  $('#btn-reroll').onclick = () => { const p = curPage(); p.cards = pick(A.POOLS[Q(S.pi).p], 3); p.idea = null; markDirty(); renderSide(); };

  /* 그리기 엔진 */
  function applyOp(c, op) {
    if (op.t === 'c') { c.clearRect(0, 0, 1200, 900); return; }
    if (op.t === 'i') { c.clearRect(0, 0, 1200, 900); c.drawImage(op.img, 0, 0, 1200, 900); return; }
    if (op.t === 'f') { floodFill(c, op.x, op.y, op.c); return; }
    c.save(); c.lineCap = c.lineJoin = 'round'; c.lineWidth = op.w;
    c.globalCompositeOperation = op.e ? 'destination-out' : 'source-over'; c.strokeStyle = c.fillStyle = op.c;
    const p = op.p;
    if (p.length === 1) { c.beginPath(); c.arc(p[0][0], p[0][1], op.w / 2, 0, 7); c.fill(); }
    else { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.stroke(); }
    c.restore();
  }
  function redraw() { const c = ctx(); c.clearRect(0, 0, 1200, 900); c.drawImage(base, 0, 0); S.ops.forEach(o => applyOp(c, o)); }
  function hexRgb(x) { const n = parseInt(x.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function floodFill(c, sx, sy, hex) {
    const W = 1200, H = 900; sx = Math.max(0, Math.min(W - 1, sx | 0)); sy = Math.max(0, Math.min(H - 1, sy | 0));
    const id = c.getImageData(0, 0, W, H), d = id.data, i0 = (sy * W + sx) * 4;
    const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3], [fr, fg, fb] = hexRgb(hex);
    if (tr === fr && tg === fg && tb === fb && ta === 255) return;
    const same = i => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) + Math.abs(d[i + 3] - ta) <= 90;
    const seen = new Uint8Array(W * H), stack = [sy * W + sx];
    while (stack.length) {
      let pos = stack.pop(), x = pos % W, y = (pos / W) | 0;
      while (x >= 0 && !seen[y * W + x] && same((y * W + x) * 4)) x--;
      x++; let up = false, dn = false;
      while (x < W && !seen[y * W + x] && same((y * W + x) * 4)) {
        const k = y * W + x; seen[k] = 1;
        if (y > 0) { const ok = !seen[k - W] && same((k - W) * 4); if (ok && !up) { stack.push(k - W); up = true; } else if (!ok) up = false; }
        if (y < H - 1) { const ok = !seen[k + W] && same((k + W) * 4); if (ok && !dn) { stack.push(k + W); dn = true; } else if (!ok) dn = false; }
        x++;
      }
    }
    for (let k = 0; k < W * H; k++) if (seen[k]) { const i = k * 4; d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255; }
    // 가장자리의 반투명 픽셀은 채움 색 위에 얹어서 틈이 안 보이게
    for (let k = 0; k < W * H; k++) {
      if (seen[k]) continue; const x = k % W, y = (k / W) | 0;
      if ((x > 0 && seen[k - 1]) || (x < W - 1 && seen[k + 1]) || (y > 0 && seen[k - W]) || (y < H - 1 && seen[k + W])) {
        const i = k * 4, a = d[i + 3] / 255; if (a >= 1) continue;
        d[i] = d[i] * a + fr * (1 - a); d[i + 1] = d[i + 1] * a + fg * (1 - a); d[i + 2] = d[i + 2] * a + fb * (1 - a); d[i + 3] = 255;
      }
    }
    c.putImageData(id, 0, 0);
  }
  function pushOp(op) {
    S.ops.push(op); S.redo = [];
    while (S.ops.length > 40) { applyOp(bctx, S.ops.shift()); S.baseInk = true; }
    S.inkDirty = true; markDirty(); updUndo();
  }
  function updUndo() { $('[data-act=undo]').disabled = !S.ops.length; $('[data-act=redo]').disabled = !S.redo.length; }
  const cpt = e => { const r = cv().getBoundingClientRect(); return [(e.clientX - r.left) * 1200 / r.width, (e.clientY - r.top) * 900 / r.height]; };
  (function initDraw() {
    const c = cv(); let op = null, pid = null;
    const seg = (a, b, o) => { const x = ctx(); x.save(); x.lineCap = x.lineJoin = 'round'; x.lineWidth = o.w; x.globalCompositeOperation = o.e ? 'destination-out' : 'source-over'; x.strokeStyle = o.c; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.restore(); };
    c.addEventListener('pointerdown', e => {
      if (S.turn !== 'draw' || !['brush', 'eraser', 'fill'].includes(S.tool) || op || !e.isPrimary && e.pointerType === 'touch') return;
      e.preventDefault(); const pt = cpt(e);
      if (S.tool === 'fill') { const o = { t: 'f', x: Math.round(pt[0]), y: Math.round(pt[1]), c: S.color }; applyOp(ctx(), o); pushOp(o); return; }
      c.setPointerCapture(e.pointerId); pid = e.pointerId;
      op = { t: 's', c: S.color, w: SIZES[S.size] * (S.tool === 'eraser' ? 2 : 1), e: S.tool === 'eraser', p: [pt] };
      const x = ctx(); x.save(); x.globalCompositeOperation = op.e ? 'destination-out' : 'source-over'; x.fillStyle = op.c; x.beginPath(); x.arc(pt[0], pt[1], op.w / 2, 0, 7); x.fill(); x.restore();
    });
    c.addEventListener('pointermove', e => {
      if (!op || e.pointerId !== pid) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      (evs.length ? evs : [e]).forEach(ev => { const pt = cpt(ev), last = op.p[op.p.length - 1]; if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 1.5) return; seg(last, pt, op); op.p.push(pt); });
    });
    const end = e => { if (!op || e.pointerId !== pid) return; const o = op; op = null; pid = null; pushOp(o); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  })();

  /* 도구 */
  function applyTool() {
    const dr = S.turn === 'draw';
    $$('.tool').forEach(b => b.classList.toggle('on', b.dataset.tool === S.tool));
    $$('.size').forEach(b => { b.classList.toggle('on', +b.dataset.size === S.size); b.hidden = S.tool === 'move'; });
    $$('.mv').forEach(b => b.hidden = S.tool !== 'move');
    $$('#colors button').forEach(b => b.classList.toggle('on', b.dataset.c === S.color));
    $('#stl').classList.toggle('live', dr && S.tool === 'move');
    $('#stage').classList.toggle('drawing', dr && S.tool !== 'move');
    if (S.tool !== 'move') S.selId = null;
    $$('#stl .st-sticker').forEach(e => e.classList.toggle('sel', e.dataset.id === S.selId));
  }
  (function initBar() {
    const c = $('#colors');
    COLORS.forEach(col => { const b = h('button'); b.style.setProperty('--c', col); b.dataset.c = col; b.setAttribute('aria-label', '색'); b.onclick = () => { S.color = col; if (S.tool === 'eraser' || S.tool === 'move') S.tool = 'brush'; applyTool(); }; c.appendChild(b); });
    $$('.tool').forEach(b => b.onclick = () => { S.tool = b.dataset.tool; applyTool(); if (S.tool === 'move') hint('스티커를 끌어서 옮겨요 · 두 손가락으로 크기와 돌리기 · 꾹 누르면 지워져요', 6000); });
    $$('.size').forEach(b => b.onclick = () => { S.size = +b.dataset.size; if (S.tool === 'fill' || S.tool === 'move') S.tool = 'brush'; applyTool(); });
    $$('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act));
  })();
  function selSt() { return S.selId && curPage().stickers.find(s => s.id === S.selId); }
  function act(a) {
    const p = curPage();
    if (a === 'undo') { const o = S.ops.pop(); if (o) { S.redo.push(o); redraw(); S.inkDirty = true; markDirty(); } updUndo(); }
    else if (a === 'redo') { const o = S.redo.pop(); if (o) { S.ops.push(o); applyOp(ctx(), o); S.inkDirty = true; markDirty(); } updUndo(); }
    else if (a === 'clear') confirmBox('전체 지울까요?', '그린 그림이 모두 지워져요. (되돌리기로 다시 살릴 수 있어요)', '지울래요', () => { const o = { t: 'c' }; applyOp(ctx(), o); pushOp(o); }, '아니요');
    else if (a === 'bg') bgPicker();
    else if (a === 'sticker') stickerPicker();
    else if (['grow', 'shrink', 'rotate'].includes(a)) {
      const s = selSt(); if (!s) { hint('먼저 스티커를 눌러요 👆'); return; }
      if (a === 'grow') s.s = Math.min(.6, s.s * 1.2); else if (a === 'shrink') s.s = Math.max(.04, s.s / 1.2); else s.r = (s.r + 20) % 360;
      const el = $(`#stl [data-id="${s.id}"]`); if (el) Rd.applySticker(el, s); markDirty();
    }
  }
  function bgPicker() {
    const p = curPage();
    const m = modal('<h2>🖼️ 배경을 골라요</h2><div class="pgrid"></div><div class="acts"><button class="btn">닫기</button></div>');
    const gr = $('.pgrid', m.el);
    A.BG.forEach(b => {
      const el = h('button', 'bgb' + (p.bg === b.id ? ' on' : '')); el.appendChild(Rd.stage({ bg: b.id, stickers: [] })); el.appendChild(h('small', '', b.name));
      el.onclick = () => { p.bg = b.id; $('#stage .st-bg').innerHTML = A.bgSvg(b.id); markDirty(); renderMap(); m.close(); say(b.name); };
      gr.appendChild(el);
    });
    $('.acts .btn', m.el).onclick = m.close;
  }
  function stickerPicker() {
    const m = modal('<h2>⭐ 스티커를 골라요</h2><div class="sp"></div><div class="acts"><button class="btn">닫기</button></div>');
    const sp = $('.sp', m.el);
    A.ST.forEach(cat => {
      sp.appendChild(h('div', 'cat', cat.name)); const gr = h('div', 'pgrid');
      cat.list.forEach(e => { const b = h('button'); b.textContent = e; b.onclick = () => { addSticker(e); m.close(); }; gr.appendChild(b); });
      sp.appendChild(gr);
    });
    $('.acts .btn', m.el).onclick = m.close;
  }
  function addSticker(e) {
    const st = { id: uid(), e, x: .5, y: .5, s: .16, r: 0 };
    curPage().stickers.push(st); S.tool = 'move'; S.selId = st.id; renderStickers(); applyTool(); markDirty(); renderMap();
    hint('스티커를 끌어서 옮겨요 · 두 손가락으로 크기와 돌리기 · 꾹 누르면 지워져요', 6000);
  }
  function renderStickers() {
    const L = $('#stl'); L.innerHTML = '';
    curPage().stickers.forEach(st => { const e = Rd.stickerEl(st); if (st.id === S.selId) e.classList.add('sel'); L.appendChild(e); });
  }
  function selectSticker(id) { S.selId = id; $$('#stl .st-sticker').forEach(e => e.classList.toggle('sel', e.dataset.id === id)); }
  (function initStickers() {
    const stl = $('#stl'), ptrs = new Map(); let gs = null;
    const pts = () => Array.from(ptrs.values());
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
    const apply = () => { const el = $(`#stl [data-id="${gs.st.id}"]`); if (el) Rd.applySticker(el, gs.st); };
    stl.addEventListener('pointerdown', e => {
      if (!stl.classList.contains('live')) return;
      const t = e.target.closest('.st-sticker');
      if (!gs) {
        if (!t) { selectSticker(null); return; }
        const st = curPage().stickers.find(s => s.id === t.dataset.id); if (!st) return;
        selectSticker(st.id);
        gs = { st, x0: st.x, y0: st.y, px: e.clientX, py: e.clientY, moved: false, pinch: false };
        ptrs.set(e.pointerId, [e.clientX, e.clientY]); try { stl.setPointerCapture(e.pointerId); } catch (x) { }
        gs.lp = setTimeout(() => {
          if (gs && !gs.moved && ptrs.size === 1) {
            const dead = gs.st, el = $(`#stl [data-id="${dead.id}"]`); gs.dead = true;
            if (navigator.vibrate) navigator.vibrate(30);
            if (el) el.classList.add('dying');
            setTimeout(() => { const p = curPage(); p.stickers = p.stickers.filter(s => s !== dead); S.selId = null; renderStickers(); markDirty(); renderMap(); }, 300);
          }
        }, 700);
      } else if (ptrs.size === 1 && !gs.dead) {
        clearTimeout(gs.lp); gs.moved = true; ptrs.set(e.pointerId, [e.clientX, e.clientY]); try { stl.setPointerCapture(e.pointerId); } catch (x) { }
        const [a, b] = pts(); gs.pinch = true; gs.d0 = dist(a, b) || 1; gs.a0 = ang(a, b); gs.s0 = gs.st.s; gs.r0 = gs.st.r;
      }
    });
    stl.addEventListener('pointermove', e => {
      if (!gs || !ptrs.has(e.pointerId) || gs.dead) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (gs.pinch && ptrs.size >= 2) {
        const [a, b] = pts(); gs.st.s = Math.max(.04, Math.min(.6, gs.s0 * dist(a, b) / gs.d0)); gs.st.r = (gs.r0 + (ang(a, b) - gs.a0) * 180 / Math.PI) % 360; apply();
      } else if (!gs.pinch && ptrs.size === 1) {
        const r = stl.getBoundingClientRect(), dx = e.clientX - gs.px, dy = e.clientY - gs.py;
        if (!gs.moved && Math.hypot(dx, dy) > 8) { gs.moved = true; clearTimeout(gs.lp); }
        if (gs.moved) { gs.st.x = Math.max(0, Math.min(1, gs.x0 + dx / r.width)); gs.st.y = Math.max(0, Math.min(1, gs.y0 + dy / r.height)); apply(); }
      }
    });
    const up = e => {
      if (!gs || !ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      if (ptrs.size === 0) { clearTimeout(gs.lp); if (gs.moved && !gs.dead) { markDirty(); renderMap(); } gs = null; }
      else if (ptrs.size === 1) { const [p] = pts(); gs.pinch = false; gs.x0 = gs.st.x; gs.y0 = gs.st.y; gs.px = p[0]; gs.py = p[1]; }
    };
    stl.addEventListener('pointerup', up); stl.addEventListener('pointercancel', up);
  })();

  /* 녹음 */
  const pickMime = () => (g.MediaRecorder ? ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/aac', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)) : '') || '';
  async function startRec() {
    if (!navigator.mediaDevices || !g.MediaRecorder) { toast('이 기기에서는 녹음을 쓸 수 없어요'); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { toast('마이크를 쓸 수 있게 허락해 주세요. (https 주소나 localhost에서만 돼요)', 5000); return; }
    const mime = pickMime(); let mr;
    try { mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 }); } catch (e) { mr = new MediaRecorder(stream); }
    const chunks = [], pg = curPage();
    mr.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); clearInterval(S.recT);
      const type = String(mr.mimeType || mime || 'audio/webm').split(';')[0];
      if (chunks.length) { pg.audio = new Blob(chunks, { type }); pg.audioType = type; markDirty(); saveNow(); }
      S.rec = null; renderRecUI(); renderSide();
    };
    S.rec = { mr, t0: Date.now() }; mr.start();
    S.recT = setInterval(() => { const s = (Date.now() - S.rec.t0) / 1000; $('#recbar').style.width = Math.min(100, s / 30 * 100) + '%'; $('#rectime').textContent = '0:' + String(Math.floor(s)).padStart(2, '0') + ' / 0:30'; if (s >= 30) stopRec(); }, 100);
    renderRecUI();
  }
  function stopRec() { if (S.rec && S.rec.mr.state !== 'inactive') S.rec.mr.stop(); }
  function stopAudio() { if (S.audio) { S.audio.pause(); S.audio = null; } Rd.stopSpeak(); renderRecUI(); }
  function playAudio() {
    if (S.audio) { stopAudio(); return; }
    const pg = curPage(); if (!pg.audio) return;
    S.audio = new Audio(urlOf(pg.audio)); S.audio.onended = () => { S.audio = null; renderRecUI(); }; S.audio.play().catch(() => { S.audio = null; }); renderRecUI();
  }
  function renderRecUI() {
    if (!S.book || $('#screen-edit').hidden) return;
    const pg = curPage(), rec = !!S.rec;
    const r = $('#rec'); r.classList.toggle('on', rec); r.textContent = rec ? '⏹ 그만' : (pg.audio ? '🎤 다시 말해요' : '🎤 말해요');
    if (!rec) { $('#recbar').style.width = '0'; $('#rectime').textContent = pg.audio ? '🎤 녹음이 있어요' : '0:00 / 0:30'; }
    $('#rec-play').hidden = !pg.audio || rec; $('#rec-del').hidden = !pg.audio || rec;
    $('#rec-play').textContent = S.audio ? '⏹ 멈추기' : '▶ 들어 보기';
    $('#wr-play').hidden = !pg.audio; $('#wr-none').hidden = !!pg.audio; $('#wr-play').textContent = S.audio ? '⏹ 멈추기' : '▶ 동생 이야기 듣기';
    $('#wr-tts').hidden = !Rd.TTS.ok;
  }
  $('#rec').onclick = () => S.rec ? stopRec() : startRec();
  $('#rec-play').onclick = playAudio; $('#wr-play').onclick = playAudio;
  $('#rec-del').onclick = () => confirmBox('녹음을 지울까요?', '이 쪽의 녹음이 사라져요.', '지울래요', () => { const p = curPage(); p.audio = null; p.audioType = ''; markDirty(); saveNow(); renderRecUI(); renderSide(); });
  $('#wr-tts').onclick = () => { Rd.stopSpeak(); const t = curPage().text; if (t) Rd.speak(t, {}); else hint('먼저 글을 써 봐요 ✍️'); };
  Rd.ttsInit(renderRecUI);

  /* 상단 버튼 */
  $('#ed-home').onclick = async () => { stopRec(); stopAudio(); await saveNow(); S.book = null; renderShelf(); };
  $('#btn-dice').onclick = () => openDice(false);
  $('#btn-swap').onclick = () => { const p = curPage(); p.offset = ((p.offset || 0) + 1) % 3; markDirty(); setTurn(S.turn); hint(isEasy() ? `이번 쪽은 ${drawer().name} 차례예요! 🎨` : '역할을 바꿨어요! 오늘은 이렇게 해 봐요 🔄'); };
  $('#btn-prev').onclick = () => goPage(S.pi - 1, 'idea');
  $('#btn-next').onclick = () => {
    stopRec(); stopAudio();
    if (isEasy()) {
      const p = curPage();
      if (p.choice == null && !p.text) { hint('먼저 위에서 이야기 문장을 하나 골라요 👆'); say('문장을 하나 골라요'); return; }
      if (S.pi < nPages() - 1) goPage(S.pi + 1); else easyDone();
      return;
    }
    const i = ORDER.indexOf(S.turn);
    if (i < 2) setTurn(ORDER[i + 1]);
    else if (S.pi < nPages() - 1) goPage(S.pi + 1, 'idea');
    else openFinish();
  };
  $('#btn-done').onclick = () => isEasy() ? easyDone() : openFinish();

  /* 쉬운 모드 완성: 고르지 않은 쪽은 첫 문장으로 채우고 바로 읽기 화면으로 */
  async function easyDone() {
    stopRec(); stopAudio(); await saveNow();
    const b = S.book;
    let filled = 0;
    b.pages.forEach(p => { if (p.choice == null && !p.text) { const sp = spage(p, b); if (sp) { p.choice = 0; p.text = sp.c[0]; filled++; } } });
    if (!b.authors || !b.authors.length) b.authors = S.settings.players.map(p => p.name);
    b.title = b.title || (storyOf(b) || {}).title || '우리 그림책';
    b.coverPage = b.coverPage || 0; b.finished = true; b.updated = Date.now();
    try { await dbPut('books', b); } catch (e) { toast('저장하지 못했어요'); return; }
    openRead(b);
    if (filled) toast(`고르지 않은 ${filled}쪽은 첫 번째 문장으로 채웠어요. 책장에서 ‘이어 만들기’로 바꿀 수 있어요.`, 5000);
  }

  /* ---------- 마무리 ---------- */
  async function openFinish() {
    stopRec(); stopAudio(); await saveNow();
    const b = S.book; show('finish');
    $('#f-title').value = b.title || '';
    $('#f-authors').value = (b.authors && b.authors.length ? b.authors : S.settings.players.map(p => p.name)).join(' · ');
    let sel = b.coverPage || 0;
    const box = $('#f-covers'); box.innerHTML = '';
    b.pages.forEach((p, i) => { const el = h('button', 'cvp' + (i === sel ? ' on' : '')); el.appendChild(Rd.stage(rdPage(p))); el.onclick = () => { sel = i; $$('.cvp', box).forEach((x, k) => x.classList.toggle('on', k === i)); }; box.appendChild(el); });
    $('#f-back').onclick = () => { show('edit'); fitStage(); };
    $('#f-ok').onclick = async () => {
      b.title = $('#f-title').value.trim() || '이름 없는 책';
      b.authors = $('#f-authors').value.split(/[·,]/).map(s => s.trim()).filter(Boolean);
      b.coverPage = sel; b.finished = true; b.updated = Date.now();
      try { await dbPut('books', b); } catch (e) { toast('저장하지 못했어요'); return; }
      openRead(b);
    };
  }

  /* ---------- 읽기 ---------- */
  let reader = null;
  function openRead(b) {
    show('read');
    if (reader) reader.destroy();
    reader = Rd.mount($('#reader-root'), toReader(b), { onClose: () => { reader.destroy(); reader = null; S.book = null; renderShelf(); } });
  }

  /* 그림 마법(magic.js)이 쓰는 연결 */
  const ink = {
    canvas: cv,
    replace(img) { const o = { t: 'i', img }; applyOp(ctx(), o); pushOp(o); saveNow(); renderMap(); },
    context() {
      const p = curPage(), b = S.book, sp = isEasy() ? spage(p) : null;
      return { title: b.title || (storyOf(b) || {}).title || '', sentence: p.text || '', draw: sp ? sp.d : (p.idea ? p.idea.t : '') + (p.word ? ' ' + p.word : ''), bg: A.bgName(p.bg) };
    },
  };

  g.App = { S, $, $$, h, esc, uid, modal, confirmBox, toast, show, dbAll, dbPut, dbDel, urlOf, rdPage, toReader, renderShelf, openRead, editBook, newBookFlow, saveSettings, loadSettings, saveNow, A, Rd, say, hint, curPage, ink };
})(window);
