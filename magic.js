/* ✨ 그림 마법 (모두 무료)
   - AI 마법: 우리 집 Cloudflare Worker(worker/worker.js)로 그림을 보내면 FLUX.2 [klein]이 수채화 그림책 그림으로 다시 그려요.
     Cloudflare 무료 요금제 안에서만 돌고 결제 정보가 없어서 요금이 나가지 않아요. (설치: worker/설치안내.md)
   - Worker가 없거나, 그날 무료량을 다 썼거나, 인터넷이 안 되면 기기 안에서 '물감 번지기'만 해요. */
(function (g) {
  'use strict';
  const App = g.App, { S, $, h, esc, modal, toast } = App;
  const W = 1200, H = 900;

  const st = () => S.settings;
  const aiReady = () => !!st().aiUrl;
  const today = () => new Date().toLocaleDateString('sv');
  const left = () => { const u = st().magicUse || {}; return Math.max(0, (st().magicPerDay ?? 15) - (u.d === today() ? u.n : 0)); };
  function spend() { const s = st(), u = s.magicUse && s.magicUse.d === today() ? s.magicUse : { d: today(), n: 0 }; u.n++; s.magicUse = u; App.saveSettings(); }

  /* 캔버스 도우미 */
  function hasInk(src) {
    const c = document.createElement('canvas'); c.width = 120; c.height = 90;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, 120, 90);
    const d = x.getImageData(0, 0, 120, 90).data; let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 30) n++;
    return n > 25;
  }
  function snapshotB64(src) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 450;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 450); x.drawImage(src, 0, 0, 600, 450);
    return c.toDataURL('image/png').split(',')[1];
  }

  /* 기기 안에서 하는 물감 번지기 (인터넷 필요 없음) */
  function watercolor(src) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const canBlur = typeof x.filter === 'string';
    const layer = (blur, a) => { x.save(); if (canBlur) x.filter = `blur(${blur}px)`; x.globalAlpha = a; x.drawImage(src, 0, 0); x.restore(); };
    layer(14, .35); layer(6, .45); layer(2, .6);
    x.save(); x.globalAlpha = .85; x.drawImage(src, 0, 0); x.restore();
    return c;
  }

  /* 배경 + 그림을 합쳐서 작게(512×384, 모델 입력은 512보다 작아야 해요) */
  async function scene(src) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 384);
    try {
      const svg = App.A.bgSvg(App.curPage().bg).replace('<svg ', '<svg width="1200" height="900" ');
      const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      const im = new Image(); im.src = u; await im.decode(); x.drawImage(im, 0, 0, 512, 384); URL.revokeObjectURL(u);
    } catch (e) { }
    x.drawImage(src, 0, 0, 512, 384);
    return new Promise(res => c.toBlob(res, 'image/jpeg', 0.88));
  }
  async function b64Canvas(b64) {
    const type = b64.startsWith('/9j/') ? 'image/jpeg' : b64.startsWith('UklGR') ? 'image/webp' : 'image/png';
    const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const bm = await createImageBitmap(new Blob([u8], { type }));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const k = Math.max(W / bm.width, H / bm.height), w = bm.width * k, hh = bm.height * k;
    x.drawImage(bm, (W - w) / 2, (H - hh) / 2, w, hh);
    return c;
  }

  /* 놀이터 앱에서는 Worker가 앱의 부탁을 바로 받아 주지 않아서, 웹 그림책의 relay.html을 보이지 않게 열어 그쪽이 대신 보내요.
     주소를 나눠 적은 까닭: 앱을 묶을 때 github.io 주소는 앱 안 경로로 바뀌는데, 이 주소는 진짜 웹이어야 해요 */
  const WEB = 'https://' + ['thector0-art', 'github', 'io'].join('.') + '/makePictureBook/';
  const inApp = location.hostname === 'appassets.androidplatform.net';
  let bridge = null, askId = 0; const asks = new Map();
  function openBridge() {
    return bridge || (bridge = new Promise((ok, no) => {
      const f = document.createElement('iframe'), home = new URL(WEB + 'relay.html'); f.hidden = true; f.src = home.href;
      const t = setTimeout(() => { bridge = null; removeEventListener('message', hear); f.remove(); no(new TypeError('relay')); }, 15000);
      function hear(e) {
        if (e.source !== f.contentWindow || e.origin !== home.origin || !e.data) return;
        if (e.data.relay === 'ready') { clearTimeout(t); ok(m => f.contentWindow.postMessage(m, home.origin)); return; }
        const a = asks.get(e.data.id); if (a) { asks.delete(e.data.id); a(e.data); }
      }
      addEventListener('message', hear); document.body.appendChild(f);
    }));
  }
  /* Worker에 부탁하기. form은 [이름, 값] 목록 */
  async function ask(url, { post, pass, form, signal } = {}) {
    if (!inApp) {
      let body; if (form) { body = new FormData(); for (const [k, v] of form) v instanceof Blob ? body.append(k, v, 'drawing.jpg') : body.append(k, v); }
      const r = await fetch(url, post ? { method: 'POST', signal, headers: { 'X-Magic-Pass': pass || '' }, body } : { signal });
      return { status: r.status, text: await r.text() };
    }
    if (!navigator.onLine) throw new TypeError('offline');
    const send = await openBridge(), id = ++askId, stopped = () => new DOMException('stop', 'AbortError');
    if (signal && signal.aborted) throw stopped();
    return new Promise((ok, no) => {
      const t = setTimeout(() => { asks.delete(id); send({ id, stop: true }); no(new TypeError('late')); }, 120000);
      asks.set(id, d => { clearTimeout(t); d.fail ? no(new TypeError('relay')) : ok(d); });
      if (signal) signal.addEventListener('abort', () => { clearTimeout(t); asks.delete(id); send({ id, stop: true }); no(stopped()); });
      send({ id, url, post: !!post, pass, form });
    });
  }

  /* 우리 Worker에 보내기 */
  const KID = {
    pass: '어른 설정의 Worker 암호를 확인해 주세요.',
    noai: 'Worker에 Workers AI 연결(AI)이 빠졌어요. 어른에게 알려 주세요.',
    quota: '오늘 무료 마법을 다 썼어요. 내일 아침 9시에 다시 채워져요. 대신 물감 번지기는 할 수 있어요.',
    safety: '이 그림은 마법을 쓸 수 없었어요. 다르게 그려 볼까요?',
    bad: '그림을 보내지 못했어요. 다시 해 봐요.',
    empty: '마법 서버가 바빠요. 잠시 뒤에 다시 해 봐요.',
    server: '마법 서버가 바빠요. 잠시 뒤에 다시 해 봐요.',
  };
  async function askWorker(src, ctx, fix, signal) {
    const form = [['image', await scene(src)]];
    form.push(['story', [ctx.sentence, ctx.draw ? '그려 볼 것: ' + ctx.draw : ''].filter(Boolean).join(' / ').slice(0, 280)]);
    if (fix) form.push(['hint', fix.slice(0, 40)]);
    const r = await ask(st().aiUrl, { post: true, pass: st().aiPass, form, signal });
    let j = null; try { j = JSON.parse(r.text); } catch (e) { }
    if (r.status !== 200 || !j || !j.image) {
      const kind = (j && j.error) || (r.status === 401 ? 'pass' : r.status === 429 ? 'quota' : 'server');
      const e = new Error(kind); e.kind = kind; e.kid = KID[kind] || KID.server; throw e;
    }
    return { label: fix || '', emoji: '✨', canvas: await b64Canvas(j.image) };
  }

  /* 미리보기 창 */
  function previewBox(m, canvas) {
    const box = $('.mg-prev', m.el); box.innerHTML = '';
    const stg = App.Rd.stage({ bg: App.curPage().bg, stickers: [] });
    const img = h('img', 'st-draw'); img.src = canvas.toDataURL('image/png'); stg.appendChild(img);
    box.appendChild(stg);
  }

  async function run() {
    const src = App.ink.canvas();
    if (!hasInk(src)) { App.hint('먼저 그림을 조금 그려 봐요 ✏️'); App.say('먼저 그림을 그려 봐요'); return; }
    if (!aiReady()) { offline(src, null); return; }
    if (left() <= 0) { offline(src, null, false, '오늘 AI 마법은 다 썼어요. 내일 또 해요!'); return; }
    const ctx = App.ink.context();
    const b64 = snapshotB64(src); // 미리보기용
    const m = modal(`<h2 class="mg-h">✨ 마법 가루를 뿌리는 중…</h2>
      <div class="mg-row"><div class="mg-before"></div><div class="mg-arrow">➜</div><div class="mg-prev"><div class="mg-wait"><span>✨</span><span>🎨</span><span>🖌️</span></div></div></div>
      <p class="mg-msg mut">그림을 알아보고 수채화로 다시 그리고 있어요. 10~30초쯤 걸려요.</p>
      <div class="mg-fix" hidden><label class="inl">다시 그릴 때 알려 줄래요? 이건 <input class="mg-fix-in" maxlength="20" placeholder="예: 강아지" autocomplete="off" spellcheck="false"></label></div>
      <div class="acts mg-acts"><button class="btn" data-a="cancel">그만두기</button></div>`, 'magic');
    const before = $('.mg-before', m.el); const bimg = h('img'); bimg.src = 'data:image/png;base64,' + b64; before.appendChild(bimg);
    let ac = null, alive = true, result = null;
    const acts = $('.mg-acts', m.el);
    const close = () => { alive = false; if (ac) ac.abort(); m.close(); };
    const setActs = html => { acts.innerHTML = html; };
    acts.onclick = e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'cancel' || a === 'keep') close();
      else if (a === 'ok') { App.ink.replace(result.canvas); close(); App.hint(`${result.emoji} ${result.label} 그림이 됐어요! 마음에 안 들면 ↩️ 되돌리기`, 6000); }
      else if (a === 'again') go($('.mg-fix-in', m.el).value.trim());
      else if (a === 'soft') { close(); offline(src, null, true); }
    };
    const t0 = Date.now(); let timer = null;
    async function go(fix) {
      $('.mg-h', m.el).textContent = '✨ 마법 가루를 뿌리는 중…';
      $('.mg-prev', m.el).innerHTML = '<div class="mg-wait"><span>✨</span><span>🎨</span><span>🖌️</span></div>';
      $('.mg-fix', m.el).hidden = true;
      setActs('<button class="btn" data-a="cancel">그만두기</button>');
      const msg = $('.mg-msg', m.el); const start = Date.now();
      clearInterval(timer); timer = setInterval(() => { if (!alive) return clearInterval(timer); msg.textContent = `그림을 알아보고 수채화로 다시 그리고 있어요… ${Math.round((Date.now() - start) / 1000)}초`; }, 1000);
      ac = new AbortController();
      try {
        const r = await askWorker(src, ctx, fix, ac.signal);
        const canvas = r.canvas;
        if (!alive) return;
        spend();
        result = { ...r, label: r.label || '마법 그림' };
        clearInterval(timer);
        $('.mg-h', m.el).textContent = '✨ 짜잔! 이렇게 바뀌었어요';
        msg.textContent = `바꿀까요? 바꾼 다음에도 ↩️ 되돌리기로 원래 그림을 다시 볼 수 있어요. (오늘 남은 AI 마법 ${left()}번)`;
        previewBox(m, canvas);
        $('.mg-fix', m.el).hidden = false;
        setActs('<button class="btn" data-a="keep">그대로 둘래요</button><button class="btn" data-a="again">🔁 다시 그려 줘</button><button class="btn good" data-a="ok">✨ 이걸로 바꿀래요</button>');
        App.say('짜잔');
      } catch (e) {
        clearInterval(timer);
        if (!alive || (e && e.name === 'AbortError')) return;
        console.warn('magic failed', e);
        const offlineNet = e instanceof TypeError || !navigator.onLine;
        $('.mg-h', m.el).textContent = '😢 마법이 잘 안 됐어요';
        msg.textContent = offlineNet ? '인터넷에 연결되지 않았어요. 대신 기기 안에서 물감 번지기 효과를 줄 수 있어요.' : (e.kid || ('잠시 뒤에 다시 해 봐요. (' + (e.message || '') + ')'));
        $('.mg-prev', m.el).innerHTML = '<div class="mg-wait"><span>🌧️</span></div>';
        setActs('<button class="btn" data-a="cancel">닫기</button><button class="btn" data-a="soft">🎨 물감 번지기만</button><button class="btn primary" data-a="again">🔁 다시 해 보기</button>');
      }
    }
    go('');
    void t0;
  }

  function offline(src, _x, direct, why) {
    const out = watercolor(src);
    if (direct) { App.ink.replace(out); App.hint('물감이 번진 것처럼 바꿨어요 🎨 ↩️ 로 되돌릴 수 있어요', 5000); return; }
    const m = modal(`<h2>🎨 물감 번지기</h2><div class="mg-row"><div class="mg-prev"></div></div>
      <p class="mut">${why || 'AI 그림 마법은 아직 연결되지 않았어요.'} 지금은 기기 안에서 <b>물감이 번진 느낌</b>만 줄 수 있어요.${why ? '' : ' 그림을 알아보고 새로 그려 주는 무료 마법은 어른 설정(⚙️ 길게 누르기)에서 연결할 수 있어요.'}</p>
      <div class="acts"><button class="btn" data-a="no">그대로 둘래요</button><button class="btn good" data-a="ok">🎨 이렇게 바꿀래요</button></div>`, 'magic');
    previewBox(m, out);
    m.el.onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; m.close(); if (a === 'ok') { App.ink.replace(out); App.hint('↩️ 로 되돌릴 수 있어요', 4000); } };
  }

  /* 어른 설정에 들어갈 칸 */
  function settingsHtml() {
    const s = st();
    return `<div class="ai-set"><h3>✨ 그림 마법 (무료 AI)</h3>
      <div class="ai-f"><label for="s-ai-url">Worker 주소</label><div class="ai-row"><input id="s-ai-url" type="text" inputmode="url" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="https://picbook-magic.내이름.workers.dev" value="${esc(s.aiUrl || '')}"><button class="btn small" id="s-ai-paste" type="button">📋 붙여넣기</button></div></div>
      <div class="ai-f"><label for="s-ai-pass">Worker 암호</label><div class="ai-row"><input id="s-ai-pass" type="password" autocomplete="new-password" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="MAGIC_PASS에 넣은 암호" value="${esc(s.aiPass || '')}"><button class="btn small" id="s-ai-eye" type="button">👁 보기</button></div></div>
      <label>하루 AI 마법 횟수 <input id="s-ai-per" type="number" min="0" max="200" value="${s.magicPerDay ?? 15}" style="width:90px"></label>
      <div class="row"><button class="btn small" id="s-ai-test" type="button">🔌 연결 확인</button><button class="btn small" id="s-ai-qr" type="button">📱 다른 기기로 옮기기 (QR)</button><span id="s-ai-res" class="mut"></span></div>
      ${family() ? '<label class="ai-fam"><input id="s-ai-fam" type="checkbox" checked> 우리 집 다른 태블릿에도 저절로 넣기</label><p class="lim">켜고 저장하면 주소와 암호를 놀이 기록을 모으는 <b>비공개 저장소</b>에 두고, 기록 모으기가 연결된 태블릿이 그림책을 열 때 받아 가요. 앱을 업데이트해도 다시 넣지 않아도 돼요.</p>' : ''}
      <p class="lim">Worker 주소를 비워 두면 기기 안 <b>물감 번지기</b>만 해요. Cloudflare 무료 Worker를 연결하면 AI가 그림을 알아보고 수채화 그림책 그림으로 다시 그려 줘요. 결제 정보가 없어서 요금이 나가지 않고, 하루 무료량을 다 쓰면 그날만 멈춰요(매일 오전 9시에 다시 채워져요).<br>
      마법을 누르면 그 쪽 그림(작게 줄인 것)과 문장이 우리 Worker를 거쳐 Cloudflare로 보내져요. 만드는 법: 저장소의 <code>worker/설치안내.md</code></p></div>`;
  }
  // 앞뒤 빈칸이나 https:// 를 빠뜨려도 알아서 고쳐요
  function cleanUrl(v) { v = v.replace(/\s+/g, '').replace(/\/+$/, ''); return !v ? '' : /^https?:\/\//i.test(v) ? v.replace(/^http:/i, 'https:') : 'https://' + v; }
  function settingsSave(root) {
    const s = st(), had = !!s.aiUrl;
    s.aiUrl = cleanUrl($('#s-ai-url', root).value);
    s.aiPass = $('#s-ai-pass', root).value.trim();
    s.magicPerDay = Math.max(0, +$('#s-ai-per', root).value || 0);
    s.aiOff = !s.aiUrl && (had || !!s.aiOff);                       // 일부러 비운 기기에는 다시 넣지 않아요
    const box = $('#s-ai-fam', root);
    s.aiFam = !!(box && box.checked && s.aiUrl);
    if (s.aiFam) { s.aiTell = true; tellFamily(); }
  }

  /* ---------- 한 번 넣으면 우리 집 태블릿에 모두 ----------
     놀이 기록 모으기(play/net.js)가 연결돼 있을 때만, 같은 비공개 저장소의 파일 하나에 주소와 암호를 둬요 */
  const family = () => g.PGNet && PGNet.shared && PGNet.linked() ? PGNet : null;
  const good = d => d && typeof d.u === 'string' && /^https:\/\/[^\s/]+/.test(d.u) && typeof d.p === 'string' && d.p ? d : null;
  async function tellFamily() {
    const N = family(), s = st(); if (!N || !s.aiTell || !s.aiUrl || !s.aiPass) return;
    try { await N.shared('magic', { v: 1, u: s.aiUrl, p: s.aiPass }); s.aiTell = false; await App.saveSettings(); toast('✨ 그림 마법을 우리 집 태블릿에 나눴어요'); }
    catch (e) { toast('인터넷이 이어지면 다른 태블릿에도 나눌게요'); }
  }
  async function fromFamily() {
    for (let i = 0; i < 20 && !family(); i++) await new Promise(r => setTimeout(r, 500));
    const N = family(), s = st(); if (!N) return;
    if (s.aiTell) return tellFamily();        // 지난번에 못 올린 것부터
    if (s.aiOff || (s.aiUrl && !s.aiFam)) return;   // 이 기기에만 따로 넣은 설정은 건드리지 않아요
    let d = null; try { d = good(await N.shared('magic')); } catch (e) { return; }
    if (!d || $('#s-ai-url') || s.aiTell || (s.aiUrl === d.u && s.aiPass === d.p)) return;   // 어른 설정을 열어 둔 동안에는 바꾸지 않아요
    const first = !s.aiUrl; s.aiUrl = d.u; s.aiPass = d.p; s.aiFam = true;
    try { await App.saveSettings(); } catch (e) { return; }
    if (first) toast('✨ 이제 마법 그림을 쓸 수 있어요!');
  }
  function settingsBind(root) {
    const box = $('#s-ai-url', root), pass = $('#s-ai-pass', root);
    $('#s-ai-paste', root).onclick = async () => {
      try { const t = (await navigator.clipboard.readText()).trim(); if (t) box.value = cleanUrl(t); else throw 0; }
      catch (e) { $('#s-ai-res', root).textContent = '주소 칸을 누르고 Ctrl+V(태블릿은 길게 눌러 붙여넣기)를 해 주세요'; }
      box.focus();
    };
    $('#s-ai-eye', root).onclick = e => { const hide = pass.type === 'text'; pass.type = hide ? 'password' : 'text'; e.currentTarget.textContent = hide ? '👁 보기' : '🙈 숨기기'; };
    $('#s-ai-test', root).onclick = async () => {
      const out = $('#s-ai-res', root), u = cleanUrl(box.value), pw = pass.value.trim();
      if (!u) { out.textContent = '❗ Worker 주소를 먼저 넣어 주세요'; return; }
      box.value = u;
      out.textContent = '확인 중…';
      const r = await check(u, pw); out.textContent = r.ok ? '✅ 연결됐어요! 저장을 눌러 주세요' : r.msg;
    };
    $('#s-ai-qr', root).onclick = () => {
      const u = cleanUrl(box.value), pw = pass.value.trim();
      if (!u || !pw) { $('#s-ai-res', root).textContent = '❗ Worker 주소와 암호를 먼저 넣어 주세요'; return; }
      box.value = u; showQr(u, pw);
    };
  }
  async function check(u, pw) {
    if (/[^\x20-\x7e]/.test(pw)) return { msg: '❗ 암호에 한글이 있으면 연결할 수 없어요. Cloudflare의 MAGIC_PASS와 여기 암호를 영어와 숫자로 바꿔 주세요' };
    try {
      const j = JSON.parse((await ask(u)).text);
      if (!j.ok) return { msg: '❗ 응답이 이상해요. 주소를 확인해 주세요' };
      if (!j.ai) return { msg: '⚠️ 연결은 됐는데 Workers AI 바인딩(AI)이 없어요' };
      const r = await ask(u, { post: true, pass: pw });
      return r.status === 401 ? { msg: '❗ 암호가 맞지 않아요' } : { ok: true };
    } catch (e) { return { msg: '❗ 연결이 안 돼요. 주소를 확인해 주세요' }; }
  }

  /* ---------- 설정을 QR로 다른 기기에 옮기기 ----------
     QR은 이 기기 안에서 만들고, 값은 주소의 # 뒤에 담아요. # 뒤는 서버로 보내지지 않아요. */
  const HOME = WEB;
  const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  function showQr(u, pw) {
    const here = location.protocol === 'https:' && !inApp ? location.origin + location.pathname.replace(/index\.html$/, '') : HOME;
    const q = g.qrcode(0, 'M');
    try { q.addData(here + '#ai=' + pack({ u, p: pw })); q.make(); } catch (e) { toast('주소나 암호가 너무 길어서 QR로 만들 수 없어요'); return; }
    const m = modal(`<h2>📱 다른 기기로 옮기기</h2><div class="qr-row"><div class="qr">${q.createSvgTag({ cellSize: 4, margin: 16, scalable: true })}</div>
      <ol><li>태블릿이나 휴대폰의 <b>카메라</b>로 이 QR을 비춰요.</li><li>화면에 뜨는 <b>주소</b>를 눌러요.</li><li>그림책이 열리면 <b>이 기기에 저장</b>을 눌러요.</li></ol></div>
      <p class="lim">🔒 이 QR에는 암호가 들어 있어요. 다른 사람에게 보여 주거나 사진으로 보내지 마세요.</p>
      <div class="acts"><button class="btn primary">닫기</button></div>`, 'qrbox');
    $('.acts .btn', m.el).onclick = m.close;
  }
  /* QR로 열었을 때: 주소창에서 값을 먼저 지우고, 물어본 다음에만 저장해요 */
  function receive() {
    const x = /^#ai=([\w-]+)$/.exec(location.hash); if (!x) return;
    history.replaceState(null, '', location.pathname + location.search);
    let u = '', p = '', host = '';
    try { const o = unpack(x[1]), url = new URL(o.u); if (url.protocol === 'https:' && typeof o.p === 'string' && o.p) { u = cleanUrl(o.u); p = o.p; host = url.host; } } catch (e) { }
    const over = html => { const m = modal(html, 'aiset'); m.back.classList.add('top'); return m; };
    if (!u) { const b = over('<h2>QR을 읽지 못했어요</h2><p>PC의 어른 설정에서 QR을 다시 띄우고 한 번 더 찍어 주세요.</p><div class="acts"><button class="btn primary">닫기</button></div>'); $('.btn', b.el).onclick = b.close; return; }
    const same = st().aiUrl === u && st().aiPass === p, had = !!st().aiUrl && !same;
    const m = over(`<h2>✨ 그림 마법 설정을 받았어요</h2><p>이 기기에서도 AI 그림 마법을 쓸 수 있게 저장할까요?</p><p class="ai-host">연결할 곳: <b>${esc(host)}</b></p>
      <p class="mut">${had ? '이 기기에 있던 Worker 주소와 암호가 새 것으로 바뀌어요. ' : ''}만든 책과 다른 설정은 그대로예요.</p><p class="lim">우리 집에서 직접 띄운 QR이 아니라면 저장하지 마세요.</p>
      <div class="acts"><button class="btn" data-n>아니요</button><button class="btn good" data-y>이 기기에 저장</button></div>`);
    $('[data-n]', m.el).onclick = m.close;
    $('[data-y]', m.el).onclick = async () => {
      const old = [st().aiUrl, st().aiPass]; st().aiUrl = u; st().aiPass = p; st().aiFam = st().aiOff = st().aiTell = false;
      const done = (t, b) => { m.el.innerHTML = `<h2>${t}</h2><p class="ai-res">${b}</p><div class="acts"><button class="btn primary">그림책 시작하기</button></div>`; $('.btn', m.el).onclick = m.close; };
      try { await App.saveSettings(); } catch (e) { [st().aiUrl, st().aiPass] = old; done('저장하지 못했어요', '이 브라우저에서는 설정을 저장할 수 없어요. 사생활 보호 모드라면 끄고 다시 찍어 주세요.'); return; }
      done('✅ 저장했어요', '연결되는지 확인하고 있어요…');
      const r = await check(u, p);
      const box = $('.ai-res', m.el); if (box) box.textContent = r.ok ? '연결도 확인했어요! 이제 ✨ 마법 그림을 쓸 수 있어요. 다음에도 지금 이 브라우저로 열어 주세요.' : r.msg.replace('❗ ', '') + ' (설정은 저장해 두었어요)';
    };
  }
  addEventListener('hashchange', receive);

  App.magic = { run, settingsHtml, settingsSave, settingsBind, aiReady, receive, fromFamily };
  $('#btn-magic').onclick = run;
})(window);
