/* 책을 다 읽은 뒤 배움 놀이. 나이에 맞춰 3문제씩, 그 책에 나온 낱말을 먼저 써요.
   9살 이상: 사자성어·영어 / 6~8살: 낱말·쉬운 영어 / 5살 이하: 글자 찾기·세기(읽어 주기) */
(function (g) {
  'use strict';
  const App = g.App, { S, $, h, esc, modal } = App, Rd = App.Rd, Fx = g.Fx;
  const pick = (a, n) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  const one = a => a[Math.floor(Math.random() * a.length)];
  const say = t => { if (Rd.TTS.ok) { Rd.stopSpeak(); Rd.speak(t, { rate: .9 }); } };

  // 그림이 분명한 낱말: [그림, 한글, 영어]
  const NOUN = `🐱고양이cat 🐶강아지puppy 🐰토끼rabbit 🐻곰bear 🦊여우fox 🐧펭귄penguin 🐯호랑이tiger 🐵원숭이monkey 🐷돼지pig 🐮젖소cow 🐋고래whale 🐙문어octopus 🐟물고기fish 🦋나비butterfly 🐜개미ant 🐞무당벌레ladybug 🕷️거미spider 🦉부엉이owl 🐉용dragon 🤖로봇robot 🚀로켓rocket 🚂기차train 🎈풍선balloon ⭐별star 🌙달moon 🌍지구Earth ☁️구름cloud 🌈무지개rainbow ⛄눈사람snowman 🌋화산volcano 🏰성castle 🌳나무tree 🌸꽃flower 🍌바나나banana 🍎사과apple 🥕당근carrot 🎂케이크cake 🍪과자cookie 🍦아이스크림ice_cream 🥚알egg 🔑열쇠key 🚪문door 📖책book 🎁선물gift 👑왕관crown 🎩모자hat 🧣목도리scarf ☂️우산umbrella 🛏️침대bed 🥁북drum 🏫학교school 🏠집house ⏰시계clock ✉️편지letter`
    .split(' ').map(x => { const m = x.match(/^([^가-힣]+)([가-힣]+)(.+)$/u); return { e: m[1], k: m[2], en: m[3].replace('_', ' ') }; });
  // 초6 영어 낱말
  const WORD = '용기courage 보물treasure 여행journey 숲forest 바다ocean 동굴cave 사막desert 친구friend 약속promise 노래song 바람wind 하늘sky 섬island 지도map 비밀secret 선물present 도서관library 우주universe 태양sun 그림자shadow 얼음ice 화산volcano 모래sand 행성planet 꿈dream 정원garden 날개wing 해적pirate 불꽃flame 기쁨joy 소리sound 잔치feast 마을village 다리bridge 마법magic 세상world 겨울winter 아침morning 이야기story 고민worry 웃음laughter 바위rock 파도wave 구름cloud 씨앗seed 길path'
    .split(' ').map(x => { const m = x.match(/^([가-힣]+)(.+)$/); return { k: m[1], en: m[2] }; });
  const IDIOM = [['일석이조', '한 가지 일로 두 가지 이득을 얻음'], ['고진감래', '고생 끝에 즐거움이 옴'], ['유비무환', '미리 준비하면 걱정할 일이 없음'], ['십시일반', '여럿이 조금씩 힘을 모아 한 사람을 도움'], ['역지사지', '처지를 바꾸어 생각해 봄'], ['칠전팔기', '여러 번 실패해도 다시 일어남'], ['동고동락', '괴로움도 즐거움도 함께함'], ['죽마고우', '어릴 때부터 함께 놀며 자란 친구'], ['전화위복', '나쁜 일이 도리어 좋은 일이 됨'], ['우공이산', '꾸준히 노력하면 큰일도 이룸'], ['대기만성', '큰 사람이 되기까지는 오래 걸림'], ['이심전심', '말하지 않아도 마음이 서로 통함'], ['다다익선', '많으면 많을수록 더 좋음'], ['결초보은', '은혜를 잊지 않고 꼭 갚음'], ['작심삼일', '굳게 먹은 마음이 사흘을 못 감'], ['과유불급', '지나친 것은 모자란 것과 같음'], ['인과응보', '한 일에 따라 그에 맞는 결과가 돌아옴'], ['타산지석', '남의 잘못에서도 배울 점을 찾음'], ['백문불여일견', '백 번 듣는 것보다 한 번 보는 것이 나음'], ['오리무중', '일이 어떻게 되어 가는지 알 수 없음'], ['임기응변', '그때그때 상황에 맞게 알맞게 대처함'], ['선견지명', '앞일을 미리 내다보는 지혜'], ['온고지신', '옛것을 익혀 새것을 앎'], ['막상막하', '더 낫고 못함을 가리기 어려움']].map(([k, m]) => ({ k, m }));

  // 한 글자 낱말은 ‘용감’의 ‘용’처럼 다른 말 속에 숨기 쉬워서, 바로 뒤가 조사일 때만 인정해요
  const JOSA = '(?=(?:은|는|이|가|을|를|과|와|의|에|에서|도|로|으로|들|들이|들은|들을|들과)?(?:[^가-힣]|$))';
  const find = (t, k) => { const m = new RegExp('(^|[^가-힣])(' + k + ')' + JOSA).exec(t); return m ? m.index + m[1].length : -1; };
  const inBook = (list, text) => list.filter(x => find(text, x.k) >= 0);
  const firstOf = (pref, all) => one(pref.length ? pref : all);
  const batchim = c => (c.charCodeAt(0) - 0xAC00) % 28 > 0;
  const JOSA_OF = [['은', '는'], ['이', '가'], ['을', '를'], ['과', '와']];

  const MAKE = {
    idiom(used) { const a = one(IDIOM.filter(x => !used.has(x.k))); used.add(a.k); return { q: `‘${esc(a.m)}’<br>이 뜻을 가진 사자성어는?`, say: a.m + '. 이 뜻을 가진 사자성어는?', a: a.k, o: pick(IDIOM.filter(x => x !== a), 3).map(x => x.k), tip: `${a.k}: ${a.m}` }; },
    meaning(used) { const a = one(IDIOM.filter(x => !used.has(x.k))); used.add(a.k); return { q: `‘${a.k}’의 뜻은 무엇일까요?`, say: a.k + '의 뜻은 무엇일까요?', a: a.m, o: pick(IDIOM.filter(x => x !== a), 3).map(x => x.m), cls: 'long', tip: `${a.k}: ${a.m}` }; },
    english(used, text) { const a = firstOf(inBook(WORD, text).filter(x => !used.has(x.en)), WORD.filter(x => !used.has(x.en))); used.add(a.en); const sent = Rd.sents(text).find(s => find(s, a.k) >= 0); return { q: (sent ? `<small>“${esc(sent)}”</small><br>` : '') + `‘${a.k}’을(를) 영어로 하면?`, say: a.k + ', 영어로 무엇일까요?', a: a.en, o: pick(WORD.filter(x => x.en !== a.en && x.k !== a.k), 3).map(x => x.en), tip: `${a.k} = ${a.en}` }; },
    blank(used, text) {
      const has = inBook(NOUN, text).filter(x => !used.has(x.k)); if (!has.length) return MAKE.word(used, text);
      const a = one(has); used.add(a.k); const s = Rd.sents(text).find(x => find(x, a.k) >= 0), at = find(s, a.k), end = batchim(a.k[a.k.length - 1]);
      let rest = s.slice(at + a.k.length); const j = JOSA_OF.find(p => rest.startsWith(p[end ? 0 : 1]));
      const o = pick(NOUN.filter(x => x !== a && find(s, x.k) < 0 && (!j || batchim(x.k[x.k.length - 1]) === end)), 2);
      return { pic: a.e, q: `${esc(s.slice(0, at))}<u>&nbsp;</u>${esc(rest)}`, say: s.slice(0, at) + ' 무엇무엇 ' + rest + '. 빈칸에 들어갈 낱말은?', a: a.k, o: o.map(x => x.k), tip: s };
    },
    word(used, text) { const a = firstOf(inBook(NOUN, text).filter(x => !used.has(x.k)), NOUN.filter(x => !used.has(x.k))); used.add(a.k); return { pic: a.e, q: '이 그림의 이름은 무엇일까요?', say: '이 그림의 이름은 무엇일까요?', a: a.k, o: pick(NOUN.filter(x => x !== a), 2).map(x => x.k), tip: a.k }; },
    easyEn(used, text) { const a = firstOf(inBook(NOUN, text).filter(x => !used.has(x.k)), NOUN.filter(x => !used.has(x.k))); used.add(a.k); return { pic: a.e, q: `‘${a.k}’, 영어로는 무엇일까요?`, say: a.k + ', 영어로는 무엇일까요?', a: a.en, o: pick(NOUN.filter(x => x !== a), 2).map(x => x.en), tip: `${a.k} = ${a.en}` }; },
    letter(used, text) {
      // 받침 없고 모음이 쉬운 글자(ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ)만
      const easy = c => !batchim(c) && [0, 2, 4, 6, 8, 12, 13, 17, 18, 20].includes(Math.floor((c.charCodeAt(0) - 0xAC00) % 588 / 28));
      const ok = NOUN.filter(x => !used.has(x.k) && easy(x.k[0])), a = firstOf(inBook(ok, text), ok), c = a.k[0]; used.add(a.k);
      return { pic: a.e, q: `<b>${a.k}</b>의 첫 글자를 찾아요!`, say: `${a.k}. ${a.k}의 첫 글자, ${c}! ${c}를 찾아보세요.`, a: c, o: pick('가나다라마바사아자하고노도로모보소오조호구누두루무부수우주기니디리미비시이지'.split('').filter(x => x !== c), 2), cls: 'big', tip: `${a.k}의 ${c}!` };
    },
    count(used, text) { const n = 2 + Math.floor(Math.random() * 7), a = firstOf(inBook(NOUN, text), NOUN); return { pic: a.e.repeat(n), many: true, q: '모두 몇 개일까요?', say: `${a.k}. 모두 몇 개일까요? 하나씩 세어 봐요.`, a: String(n), o: pick([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => x !== n), 2).map(String), cls: 'big', tip: `모두 ${n}개!` }; },
  };
  const PLAN = { hi: ['idiom', 'english', 'meaning'], mid: ['blank', 'easyEn', 'blank'], low: ['letter', 'count', 'letter'] };
  const NAME = { hi: '사자성어 · 영어', mid: '낱말 맞추기', low: '글자 찾기 · 세기' };
  const levelOf = age => age >= 9 ? 'hi' : age >= 6 ? 'mid' : 'low';

  function open(book) {
    const text = book.pages.map(p => p.text || '').join('\n'); if (Fx) Fx.duck(true);
    const m = modal('', 'quiz'), done = () => { Rd.stopSpeak(); if (Fx) Fx.duck(false); m.close(); };
    const who = () => {
      m.el.innerHTML = '<h2>🧩 누가 풀어 볼까요?</h2><div class="qz-who"></div><div class="acts"><button class="btn">그만할래요</button></div>';
      S.settings.players.forEach(p => { const b = h('button', '', `<b>${esc(p.name.slice(0, 1))}</b>${esc(p.name)}<small>${NAME[levelOf(p.age)]}</small>`); b.style.setProperty('--c', p.color); b.onclick = () => run(p); $('.qz-who', m.el).appendChild(b); });
      $('.acts .btn', m.el).onclick = done;
    };
    const run = p => {
      window.PGPlay?.who({ 시우: 'siwoo', 연우: 'yeonwoo', 린우: 'rinwoo' }[p.name]);
      const used = new Set(), plan = PLAN[levelOf(p.age)], qs = plan.map(k => MAKE[k](used, text)); let i = 0;
      // 틀리면 같은 종류의 다른 문제로 바꿔요. 낱말을 많이 썼으면 다시 쓸 수 있게 비워요
      const other = old => { if (used.size > 12) used.clear(); let q, n = 0; do q = MAKE[plan[i]](used, text); while (q.a === old.a && ++n < 20); return q; };
      const next = () => {
        if (i >= 3) {
          m.el.innerHTML = `<div class="qz-dots">⭐⭐⭐</div><h2>${esc(p.name)}, 참 잘했어요! 🎉</h2><p class="qz-q">세 문제를 모두 풀었어요.</p><div class="acts" style="justify-content:center"><button class="btn" data-w>다른 사람도 할래요</button><button class="btn good" data-x>다 했어요</button></div>`;
          if (Fx) { Fx.sfx('end'); Fx.confetti(m.back); } say(`${p.name}, 참 잘했어요!`);
          $('[data-w]', m.el).onclick = who; $('[data-x]', m.el).onclick = done; return;
        }
        const q = qs[i];
        m.el.innerHTML = `<div class="qz-dots">${[0, 1, 2].map(k => `<i class="${k < i ? 'on' : ''}">⭐</i>`).join('')}</div>${q.pic ? `<div class="qz-pic ${q.many ? 'many' : ''}">${q.pic}</div>` : ''}<div class="qz-q">${q.q}</div>
          <div class="qz-as ${q.cls || ''}"></div><div class="qz-tip"></div><div class="acts"><button class="btn" data-s>🔊 다시 듣기</button><button class="btn" data-x>그만할래요</button></div>`;
        let solved = false, missed = false;
        pick([q.a].concat(q.o), 9).forEach(t => {
          const b = h('button', '', esc(t));
          b.onclick = () => {
            if (solved || missed || b.classList.contains('no')) return;
            if (t === q.a) { window.PGPlay?.quiz(true, 'word'); solved = true; b.classList.add('ok'); $('.qz-tip', m.el).textContent = '⭕ ' + q.tip; if (Fx) Fx.sfx('good'); if (levelOf(p.age) !== 'hi') say('맞았어요!'); i++; setTimeout(() => { if (m.back.isConnected && solved) next(); }, 1700); }
            else {
              window.PGPlay?.quiz(false, 'word'); missed = true; b.classList.add('no'); [...b.parentNode.children].forEach(x => { if (x.textContent === q.a) x.classList.add('ok'); });
              $('.qz-tip', m.el).textContent = `괜찮아요! ${q.tip} 다른 문제를 풀어 봐요.`; if (Fx) Fx.sfx('no'); if (levelOf(p.age) !== 'hi') say('괜찮아요! 다른 문제를 풀어 봐요.');
              setTimeout(() => { if (m.back.isConnected && qs[i] === q) { qs[i] = other(q); next(); } }, 3200);
            }
          };
          $('.qz-as', m.el).appendChild(b);
        });
        $('[data-s]', m.el).onclick = () => say(q.say); $('[data-x]', m.el).onclick = done;
        if (levelOf(p.age) !== 'hi') setTimeout(() => say(q.say), 250);
      };
      next();
    };
    who();
  }
  g.Quiz = { open, MAKE, NOUN, WORD, find };
})(window);
