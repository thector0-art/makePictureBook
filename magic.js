/* ✨ 그림 마법: 대충 그린 그림을 Claude가 알아보고 수채화풍 그림(SVG)으로 다시 그려 줘요.
   어른 설정에서 API 키를 넣었을 때만 인터넷으로 보내요. 키가 없거나 인터넷이 안 되면 기기 안에서 '물감 번지기'만 해요. */
(function (g) {
  'use strict';
  const App = g.App, { S, $, h, esc, modal, toast } = App;
  const MODELS = [['claude-opus-5-5', 'Claude Opus 5.5 (기본 · 가장 잘 그려요)'], ['claude-sonnet-5-5', 'Claude Sonnet 5.5 (더 빠르고 저렴해요)']];
  const W = 1200, H = 900;

  const SYSTEM = `너는 어린이 그림책 삽화가야. 5~10살 아이가 태블릿에 손가락으로 대충 그린 그림을 보고, 무엇을 그렸는지 알아맞힌 다음 같은 장면을 따뜻한 수채화·파스텔 그림책 삽화로 다시 그려.

규칙
- svg에는 SVG 문서 하나만 넣어. 루트는 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">.
- 배경(하늘, 땅, 방 전체 등 화면을 가득 채우는 면)은 그리지 마. 쪽마다 배경 그림이 따로 있어서 겹쳐 놓을 거야. 빈 곳은 투명하게 둬.
- 아이가 그린 것의 위치·크기·방향을 최대한 지켜. 여러 개를 그렸으면 모두 그려.
- 아이 그림의 색과 특징(예: 노란 몸, 큰 귀, 웃는 얼굴)을 살려서 더 예쁘게 다듬어.
- 화풍: 파스텔 색, 부드러운 가장자리, 종이에 물감이 번진 듯한 수채화. <defs>의 filter로 feTurbulence + feDisplacementMap(가장자리 번짐), feGaussianBlur(살짝 번짐)를 쓰고, 색면은 opacity 0.65~0.9로 겹쳐 칠해. 윤곽선은 짙은 갈색(#6b4f3a 근처) 2~4px 부드러운 선.
- 귀엽고 다정하게. 무섭거나 폭력적인 표현은 쓰지 마.
- 글자(<text>), <script>, <foreignObject>, <image>, <a>, 외부 링크, on으로 시작하는 속성은 절대 쓰지 마.
- SVG는 간결하게(대략 120개 요소 이하).
- label: 무엇을 그렸는지 한국어로 짧게(예: "노란 아기 고양이"). emoji: 어울리는 이모지 하나.
- 무엇인지 헷갈리면 이야기 문장과 '그려 볼 것'을 보고 가장 그럴듯한 것으로 짐작해.`;

  const SCHEMA = {
    type: 'object',
    properties: { label: { type: 'string' }, emoji: { type: 'string' }, svg: { type: 'string' } },
    required: ['label', 'emoji', 'svg'], additionalProperties: false,
  };

  const st = () => S.settings;
  const aiReady = () => !!(st().aiOn && st().aiKey);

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

  /* SVG 정리: 위험한 요소·속성을 지워요 (그림은 <img>로만 그려서 스크립트는 원래 실행되지 않아요) */
  function cleanSvg(s) {
    const m = String(s).match(/<svg[\s\S]*<\/svg>/i); if (!m) throw new Error('SVG가 없어요');
    const doc = new DOMParser().parseFromString(m[0], 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length) throw new Error('SVG를 읽지 못했어요');
    root.querySelectorAll('script,foreignObject,image,a,iframe,text').forEach(e => e.remove());
    root.querySelectorAll('style').forEach(e => { e.textContent = e.textContent.replace(/@import[^;]*;?/gi, '').replace(/url\(\s*['"]?(?!#)[^)]*\)/gi, 'none'); });
    root.querySelectorAll('*').forEach(e => Array.from(e.attributes).forEach(at => {
      const n = at.name.toLowerCase(), v = at.value.trim();
      if (n.startsWith('on')) e.removeAttribute(at.name);
      else if ((n === 'href' || n === 'xlink:href') && !v.startsWith('#')) e.removeAttribute(at.name);
      else if (/url\(\s*['"]?(?!#)/i.test(v)) e.removeAttribute(at.name);
    }));
    root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    root.setAttribute('viewBox', root.getAttribute('viewBox') || '0 0 1200 900');
    root.setAttribute('width', W); root.setAttribute('height', H);
    return new XMLSerializer().serializeToString(root);
  }
  async function svgToCanvas(svg) {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      c.getContext('2d').drawImage(img, 0, 0, W, H);
      return c;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }

  /* Claude API 호출 (Messages API, 브라우저에서 직접) */
  async function askClaude(b64, ctx, fix, signal) {
    const text = [
      `이야기: ${ctx.title || '(제목 없음)'}`,
      ctx.sentence ? `이 쪽 문장: ${ctx.sentence}` : '',
      ctx.draw ? `그려 볼 것: ${ctx.draw}` : '',
      `쪽 배경: ${ctx.bg}`,
      fix ? `아이가 알려 준 것: 이건 "${fix}"래. 꼭 이것으로 그려 줘.` : '',
      '위 그림을 알아보고 수채화 그림책 삽화 SVG로 다시 그려 줘.',
    ].filter(Boolean).join('\n');
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': st().aiKey,
        'anthropic-version': '2026-10-21',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: st().aiModel || MODELS[0][0],
        max_tokens: 16000,
        fallbacks: 'default',
        system: SYSTEM,
        output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/png', data: b64 } },
          { type: 'text', text },
        ] }],
      }),
    });
    let j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) {
      const msg = (j && j.error && j.error.message) || '';
      const e = new Error(msg || ('HTTP ' + r.status)); e.status = r.status; e.kind = 'http';
      if (r.status === 401 || r.status === 403) e.kid = '어른 설정의 API 키를 확인해 주세요.';
      else if (r.status === 429) e.kid = '마법을 너무 많이 썼어요. 조금 쉬었다가 다시 해 봐요.';
      else if (/credit/i.test(msg)) e.kid = 'API 계정의 크레딧이 모자라요. 어른에게 알려 주세요.';
      else if (r.status >= 500) e.kid = '마법 서버가 바빠요. 잠시 뒤에 다시 해 봐요.';
      throw e;
    }
    if (j.stop_reason === 'refusal') { const e = new Error('refusal'); e.kid = '이 그림은 마법을 쓸 수 없었어요. 다르게 그려 볼까요?'; throw e; }
    if (j.stop_reason === 'max_tokens') { const e = new Error('max_tokens'); e.kid = '그림이 너무 복잡했어요. 다시 해 봐요.'; throw e; }
    const tb = (j.content || []).find(c => c.type === 'text');
    if (!tb) throw new Error('빈 답');
    const out = JSON.parse(tb.text);
    return { label: String(out.label || '').slice(0, 30), emoji: String(out.emoji || '✨').slice(0, 8), svg: cleanSvg(out.svg) };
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
    const ctx = App.ink.context();
    const b64 = snapshotB64(src);
    const m = modal(`<h2 class="mg-h">✨ 마법 가루를 뿌리는 중…</h2>
      <div class="mg-row"><div class="mg-before"></div><div class="mg-arrow">➜</div><div class="mg-prev"><div class="mg-wait"><span>✨</span><span>🎨</span><span>🖌️</span></div></div></div>
      <p class="mg-msg mut">그림을 알아보고 수채화로 다시 그리고 있어요. 30초~1분쯤 걸려요.</p>
      <div class="mg-fix" hidden><label class="inl">아니야, 이건 <input class="mg-fix-in" maxlength="20" placeholder="예: 강아지" autocomplete="off" spellcheck="false"></label></div>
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
        const r = await askClaude(b64, ctx, fix, ac.signal);
        const canvas = await svgToCanvas(r.svg);
        if (!alive) return;
        result = { ...r, canvas };
        clearInterval(timer);
        $('.mg-h', m.el).textContent = `${r.emoji} 이건 “${r.label}” 같아요!`;
        msg.textContent = '바꿀까요? 바꾼 다음에도 ↩️ 되돌리기로 원래 그림을 다시 볼 수 있어요.';
        previewBox(m, canvas);
        $('.mg-fix', m.el).hidden = false;
        setActs('<button class="btn" data-a="keep">그대로 둘래요</button><button class="btn" data-a="again">🔁 다시 그려 줘</button><button class="btn good" data-a="ok">✨ 이걸로 바꿀래요</button>');
        App.say(`이건 ${r.label} 같아요`);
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

  function offline(src, _x, direct) {
    const out = watercolor(src);
    if (direct) { App.ink.replace(out); App.hint('물감이 번진 것처럼 바꿨어요 🎨 ↩️ 로 되돌릴 수 있어요', 5000); return; }
    const m = modal(`<h2>🎨 물감 번지기</h2><div class="mg-row"><div class="mg-prev"></div></div>
      <p class="mut">${st().aiOn ? 'AI 키가 아직 없어요.' : 'AI 그림 마법은 꺼져 있어요.'} 지금은 기기 안에서 <b>물감이 번진 느낌</b>만 줄 수 있어요. 그림을 알아보고 새로 그려 주는 마법은 어른 설정(⚙️ 길게 누르기)에서 켤 수 있어요.</p>
      <div class="acts"><button class="btn" data-a="no">그대로 둘래요</button><button class="btn good" data-a="ok">🎨 이렇게 바꿀래요</button></div>`, 'magic');
    previewBox(m, out);
    m.el.onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; m.close(); if (a === 'ok') { App.ink.replace(out); App.hint('↩️ 로 되돌릴 수 있어요', 4000); } };
  }

  /* 어른 설정에 들어갈 칸 */
  function settingsHtml() {
    const s = st();
    return `<div class="ai-set"><h3>✨ 그림 마법 (AI)</h3>
      <label><input type="checkbox" id="s-ai" ${s.aiOn ? 'checked' : ''}> 그림 마법 켜기</label>
      <label>Claude API 키 <input id="s-ai-key" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-..." value="${esc(s.aiKey || '')}"></label>
      <label>모델 <select id="s-ai-model">${MODELS.map(([v, n]) => `<option value="${v}" ${(s.aiModel || MODELS[0][0]) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <p class="lim">켜면 <b>✨ 마법 그림</b> 버튼을 누를 때마다 그 쪽의 그림(사진 아님)과 이야기 문장이 Anthropic(Claude API)으로 보내져요. 그 밖에는 아무것도 보내지 않아요.<br>
      키는 이 기기의 브라우저에만 저장돼요. 이 기기를 쓰는 사람은 키를 볼 수 있으니 <b>이 앱 전용 키</b>를 만들고 Claude Console에서 <b>사용 한도</b>를 낮게 정해 두세요. 요금은 키 주인의 계정으로 나가요(Opus 기준 한 번에 대략 100~300원, Sonnet은 그 절반쯤).</p></div>`;
  }
  function settingsSave(root) {
    const s = st();
    s.aiOn = $('#s-ai', root).checked;
    s.aiKey = $('#s-ai-key', root).value.trim();
    s.aiModel = $('#s-ai-model', root).value;
  }

  App.magic = { run, settingsHtml, settingsSave, aiReady, cleanSvg };
  $('#btn-magic').onclick = run;
})(window);
