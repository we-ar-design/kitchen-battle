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
  hit: () => { tone(220, .18, 'sawtooth', 0, .08); tone(147, .32, 'sawtooth', .14, .08); },
  goal: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, .18, 'triangle', i * .09, .1)),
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
  Live.leave();
  show(`<h1 class="logo" aria-label="주방전쟁"><span>주방</span><span>전쟁</span></h1>
    <div class="teams">${['black', 'white'].map(t => `<button class="team ${t}" data-t="${t}"><span class="chef">${chefImg(t)}</span><span class="info"><strong>${TEAMS[t].name}</strong>${TEAMS[t].rules.map(r => `<span>${r}</span>`).join('')}<b>${t === 'black' ? '흑' : '백'}으로 출전</b></span></button>`).join('')}</div>
    <div class="mission"><p><b>흑과 백, 어느 편으로 나갈까요?</b>편을 고르면 요리 주제와 난이도를 정해요.</p><small>넷플릭스 및 프로그램 제작사와 관련 없는 팬메이드 게임입니다.</small></div>`, 'home');
  $$('.team').forEach(b => b.onclick = () => { tone(880); menu(b.dataset.t); });
}
const start = team => { run = { team, theme: pick.theme, level: pick.level, day: 0, ups: [], purse: 0, total: 0, stars: 0, combo: 0, served: 0 }; get('apron-lesson') ? brief() : lesson(); };

/* 주제와 난이도 고르기 */
function menu(team) {
  Live.leave();
  show(`<div class="setup ${team}"><header><span class="face">${chefImg(team)}</span><h1>${TEAMS[team].name}</h1><button class="back-btn" id="back">편 바꾸기</button></header>
    <section><h2 id="q1">무엇으로 겨룰까요?</h2><div class="themes" role="group" aria-labelledby="q1">${Object.entries(THEMES).map(([k, T]) => `<button data-theme="${k}"><span class="pic">${dish(...T.show)}</span><span class="txt"><strong>${T.name}</strong><span>${T.note}</span></span></button>`).join('')}</div></section>
    <section><h2 id="q2">얼마나 맵게 할까요?</h2><div class="levels" role="group" aria-labelledby="q2">${Object.entries(LEVELS).map(([k, L], i) => `<button data-level="${k}"><i aria-hidden="true">${FLAME.repeat(i + 1)}</i><strong>${L.name}</strong><span>${L.note}</span></button>`).join('')}</div></section>
    <p class="record" id="record" role="status"></p><button class="go" id="go"></button>${liveOk() ? '<button class="wifi" id="room">같은 와이파이 친구와 실시간 대결</button>' : ''}</div>`, 'choose on-' + team);
  const mark = () => {
    $$('[data-theme]').forEach(b => b.setAttribute('aria-pressed', b.dataset.theme === pick.theme));
    $$('[data-level]').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === pick.level));
    const best = +get(bestKey(pick.theme, pick.level)) || 0;
    $('#record').textContent = best ? `이 대결 최고 매출 ${won(best)}` : '아직 도전하지 않은 대결이에요';
    $('#go').textContent = `${THEMES[pick.theme].name}, ${LEVELS[pick.level].name}으로 대결`;
  };
  $$('[data-theme]').forEach(b => b.onclick = () => { pick.theme = b.dataset.theme; tone(880); mark(); });
  $$('[data-level]').forEach(b => b.onclick = () => { pick.level = b.dataset.level; tone({ mild: 700, mid: 560, hot: 420 }[pick.level]); mark(); });
  $('#back').onclick = home; if ($('#room')) $('#room').onclick = () => { tone(980); room(team); }; $('#go').onclick = () => { tone(980); start(team); }; mark();
}

/* 연습 */
function lesson() { open('practice'); }
function lessonDone() {
  set('apron-lesson', 1);
  show(`<div class="paper"><p>연습 끝</p><h1>이게 전부예요!</h1><ol><li>기계 누르기</li><li>초록색이 되면 꺼내기</li><li>주문한 토핑 올리기</li><li>시식단 누르기</li></ol><p>진짜 대결에서는 시식단이 여러 명 와요. 너무 늦으면 그냥 가버리고, 다 된 음식을 안 꺼내면 타요.</p><button class="go" id="go">대결하러 가기</button><button class="sub" id="more">연습 한 번 더</button></div>`, 'page');
  $('#go').onclick = run.live ? lobby : brief; if (run.live) $('#go').textContent = '대기실로 돌아가기'; $('#more').onclick = lesson;
}

