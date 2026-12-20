/* 그림 마법 중계 Worker (Cloudflare Workers 무료 요금제)
   앱이 아이 그림을 보내면 Workers AI의 FLUX.2 [klein] 4B로 수채화·파스텔 그림책 그림을 만들어 돌려줘요.
   필요한 설정 (설치 안내: worker/설치안내.md)
   - 바인딩: Workers AI, 이름 AI
   - 비밀 값: MAGIC_PASS (앱 어른 설정에 넣는 암호와 같게) */
const MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
// 이 주소에서 연 앱만 쓸 수 있어요. 다른 주소에 올렸다면 여기에 보태 주세요.
const ALLOWED = ['https://thector0-art.github.io', 'http://localhost:8765', 'http://127.0.0.1:8765'];

const STYLE = [
  'A warm, gentle children\'s picture-book illustration of the scene in image 0, which is a rough drawing by young children.',
  'Keep the same subjects, positions, sizes and colors as the drawing, and turn them into cute, friendly, rounded characters and objects.',
  'Soft watercolor washes with pastel colored-pencil texture on cream paper, soft daylight, cozy and comforting mood.',
  'Safe for small children: nothing scary or violent. No text, letters, numbers or logos.',
].join(' ');

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED.includes(o) ? o : ALLOWED[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Magic-Pass',
    'Vary': 'Origin',
  };
}
const json = (obj, status, h) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json' }, h) });

export default {
  async fetch(req, env) {
    const h = cors(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    if (req.method !== 'POST') return json({ ok: true, hello: '그림 마법 Worker가 잘 돌아가고 있어요', ai: !!env.AI }, 200, h);
    if (!env.AI) return json({ error: 'noai' }, 500, h);
    if (!env.MAGIC_PASS || req.headers.get('X-Magic-Pass') !== env.MAGIC_PASS) return json({ error: 'pass' }, 401, h);

    let inForm;
    try { inForm = await req.formData(); } catch (e) { return json({ error: 'bad' }, 400, h); }
    const img = inForm.get('image');
    if (!img || typeof img === 'string' || img.size > 1500000) return json({ error: 'bad' }, 400, h);
    const story = String(inForm.get('story') || '').slice(0, 300);
    const hint = String(inForm.get('hint') || '').slice(0, 40);

    const form = new FormData();
    form.append('prompt', STYLE + (hint ? ' The child says the main subject is: ' + hint + '.' : '') + (story ? ' Story of this page (Korean, do not write it): ' + story : ''));
    form.append('width', '1024');
    form.append('height', '768');
    form.append('input_image_0', img, 'drawing.jpg');
    const packed = new Response(form);
    try {
      const out = await env.AI.run(MODEL, { multipart: { body: packed.body, contentType: packed.headers.get('content-type') } });
      const b64 = out && (out.image || (out.result && out.result.image));
      if (!b64) return json({ error: 'empty' }, 502, h);
      return json({ image: b64 }, 200, h);
    } catch (e) {
      const m = String((e && e.message) || e);
      console.log('ai error', m);
      if (/4006|daily free allocation|neurons|quota|capacity/i.test(m)) return json({ error: 'quota' }, 429, h);
      if (/3030|nsfw|safety|flagged|rejected/i.test(m)) return json({ error: 'safety' }, 422, h);
      return json({ error: 'server' }, 502, h);
    }
  },
};
