const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const app = $('#app'), won = n => Math.round(n).toLocaleString('ko-KR') + '원';
let run = {}, shift = null, raf = 0, muted = false, ac, paused = false;
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

const audio = () => { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended' && !paused) ac.resume(); return ac; };
function tone(f, d = .08, type = 'square', at = 0, vol = .045) {
  if (muted) return;
  try {
    audio();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  } catch {}
}
// 배경음악: 120박자 곡의 48초(24마디)를 박자에 맞춰 반복하고, 막판에 빨라집니다.
const BGM = {
  on: get('apron-music') !== '0', src: null, gain: null, turn: 0, vol: .2,
  file: fetch('snd/battle.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null),
  async play() {
    this.stop(0); const turn = this.turn;
    try {
      const c = audio(); this.buf = this.buf || await this.file.then(b => b && c.decodeAudioData(b)).then(b => b && this.seam(b));
      if (!this.buf || turn !== this.turn) return;
      const s = c.createBufferSource(), g = c.createGain();
      s.buffer = this.buf; s.loop = true; s.loopStart = 3.97; s.loopEnd = 51.97; g.gain.value = 0;
      s.connect(g).connect(c.destination); s.start(0); this.src = s; this.gain = g; this.level(.3);
    } catch {}
  },
  // 반복 끝 30ms를 시작점 직전 소리로 서서히 바꿔 이음새를 없앱니다.
  seam(b) {
    const a = Math.round(3.97 * b.sampleRate), z = Math.round(51.97 * b.sampleRate), n = Math.round(.03 * b.sampleRate);
    for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) { const w = (i + 1) / n; d[z - n + i] = d[z - n + i] * (1 - w) + d[a - n + i] * w; } }
    return b;
  },
  level(t = .1) { if (this.gain) this.gain.gain.setTargetAtTime(this.on && !muted ? this.vol : 0, ac.currentTime, t / 3); },
  rush() { if (this.src) this.src.playbackRate.setTargetAtTime(1.15, ac.currentTime, .2); },
  stop(t = .6) { this.turn++; if (!this.src) return; if (ac.state === 'suspended') this.gain.disconnect(); this.gain.gain.cancelScheduledValues(ac.currentTime); this.gain.gain.setTargetAtTime(0, ac.currentTime, t / 3 + .01); this.src.stop(ac.currentTime + t + .05); this.src = this.gain = null; },
};
const SFX = {
  start: () => tone(300, .12, 'sawtooth'), done: () => { tone(1320, .12, 'triangle', 0, .08); tone(1760, .2, 'triangle', .1, .08); },
  burnt: () => tone(110, .4, 'sawtooth'), plate: () => tone(700, .06), top: () => tone(900, .05), flip: () => { tone(420, .06); tone(840, .08, 'square', .06); },
  sold: e => [523, 659, 784].forEach((f, i) => tone(f * (1 + Math.min(e.combo, 8) * .05), .12, 'triangle', i * .06, .08)),
  wrong: () => tone(160, .25, 'sawtooth'), leave: () => { tone(300, .15, 'sawtooth'); tone(200, .3, 'sawtooth', .13); }, no: () => tone(200, .08), clean: () => tone(480, .06), trash: () => tone(260, .1), enter: () => tone(1050, .05, 'triangle'),
};
function show(html, cls) { cancelAnimationFrame(raf); paused = false; BGM.stop(.3); shift = null; app.className = cls; app.innerHTML = html; scrollTo(0, 0); }

/* 시작 */
const pick = { theme: 'store', level: 'mild' };
const bestKey = (t, l) => `best-${t}-${l}`;
const FLAME = '<svg viewBox="0 0 24 28"><path d="M12 1c2 6 9 9 9 17 0 6-4 9-9 9s-9-3-9-9c0-4 2-6 4-9 1 2 2 3 3 3 2-3 2-7 2-11z" fill="currentColor"/></svg>';
function home() {
  show(`<h1 class="logo" aria-label="주방전쟁"><span>주방</span><span>전쟁</span></h1>
    <div class="teams">${['black', 'white'].map(t => `<button class="team ${t}" data-t="${t}"><span class="chef">${chefImg(t)}</span><span class="info"><strong>${TEAMS[t].name}</strong>${TEAMS[t].rules.map(r => `<span>${r}</span>`).join('')}<b>${t === 'black' ? '흑' : '백'}으로 출전</b></span></button>`).join('')}</div>
    <div class="mission"><p><b>흑과 백, 어느 편으로 나갈까요?</b>편을 고르면 요리 주제와 난이도를 정해요.</p><small>넷플릭스 및 프로그램 제작사와 관련 없는 팬메이드 게임입니다.</small></div>`, 'home');
  $$('.team').forEach(b => b.onclick = () => { tone(880); menu(b.dataset.t); });
}
const start = team => { run = { team, theme: pick.theme, level: pick.level, day: 0, ups: [], purse: 0, total: 0, rival: 0, combo: 0, served: 0 }; get('apron-lesson') ? brief() : lesson(); };

