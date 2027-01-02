/* 나누기(책 파일·PNG·인쇄·게시 묶음), 어른 설정, ?book= 읽기 전용, 시작 */
(function (g) {
  'use strict';
  const App = g.App, { S, $, $$, h, esc, modal, confirmBox, toast, show, A, Rd } = App;

  /* ---------- ZIP (압축 없이 담기) ---------- */
  let crcT;
  function crc32(u8) {
    if (!crcT) { crcT = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; } }
    let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function makeZip(files) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    files.forEach(f => {
      const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), nm, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, time, true); ch.setUint16(14, date, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      cen.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + sz;
    });
    let cs = 0; cen.forEach(c => cs += c.length);
    const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }
  const bytes = async b => new Uint8Array(await b.arrayBuffer());
  const strBytes = s => new TextEncoder().encode(s);
  const toDataUrl = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
  function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 4000); }
  async function shareOrSave(files, title) {
    try {
      if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, title }); return 'shared'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    files.forEach(f => saveBlob(f, f.name)); return 'saved';
  }
  const fileSlug = s => (String(s || '책').trim().replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40)) || '책';
  const extOf = t => /png/.test(t) ? 'png' : /webp/.test(t) ? 'webp' : /jpe?g/.test(t) ? 'jpg' : /mp4|aac|m4a/.test(t) ? 'm4a' : /ogg/.test(t) ? 'ogg' : /webm/.test(t) ? 'webm' : 'bin';

  /* ---------- 그림 합치기 (PNG) ---------- */
  function svgImg(bg) {
    return new Promise(res => {
      const svg = A.bgSvg(bg).replace('<svg ', '<svg width="1200" height="900" ');
      const im = new Image(); const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => res(null); im.src = u;
    });
  }
  async function composePage(p, W) {
    W = W || 1200; const H = W * 3 / 4, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    const bg = await svgImg(p.bg); if (bg) x.drawImage(bg, 0, 0, W, H);
    if (p.drawing) { try { const bm = await createImageBitmap(p.drawing); x.drawImage(bm, 0, 0, W, H); } catch (e) { } }
    for (const s of p.stickers || []) {
      if (s.img) {
        const im = new Image(); im.src = s.img; try { await im.decode(); } catch (e) { continue; }
        const w = s.s * W * 1.5, hh = w * im.naturalHeight / im.naturalWidth; x.save(); x.translate(s.x * W, s.y * H); x.rotate(s.r * Math.PI / 180); x.drawImage(im, -w / 2, -hh / 2, w, hh); x.restore(); continue;
      }
      x.save(); x.translate(s.x * W, s.y * H); x.rotate(s.r * Math.PI / 180);
      x.font = `${s.s * W}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s.e, 0, s.s * W * 0.05); x.restore();
    }
    return c;
  }
  function wrapText(x, text, maxW) {
    const lines = []; String(text || '').split('\n').forEach(par => { let line = ''; for (const ch of par) { if (x.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; } else line += ch; } lines.push(line); });
    return lines;
  }
  async function composeWithText(p, label) {
    const W = 1200, pc = await composePage(p, W);
    const tmp = document.createElement('canvas').getContext('2d'); tmp.font = 'bold 44px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    const lines = wrapText(tmp, p.text || '', W - 120), th = Math.max(140, lines.length * 64 + 70);
    const c = document.createElement('canvas'); c.width = W; c.height = 900 + th; const x = c.getContext('2d');
    x.fillStyle = '#fff8ec'; x.fillRect(0, 0, W, c.height); x.drawImage(pc, 0, 0);
    x.fillStyle = '#3a2a1a'; x.font = 'bold 44px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; x.textBaseline = 'top';
    lines.forEach((l, i) => x.fillText(l, 60, 900 + 36 + i * 64));
    x.font = '28px sans-serif'; x.fillStyle = '#9a8466'; x.textAlign = 'right'; x.fillText(label, W - 30, c.height - 40);
    return c;
  }
  async function composeCover(b) {
    const c = await composePage(b.pages[b.coverPage || 0], 1200), x = c.getContext('2d');
    x.fillStyle = 'rgba(255,248,236,.9)'; x.fillRect(0, 640, 1200, 260); x.textAlign = 'center'; x.fillStyle = '#3a2a1a';
    x.font = 'bold 84px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; x.textBaseline = 'alphabetic'; x.fillText(b.title || '이름 없는 책', 600, 750, 1100);
    x.font = 'bold 40px "Malgun Gothic",sans-serif'; x.fillStyle = '#8a6d4b'; x.fillText((b.authors || []).join(' · '), 600, 830, 1100);
    return c;
  }
  const canvasPng = c => new Promise(res => c.toBlob(res, 'image/png'));

  /* ---------- 책 파일(HTML 하나) ---------- */
  async function srcText(u) { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.text(); }
  async function buildHtml(b) {
    const [css, assets, fx, reader] = await Promise.all([srcText('reader.css'), srcText('assets.js'), srcText('fx.js'), srcText('reader.js')]);
    const pages = [];
    for (const p of b.pages) pages.push({ bg: p.bg, stickers: p.stickers, text: p.text, drawing: p.drawing ? await toDataUrl(p.drawing) : null, audio: p.audio ? await toDataUrl(p.audio) : null });
    const data = JSON.stringify({ title: b.title, authors: b.authors, coverPage: b.coverPage || 0, pages }).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
    const S2 = '</' + 'script>';
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(b.title || '그림책') + '</title><style>html,body{margin:0;height:100%}' + css + '</style></head><body><div id="app" style="height:100vh"></div><script>' +
      assets + S2 + '<script>' + fx + S2 + '<script>' + reader + S2 + '<script>var BOOK=' + data + ';Reader.mount(document.getElementById("app"),BOOK,{note:"우리 가족이 만든 그림책 · 읽기 전용이에요 (고친 내용은 원래 책에 돌아가지 않아요)"});' + S2 + '</body></html>';
  }
  async function shareFile(b) {
    if (!b.finished) { toast('먼저 책을 마무리해 주세요 (🎉 다 됐어요)'); return; }
    toast('책 파일을 만드는 중…', 8000);
    try {
      const html = await buildHtml(b), f = new File([html], fileSlug(b.title) + '.html', { type: 'text/html' });
      const r = await shareOrSave([f], b.title); toast(r === 'saved' ? '파일을 내려받았어요 (' + Math.round(f.size / 1024) + 'KB)' : r === 'shared' ? '보냈어요!' : '취소했어요', 4000);
    } catch (e) { console.error(e); toast('책 파일을 만들지 못했어요. 웹 주소(https)에서 열어 주세요.', 5000); }
  }

  /* ---------- 그림으로 ---------- */
  async function sharePng(b) {
    toast('그림을 만드는 중…', 8000);
    const files = [{ name: '00_표지.png', data: await bytes(await canvasPng(await composeCover(b))) }];
    for (let i = 0; i < b.pages.length; i++) files.push({ name: String(i + 1).padStart(2, '0') + '_쪽.png', data: await bytes(await canvasPng(await composeWithText(b.pages[i], `${i + 1} / ${b.pages.length}`))) });
    const zip = new File([makeZip(files)], fileSlug(b.title) + '_그림.zip', { type: 'application/zip' });
    const r = await shareOrSave([zip], b.title); toast(r === 'saved' ? '그림 묶음(ZIP)을 내려받았어요' : r === 'shared' ? '보냈어요!' : '취소했어요', 4000);
  }
  function printBook(b) {
    const pa = $('#print-area'); pa.innerHTML = ''; const rb = App.toReader(b);
    const cov = h('div', 'pp'); cov.appendChild(Rd.stage(rb.pages[rb.coverPage] || { bg: 'blank', stickers: [] })); cov.appendChild(h('h1', '', esc(b.title || '이름 없는 책'))); cov.appendChild(h('p', '', esc((b.authors || []).join(' · ')))); pa.appendChild(cov);
    rb.pages.forEach(p => { const d = h('div', 'pp'); d.appendChild(Rd.stage(p)); d.appendChild(h('p', '', esc(p.text || ''))); pa.appendChild(d); });
    setTimeout(() => { g.print(); }, 600);
  }

  /* ---------- 게시용 묶음 ---------- */
  async function publish(b) {
    if (!b.finished) { toast('먼저 책을 마무리해 주세요'); return; }
    const slug = ($('#sh-slug').value.trim() || 'book').replace(/[\\/:*?"<>|\s]+/g, '-');
    const alias = $('#sh-alias-on').checked ? ($('#sh-alias').value.trim() || '꼬마 작가들') : null;
    confirmBox('⚠️ 공개 웹에 올리는 책이에요', 'GitHub Pages는 <b>공개 웹</b>이에요. 링크를 아는 사람은 누구나 볼 수 있고, 검색에 걸릴 수 있어요.<br><br>• 실제 얼굴 사진은 쓰지 마세요.<br>• 이름은 별명으로 바꾸는 것을 권해요' + (alias ? ' (지금: “' + esc(alias) + '”)' : ' (지금은 실제 이름 그대로예요!)'), '확인했어요, 만들기', async () => {
      toast('게시용 묶음을 만드는 중…', 8000);
      const files = [], pages = [];
      b.pages.forEach((p, i) => {
        const o = { bg: p.bg, stickers: p.stickers, text: p.text, drawing: null, audio: null }, n = i + 1;
        if (p.drawing) { o.drawing = `img/p${n}.${extOf(p.drawing.type)}`; files.push({ name: o.drawing, blob: p.drawing }); }
        if (p.audio) { o.audio = `audio/p${n}.${extOf(p.audioType || p.audio.type)}`; files.push({ name: o.audio, blob: p.audio }); }
        pages.push(o);
      });
      const json = JSON.stringify({ title: b.title, authors: alias ? [alias] : b.authors, coverPage: b.coverPage || 0, pages }, null, 1);
      const out = [{ name: 'book.json', data: strBytes(json) }];
      for (const f of files) out.push({ name: f.name, data: await bytes(f.blob) });
      out.push({ name: '올리는법.txt', data: strBytes(`1) 이 ZIP의 압축을 풀어요.\n2) 풀린 파일(book.json, img, audio)을 저장소의 books/${slug}/ 폴더에 올려요.\n3) 잠시 뒤 아래 주소로 열려요.\n   https://<내아이디>.github.io/<저장소이름>/index.html?book=${encodeURIComponent(slug)}\n\n※ 공개 웹이에요. 링크를 아는 사람은 누구나 볼 수 있어요.\n※ 파일 하나는 100MB보다 작아야 해요.\n`) });
      const zip = makeZip(out); saveBlob(zip, slug + '_게시용.zip');
      const m = modal(`<h2>✅ 게시용 묶음을 내려받았어요</h2><p>1. ZIP을 풀어서 <code>book.json</code>, <code>img</code>, <code>audio</code>를 저장소의 <code>books/${esc(slug)}/</code> 폴더에 올려요.<br>2. 아래 주소로 열어요 (읽기만 돼요):<br><code>https://내아이디.github.io/저장소이름/index.html?book=${esc(encodeURIComponent(slug))}</code></p><p class="lim">묶음 크기: ${(zip.size / 1048576).toFixed(1)}MB · 파일 하나가 100MB보다 작아야 해요. 링크로 열면 고치기·녹음은 보이지 않아요.</p><div class="acts"><button class="btn primary">닫기</button></div>`);
      $('button', m.el).onclick = m.close;
    });
  }

  /* ---------- 나누기 화면 ---------- */
  App.openShare = function (b) {
    show('share'); $('#sh-title').textContent = '📤 「' + (b.title || '이름 없는 책') + '」 나누기';
    $('#sh-back').onclick = () => App.renderShelf();
    const slug = (b.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    $('#sh-slug').value = slug || 'book-' + b.id.slice(0, 4);
    $('#sh-file').onclick = () => shareFile(b); $('#sh-png').onclick = () => sharePng(b).catch(e => toast('만들지 못했어요')); $('#sh-print').onclick = () => printBook(b); $('#sh-pub').onclick = () => publish(b);
  };

  /* ---------- 어른 설정 ---------- */
  async function openSettings() {
    const st = S.settings; let usage = '';
    try { const e = await navigator.storage.estimate(); usage = `저장 공간: ${(e.usage / 1048576).toFixed(1)}MB 사용 / ${(e.quota / 1048576).toFixed(0)}MB 가능`; } catch (e) { }
    const m = modal(`<h2>⚙️ 어른 설정</h2><div class="set">${st.players.map((p, i) => `<label>${i + 1}번 아이 이름 <input data-n="${i}" value="${esc(p.name)}" maxlength="8"> 나이 <input data-a="${i}" type="number" min="3" max="15" value="${p.age}" style="width:80px"></label>`).join('')}
      <label><input type="checkbox" id="s-voice" ${st.voiceGuide ? 'checked' : ''}> 버튼 안내 음성 켜기 (동생 차례일 때만 들려요)</label>
      <label><input type="checkbox" id="s-long" ${st.longBook ? 'checked' : ''}> ‘우리가 직접 만들기’를 8쪽으로 (끄면 5쪽)</label></div>
      ${App.magic ? App.magic.settingsHtml() : ''}
      <p class="lim">📱 기록은 <b>이 기기, 이 브라우저</b>에만 남아요. 다른 기기나 다른 브라우저에는 없고, 브라우저 데이터를 지우면 사라져요. 소중한 책은 ‘나누기’로 파일을 내려받아 두세요.</p>
      <p>${usage}</p><p class="mut">${Rd.TTS.ok ? '🔊 읽어 주는 목소리: 사용 가능' : '🔇 이 기기에는 한국어 읽어 주기 목소리가 없어요'}</p>
      <div class="acts"><button class="btn primary" data-ok>저장</button></div>`, 'set');
    if (App.magic && App.magic.settingsBind) App.magic.settingsBind(m.el);
    $('[data-ok]', m.el).onclick = async () => {
      $$('[data-n]', m.el).forEach(i => st.players[+i.dataset.n].name = i.value.trim() || st.players[+i.dataset.n].name);
      $$('[data-a]', m.el).forEach(i => st.players[+i.dataset.a].age = +i.value || st.players[+i.dataset.a].age);
      st.voiceGuide = $('#s-voice', m.el).checked; st.longBook = $('#s-long', m.el).checked;
      if (App.magic) App.magic.settingsSave(m.el);
      await App.saveSettings(); m.close(); toast('저장했어요');
    };
  }
  (function gear() {
    const b = $('#btn-gear'), ring = $('.ring', b); let t0, raf, on = false;
    const stop = () => { on = false; cancelAnimationFrame(raf); ring.style.setProperty('--p', '0%'); };
    b.addEventListener('pointerdown', e => { on = true; t0 = performance.now(); const f = () => { if (!on) return; const p = Math.min(1, (performance.now() - t0) / 1000); ring.style.setProperty('--p', p * 100 + '%'); if (p >= 1) { stop(); openSettings(); } else raf = requestAnimationFrame(f); }; f(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
    b.addEventListener('contextmenu', e => e.preventDefault());
  })();

  /* ---------- 시작 ---------- */
  async function viewer(name) {
    document.body.classList.add('viewer'); show('read');
    const root = $('#reader-root');
    try {
      const base = 'books/' + encodeURIComponent(name) + '/';
      const r = await fetch(base + 'book.json'); if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      j.pages.forEach(p => { if (p.drawing) p.drawing = base + p.drawing; if (p.audio) p.audio = base + p.audio; });
      Rd.mount(root, j, { note: '읽기 전용 · 함께 고치기는 지원하지 않아요' });
    } catch (e) { root.innerHTML = '<div style="padding:40px;text-align:center;font-size:22px">책을 찾지 못했어요 😢<br><small>주소의 책 이름을 확인해 주세요.</small></div>'; }
  }
  $('#btn-new').onclick = () => App.newBookFlow();
  async function init() {
    const q = new URLSearchParams(location.search).get('book');
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
    document.addEventListener('gesturestart', e => e.preventDefault());
    Rd.ttsInit();
    if (q) { viewer(q); return; }
    try { await App.loadSettings(); await App.renderShelf(); }
    catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="padding:30px;font-size:20px">이 브라우저에서는 저장 기능(IndexedDB)을 쓸 수 없어요. 사생활 보호 모드를 끄고 다시 열어 주세요.</p>'); return; }
    App.magic.receive(); App.magic.fromFamily();
  }
  g.addEventListener('DOMContentLoaded', init);
  if (document.readyState !== 'loading') init();
  g.App.composePage = composePage; g.App.makeZip = makeZip; g.App.buildHtml = buildHtml;
})(window);
