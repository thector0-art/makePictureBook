/* 배경(SVG)·스티커·이야기 카드 자료 */
(function (g) {
  'use strict';
  const R = (x, y, w, h, f, ex) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${ex || ''}/>`;
  const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const P = (d, f, ex) => `<path d="${d}" fill="${f}" ${ex || ''}/>`;
  const cloud = (x, y, s, c) => { c = c || '#fff'; return `<g transform="translate(${x} ${y}) scale(${s || 1})">${C(0, 0, 14, c)}${C(18, -7, 18, c)}${C(36, 0, 14, c)}${R(0, 0, 36, 14, c)}</g>`; };
  const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  // 위에서 아래로 번지는 하늘색 (id는 그릴 때마다 bgSvg가 겹치지 않게 바꿔요)
  const LG = (id, cs) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${cs.map((c, i) => `<stop offset="${i / (cs.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const coral = (x, y, s, c) => at(x, y, s, P('M0 0 V-34 M0 -12 Q-16 -16 -16 -32 M0 -18 Q16 -20 15 -40 M-16 -24 L-24 -34 M15 -30 L24 -38', 'none', `stroke="${c}" stroke-width="8" stroke-linecap="round"`));
  const fish = (x, y, s, c) => at(x, y, s, `<ellipse rx="17" ry="10" fill="${c}"/>` + P('M13 0 L28 -10 V10Z', c) + C(-8, -2, 2, '#333'));
  const gem = (x, y, s, c) => at(x, y, s, P('M-10 0 L-14 -26 L-6 -38 L2 -26 L0 0Z', c) + P('M2 0 L4 -18 L12 -28 L18 -16 L14 0Z', c, 'opacity=".8"') + P('M-9 -4 L-10 -25 L-6 -34Z', '#fff', 'opacity=".5"'));
  const palm = (x, y, s) => at(x, y, s, P('M-4 0 Q4 -40 -2 -78 L6 -78 Q12 -40 6 0Z', '#a87848') + [[-46, -70, -20, -104], [-38, -44, -26, -84], [48, -70, 24, -104], [42, -44, 28, -84], [2, -122, -10, -100]].map(a => P(`M2 -78 Q${a[2]} ${a[3]} ${a[0]} ${a[1]} Q${a[2] * .6} ${a[3] + 24} 2 -78Z`, '#4fae6c')).join(''));
  const cactus = (x, y, s) => at(x, y, s, P('M0 0 V-50 M0 -18 H-16 V-34 M0 -26 H16 V-42', 'none', 'stroke="#5fa86f" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"') + C(0, -56, 4, '#ff8fb0'));
  const lolly = (x, y, s, c) => at(x, y, s, R(-2, -44, 4, 46, '#fff') + C(0, -56, 18, c) + P('M0 -56 m0 -11 a11 11 0 1 1 -11 11 a6 6 0 1 1 11 0', 'none', 'stroke="#fff" stroke-width="4" stroke-linecap="round"'));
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
    { id: 'undersea', name: '바닷속', svg: LG('us', ['#8fe0ee', '#3aa3d8', '#1d5fa8']) + R(0, 0, 400, 300, 'url(#us)') + [40, 130, 230, 320].map((x, i) => P(`M${x} -10 L${x + 34} -10 L${x + 70 - i * 12} 230 L${x - 30} 230Z`, '#fff', 'opacity=".1"')).join('') +
      P('M0 252 Q90 228 190 250 T400 240 V300H0Z', '#f2dba6') + coral(50, 262, 1.2, '#ff8fa0') + coral(330, 256, 1.5, '#f7a55c') + coral(285, 268, .8, '#c78be8') +
      many(5, i => P(`M${110 + i * 16} 262 q-9 -22 0 -42 t0 -${34 + i % 3 * 12}`, 'none', 'stroke="#3fae83" stroke-width="7" stroke-linecap="round"')) + fish(90, 90, 1, '#ffd35c') + fish(290, 130, 1.3, '#ff9b7a') + fish(215, 60, .7, '#fff') + C(200, 268, 6, '#fff') },
    { id: 'cave', name: '반짝 동굴', svg: LG('cv', ['#3d3560', '#5d4c80', '#40355f']) + R(0, 0, 400, 300, 'url(#cv)') + `<ellipse cx="200" cy="165" rx="125" ry="100" fill="#8f7bb5"/><ellipse cx="200" cy="172" rx="88" ry="72" fill="#c9b4dc"/><ellipse cx="200" cy="180" rx="50" ry="44" fill="#f6e3c4"/>` +
      P('M0 0H400V40L370 96 L345 38 L300 74 L270 30 L210 56 L180 26 L130 80 L100 34 L52 104 L28 42 L0 70Z', '#322a50') + P('M0 300V232 Q80 212 160 244 T400 226 V300Z', '#4b3f6c') + gem(70, 240, 1.3, '#7fe0e8') + gem(105, 250, .8, '#b99cf5') + gem(320, 236, 1.5, '#f59cc8') + gem(355, 250, .9, '#8fd3ff') },
    { id: 'jungle', name: '정글', svg: LG('jg', ['#d5f3d2', '#8fd6a0', '#4da871']) + R(0, 0, 400, 300, 'url(#jg)') + C(200, 80, 60, '#fdf6c8') + P('M0 170 Q90 120 180 165 T400 140 V300H0Z', '#6cc086') + R(186, 120, 26, 110, '#d9f3fb') + P('M176 230 Q200 218 224 230 L250 300 H150Z', '#8fd6ec') +
      P('M0 220 Q90 200 170 236 L150 300H0Z', '#3d9a5f') + P('M400 210 Q310 200 232 236 L255 300H400Z', '#3d9a5f') + palm(60, 250, 1.3) + palm(345, 250, 1.5) + [30, 95, 300, 370].map((x, i) => P(`M${x} 0 q${i % 2 ? 14 : -14} 40 0 ${70 + i * 9}`, 'none', 'stroke="#2f7d4c" stroke-width="5"')).join('') + C(120, 262, 7, '#ff8fb0') + C(280, 270, 7, '#ffd35c') },
    { id: 'desert', name: '사막', svg: LG('ds', ['#ffd9a8', '#ffe9c4', '#fdf3da']) + R(0, 0, 400, 300, 'url(#ds)') + C(310, 66, 34, '#fff3c0') + P('M210 180 L262 104 L314 180Z', '#e0ab6a') + P('M262 104 L314 180 H276Z', '#c98f52') + P('M300 184 L332 138 L364 184Z', '#e0ab6a') +
      P('M0 180 Q110 130 220 185 T400 172 V300H0Z', '#f3c983') + P('M0 232 Q140 180 270 232 T400 222 V300H0Z', '#e8b468') + P('M0 270 Q120 240 250 272 T400 262 V300H0Z', '#dba355') + cactus(60, 226, 1.2) + cactus(350, 246, .9) },
    { id: 'candy', name: '과자 나라', svg: LG('cd', ['#ffe0ef', '#fff1dc', '#e2f5ff']) + R(0, 0, 400, 300, 'url(#cd)') + cloud(80, 50, 1.2, '#ffd3e6') + cloud(280, 40, 1, '#d8ecff') + P('M0 215 Q100 175 210 212 T400 200 V300H0Z', '#c8f0d0') + P('M0 250 Q140 222 280 250 T400 242 V300H0Z', '#ffc9dc') +
      R(140, 140, 110, 90, '#c98a52') + P('M126 144 L195 84 L264 144Z', '#fff') + P('M134 144 L195 94 L256 144Z', '#ff9fc0') + R(180, 180, 32, 50, '#7d4c2c') + R(150, 156, 22, 22, '#fff3b8') + R(220, 156, 22, 22, '#fff3b8') + lolly(60, 226, 1.3, '#ff7fa8') + lolly(105, 236, .9, '#8ec9ff') + lolly(320, 226, 1.4, '#ffbf5c') + lolly(365, 240, .9, '#a8e08f') },
    { id: 'night', name: '별밤', svg: LG('nt', ['#1f2a63', '#4a4d95', '#9a86bd']) + R(0, 0, 400, 300, 'url(#nt)') + many(46, () => C(rnd() * 400, rnd() * 170, rnd() * 1.7 + .5, '#fff8dc')) + C(318, 62, 30, '#fff4c4') + C(306, 55, 26, '#333c7c') + P('M0 200 Q90 158 200 196 T400 180 V300H0Z', '#3f5c8a') + P('M0 236 Q140 204 260 236 T400 226 V300H0Z', '#2f4a70') +
      R(70, 176, 58, 46, '#5a5078') + P('M60 178 L99 146 L138 178Z', '#443a62') + R(82, 190, 14, 14, '#ffe08a') + R(103, 190, 14, 14, '#ffe08a') + pine(250, 232, 1, '#27506a') + pine(290, 242, 1.2, '#27506a') + pine(30, 246, 1.1, '#27506a') },
    { id: 'cloud', name: '구름 위', svg: LG('cl', ['#a9d8fb', '#d8ecfd', '#fff0e2']) + R(0, 0, 400, 300, 'url(#cl)') + ['#ff9d9d', '#ffcf8a', '#fff3a0', '#b5e8b0', '#a6cdf7', '#cdb4f2'].map((c, i) => `<circle cx="200" cy="230" r="${150 - i * 10}" fill="none" stroke="${c}" stroke-width="10" opacity=".75"/>`).join('') + C(60, 54, 24, '#fff0b0') +
      [[20, 240, 3], [120, 262, 3.2], [240, 250, 3.2], [330, 236, 3], [70, 288, 3.4], [220, 295, 3.6]].map(a => cloud(a[0], a[1], a[2])).join('') + cloud(270, 80, 1.1) },
    { id: 'farm', name: '농장', svg: LG('fm', ['#bfe4fb', '#e6f5ff', '#fff5df']) + R(0, 0, 400, 300, 'url(#fm)') + C(330, 52, 24, '#ffe9a0') + cloud(120, 48) + P('M0 182 Q120 140 240 180 T400 165 V300H0Z', '#b5e08f') + many(6, i => P(`M${200 + i * 36} 300 L${196 + i * 16} 196 h7 L${216 + i * 36} 300Z`, i % 2 ? '#d9b36c' : '#8fc76b')) +
      P('M0 230 Q90 205 200 236 L190 300H0Z', '#93cf74') + R(46, 122, 96, 92, '#c95a4c') + P('M36 126 L60 92 L94 76 L128 92 L152 126Z', '#8f3e36') + R(76, 160, 36, 54, '#f7ead6') + P('M76 160 L112 214 M112 160 L76 214', 'none', 'stroke="#c95a4c" stroke-width="4"') + R(160, 120, 30, 92, '#cfd5dc') + P('M160 122 Q175 96 190 122Z', '#a9b2bd') + many(9, i => R(8 + i * 24, 236, 5, 26, '#fff')) + R(0, 242, 212, 4, '#fff') + R(0, 252, 212, 4, '#fff') },
    { id: 'volcano', name: '화산 섬', svg: LG('vc', ['#ffc9a0', '#ffe0bd', '#fff0d8']) + R(0, 0, 400, 300, 'url(#vc)') + cloud(180, 40, 1.4, '#cdb9b4') + cloud(215, 22, 1, '#ddccc6') + P('M90 220 L172 78 Q200 92 228 78 L320 220Z', '#8a6a62') + P('M172 78 Q200 92 228 78 L244 106 Q232 120 222 104 Q212 150 202 112 Q192 132 184 104 Q172 116 160 100Z', '#ff7b4a') + P('M0 214 Q120 186 240 214 T400 206 V300H0Z', '#8fc98a') +
      R(0, 262, 400, 40, '#6fc3df') + P('M0 262 Q100 244 210 262 T400 256 V270H0Z', '#f3dda6') + palm(50, 236, 1) + palm(356, 236, 1.2) },
    { id: 'park', name: '놀이터', svg: LG('pk', ['#c3e8ff', '#e8f6ff', '#fff6e2']) + R(0, 0, 400, 300, 'url(#pk)') + C(54, 50, 22, '#ffe9a0') + cloud(250, 44) + tree(40, 190, 1.2, '#7cc78a') + tree(365, 186, 1.3, '#7cc78a') + P('M0 212 Q130 188 260 212 T400 206 V300H0Z', '#b7e39a') + `<ellipse cx="205" cy="262" rx="150" ry="24" fill="#f3dda6"/>` +
      R(118, 130, 8, 120, '#7a9bd0') + R(158, 130, 8, 120, '#7a9bd0') + many(5, i => R(122, 160 + i * 18, 40, 5, '#a9c4ea')) + P('M108 132 L142 100 L176 132Z', '#ff9d8a') + P('M160 146 Q200 150 226 240 L246 246 L240 256 Q208 254 196 220 Q184 176 160 166Z', '#ffd05c') + P('M272 250 L292 130 L312 250 M356 250 L336 130 M292 130 H338', 'none', 'stroke="#9a86cf" stroke-width="7" stroke-linecap="round"') + R(304, 130, 3, 84, '#8d8d99') + R(324, 130, 3, 84, '#8d8d99') + R(299, 212, 33, 7, '#ff8fb0') },
    { id: 'station', name: '기차역', svg: LG('st', ['#6a6fae', '#b69ac6', '#fbd3b8']) + R(0, 0, 400, 300, 'url(#st)') + many(22, () => C(rnd() * 400, rnd() * 90, 1.3, '#fff8dc')) + P('M0 190 Q120 150 250 188 T400 172 V300H0Z', '#7d7aa8') + R(0, 214, 400, 12, '#d9c5b0') + R(0, 226, 400, 74, '#a58b86') + many(12, i => R(i * 36, 262, 20, 26, '#7b5f58')) + R(0, 264, 400, 5, '#dfe2ea') + R(0, 282, 400, 5, '#dfe2ea') +
      R(30, 128, 130, 88, '#f3ddc0') + P('M16 132 L95 88 L174 132Z', '#b5605c') + C(95, 114, 12, '#fff') + R(94, 105, 2, 10, '#5a4636') + R(94, 113, 8, 2, '#5a4636') + R(48, 152, 28, 28, '#ffe9a0') + R(114, 152, 28, 28, '#ffe9a0') + R(84, 160, 22, 56, '#8b5a3c') + R(330, 110, 6, 106, '#5c5470') + C(333, 104, 14, '#fff0b0') },
    { id: 'kitchen', name: '부엌', svg: LG('kt', ['#fff0d6', '#ffe5c8']) + R(0, 0, 400, 300, 'url(#kt)') + many(40, i => R((i % 10) * 40 + 2, Math.floor(i / 10) * 26 + 92, 36, 22, i % 3 ? '#fff8ea' : '#dcefe6')) + R(36, 34, 90, 76, '#fff') + R(43, 41, 76, 62, '#bfe6fb') + R(79, 41, 4, 62, '#fff') + P('M36 34 h90 v20 q-15 12 -30 0 q-15 12 -30 0 q-15 12 -30 0Z', '#ff9d8a') +
      R(230, 30, 140, 50, '#d99b66') + R(238, 38, 58, 34, '#e9b785') + R(304, 38, 58, 34, '#e9b785') + R(0, 196, 400, 14, '#b77a4c') + R(0, 210, 400, 90, '#e0a873') + many(4, i => R(14 + i * 98, 222, 78, 66, '#eec199')) + R(230, 160, 86, 36, '#8fb8d9') + `<ellipse cx="273" cy="160" rx="43" ry="8" fill="#b8d6ec"/>` + C(150, 186, 11, '#ff8f7a') + C(172, 187, 10, '#ffd05c') + C(130, 188, 9, '#a5d678') },
    { id: 'library', name: '도서관', svg: LG('lb', ['#f7e2bd', '#edcb9c']) + R(0, 0, 400, 300, 'url(#lb)') + R(0, 240, 400, 60, '#b98455') + [16, 268].map(x => R(x, 26, 118, 214, '#8d5f3c') + [0, 1, 2, 3].map(r => R(x + 7, 34 + r * 52, 104, 44, '#6f472c') + many(9, i => { const hh = 28 + (i * 7 + r * 5) % 14; return R(x + 10 + i * 11, 78 + r * 52 - hh, 9, hh, ['#e8897c', '#f0c266', '#83bfa0', '#86aee0', '#c49be0'][(i + r * 2) % 5]); })).join('')).join('') +
      P('M160 180 V92 Q200 40 240 92 V180Z', '#fff') + P('M167 174 V95 Q200 52 233 95 V174Z', '#a9d8fb') + R(198, 66, 4, 108, '#fff') + `<ellipse cx="200" cy="268" rx="92" ry="20" fill="#9db9a0"/>` + R(152, 214, 96, 9, '#8d5f3c') + R(160, 222, 7, 40, '#8d5f3c') + R(233, 222, 7, 40, '#8d5f3c') + P('M172 212 q14 -10 28 0 q14 -10 28 0 v-12 q-14 -10 -28 0 q-14 -10 -28 0Z', '#fffaf0') },
    { id: 'autumn', name: '가을 산길', svg: LG('au', ['#cfe6f3', '#fdeed3', '#ffe2b8']) + R(0, 0, 400, 300, 'url(#au)') + P('M0 170 L90 86 L170 160 L250 74 L400 180 V300H0Z', '#d9a48a') + P('M0 200 Q110 150 220 198 T400 180 V300H0Z', '#e8b667') + P('M170 300 Q230 250 190 222 Q168 206 210 192 L222 192 Q196 208 218 222 Q270 256 250 300Z', '#f7e6c6') +
      tree(50, 220, 1.4, '#e8824f') + tree(120, 214, 1, '#f0b04c') + tree(310, 216, 1.5, '#d9634c') + tree(370, 236, 1.2, '#f0b04c') + many(30, i => C(rnd() * 400, 240 + rnd() * 56, 3.4, ['#e8824f', '#f0b04c', '#d9634c'][i % 3])) },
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

  // 수채화 느낌: 가장자리를 물감처럼 흔들고, 물감이 고인 테두리와 얼룩, 햇빛, 종이 결을 얹어요
  let fid = 0;
  const wash = (n, lite) => `<defs>
    <filter id="${n}" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="${lite ? 2 : 3}" seed="4" result="t"/>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/>
      ${lite ? '' : `<feGaussianBlur in="d" stdDeviation="3.2" result="s"/>
      <feComposite in="d" in2="s" operator="arithmetic" k1="0" k2="1.55" k3="-0.55" k4="0" result="d"/>`}
      <feGaussianBlur in="d" stdDeviation="0.45" result="b"/>
      <feColorMatrix in="b" type="saturate" values="0.8"/>
    </filter>
    ${lite ? '' : `<filter id="${n}p" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="9"/>
      <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0.9 -0.3"/>
    </filter>
    <filter id="${n}m" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.013 0.017" numOctaves="4" seed="21"/>
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 0.98  0 0 0 0 0.93  2.6 0 0 0 -1.15"/>
    </filter>`}
    <radialGradient id="${n}l" cx="18%" cy="6%" r="85%"><stop offset="0" stop-color="#fff6d8" stop-opacity=".62"/><stop offset="55%" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
    <radialGradient id="${n}v" cx="50%" cy="45%" r="75%"><stop offset="62%" stop-color="#fffaf0" stop-opacity="0"/><stop offset="100%" stop-color="#efd3b4" stop-opacity=".5"/></radialGradient>
  </defs>`;

  g.Assets = {
    BG, ST, POOLS, QS, STAGES,
    // lite: 작은 미리보기용(가벼운 필터)
    bgSvg(id, lite) {
      const b = BG.find(x => x.id === id) || BG[0], n = 'wc' + (++fid);
      const art = b.svg.replace(/id="(\w+)"/g, `id="${n}$1"`).replace(/url\(#(\w+)\)/g, `url(#${n}$1)`);
      const full = '<rect width="400" height="300" ';
      return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${wash(n, lite)}` +
        `${full}fill="#fffaf2"/><g filter="url(#${n})" opacity=".92"><g transform="translate(-8 -6) scale(1.04)">${art}</g></g>` +
        (b.id === 'blank' ? '' : (lite ? '' : `${full}filter="url(#${n}m)" opacity=".3"/>`) + `${full}fill="url(#${n}l)"/>`) +
        (lite ? '' : `${full}filter="url(#${n}p)" opacity=".2"/>`) + `${full}fill="url(#${n}v)"/></svg>`;
    },
    bgName(id) { return (BG.find(x => x.id === id) || BG[0]).name; },
  };
})(typeof window !== 'undefined' ? window : this);
