/* 언제나 가로 화면으로 (돌려 달라는 말 없이)
   1) 설치한 앱, 홈 화면에 추가한 앱: 기기 화면을 진짜 가로로 돌려요.
   2) 안드로이드 브라우저: 처음 한 번 누를 때 전체 화면으로 바꾸면서 가로로 돌려요 (브라우저는 누르기 전에는 못 돌려요).
   3) 그래도 세로로 남는 기기(아이패드 등): 화면 내용을 90도 돌려서 가로로 보여 줘요.
   3)에서는 손가락 자리도 돌아가 있어서, 위치를 쓰는 곳은 Rot.pt / Rot.rect를 거쳐야 해요. */
(function (g) {
  'use strict';
  const root = document.documentElement, so = g.screen && screen.orientation;
  const viewer = new URLSearchParams(location.search).has('book');     // 링크로 읽기만 하는 화면은 세로도 그대로 보여요
  const touch = () => g.matchMedia('(pointer: coarse)').matches || g.matchMedia('(any-pointer: coarse)').matches && navigator.maxTouchPoints > 0 && !g.matchMedia('(hover: hover)').matches;
  const R = g.Rot = {
    on: false, W: 0,
    pt: e => R.on ? { x: e.clientY, y: R.W - e.clientX } : { x: e.clientX, y: e.clientY },
    rect(el) { const r = el.getBoundingClientRect(); return R.on ? { left: r.top, top: R.W - r.right, width: r.height, height: r.width } : { left: r.left, top: r.top, width: r.width, height: r.height }; },
  };
  if (viewer) return;
  const typing = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(checkbox|button)$/.test(a.type); };
  let hold = 0, W0 = 0;
  function update() {
    const w = g.innerWidth, h = g.innerHeight;
    // 글을 쓸 때 자판이 올라와 높이만 줄어든 것은 화면을 돌린 게 아니에요
    if (typing() && w === W0) { if (!R.on) return; }
    else { W0 = w; R.on = h > w && touch() && Date.now() >= hold; }
    R.W = w; root.classList.toggle('rot', R.on); root.classList.toggle('short', Math.min(w, R.on ? 1e9 : h) < 520 && !typing());
    if (R.on) { const H = typing() && R.H ? R.H : h; R.H = H; root.style.setProperty('--vw', H / 100 + 'px'); root.style.setProperty('--vh', w / 100 + 'px'); }
    else { root.style.removeProperty('--vw'); root.style.removeProperty('--vh'); }
  }
  const lock = () => { try { return so && so.lock ? Promise.resolve(so.lock('landscape')) : Promise.reject(); } catch (e) { return Promise.reject(e); } };
  const upright = () => g.innerHeight > g.innerWidth;
  // 앱에서는 바로 돌아가요. 돌아가는 동안 화면이 두 번 바뀌지 않게 잠깐 기다려요
  function start() { lock().then(() => { if (upright()) { hold = Date.now() + 900; update(); setTimeout(update, 950); } }).catch(() => { }); }
  update(); start(); g.addEventListener('load', start);
  g.addEventListener('resize', update);
  if (so && so.addEventListener) so.addEventListener('change', () => setTimeout(update, 60));
  document.addEventListener('focusout', () => setTimeout(update, 350));
  let asked = false;
  document.addEventListener('click', () => {
    if (asked || !upright() || !touch() || document.fullscreenElement || !root.requestFullscreen || !so || !so.lock) return;
    asked = true; // 한 번만. 아이가 전체 화면을 나가면 다시 조르지 않아요
    Promise.resolve(root.requestFullscreen({ navigationUI: 'hide' })).then(lock).then(() => setTimeout(update, 400))
      .catch(() => { if (document.fullscreenElement && upright()) document.exitFullscreen().catch(() => { }); });
  });
})(window);