/* 주제와 난이도 고르기 */
function menu(team) {
  show(`<div class="setup ${team}"><header><span class="face">${chefImg(team)}</span><h1>${TEAMS[team].name}</h1><button class="back-btn" id="back">편 바꾸기</button></header>
    <section><h2 id="q1">무엇으로 겨룰까요?</h2><div class="themes" role="group" aria-labelledby="q1">${Object.entries(THEMES).map(([k, T]) => `<button data-theme="${k}"><span class="pic">${dish(...T.show)}</span><span class="txt"><strong>${T.name}</strong><span>${T.note}</span></span></button>`).join('')}</div></section>
    <section><h2 id="q2">얼마나 맵게 할까요?</h2><div class="levels" role="group" aria-labelledby="q2">${Object.entries(LEVELS).map(([k, L], i) => `<button data-level="${k}"><i aria-hidden="true">${FLAME.repeat(i + 1)}</i><strong>${L.name}</strong><span>${L.note}</span></button>`).join('')}</div></section>
    <p class="record" id="record" role="status"></p><button class="go" id="go"></button></div>`, 'choose on-' + team);
  const mark = () => {
    $$('[data-theme]').forEach(b => b.setAttribute('aria-pressed', b.dataset.theme === pick.theme));
    $$('[data-level]').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === pick.level));
    const best = +get(bestKey(pick.theme, pick.level)) || 0;
    $('#record').textContent = best ? `이 대결 최고 매출 ${won(best)}` : '아직 도전하지 않은 대결이에요';
    $('#go').textContent = `${THEMES[pick.theme].name}, ${LEVELS[pick.level].name}으로 대결`;
  };
  $$('[data-theme]').forEach(b => b.onclick = () => { pick.theme = b.dataset.theme; tone(880); mark(); });
  $$('[data-level]').forEach(b => b.onclick = () => { pick.level = b.dataset.level; tone({ mild: 700, mid: 560, hot: 420 }[pick.level]); mark(); });
  $('#back').onclick = home; $('#go').onclick = () => { tone(980); start(team); }; mark();
}

/* 연습 */
function lesson() { open('practice'); }
function lessonDone() {
  set('apron-lesson', 1);
  show(`<div class="paper"><p>연습 끝</p><h1>이게 전부예요!</h1><ol><li>기계 누르기</li><li>초록색이 되면 꺼내기</li><li>주문한 토핑 올리기</li><li>시식단 누르기</li></ol><p>진짜 대결에서는 시식단이 여러 명 와요. 너무 늦으면 그냥 가버리고, 다 된 음식을 안 꺼내면 타요.</p><button class="go" id="go">대결하러 가기</button><button class="sub" id="more">연습 한 번 더</button></div>`, 'page');
  $('#go').onclick = brief; $('#more').onclick = lesson;
}