/* 영업 전 안내 */
// 받침에 맞춰 조사를 고릅니다.
const josa = (w, a, b) => { const c = w.slice(-1), n = c.charCodeAt(0) - 44032; return w + ((n >= 0 && n < 11172 ? n % 28 : /[013678]/.test(c)) ? a : b); };
const news = () => {
  const c = BASES[THEMES[run.theme].bases[2]];
  return [
    ['시식단의 주문을 보고 기계를 눌러 조리하세요.', `다 되면 바로 눌러 접시에 담으세요. 늦으면 ${run.theme === 'sweet' ? '타거나 녹아요' : '타요'}.`, '토핑을 올리고 시식단을 누르면 끝!'],
    [`${josa(c.name, '이', '가')} 나와요. ${c.how}`, '토핑을 두 개까지 올려야 해요.', '심사위원 소금 박사가 와요. 주문을 6초만 보여주고 가려요. 기억해서 맞히면 음식값이 두 배!'],
    ['토핑이 세 개까지 올라가요.', '소금 박사와 밥심 여사가 모두 심사하러 와요.', run.duel ? '친구의 기록보다 많이 벌면 이겨요.' : '마지막 기록까지 넘으면 최종 생존이에요.'],
  ][run.day];
};
const foeOf = () => run.duel ? run.duel.team : run.team === 'black' ? 'white' : 'black';
const foeName = () => run.live ? run.live.name : run.duel ? run.duel.name : TEAMS[foeOf()].name;
const starRow = n => `<span class="stars" role="img" aria-label="별 ${n}개">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5 1.3-7.1-5.2-5 7.1-.9z"/></svg>`).join('')}</span>`;
function brief() {
  const d = dayOf(run.day, run.theme, run.level), foe = foeOf(), D = run.duel;
  show(`<div class="versus">${chefImg(run.team)}<b>대</b>${chefImg(foe)}</div><div class="paper"><p class="tag">${THEMES[run.theme].name}, ${LEVELS[run.level].name}</p><h1>${D ? '도전장 대결' : d.name}</h1>
    <div class="goal"><span>${foeName()}의 기록</span><strong>${won(D ? D.sales : d.rival)}</strong><span>${d.sec}초 안에 ${D ? '넘으면 이겨요' : `넘어야 ${run.day < 2 ? '다음 라운드로 가요' : '최종 생존해요'}`}</span></div>
    <ol>${news().map(n => `<li>${n}</li>`).join('')}</ol><button class="go" id="go">대결 시작</button>${run.day ? '' : '<button class="sub" id="learn">하는 법 배우기</button>'}</div>`, 'page');
  if ($('#learn')) $('#learn').onclick = lesson;
  $('#go').onclick = () => open(); $('#go').focus();
}

/* 영업 */
function open(mode) {
  run.seed = run.live ? run.live.seed || 1 : run.duel ? run.duel.seed : 1 + Math.floor(Math.random() * 999999);
  const learn = mode === 'practice', s = new Shift(run.team, learn ? mode : run.day, learn ? [] : run.ups, run), foe = run.live ? run.live.top.team : foeOf(), full = s.day.stars[2] || s.day.stars[0] * 1.25, live = s.live && run.live;
  const side = (t, id, me) => `<div class="side ${t}"><span class="face">${chefImg(t)}</span><div><span>${me ? '내 매출' : run.live ? run.live.name + '의 매출' : run.duel ? run.duel.name + '의 기록' : '넘을 기록'}</span><b id="${id}">0원</b></div></div>`;
  show(`<div class="hud">${side(run.team, 'mine', 1)}<div class="time" id="time" aria-label="남은 시간"></div>${side(foe, 'his')}${live && live.many ? '<ol class="ranks" id="ranks"></ol>' : ''}<div class="gauge" id="gauge"><i></i>${s.day.stars.slice(0, 2).map(x => `<u style="left:${x / full * 100}%"></u>`).join('')}<b id="left"></b>${live ? '<em id="charge"></em>' : ''}</div></div>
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
  if (live) {
    // 실시간 대결은 혼자 멈출 수 없어서, 메뉴를 열어도 영업은 계속됩니다.
    $('#pause').textContent = '메뉴'; $('#veil h2').textContent = '영업은 계속되고 있어요'; $('#resume').textContent = '돌아가기'; $('#quit').textContent = '대결 포기하기';
    $('#pause').onclick = () => { $('#veil').hidden = false; $('#resume').focus(); }; $('#resume').onclick = () => { $('#veil').hidden = true; };
  }
  document.onvisibilitychange = () => { if (live) return; if (document.hidden && shift === s) hold(true); };

  const float = (el, text, cls = '') => { const r = el.getBoundingClientRect(), f = document.createElement('b'); f.className = 'float ' + cls; f.textContent = text; f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height * .35 + 'px'; app.append(f); setTimeout(() => f.remove(), 900); };
  const bump = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  function flush() {
    for (const e of s.events.splice(0)) {
      SFX[e.type]?.(e);
      const ge = $(`[data-g="${e.i}"]`), me = $(`[data-m="${e.i}"]`);
      if (e.type === 'sold') { float(ge, (e.vip ? '합격! ' : '') + '+' + e.pay.toLocaleString('ko-KR'), 'gain'); if ((e.vip || e.fresh || e.combo > 1) && !(msgT > 1.7)) { msg = `${e.vip ? JUDGES[e.vip] + '도 인정! ' : e.fresh ? '갓 만든 음식! ' : ''}${e.combo > 1 ? e.combo + '연속 성공' : ''}`; msgT = 1.6; } }
      if (live && e.type === 'sold') {
        Live.sales(s.sales); const k = attackAt(e.combo), to = k && Live.attack(k);
        if (to) { s.sent++; SFX.goal(); msg = live.many ? `${to.name}에게 ${ATTACKS[k].name}!` : `방해 성공! ${ATTACKS[k].name}`; msgT = 2.2; bump($('#gauge'), 'pop'); }
      }
      if (e.type === 'hit') { msg = `방해! ${ATTACKS[e.k].got}`; msgT = 2.6; bump($('.kitchen'), 'shake'); }
      if (e.type === 'star') { SFX.goal(); msg = run.duel ? `${run.duel.name}의 기록을 넘었어요!` : e.n === 1 ? '기록을 넘었어요! 남은 시간에 별을 더 모으세요' : `별 ${e.n}개 달성!`; msgT = 2.6; bump($('#gauge'), 'pop'); }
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
    $('#mine').textContent = won(s.sales); $('#his').textContent = won(live ? live.sales : s.day.rival);
    if (live) once('race', [s.sales, s.combo, ...live.foes.map(p => p.sales + '/' + p.left)].join(), () => {
      const gap = s.sales - live.sales; let n = s.combo + 1; while (!attackAt(n)) n++;
      $('#gauge i').style.transform = `scaleX(${(s.sales + 4000) / (s.sales + live.sales + 8000)})`; $('#gauge').classList.toggle('hit', gap > 0);
      $('#left').textContent = live.left ? (live.many ? '모두 나갔어요' : `${josa(live.name, '이', '가')} 나갔어요`) : gap ? `${won(Math.abs(gap))} ${gap > 0 ? '앞서요' : '뒤져요'}` : '동점이에요';
      if (live.many) $('#ranks').innerHTML = rankRow(live);
      // 셋 이상이면 가장 앞선 상대의 얼굴과 이름을 보여줍니다.
      once('rival', live.top.id, () => { const el = $('.side~.side'), p = live.top; el.className = 'side ' + p.team; $('.face', el).innerHTML = chefImg(p.team); $(':scope > div span', el).textContent = p.name + '의 매출'; });
      $('#charge').textContent = `${n - s.combo}번 더 성공하면 ${ATTACKS[attackAt(n)].name}`;
    });
    else if (!learn) once('sales', s.sales, v => {
      const S = s.day.stars, n = s.stars, next = S[n];
      $('#gauge i').style.transform = `scaleX(${Math.min(1, v / full)})`; $('#gauge').className = 'gauge' + (n ? ' hit' : '');
      $('#left').textContent = run.duel ? (n ? `${won(v - run.duel.sales)} 앞서요` : `이기려면 ${won(next - v)}`) : n === 3 ? '별 세 개 달성!' : n ? `별 ${n + 1}개까지 ${won(next - v)}` : `목표까지 ${won(next - v)}`;
    });
    once('mood', live ? (s.sales > live.sales ? 1 : live.sales - s.sales > 6000 ? 2 : 0) : s.stars ? 1 : (s.pace || 0) - s.sales > 6000 ? 2 : 0, v => { $('.side img').src = `img/${run.team}-${v}.webp`; });
    const left = Math.max(0, Math.ceil(s.day.sec - s.t));
    once('time', left, v => { $('#time').textContent = learn ? '연습' : v || '끝'; $('#time').classList.toggle('hurry', v <= 10); if (v === 10 && !learn) BGM.rush(); if (v <= 5 && v) tone(660, .04); });
    s.guests.forEach((g, i) => {
      const el = $(`[data-g="${i}"]`), r = g ? g.left / g.wait : 0, mood = r > .55 && !g?.rude ? 0 : r > .28 ? 1 : 2;
      const hid = g && (g.show <= 0 || s.fog > 0);
      once('g' + i, g ? g.id + '/' + mood + hid : '', () => {
        const fresh = g && memo['who' + i] !== g.id; memo['who' + i] = g?.id;
        el.disabled = !g; el.className = 'guest' + (fresh ? ' in' : '') + (g?.vip ? ' vip' : '') + (g?.rude ? ' rude' : '') + (g && mood === 2 ? ' mad' : '');
        el.setAttribute('aria-label', hid ? '가려진 주문' : g ? `주문: ${BASES[g.base].name}${g.tops.map(t => ', ' + TOPS[t].name).join('')}` : '빈자리');
        el.innerHTML = g ? `<span class="bubble">${g.vip ? `<strong>심사위원 ${JUDGES[g.vip]}</strong>` : g.rude ? '<strong>진상 손님</strong>' : ''}<span class="want">${hid ? LID : dish(g.base, g.tops)}</span><span class="chips">${hid ? '<em>뭐였더라?</em>' : `<em>${BASES[g.base].name}</em>${g.tops.map(t => topIcon(t)).join('')}`}</span></span><span class="who">${guestArt(g, mood)}</span><span class="pat"><i></i></span>` : '';
      });
      if (g) { const b = $('.pat i', el); b.style.transform = `scaleX(${Math.max(0, r)})`; b.style.background = ['#3fa564', '#f0a020', '#d63a22'][mood]; }
    });
    s.plates.forEach((p, i) => once('p' + i, p ? p.base + p.tops.join() + (s.sel === i) : '-' + (s.sel === i), () => {
      const el = $(`[data-p="${i}"]`); el.classList.toggle('sel', !!p && s.sel === i); el.innerHTML = p ? dish(p.base, p.tops, 1) : '<i></i>';
      el.setAttribute('aria-label', p ? `접시 ${i + 1}: ${BASES[p.base].name} ${p.tops.map(t => TOPS[t].name).join(' ')}` : `빈 접시 ${i + 1}`);
    }));
    s.machines.forEach((m, i) => {
      const el = $(`[data-m="${i}"]`), flip = s.needFlip(m), c = s.cookTime(m);
      once('m' + i, m.state + m.acts + flip + (m.off > 0), () => {
        el.className = `machine ${m.state}${flip ? ' flip' : ''}${m.off > 0 ? ' off' : ''}`; $('.art', el).innerHTML = machineArt(m);
        $('.nm', el).textContent = m.off > 0 ? '불 꺼짐' : flip ? BASES[m.base].act : m.state === 'done' ? '꺼내기!' : m.state === 'burnt' ? '치우기' : BASES[m.base].name;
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
    let gone = Math.min((now - last) / 1000, live ? 120 : .1); const dt = gone; last = now;
    // 실시간 대결은 다른 앱에 다녀온 시간까지 그대로 흘려보냅니다.
    if (!paused) { do { s.tick(Math.min(gone, .1)); gone -= .1; } while (gone > 0); msgT -= dt; flush(); paint(); }
    if (shift === s) raf = requestAnimationFrame(loop);
  };
  paint(); raf = requestAnimationFrame(loop);
}

/* 마감 */
function close(s) {
  if (s.live && run.live) return liveEnd(s);
  if (run.duel) return duelEnd(s);
  const send = s.sales ? '<button class="sub send" id="send">친구에게 도전장 보내기</button>' : '';
  const n = s.stars, win = n > 0, foe = TEAMS[foeOf()], short = s.day.rival - s.sales;
  const again = '<div class="duo"><button class="sub" id="other">주제·난이도 바꾸기</button><button class="sub" id="swap">편 바꾸기</button></div>';
  const links = () => { sendable(s); $('#other').onclick = () => menu(run.team); $('#swap').onclick = home; };
  if (win) { run.total += s.sales; run.purse += s.sales; run.stars += n; run.combo = Math.max(run.combo, s.best); run.served += s.served; }
  if (win && run.day === 2) {
    const key = bestKey(run.theme, run.level), rec = run.total > (+get(key) || 0); if (rec) set(key, run.total);
    show(`<div class="paper end win"><span class="chef">${chefImg(run.team, 1)}</span><p>${THEMES[run.theme].name}, ${LEVELS[run.level].name} 최종 결과</p><h1>최종 생존!</h1><p>${foe.name}의 기록을 모두 넘었어요.</p>
      <dl><div class="big"><dt>내 총매출</dt><dd>${won(run.total)}</dd></div><div><dt>모은 별</dt><dd>9개 중 ${run.stars}개</dd></div><div><dt>내준 음식</dt><dd>${run.served}그릇</dd></div><div><dt>최고 연속 성공</dt><dd>${run.combo}번</dd></div></dl>
      ${rec ? '<p class="rec">최고 매출을 새로 썼어요!</p>' : ''}<button class="go" id="again">${run.stars < 9 ? '별 아홉 개에 도전하기' : '같은 대결 다시 하기'}</button>${send}${again}</div>`, 'page');
    app.classList.add('won'); [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', i * .14, .08));
    $('#again').onclick = () => start(run.team); links(); return;
  }
  const next = s.day.stars[n], can = Object.entries(UPGRADES).filter(([k]) => !run.ups.includes(k)), shop = win || can.some(([, u]) => run.purse >= u.cost);
  show(`<div class="paper"><span class="chef">${chefImg(run.team, win ? 1 : 2)}</span><p>${DAYS[run.day].name} 결과</p><h1>${win ? '생존!' : '탈락!'}</h1>${win ? starRow(n) : ''}
    <div class="goal ${win ? 'hit' : ''}"><strong>${won(s.sales)}</strong><span>${win ? `기록보다 ${won(-short)} 더 벌었어요` : short <= 10000 ? `${won(short)}만 더 벌었으면 넘었어요` : `기록까지 ${won(short)} 모자랐어요`}</span></div>
    <dl><div><dt>${foe.name}의 기록</dt><dd>${won(s.day.rival)}</dd></div>${win && next ? `<div><dt>별 ${n + 1}개 기준</dt><dd>${won(next)}</dd></div>` : ''}<div><dt>최고 연속 성공</dt><dd>${s.best}번</dd></div><div><dt>떠난 시식단, 태운 음식</dt><dd>${s.lost}명, ${s.burnt}개</dd></div></dl>
    ${shop ? `<h2>${win ? '다음 라운드 준비' : '준비하고 다시 도전'}</h2><p>가진 돈 <b>${won(run.purse)}</b></p><div class="ups">${can.map(([k, u]) => `<button data-u="${k}" ${run.purse < u.cost ? 'disabled' : ''}><strong>${u.name}</strong><span>${u.note}</span><em>${won(u.cost)}</em></button>`).join('')}</div>` : ''}
    <button class="go" id="next"></button>${send}${win ? '<div class="duo"><button class="sub" id="retry">별 더 모으기</button><button class="sub" id="other">그만하고 새로 고르기</button></div>' : again}</div>`, 'page');
  let buy = null; const label = () => { $('#next').textContent = (buy ? '사고 ' : '') + (win ? '다음 라운드로' : '다시 도전'); }; label();
  $$('[data-u]').forEach(b => { b.setAttribute('aria-pressed', false); b.onclick = () => { buy = buy === b.dataset.u ? null : b.dataset.u; tone(buy ? 1000 : 500); $$('[data-u]').forEach(x => x.setAttribute('aria-pressed', x.dataset.u === buy)); label(); }; });
  $('#next').onclick = () => { if (buy) { run.ups.push(buy); run.purse -= UPGRADES[buy].cost; } if (win) run.day++; brief(); };
  if (!win) return links();
  // 별을 더 모으려고 다시 하면 방금 기록은 빼고 새로 합니다.
  $('#retry').onclick = () => { run.total -= s.sales; run.purse -= s.sales; run.stars -= n; run.served -= s.served; brief(); };
  $('#other').onclick = () => menu(run.team); sendable(s);
}

/* 도전장: 한 라운드 기록을 링크에 담아 친구에게 보냅니다. 서버 없이 주소 뒤쪽(#vs=)에만 담깁니다. */
const HOME_URL = 'https://we-ar-design.github.io/kitchen-battle/';
const cleanName = t => String(t).replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 8);
const duelBase = () => /^(localhost|127\.0\.0\.1|we-ar-design\.github\.io)$/.test(location.hostname) ? location.origin + location.pathname : HOME_URL;
const duelUrl = d => duelBase() + '#vs=' + [1, d.theme, d.level, d.day, d.seed, d.sales, d.team, d.ups.join('-'), encodeURIComponent(d.name)].join('_');
function readDuel() {
  try {
    const [v, theme, level, day, seed, sales, team, ups, name] = (location.hash.match(/^#vs=(.+)$/) || [])[1].split('_');
    const d = { theme, level, day: +day, seed: +seed, sales: +sales, team, ups: ups.split('-').filter(k => Object.hasOwn(UPGRADES, k)), name: cleanName(decodeURIComponent(name)) || '친구' };
    const ok = v === '1' && Object.hasOwn(THEMES, theme) && Object.hasOwn(LEVELS, level) && Object.hasOwn(TEAMS, team) && [0, 1, 2].includes(d.day) && Number.isInteger(d.seed) && d.seed > 0 && d.seed < 1e6 && Number.isInteger(d.sales) && d.sales > 0 && d.sales < 1e6;
    return ok ? d : null;
  } catch { return null; }
}
const leaveDuel = () => { history.replaceState(null, '', location.pathname + location.search); home(); };
function invite(d) {
  show(`<div class="versus solo">${chefImg(d.team)}</div><div class="paper"><p class="tag">도전장이 왔어요</p><h1>${d.name}의 기록을 넘어 보세요</h1>
    <div class="goal"><span>${THEMES[d.theme].name}, ${LEVELS[d.level].name}, ${DAYS[d.day].name}</span><strong>${won(d.sales)}</strong><span>${DAYS[d.day].sec}초 한 판으로 겨뤄요</span></div>
    <p>시식단의 주문과 순서가 ${d.name}의 대결과 똑같아요.${d.ups.length ? ` ${d.ups.map(k => UPGRADES[k].name).join(', ')} 효과도 똑같이 받아요.` : ''}</p>
    <h2>어느 편으로 받을까요?</h2><div class="accept">${['black', 'white'].map(t => `<button class="${t}" data-t="${t}"><span class="face">${chefImg(t)}</span><strong>${t === 'black' ? '흑' : '백'}으로 받기</strong><span>${TEAMS[t].rules[0]}</span></button>`).join('')}</div>
    <button class="plain" id="skip">도전장 없이 게임하기</button></div>`, 'page');
  $$('.accept button').forEach(b => b.onclick = () => {
    tone(980); run = { team: b.dataset.t, theme: d.theme, level: d.level, day: d.day, ups: d.ups, duel: d, purse: 0, total: 0, stars: 0, combo: 0, served: 0 };
    get('apron-lesson') ? brief() : lesson();
  });
  $('#skip').onclick = leaveDuel;
}
function duelEnd(s) {
  const d = run.duel, gap = s.sales - d.sales, win = gap > 0;
  show(`<div class="paper end ${win ? 'win' : ''}"><span class="chef">${chefImg(run.team, win ? 1 : 2)}</span><p>${THEMES[d.theme].name}, ${LEVELS[d.level].name}, ${DAYS[d.day].name}</p><h1>${win ? '승리!' : gap ? '패배!' : '무승부!'}</h1>
    <p>${win ? `${d.name}의 기록보다 ${won(gap)} 더 벌었어요.` : gap ? `${won(-gap)} 차이로 졌어요.` : '두 사람의 매출이 똑같아요.'}</p>
    <dl><div class="big"><dt>내 매출</dt><dd>${won(s.sales)}</dd></div><div><dt>${d.name}의 기록</dt><dd>${won(d.sales)}</dd></div><div><dt>내준 음식</dt><dd>${s.served}그릇</dd></div><div><dt>최고 연속 성공</dt><dd>${s.best}번</dd></div></dl>
    ${win ? '<button class="go" id="send">내 기록으로 도전장 되돌려 보내기</button>' : '<button class="go" id="again">다시 도전</button>'}<div class="duo">${win ? '<button class="sub" id="again">한 번 더</button>' : s.sales ? '<button class="sub" id="send">도전장 보내기</button>' : ''}<button class="sub" id="free">다른 대결 하기</button></div></div>`, 'page');
  if (win) { app.classList.add('won'); [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', i * .14, .08)); }
  $('#again').onclick = brief; $('#free').onclick = leaveDuel; sendable(s);
}
function sendable(s) {
  const b = $('#send'); if (!b) return;
  // 결과 화면을 떠나기 전에 이 판의 조건을 붙잡아 둡니다.
  const rec = { theme: run.theme, level: run.level, day: run.day, seed: run.seed, sales: s.sales, team: run.team, ups: [...s.ups] };
  b.onclick = () => {
    const touch = navigator.share && matchMedia('(pointer:coarse)').matches, box = document.createElement('dialog');
    box.className = 'letter'; box.setAttribute('aria-labelledby', 'lt');
    box.innerHTML = `<form method="dialog"><h2 id="lt">도전장 보내기</h2><div class="goal"><span>${THEMES[rec.theme].name}, ${LEVELS[rec.level].name}, ${DAYS[rec.day].name}</span><strong>${won(rec.sales)}</strong><span>친구도 같은 주문으로 도전해요</span></div>
      <label for="who">친구에게 보일 이름</label><input id="who" maxlength="8" autocomplete="off" placeholder="8글자까지">
      <button type="button" class="go" id="copy">${touch ? '도전장 보내기' : '도전장 링크 복사'}</button>${touch ? '<button type="button" class="sub" id="copy2">링크 복사</button>' : ''}<p class="done" id="done" role="status"></p><button class="plain">닫기</button></form>`;
    app.append(box); box.showModal(); box.onclose = () => { box.remove(); b.focus(); };
    const who = $('#who', box); who.value = get('apron-name') || '';
    const make = () => { const name = cleanName(who.value) || '친구'; set('apron-name', cleanName(who.value)); return { url: duelUrl({ ...rec, name }), text: `[주방전쟁] ${name}의 도전장! ${THEMES[rec.theme].name} ${LEVELS[rec.level].name}에서 ${won(rec.sales)}을 벌었어요. 넘을 수 있어요?` }; };
    const copy = async () => {
      const m = make();
      try { await navigator.clipboard.writeText(m.text + '\n' + m.url); $('#done', box).textContent = '복사했어요. 친구와의 채팅방에 붙여넣으세요.'; }
      catch { $('#done', box).innerHTML = '아래 링크를 길게 눌러 복사하세요.<input class="link" readonly aria-label="도전장 링크">'; const l = $('.link', box); l.value = m.url; l.onfocus = () => l.select(); }
    };
    $('#copy', box).onclick = async () => { if (!touch) return copy(); try { await navigator.share(make()); $('#done', box).textContent = '도전장을 보냈어요.'; } catch (e) { if (e.name !== 'AbortError') copy(); } };
    if (touch) $('#copy2', box).onclick = copy;
    who.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing) $('#copy', box).click(); } };
  };
}
// 확인용: 주소 끝에 ?practice=1 을 붙이면 열 때마다 연습부터 나옵니다.
if (/[?&]practice=1/.test(location.search)) set('apron-lesson', '');
const enter = () => { const d = readDuel(), r = readRoom(); Live.leave(); r ? joinPage(r) : d ? invite(d) : home(); };
onhashchange = () => { if (readDuel() || readRoom()) enter(); };
enter();
