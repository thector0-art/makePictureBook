/* 붓 종류와 따라 그리기 밑그림 */
(function (g) {
  'use strict';
  const TAU = Math.PI * 2;
  const rgb = x => { const n = parseInt(x.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  // 되돌리기로 다시 그려도 똑같이 나오게, 정해진 순서의 무작위 수를 써요
  const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const KINDS = [
    { id: 'pen', e: '✏️', name: '사인펜' }, { id: 'crayon', e: '🖍️', name: '크레파스' }, { id: 'water', e: '💧', name: '물감' },
    { id: 'rainbow', e: '🌈', name: '무지개' }, { id: 'glitter', e: '✨', name: '반짝이' }, { id: 'heart', e: '💗', name: '하트 도장' },
  ];
  const GAP = { crayon: .14, water: .16, rainbow: .16, glitter: .42, heart: 1.5 }, MUL = { crayon: 1.3, water: 2.6, rainbow: 1.5, glitter: 1.6, heart: 1.7 };
  const cache = new Map();
  function blob(col, r) { // 물감 자국: 가운데는 옅고 가장자리는 살짝 진하게
    const k = col + r; if (cache.has(k)) return cache.get(k);
    const c = document.createElement('canvas'), R = Math.ceil(r) + 1; c.width = c.height = R * 2; const x = c.getContext('2d'), [a, b, d] = rgb(col), q = x.createRadialGradient(R, R, 0, R, R, r);
    q.addColorStop(0, `rgba(${a},${b},${d},.75)`); q.addColorStop(.72, `rgba(${a},${b},${d},.85)`); q.addColorStop(.88, `rgba(${a},${b},${d},.6)`); q.addColorStop(1, `rgba(${a},${b},${d},0)`);
    x.fillStyle = q; x.fillRect(0, 0, R * 2, R * 2); if (cache.size > 40) cache.clear(); cache.set(k, c); return c;
  }
  const heart = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .8, y - r * 1.1, x, y - r * .35); c.bezierCurveTo(x + r * .8, y - r * 1.1, x + r * 1.5, y - r * .1, x, y + r * .9); c.fill(); };
  const star = (c, x, y, r, a) => { c.beginPath(); for (let i = 0; i < 8; i++) { const q = a + i * TAU / 8, R = i % 2 ? r * .32 : r; c.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } c.closePath(); c.fill(); };
  function stamp(c, op, x, y, n) {
    const r = op.w * MUL[op.k] / 2, rd = rng(((op.s || 1) + n * 7919) >>> 0); rd();
    if (op.k === 'crayon') {
      c.fillStyle = op.c; const m = Math.max(9, r * 2.6);
      for (let i = 0; i < m; i++) { const a = rd() * TAU, q = Math.sqrt(rd()) * r; c.globalAlpha = .45 + rd() * .5; const z = 1.4 + rd() * Math.max(1.6, r * .15); c.fillRect(x + Math.cos(a) * q, y + Math.sin(a) * q, z, z); }
    } else if (op.k === 'water') {
      c.globalAlpha = .17; const b = blob(op.c, Math.round(r * (.88 + rd() * .2))); c.drawImage(b, x - b.width / 2 + (rd() - .5) * r * .12, y - b.height / 2 + (rd() - .5) * r * .12);
    } else if (op.k === 'rainbow') { c.globalAlpha = 1; c.fillStyle = `hsl(${(n * 5) % 360} 82% 71%)`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    else if (op.k === 'glitter') {
      for (let i = 0; i < 3; i++) { const a = rd() * TAU, q = rd() * r * 1.25; c.globalAlpha = .75 + rd() * .25; c.fillStyle = i === 0 ? op.c : ['#fff3b0', '#ffffff', '#ffd76a', '#ffc4e1'][Math.floor(rd() * 4)]; star(c, x + Math.cos(a) * q, y + Math.sin(a) * q, Math.max(3, r * (.25 + rd() * .5)), rd()); }
    } else if (op.k === 'heart') { c.globalAlpha = 1; c.fillStyle = op.c; c.save(); c.translate(x, y); c.rotate((rd() - .5) * .7); heart(c, 0, 0, r); c.restore(); }
  }
  /* i번째 점까지 이어 그려요. 그리는 중에도, 다시 그릴 때도 같은 함수를 써요 */
  function seg(c, op, i) {
    const p = op.p, one = () => {
      if (op.e || !op.k || op.k === 'pen') {
        c.lineCap = c.lineJoin = 'round'; c.lineWidth = op.w; c.strokeStyle = c.fillStyle = op.c; c.globalCompositeOperation = op.e ? 'destination-out' : 'source-over';
        c.beginPath(); if (i === 0) { c.arc(p[0][0], p[0][1], op.w / 2, 0, 7); c.fill(); } else { c.moveTo(p[i - 1][0], p[i - 1][1]); c.lineTo(p[i][0], p[i][1]); c.stroke(); } return;
      }
      const gap = Math.max(1.5, op.w * MUL[op.k] * GAP[op.k]);
      if (i === 0) { stamp(c, op, p[0][0], p[0][1], 0); st.d = gap; st.n = 1; return; }
      const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      while (st.d <= L) { const t = st.d / L; stamp(c, op, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, st.n++); st.d += gap; }
      st.d -= L;
    };
    const all = op._st = i === 0 ? [{ d: 0, n: 0 }, { d: 0, n: 0 }] : op._st; let st = all[0];
    c.save(); one(); c.restore();
    if (op.m) { st = all[1]; c.save(); c.translate(1200, 0); c.scale(-1, 1); one(); c.restore(); }
  }
  const stroke = (c, op) => { for (let i = 0; i < op.p.length; i++) seg(c, op, i); };

  /* 밑그림 (200×200 선 그림). 그림에는 남지 않고 따라 그리는 동안만 보여요 */
  const G = (id, name, d) => ({ id, name, d });
  const GUIDES = [
    G('cat', '고양이', 'M55 78 L50 32 L82 56 Q100 50 118 56 L150 32 L145 78 Q160 118 130 140 Q100 158 70 140 Q40 118 55 78Z M78 95 v8 M122 95 v8 M94 114 h12 l-6 7Z M100 121 q-8 11 -17 4 M100 121 q8 11 17 4 M66 112 L34 106 M66 120 L36 126 M134 112 L166 106 M134 120 L164 126'),
    G('rabbit', '토끼', 'M80 80 Q58 20 76 14 Q96 16 95 74 M105 74 Q104 16 124 14 Q142 20 120 80 M80 80 Q48 96 54 130 Q62 164 100 166 Q138 164 146 130 Q152 96 120 80 Q100 70 80 80Z M80 112 v8 M120 112 v8 M95 130 h10 l-5 6Z M100 136 q-7 10 -15 4 M100 136 q7 10 15 4 M94 146 v12 h12 v-12'),
    G('dog', '강아지', 'M62 60 Q36 58 32 100 Q36 122 56 110 M138 60 Q164 58 168 100 Q164 122 144 110 M62 60 Q100 40 138 60 Q154 100 140 138 Q100 166 60 138 Q46 100 62 60Z M80 92 v8 M120 92 v8 M90 112 Q100 104 110 112 Q104 124 100 124 Q96 124 90 112Z M100 124 v8 M100 132 q-12 12 -20 2 M100 132 q12 12 20 2 M92 139 q0 18 8 18 q8 0 8 -18'),
    G('bear', '곰', 'M66 62 A20 20 0 1 1 86 46 M114 46 A20 20 0 1 1 134 62 M66 62 Q46 90 54 126 Q70 162 100 162 Q130 162 146 126 Q154 90 134 62 Q100 34 66 62Z M80 92 v8 M120 92 v8 M100 112 m-24 8 a24 20 0 1 0 48 0 a24 20 0 1 0 -48 0 M92 110 h16 l-8 9Z M100 119 v8 q-8 6 -12 0 M100 127 q8 6 12 0'),
    G('dino', '공룡', 'M150 60 Q150 36 122 36 Q94 38 94 66 Q92 92 66 104 Q40 116 14 100 Q28 142 62 146 L60 172 H82 L86 150 H112 L114 172 H136 L134 144 Q142 116 126 94 L128 82 H146 Q152 78 150 60Z M126 54 v6 M96 52 L80 48 L88 64 L70 68 L82 80 L62 84 L72 96 M128 104 q12 2 14 12'),
    G('fish', '물고기', 'M34 100 Q74 48 134 88 L172 62 Q160 100 172 138 L134 112 Q74 152 34 100Z M62 92 v7 M82 74 Q98 100 82 126 M100 90 q10 10 0 20 M116 90 q8 10 0 20 M88 68 Q100 40 124 60 L120 78'),
    G('butterfly', '나비', 'M100 60 V146 M100 60 Q90 40 78 36 M100 60 Q110 40 122 36 M100 80 Q70 30 40 50 Q24 82 100 100 M100 80 Q130 30 160 50 Q176 82 100 100 M100 104 Q50 104 56 142 Q80 164 100 122 M100 104 Q150 104 144 142 Q120 164 100 122 M58 68 a9 9 0 1 0 .1 0 M142 68 a9 9 0 1 0 .1 0'),
    G('rocket', '로켓', 'M100 20 Q134 56 130 124 H70 Q66 56 100 20Z M100 72 m-15 0 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0 M70 92 L44 124 V148 L72 132 M130 92 L156 124 V148 L128 132 M80 124 V138 H120 V124 M86 138 Q80 162 100 184 Q120 162 114 138 M78 52 H122'),
    G('car', '자동차', 'M20 128 V104 Q22 92 40 92 L60 62 Q64 56 74 56 H126 Q136 56 142 64 L160 92 Q180 94 180 108 V128 H160 M124 128 H76 M40 128 H20 M58 128 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0 M142 128 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0 M62 90 L74 66 H98 V90Z M106 90 V66 H128 L142 90Z'),
    G('house', '집', 'M24 96 L100 32 L176 96 M42 84 V166 H158 V84 M86 166 V120 H114 V166 M56 104 H76 V124 H56Z M124 104 H144 V124 H124Z M66 104 V124 M134 104 V124 M132 60 V38 H146 V72 M108 144 h1'),
    G('princess', '공주', 'M76 44 L72 20 L88 32 L100 14 L112 32 L128 20 L124 44Z M76 44 Q66 88 100 92 Q134 88 124 44 M76 46 Q50 70 60 104 M124 46 Q150 70 140 104 M88 62 v5 M112 62 v5 M91 76 q9 8 18 0 M88 92 L82 112 L46 176 H154 L118 112 L112 92 M82 112 H118 M84 100 L56 126 M116 100 L144 126 M62 148 q10 10 20 0 q9 10 18 0 q9 10 18 0 q10 10 20 0'),
    G('robot', '로봇', 'M64 40 H136 V86 H64Z M100 40 V24 M100 18 a5 5 0 1 0 .1 0 M80 56 h12 v10 h-12Z M108 56 h12 v10 h-12Z M84 76 h32 M56 94 H144 V146 H56Z M56 102 H36 V132 M144 102 H164 V132 M72 146 V174 H90 V146 M110 146 V174 H128 V146 M100 120 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 M64 54 H56 V70 H64 M136 54 H144 V70 H136'),
    G('flower', '꽃', 'M100 74 m-15 0 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0 M88 62 Q74 28 100 26 Q126 28 112 62 M115 70 Q146 48 156 72 Q152 96 114 80 M108 88 Q132 112 112 124 Q92 128 96 90 M88 86 Q60 108 48 86 Q46 60 85 70 M100 124 V178 M100 158 Q70 156 62 134 Q92 132 100 158 M100 168 Q130 164 138 144 Q110 142 100 168'),
    G('snowman', '눈사람', 'M100 60 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0 M74 78 Q50 94 48 124 Q52 170 100 172 Q148 170 152 124 Q150 94 126 78 M88 54 v5 M112 54 v5 M98 62 L82 70 L98 68 M88 76 q12 8 24 0 M72 36 H128 M80 36 V14 H120 V36 M70 84 Q100 100 130 84 M118 92 L124 116 M100 112 v1 M100 132 v1 M54 108 L26 88 M146 108 L174 88'),
    G('tree', '나무', 'M88 176 V120 M112 176 V120 M88 122 Q50 128 46 100 Q28 82 50 64 Q54 34 88 40 Q108 18 130 42 Q160 42 156 72 Q174 94 148 108 Q142 130 112 122 M88 122 Q100 128 112 122 M74 72 a6 6 0 1 0 .1 0 M120 62 a6 6 0 1 0 .1 0 M100 94 a6 6 0 1 0 .1 0'),
    G('star', '별', 'M100 22 L122 74 L178 78 L134 114 L148 170 L100 140 L52 170 L66 114 L22 78 L78 74Z M86 92 v8 M114 92 v8 M86 114 q14 14 28 0'),
  ];
  const guideSvg = (id, cls) => { const x = GUIDES.find(a => a.id === id); return x ? `<svg class="${cls || ''}" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="${x.d}"/></svg>` : ''; };
  g.Brush = { KINDS, seg, stroke, GUIDES, guideSvg };
})(window);