/* 영업 전 안내 */
// 받침에 맞춰 조사를 고릅니다.
const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b);
const news = () => {
  const c = BASES[THEMES[run.theme].bases[2]];
  return [
    ['시식단의 주문을 보고 기계를 눌러 조리하세요.', `다 되면 바로 눌러 접시에 담으세요. 늦으면 ${run.theme === 'sweet' ? '타거나 녹아요' : '타요'}.`, '토핑을 올리고 시식단을 누르면 끝!'],
    [`${josa(c.name, '이', '가')} 나와요. ${c.how}`, '토핑을 두 개까지 올려야 해요.', '심사위원 소금 박사가 와요. 주문을 6초만 보여주고 가려요. 기억해서 맞히면 음식값이 두 배!'],
    ['토핑이 세 개까지 올라가요.', '소금 박사와 밥심 여사가 모두 심사하러 와요.', '3라운드 총매출이 더 높은 쪽만 살아남아요.'],
  ][run.day];
};
const foeOf = () => run.team === 'black' ? 'white' : 'black';
function brief() {
  const d = dayOf(run.day, run.theme, run.level), foe = foeOf(), gap = run.total - run.rival;
  show(`<div class="versus">${chefImg(run.team)}<b>대</b>${chefImg(foe)}</div><div class="paper"><p class="tag">${THEMES[run.theme].name}, ${LEVELS[run.level].name}</p><h1>${d.name}</h1><ol>${news().map(n => `<li>${n}</li>`).join('')}</ol>
    <p class="foe">${TEAMS[foe].name}의 이번 목표 <b>${won(d.rival)}</b>${run.day ? `<br>지금까지 내가 <b>${won(Math.abs(gap))} ${gap >= 0 ? '앞서요' : '뒤져요'}</b>` : ''}</p><button class="go" id="go">대결 시작</button>${run.day ? '' : '<button class="sub" id="learn">하는 법 배우기</button>'}</div>`, 'page');
  if ($('#learn')) $('#learn').onclick = lesson;
  $('#go').onclick = () => open(); $('#go').focus();
}

