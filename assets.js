/* 배경(SVG)·스티커·이야기 카드 자료 */
(function (g) {
  'use strict';
  const R = (x, y, w, h, f, ex) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${ex || ''}/>`;
  const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const P = (d, f, ex) => `<path d="${d}" fill="${f}" ${ex || ''}/>`;
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})">${C(0, 0, 14, '#fff')}${C(18, -7, 18, '#fff')}${C(36, 0, 14, '#fff')}${R(0, 0, 36, 14, '#fff')}</g>`;
  const pine = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${R(-4, 0, 8, 18, '#8b5a2b')}${P('M-24 4 L0 -34 L24 4Z', c || '#2e8b57')}${P('M-20 -14 L0 -50 L20 -14Z', c || '#2e8b57')}</g>`;
  const tree = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${R(-5, -10, 10, 40, '#8b5a2b')}${C(0, -24, 26, c || '#43a047')}${C(-16, -10, 16, c || '#43a047')}${C(16, -10, 16, c || '#43a047')}</g>`;
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const many = (n, fn) => { seed = 7; let s = ''; for (let i = 0; i < n; i++) s += fn(i); return s; };

  const BG = [
    { id: 'blank', name: '하얀 종이', svg: R(0, 0, 400, 300, '#ffffff') },
    { id: 'forest', name: '숲', svg: R(0, 0, 400, 300, '#bfe8ff') + C(340, 50, 24, '#ffe27a') + cloud(70, 50) + cloud(220, 35, .8) +
      P('M0 190 Q80 130 170 180 T320 170 T400 175 V300H0Z', '#8fd77f') + P('M0 225 Q120 195 240 220 T400 210 V300H0Z', '#5fb85a') +
      tree(60, 215, 1.2) + pine(150, 230, 1) + tree(300, 225, 1.3) + pine(365, 240, 1.1) + pine(230, 250, .8) +
      many(14, i => C(10 + rnd() * 380, 250 + rnd() * 45, 3, ['#ff7eb6', '#ffd23f', '#fff'][i % 3])) },
    { id: 'sea', name: '바다', svg: R(0, 0, 400, 300, '#cdeeff') + C(60, 50, 26, '#ffe27a') + cloud(230, 45) + cloud(320, 80, .7) +
      R(0, 140, 400, 160, '#2f9fe0') + many(8, i => P(`M${(i % 4) * 110 - 20} ${165 + Math.floor(i / 4) * 60} q15 -12 30 0 t30 0 t30 0`, 'none', 'stroke="#8fd3f5" stroke-width="4"')) +
      R(310, 70, 30, 80, '#fff') + R(310, 90, 30, 14, '#e53935') + R(310, 118, 30, 14, '#e53935') + P('M305 70 L325 50 L345 70Z', '#e53935') + P('M290 150 Q325 120 360 150Z', '#7a6a58') },
    { id: 'space', name: '우주', svg: R(0, 0, 400, 300, '#151a4a') + many(40, () => C(rnd() * 400, rnd() * 300, rnd() * 1.8 + .6, '#fff')) +
      C(100, 200, 50, '#ff9f5a') + `<ellipse cx="100" cy="200" rx="80" ry="14" fill="none" stroke="#ffe0a8" stroke-width="5" transform="rotate(-20 100 200)"/>` +
      C(320, 70, 34, '#e8e8f0') + C(308, 62, 7, '#c9c9d6') + C(332, 82, 5, '#c9c9d6') + C(255, 235, 18, '#7ad0ff') },
    { id: 'room', name: '집 안', svg: R(0, 0, 400, 300, '#ffe4b8') + R(0, 215, 400, 85, '#c88b52') + R(0, 208, 400, 8, '#8b5a2b') +
      R(40, 40, 110, 95, '#fff') + R(48, 48, 94, 79, '#bfe8ff') + R(93, 48, 4, 79, '#fff') + R(48, 86, 94, 4, '#fff') + C(115, 70, 10, '#ffe27a') +
      R(250, 45, 80, 60, '#8b5a2b') + R(257, 52, 66, 46, '#9fd8a0') + C(290, 75, 12, '#ffd23f') +
      `<ellipse cx="220" cy="258" rx="115" ry="26" fill="#e87a90"/><ellipse cx="220" cy="258" rx="80" ry="16" fill="#f7b3c2"/>` +
      R(330, 140, 60, 70, '#a1683a') + R(336, 150, 48, 12, '#ffd23f') + R(336, 172, 48, 12, '#7ccf5a') },
    { id: 'school', name: '학교', svg: R(0, 0, 400, 300, '#bfe8ff') + cloud(60, 40) + cloud(320, 50, .8) + R(0, 235, 400, 65, '#8fd77f') +
      R(70, 100, 260, 135, '#f2b48a') + P('M58 102 L200 48 L342 102Z', '#c75b4a') + R(180, 170, 40, 65, '#7a4b2a') + C(213, 205, 3, '#ffd23f') +
      R(92, 125, 45, 35, '#bfe8ff') + R(263, 125, 45, 35, '#bfe8ff') + R(92, 178, 45, 35, '#bfe8ff') + R(263, 178, 45, 35, '#bfe8ff') +
      R(196, 110, 8, 40, '#fff') + R(344, 120, 4, 115, '#666') + P('M348 122 h30 v18 h-30Z', '#e53935') + R(175, 235, 50, 65, '#e8d9b0') },
    { id: 'castle', name: '성', svg: R(0, 0, 400, 300, '#d6ecff') + cloud(60, 50) + cloud(300, 40, .8) + P('M0 230 Q100 190 200 225 T400 215 V300H0Z', '#7ccf6a') +
      R(120, 120, 160, 125, '#b8bcc8') + R(95, 85, 45, 160, '#c9ccd8') + R(260, 85, 45, 160, '#c9ccd8') + R(172, 70, 56, 90, '#c9ccd8') +
      P('M88 88 L117 40 L146 88Z', '#e53935') + P('M254 88 L283 40 L312 88Z', '#e53935') + P('M165 74 L200 20 L235 74Z', '#e53935') +
      R(116, 40, 2, 0, '#000') + R(199, 8, 3, 14, '#555') + P('M202 8 h18 v8 h-18Z', '#ffd23f') + P('M178 245 V205 Q200 175 222 205 V245Z', '#7a4b2a') +
      R(108, 110, 14, 22, '#5a6a8a') + R(278, 110, 14, 22, '#5a6a8a') + R(193, 95, 14, 22, '#5a6a8a') },
    { id: 'meadow', name: '들판', svg: R(0, 0, 400, 300, '#c6ecff') + C(60, 55, 24, '#ffe27a') + cloud(200, 45) + P('M0 170 Q100 120 210 165 T400 150 V300H0Z', '#a6e08a') + P('M0 210 Q150 175 300 205 T400 200 V300H0Z', '#6cc75c') +
      R(270, 120, 100, 80, '#c0392b') + P('M260 122 L320 80 L380 122Z', '#8e2a20') + R(305, 150, 30, 50, '#f5e6d0') +
      many(24, () => C(rnd() * 400, 215 + rnd() * 80, 3.5, ['#ff7eb6', '#ffd23f', '#fff', '#b388ff'][Math.floor(rnd() * 4)])) +
      many(6, i => R(20 + i * 22, 200, 4, 26, '#fff')) + R(14, 208, 120, 4, '#fff') + R(14, 218, 120, 4, '#fff') },
    { id: 'snow', name: '눈 마을', svg: R(0, 0, 400, 300, '#dbe9f8') + P('M0 190 Q120 150 240 185 T400 175 V300H0Z', '#fff') + P('M0 240 Q150 210 300 238 T400 230 V300H0Z', '#eef5fc') +
      pine(70, 190, 1.3, '#3f8f6a') + pine(330, 195, 1.2, '#3f8f6a') + pine(250, 205, .9, '#3f8f6a') +
      R(140, 150, 70, 55, '#d9a066') + P('M130 152 L175 112 L220 152Z', '#c75b4a') + R(168, 175, 16, 30, '#7a4b2a') + R(150, 162, 14, 14, '#ffe27a') +
      many(40, () => C(rnd() * 400, rnd() * 300, 2.2, '#fff')) },
    { id: 'city', name: '도시', svg: R(0, 0, 400, 300, '#cfeaff') + C(330, 45, 22, '#ffe27a') +
      [[10, 110, 60, '#8e9bb5'], [80, 80, 55, '#c98f7a'], [145, 120, 50, '#7fa6c9'], [205, 60, 65, '#a58fc9'], [280, 100, 55, '#c9b87f'], [345, 130, 55, '#8fc9a5']].map(b => R(b[0], b[1], b[2], 235 - b[1], b[3]) +
        many(12, i => R(b[0] + 8 + (i % 3) * 16, b[1] + 12 + Math.floor(i / 3) * 24, 10, 14, '#fff6c9'))).join('') +
      R(0, 235, 400, 65, '#6b6b78') + many(7, i => R(10 + i * 58, 266, 32, 5, '#fff')) },
  ];

  const ST = [
    ['동물', ['🐶', '🐱', '🐰', '🐻', '🦊', '🐼', '🐸', '🦁', '🐯', '🐵', '🐧', '🐥', '🦄', '🐢', '🐘', '🐠', '🐉', '🦖']],
    ['사람', ['👦', '👧', '👶', '👩', '👨', '👵', '👴', '🧙', '🧚', '👸', '🤴', '👮']],
    ['탈것', ['🚗', '🚌', '🚂', '✈️', '🚀', '⛵', '🚲', '🚁', '🚒', '🛸']],
    ['날씨', ['☀️', '🌙', '⭐', '☁️', '🌧️', '🌈', '⛄', '⚡', '🔥', '🌸', '❄️', '🌪️']],
    ['먹을 것', ['🍎', '🍌', '🍓', '🍕', '🍰', '🍦', '🍙', '🍪', '🍉', '🥕']],
    ['여러 가지', ['🏠', '🌳', '🎈', '🎁', '👑', '🔑', '❤️', '🧸', '🏰', '💎', '🎵', '⚽']],
  ].map(([name, list]) => ({ name, list }));

  const card = (e, t) => ({ e, t });
  const POOLS = {
    who: [card('🐰', '토끼'), card('🐻', '곰'), card('🐉', '용'), card('👸', '공주'), card('🤖', '로봇'), card('🧚', '요정'), card('🐶', '강아지'), card('🐱', '고양이'), card('🧙', '마법사'), card('🐧', '펭귄'), card('🦖', '아기 공룡'), card('🦊', '여우')],
    where: [card('🌲', '숲'), card('🌊', '바다'), card('🚀', '우주'), card('🏠', '우리 집'), card('🏫', '학교'), card('🏰', '성'), card('🎡', '놀이터'), card('⛄', '눈 마을'), card('🏙️', '도시'), card('🌾', '들판')],
    problem: [card('🧭', '길을 잃었어요'), card('💎', '보물을 잃어버렸어요'), card('👻', '무서운 소리가 나요'), card('😢', '친구가 울고 있어요'), card('🍽️', '배가 너무 고파요'), card('🌪️', '큰 바람이 불어요'), card('🚪', '비밀 문을 찾았어요'), card('🔒', '열쇠가 없어졌어요'), card('🌧️', '비가 많이 와요'), card('🥚', '이상한 알을 발견했어요')],
    act: [card('🏃', '달려갔어요'), card('🗣️', '도와 달라고 했어요'), card('🔍', '찾아봤어요'), card('🤝', '친구와 함께했어요'), card('💡', '방법을 생각했어요'), card('🎒', '준비물을 챙겼어요')],
    more: [card('🌩️', '더 어려운 일이 생겼어요'), card('🕳️', '길이 막혔어요'), card('😨', '무서워졌어요'), card('⏰', '시간이 없어요'), card('🤥', '거짓말을 했어요')],
    help: [card('🧓', '누가 도와줬어요'), card('🐦', '동물 친구가 왔어요'), card('🧙', '마법사가 나타났어요'), card('👨‍👩‍👧', '가족이 왔어요'), card('🤖', '로봇이 도와줬어요')],
    solve: [card('🙏', '도움을 받았어요'), card('💪', '용기를 냈어요'), card('✨', '마법을 썼어요'), card('🧩', '방법을 찾았어요'), card('🎁', '선물을 줬어요'), card('🫶', '사과하고 화해했어요')],
    feel: [card('😊', '기뻐요'), card('😌', '안심했어요'), card('🥰', '고마워요'), card('😲', '놀랐어요'), card('🤗', '뿌듯해요')],
    end: [card('🎉', '잔치를 했어요'), card('🏠', '집에 돌아왔어요'), card('🤝', '새 친구가 생겼어요'), card('😴', '편안히 잠들었어요'), card('🌈', '무지개가 떴어요')],
  };
  POOLS.start = POOLS.who.concat(POOLS.where);

  // 5쪽·8쪽 질문 카드. stage: 0 처음, 1 가운데, 2 끝
  const QS = {
    5: [
      { s: 0, q: '누가 나와요? 어디예요?', p: 'start' },
      { s: 1, q: '무슨 일이 생겼어요?', p: 'problem' },
      { s: 1, q: '그래서 어떻게 했어요?', p: 'act' },
      { s: 1, q: '어떻게 해결했어요?', p: 'solve' },
      { s: 2, q: '마지막에 어떻게 됐어요?', p: 'end' },
    ],
    8: [
      { s: 0, q: '누가 나와요? 어디예요?', p: 'start' },
      { s: 1, q: '무슨 일이 생겼어요?', p: 'problem' },
      { s: 1, q: '그래서 어떻게 했어요?', p: 'act' },
      { s: 1, q: '더 어려운 일이 생겼나요?', p: 'more' },
      { s: 1, q: '누가 도와줬어요?', p: 'help' },
      { s: 1, q: '어떻게 해결했어요?', p: 'solve' },
      { s: 1, q: '해결하고 마음이 어땠어요?', p: 'feel' },
      { s: 2, q: '마지막에 어떻게 됐어요?', p: 'end' },
    ],
  };
  const STAGES = [{ name: '처음', color: '#86c9a0' }, { name: '가운데', color: '#f1b873' }, { name: '끝', color: '#94aeea' }];

  // 수채화 느낌: 가장자리를 물감처럼 흔들고, 색을 파스텔로 옅게, 종이 결을 살짝 얹어요
  let fid = 0;
  const wash = n => `<defs>
    <filter id="${n}" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="4" result="t"/>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.5" result="b"/>
      <feColorMatrix in="b" type="saturate" values="0.72"/>
    </filter>
    <filter id="${n}p" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="9"/>
      <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0.9 -0.3"/>
    </filter>
    <radialGradient id="${n}v" cx="50%" cy="45%" r="75%"><stop offset="60%" stop-color="#fffaf0" stop-opacity="0"/><stop offset="100%" stop-color="#f3dcc0" stop-opacity=".55"/></radialGradient>
  </defs>`;

  g.Assets = {
    BG, ST, POOLS, QS, STAGES,
    bgSvg(id) {
      const b = BG.find(x => x.id === id) || BG[0], n = 'wc' + (++fid);
      return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${wash(n)}` +
        `<rect width="400" height="300" fill="#fffaf2"/><g filter="url(#${n})" opacity=".86"><g transform="translate(-8 -6) scale(1.04)">${b.svg}</g></g>` +
        `<rect width="400" height="300" fill="#fff6ea" opacity=".16"/><rect width="400" height="300" filter="url(#${n}p)" opacity=".22"/>` +
        `<rect width="400" height="300" fill="url(#${n}v)"/></svg>`;
    },
    bgName(id) { return (BG.find(x => x.id === id) || BG[0]).name; },
  };
})(typeof window !== 'undefined' ? window : this);