/* 영업 */
function open(mode) {
  const learn = mode === 'practice', s = new Shift(run.team, learn ? mode : run.day, learn ? [] : run.ups, run), foe = run.team === 'black' ? 'white' : 'black';
  const side = (t, id, me) => `<div class="side ${t}"><span class="face">${chefImg(t)}</span><div><span>${me ? '나' : '상대'}</span><b id="${id}">0원</b></div></div>`;
  show(`<div class="hud">${side(run.team, 'mine', 1)}<div class="time" id="time" aria-label="남은 시간"></div>${side(foe, 'his')}<i class="rope ${foe}"><i id="rope" class="${run.team}"></i></i></div>
    <div class="hall"><div class="back">${backdrop(run.theme)}</div><button id="pause">멈춤</button><div class="guests">${[0, 1, 2].map(i => `<button class="guest" data-g="${i}"></button>`).join('')}</div></div>
    <p class="tip" id="tip" role="status"></p>
    <div class="kitchen">
      <div class="plates">${[0, 1, 2].map(i => `<button class="plate" data-p="${i}"></button>`).join('')}<button class="bin" id="bin" aria-label="고른 접시 버리기"><svg viewBox="0 0 60 60" aria-hidden="true"><g ${g3}><path d="M12 18h36l-4 36H16z" fill="#a9bac1"/><path d="M8 12h44v7H8zM24 12V6h12v6" fill="#dfe7ea"/><path d="M24 27l1 19M36 27l-1 19"/></g></svg>버리기</button></div>
      <div class="tops">${s.day.tops.map(k => `<button class="topping" data-k="${k}">${topIcon(k)}<span>${TOPS[k].name}</span></button>`).join('')}</div>
      <div class="machines">${s.machines.map((m, i) => `<button class="machine" data-m="${i}"><span class="art"></span><span class="ring"><i></i></span><span class="nm">${BASES[m.base].name}</span></button>`).join('')}</div>
    </div>
    <div class="veil" id="veil" hidden><h2>잠깐 쉬는 중</h2><button class="go" id="resume">계속하기</button><button class="sub" id="mute">${muted ? '소리 켜기' : '소리 끄기'}</button><button class="sub" id="bgm">${BGM.on ? '음악 끄기' : '음악 켜기'}</button><button class="sub" id="quit">그만하기</button></div>`, 'shop on-' + run.team + (learn ? ' learn' : ''));
  if (learn) { $('#pause').textContent = '연습 건너뛰기'; $('.side~.side').append($('#pause')); }
  shift = s; paused = false; BGM.play(); const memo = {}; let msg = '', msgT = 0;
  const once = (k, v, f) => { if (memo[k] !== v) { memo[k] = v; f(v); } };
  const press = (f, el) => { if (learn && !el.classList.contains('point')) { SFX.no(); return; } if (!paused && !s.over) { f(); flush(); paint(); } };
  // 손가락이 닿는 순간 반응하게 하고, 키보드는 click으로 처리합니다.
  const bind = (el, f) => { el.onpointerdown = e => { if (e.button) return; e.preventDefault(); press(f, el); }; el.onclick = e => { if (e.detail === 0) press(f, el); }; };
  $$('.guest').forEach((b, i) => bind(b, () => s.serve(i))); $$('.plate').forEach((b, i) => bind(b, () => s.plate(i)));
  $$('.machine').forEach((b, i) => bind(b, () => s.machine(i))); $$('.topping').forEach(b => bind(b, () => s.top(b.dataset.k))); bind($('#bin'), () => s.trash());
  const hold = on => { if (s.over) return; paused = on; if (ac) on ? ac.suspend() : ac.resume(); $('#veil').hidden = !on; if (on) $('#resume').focus(); };
  $('#pause').onclick = () => learn ? lessonDone() : hold(true); $('#resume').onclick = () => hold(false); $('#quit').onclick = home;
  $('#mute').onclick = e => { muted = !muted; e.target.textContent = muted ? '소리 켜기' : '소리 끄기'; BGM.level(); };
  $('#bgm').onclick = e => { BGM.on = !BGM.on; set('apron-music', BGM.on ? 1 : 0); e.target.textContent = BGM.on ? '음악 끄기' : '음악 켜기'; BGM.level(); };
  document.onvisibilitychange = () => { if (document.hidden && shift === s) hold(true); };

  const float = (el, text, cls = '') => { const r = el.getBoundingClientRect(), f = document.createElement('b'); f.className = 'float ' + cls; f.textContent = text; f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height * .35 + 'px'; app.append(f); setTimeout(() => f.remove(), 900); };
  const bump = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  function flush() {
    for (const e of s.events.splice(0)) {
      SFX[e.type]?.(e);
      const ge = $(`[data-g="${e.i}"]`), me = $(`[data-m="${e.i}"]`);
      if (e.type === 'sold') { float(ge, (e.vip ? '합격! ' : '') + '+' + e.pay.toLocaleString('ko-KR'), 'gain'); if (e.vip || e.fresh || e.combo > 1) { msg = `${e.vip ? JUDGES[e.vip] + '도 인정! ' : e.fresh ? '갓 만든 음식! ' : ''}${e.combo > 1 ? e.combo + '연속 성공' : ''}`; msgT = 1.6; } }
      if (e.type === 'wrong') { bump(ge, 'shake'); msg = '주문이랑 달라요!'; msgT = 1.6; }
      if (e.type === 'leave') { float(ge, '그냥 갈래요', 'bad'); }
      if (e.type === 'burnt') { bump(me, 'shake'); msg = `${BASES[s.machines[e.i].base].spoil || '타버렸어요'}! 눌러서 치우세요`; msgT = 1.8; }
      if (e.type === 'no') { msg = e.text; msgT = 1.4; }
      if (e.type === 'over') BGM.stop(); if (e.type === 'over') setTimeout(() => shift === s && (learn ? lessonDone() : close(s)), 900);
    }
  }
  // 첫날 첫 손님 세 명까지는 다음에 누를 곳을 알려줍니다.
  function guide() {
    if (!learn && (run.day || s.served >= 3)) return null;
    const G = s.guests.map((g, i) => g && { ...g, i }).filter(Boolean).sort((a, b) => a.left - b.left);
    if (!G.length) return null;
    const hit = G.find(g => s.plates.some(p => s.same(p, g))); if (hit) return [`[data-g="${hit.i}"]`, '완성! 시식단을 눌러서 내주세요'];
    const p = s.plates[s.sel]; if (p) { const g = G.find(g => g.base === p.base && p.tops.every(t => g.tops.includes(t))), k = g?.tops.find(t => !p.tops.includes(t)); if (k) return [`[data-k="${k}"]`, `${josa(TOPS[k].name, '을', '를')} 올려 주세요`]; }
    const dn = s.machines.findIndex(m => m.state === 'done'); if (dn >= 0) return [`[data-m="${dn}"]`, '다 됐어요! 눌러서 접시에 담으세요'];
    const need = G.find(g => !s.machines.some(m => m.base === g.base && m.state !== 'idle')); if (need) { const i = s.machines.findIndex(m => m.base === need.base && m.state === 'idle'); return [`[data-m="${i}"]`, `${josa(BASES[need.base].name, '을', '를')} 주문받았어요. 기계를 누르세요`]; }
    return ['', learn ? '만드는 중이에요. 초록색이 될 때까지 기다리세요' : '만드는 중이에요'];
  }
  function paint() {
    $('#mine').textContent = won(s.sales); $('#his').textContent = won(s.rival);
    $('#rope').style.transform = `translateX(${(Math.max(.06, Math.min(.94, (s.sales + 4000) / (s.sales + s.rival + 8000))) - 1) * 100}%)`;
    once('mood', s.rival - s.sales > 6000 ? 2 : 0, v => { $('.side img').src = `img/${run.team}-${v}.webp`; });
    const left = Math.max(0, Math.ceil(s.day.sec - s.t));
    once('time', left, v => { $('#time').textContent = learn ? '연습' : v || '끝'; $('#time').classList.toggle('hurry', v <= 10); if (v === 10 && !learn) BGM.rush(); if (v <= 5 && v) tone(660, .04); });
    s.guests.forEach((g, i) => {
      const el = $(`[data-g="${i}"]`), r = g ? g.left / g.wait : 0, mood = r > .55 ? 0 : r > .28 ? 1 : 2;
      const hid = g && g.show <= 0;
      once('g' + i, g ? g.id + '/' + mood + hid : '', () => {
        const fresh = g && memo['who' + i] !== g.id; memo['who' + i] = g?.id;
        el.disabled = !g; el.className = 'guest' + (fresh ? ' in' : '') + (g?.vip ? ' vip' : '') + (g && mood === 2 ? ' mad' : '');
        el.setAttribute('aria-label', hid ? '심사위원 주문, 가려짐' : g ? `주문: ${BASES[g.base].name}${g.tops.map(t => ', ' + TOPS[t].name).join('')}` : '빈자리');
        el.innerHTML = g ? `<span class="bubble">${g.vip ? `<strong>심사위원 ${JUDGES[g.vip]}</strong>` : ''}<span class="want">${hid ? LID : dish(g.base, g.tops)}</span><span class="chips">${hid ? '<em>뭐였더라?</em>' : `<em>${BASES[g.base].name}</em>${g.tops.map(t => topIcon(t)).join('')}`}</span></span><span class="who">${guestArt(g, mood)}</span><span class="pat"><i></i></span>` : '';
      });
      if (g) { const b = $('.pat i', el); b.style.transform = `scaleX(${Math.max(0, r)})`; b.style.background = ['#3fa564', '#f0a020', '#d63a22'][mood]; }
    });
    s.plates.forEach((p, i) => once('p' + i, p ? p.base + p.tops.join() + (s.sel === i) : '-' + (s.sel === i), () => {
      const el = $(`[data-p="${i}"]`); el.classList.toggle('sel', !!p && s.sel === i); el.innerHTML = p ? dish(p.base, p.tops, 1) : '<i></i>';
      el.setAttribute('aria-label', p ? `접시 ${i + 1}: ${BASES[p.base].name} ${p.tops.map(t => TOPS[t].name).join(' ')}` : `빈 접시 ${i + 1}`);
    }));
    s.machines.forEach((m, i) => {
      const el = $(`[data-m="${i}"]`), flip = s.needFlip(m), c = s.cookTime(m);
      once('m' + i, m.state + m.acts + flip, () => {
        el.className = `machine ${m.state}${flip ? ' flip' : ''}`; $('.art', el).innerHTML = machineArt(m);
        $('.nm', el).textContent = flip ? BASES[m.base].act : m.state === 'done' ? '꺼내기!' : m.state === 'burnt' ? '치우기' : BASES[m.base].name;
      });
      const v = m.state === 'cook' ? m.t / c : m.state === 'done' ? 1 - (m.t - c) / s.keepTime(m) : 0;
      $('.ring i', el).style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`;
    });
    const h = guide();
    once('hint', h ? h[0] : '', v => { $$('.point').forEach(x => x.classList.remove('point')); if (v) $(v)?.classList.add('point'); });
    // 표시가 다시 그려지며 사라진 경우를 되살립니다.
    if (h?.[0]) $(h[0])?.classList.add('point');
    once('tip', msgT > 0 && !learn ? msg : h ? h[1] : '', v => { $('#tip').textContent = v; });
  }
  let last = performance.now();
  const loop = now => {
    const dt = Math.min((now - last) / 1000, .1); last = now;
    if (!paused) { s.tick(dt); msgT -= dt; flush(); paint(); }
    if (shift === s) raf = requestAnimationFrame(loop);
  };
  paint(); raf = requestAnimationFrame(loop);
}

/* 마감 */
function close(s) {
  const win = s.sales > s.rival, foe = TEAMS[foeOf()];
  const lines = `<dl><div><dt>내 매출</dt><dd>${won(s.sales)}</dd></div><div><dt>${foe.name}</dt><dd>${won(s.rival)}</dd></div><div><dt>내준 음식</dt><dd>${s.served}그릇</dd></div><div><dt>최고 연속 성공</dt><dd>${s.best}번</dd></div><div><dt>떠난 시식단</dt><dd>${s.lost}명</dd></div><div><dt>태운 음식</dt><dd>${s.burnt}개</dd></div></dl>`;
  const keep = () => { run.total += s.sales; run.rival += s.rival; run.purse += s.sales; run.combo = Math.max(run.combo, s.best); run.served += s.served; };
  if (run.day === 2) {
    keep(); const champ = run.total > run.rival, key = bestKey(run.theme, run.level), rec = run.total > (+get(key) || 0); if (rec) set(key, run.total);
    show(`<div class="paper end ${champ ? 'win' : ''}"><span class="chef">${chefImg(run.team, champ ? 1 : 2)}</span><p>${THEMES[run.theme].name}, ${LEVELS[run.level].name} 최종 결과</p><h1>${champ ? '최종 생존!' : '탈락'}</h1><p>${champ ? `${foe.name}를 꺾고 살아남았어요.` : `이번에는 ${foe.name}가 살아남았어요.`}</p>
      <dl><div class="big"><dt>내 총매출</dt><dd>${won(run.total)}</dd></div><div><dt>상대 총매출</dt><dd>${won(run.rival)}</dd></div><div><dt>내준 음식</dt><dd>${run.served}그릇</dd></div><div><dt>최고 연속 성공</dt><dd>${run.combo}번</dd></div></dl>
      ${rec ? '<p class="rec">최고 매출을 새로 썼어요!</p>' : ''}<button class="go" id="again">같은 대결 다시 하기</button><div class="duo"><button class="sub" id="other">주제·난이도 바꾸기</button><button class="sub" id="swap">편 바꾸기</button></div></div>`, 'page');
    app.classList.add(champ ? 'won' : 'lost');
    (champ ? [523, 659, 784, 1047] : [392, 330, 262]).forEach((f, i) => tone(f, .25, 'triangle', i * .14, .08));
    $('#again').onclick = () => start(run.team); $('#other').onclick = () => menu(run.team); $('#swap').onclick = home; return;
  }
  show(`<div class="paper"><span class="chef">${chefImg(run.team, win ? 1 : 2)}</span><p>${DAYS[run.day].name} 결과</p><h1>${win ? '생존!' : '탈락 위기'}</h1>${win ? '' : '<p>아직 끝나지 않았어요. 총매출로 뒤집을 수 있어요.</p>'}${lines}
    <h2>다음 라운드 준비</h2><p>가진 돈 <b>${won(run.purse + s.sales)}</b></p>
    <div class="ups">${Object.entries(UPGRADES).filter(([k]) => !run.ups.includes(k)).map(([k, u]) => `<button data-u="${k}" ${run.purse + s.sales < u.cost ? 'disabled' : ''}><strong>${u.name}</strong><span>${u.note}</span><em>${won(u.cost)}</em></button>`).join('')}</div>
    <button class="go" id="next">안 사고 다음 라운드로</button><div class="duo"><button class="sub" id="retry">이 라운드 다시</button><button class="sub" id="quitrun">그만하고 새로 고르기</button></div></div>`, 'page');
  let buy = null;
  $$('[data-u]').forEach(b => { b.setAttribute('aria-pressed', false); b.onclick = () => { buy = buy === b.dataset.u ? null : b.dataset.u; tone(buy ? 1000 : 500); $$('[data-u]').forEach(x => x.setAttribute('aria-pressed', x.dataset.u === buy)); $('#next').textContent = buy ? '사고 다음 라운드로' : '안 사고 다음 라운드로'; }; });
  $('#next').onclick = () => { keep(); if (buy) { run.ups.push(buy); run.purse -= UPGRADES[buy].cost; } run.day++; brief(); };
  $('#retry').onclick = brief; $('#quitrun').onclick = () => menu(run.team);
}
// 확인용: 주소 끝에 ?practice=1 을 붙이면 열 때마다 연습부터 나옵니다.
if (/[?&]practice=1/.test(location.search)) set('apron-lesson', '');
home();
