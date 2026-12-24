// 영업 규칙만 담은 파일. 화면 없이도 돌아가서 난이도 시험에 그대로 씁니다.
// cook: 익는 시간, keep: 다 된 뒤 버티는 시간, act: 조리 중간에 눌러야 하는 동작과 시점(0~1)
const BASES = {
  ramen: { name: '컵라면', price: 2500, cook: 4.2, keep: 5 },
  rice: { name: '컵밥', price: 2800, cook: 5.2, keep: 6 },
  dumpling: { name: '군만두', price: 3800, cook: 6, keep: 4.5, act: '뒤집기!', at: [.5], how: '중간에 한 번 뒤집어야 해요.' },
  odeng: { name: '어묵', price: 2500, cook: 5.2, keep: 9 },
  fry: { name: '튀김', price: 2800, cook: 4, keep: 4.8 },
  tteok: { name: '떡볶이', price: 4000, cook: 6, keep: 5.5, act: '젓기!', at: [.35, .7], how: '눌어붙지 않게 두 번 저어야 해요.' },
  jjajang: { name: '짜장면', price: 2700, cook: 4.8, keep: 4.5 },
  tangsu: { name: '탕수육', price: 2900, cook: 4.6, keep: 5.5 },
  bokkeum: { name: '볶음밥', price: 4000, cook: 5.6, keep: 5, act: '웍질!', at: [.3, .65], how: '웍을 두 번 흔들어야 해요.' },
  bingsu: { name: '빙수', price: 2500, cook: 3.4, keep: 3.6, spoil: '녹아버렸어요' },
  waffle: { name: '와플', price: 2900, cook: 5.4, keep: 6 },
  pancake: { name: '팬케이크', price: 3800, cook: 6, keep: 4.5, act: '뒤집기!', at: [.5], how: '중간에 한 번 뒤집어야 해요.' },
};
const TOPS = {
  cheese: { name: '치즈', price: 700 }, kimchi: { name: '김치', price: 600 }, egg: { name: '반숙란', price: 800 }, seaweed: { name: '김', price: 500 },
  scallion: { name: '대파', price: 500 }, boiled: { name: '달걀', price: 700 }, roll: { name: '김말이', price: 800 },
  peas: { name: '완두콩', price: 500 }, shrimp: { name: '새우', price: 800 }, fried: { name: '계란', price: 700 }, cuke: { name: '오이', price: 600 },
  berry: { name: '딸기', price: 700 }, banana: { name: '바나나', price: 600 }, scoop: { name: '아이스', price: 800 }, stick: { name: '초코', price: 500 },
};
// 요리 주제. 세 번째 음식과 네 번째 토핑은 2라운드부터 나옵니다.
const THEMES = {
  store: { name: '편의점 야식', note: '컵라면, 컵밥, 군만두', bases: ['ramen', 'rice', 'dumpling'], tops: ['cheese', 'kimchi', 'egg', 'seaweed'], show: ['ramen', ['cheese', 'egg']] },
  market: { name: '시장 분식', note: '어묵, 튀김, 떡볶이', bases: ['odeng', 'fry', 'tteok'], tops: ['scallion', 'cheese', 'boiled', 'roll'], show: ['tteok', ['boiled', 'scallion']] },
  china: { name: '중화요리', note: '짜장면, 탕수육, 볶음밥', bases: ['jjajang', 'tangsu', 'bokkeum'], tops: ['peas', 'fried', 'shrimp', 'cuke'], show: ['jjajang', ['peas', 'cuke']] },
  sweet: { name: '달콤 디저트', note: '빙수, 와플, 팬케이크', bases: ['bingsu', 'waffle', 'pancake'], tops: ['berry', 'scoop', 'banana', 'stick'], show: ['pancake', ['berry', 'stick']] },
};
// rival: 넘어야 하는 상대의 기록(목표 금액), gap: 손님 간격(초), wait: 기다려 주는 시간(초), max: 토핑 수
const DAYS = [
  { name: '1라운드', sec: 70, max: 1, gap: 3.9, wait: 30, rival: 42000, vip: [] },
  { name: '2라운드', sec: 80, max: 2, gap: 3.7, wait: 28, rival: 45000, vip: [[36, 'salt']] },
  { name: '결승', sec: 90, max: 3, gap: 3.4, wait: 26, rival: 52000, vip: [[24, 'salt'], [56, 'rice']] },
];
const LEVELS = {
  mild: { name: '순한맛', note: '처음이라면', gap: 1.1, wait: 1.2, rival: [.8, .8, .75], star: [1.6, 2.2] },
  mid: { name: '중간맛', note: '적당히 바쁘게', gap: 1, wait: 1, rival: [1.05, 1.1, 1.25], star: [1.3, 1.7] },
  hot: { name: '매운맛', note: '손이 빠르다면', gap: .8, wait: .8, rival: [1.7, 1.8, 2.3], star: [1.1, 1.25] },
};
const dayOf = (i, theme = 'store', level = 'mid') => {
  const d = DAYS[i], L = LEVELS[level], T = THEMES[theme], [a, b, c] = T.bases;
  const goal = Math.round(d.rival * L.rival[i] / 1000) * 1000;
  return { ...d, stars: [1, ...L.star].map(x => Math.round(goal * x / 1000) * 1000), gap: d.gap * L.gap, wait: d.wait * L.wait, rival: goal, machines: i ? [a, b, c, c] : [a, b, a, b], bases: i ? T.bases : [a, b], tops: i ? T.tops : T.tops.slice(0, 3) };
};
// 심사위원의 주문은 이 시간(초)이 지나면 가려집니다.
const PEEK = 6;
// 연습: 시간 제한이 없고, 손님이 떠나지 않고, 음식도 타지 않습니다.
const practiceOf = (theme = 'store', [a, b] = THEMES[theme].bases) => ({ name: '연습', practice: true, sec: 1e9, machines: [a, b, a, b], bases: [a], tops: THEMES[theme].tops.slice(0, 3), max: 1, gap: 1, wait: 30, rival: 0, stars: [], vip: [] });
const TEAMS = {
  black: { id: 'black', name: '흑 앞치마', speed: 1.25, keep: .95, price: 1, wait: 1, rules: ['조리가 25% 빨라요', '대신 더 빨리 타요'] },
  white: { id: 'white', name: '백 앞치마', speed: 1, keep: 1.3, price: 1.12, wait: .95, rules: ['음식값을 12% 더 받아요', '대신 시식단이 급해요'] },
};
const UPGRADES = {
  speed: { name: '화력 올리기', note: '모든 기계가 15% 빨라져요', cost: 14000 },
  keep: { name: '타이머 달기', note: '음식이 타기까지 2초 더 버텨요', cost: 10000 },
  wait: { name: '대기 의자', note: '시식단이 20% 더 기다려 줘요', cost: 12000 },
  tip: { name: '단골 만들기', note: '한 그릇마다 300원 더 받아요', cost: 13000 },
};
const JUDGES = { salt: '소금 박사', rice: '밥심 여사' };
const GUESTS = ['office', 'student', 'rider', 'grandpa', 'runner', 'pajama'];

// 실시간 대결에서 연속 성공으로 보내는 방해. 8연속까지 쓰면 다시 3연속부터 돌아갑니다.
const ATTACKS = {
  lid: { combo: 3, sec: 3, name: '주문 가리기', note: '상대의 주문을 3초 동안 덮어요', got: '주문이 가려졌어요!' },
  fire: { combo: 5, sec: 4, name: '불 끄기', note: '상대의 기계 하나를 4초 동안 멈춰요', got: '기계 불이 꺼졌어요!' },
  rude: { combo: 8, sec: 0, name: '진상 손님', note: '상대에게 아주 급한 손님을 보내요', got: '진상 손님이 와요!' },
};
const attackAt = n => Object.keys(ATTACKS).find(k => ATTACKS[k].combo === (n - 1) % 8 + 1);

// 같은 번호를 넣으면 어느 기기에서든 같은 값이 나옵니다. 도전장을 받은 친구에게 같은 손님을 보내는 데 씁니다.
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

class Shift {
  constructor(team, dayIndex, ups = [], { theme, level, seed, duel, live } = {}, rnd = Math.random) {
    Object.assign(this, { team: TEAMS[team], day: dayIndex === 'practice' ? practiceOf(theme) : dayOf(dayIndex, theme, level), opening: dayIndex === 0, ups, rnd, t: 0, sales: 0, rival: 0, combo: 0, best: 0, served: 0, lost: 0, burnt: 0, next: .3, sel: 0, over: false, id: 0, events: [] });
    Object.assign(this, { seed, normal: 0, judge: 0 });
    // 도전장: 친구의 기록보다 100원이라도 더 벌면 이깁니다.
    if (duel && dayIndex !== 'practice') this.day = { ...this.day, rival: duel.sales, stars: [duel.sales + 100] };
    if (live && dayIndex !== 'practice') { this.live = true; this.day = { ...this.day, rival: 0, stars: [] }; }
    Object.assign(this, { fog: 0, shield: 0, hits: [], rude: 0, rudes: 0, sent: 0 });
    this.speed = this.team.speed * (ups.includes('speed') ? 1.15 : 1);
    this.machines = this.day.machines.map(b => ({ base: b, state: 'idle', t: 0, acts: 0 }));
    this.plates = [null, null, null]; this.guests = [null, null, null]; this.vip = this.day.vip.map(v => [...v]);
  }
  emit(type, d = {}) { this.events.push({ type, ...d }); }
  cookTime(m) { return BASES[m.base].cook / this.speed; }
  keepTime(m) { return BASES[m.base].keep * this.team.keep + (this.ups.includes('keep') ? 2 : 0); }
  spawn() {
    if (this.day.practice) {
      if (this.id > 1 || this.guests.some(Boolean)) return false;
      this.guests[1] = { id: this.id++, kind: this.id === 1 ? 'office' : 'student', base: this.day.bases[0], tops: this.id === 1 ? [] : [this.day.tops[1]], wait: 30, left: 30 };
      this.emit('enter', { i: 1 }); return true;
    }
    const i = [1, 0, 2].find(k => !this.guests[k]); if (i === undefined) return false;
    const v = this.vip.length && this.t >= this.vip[0][0] ? this.vip.shift()[1] : null;
    // 손님마다 따로 번호를 줘서, 앞 손님을 늦게 받아도 다음 주문이 달라지지 않습니다.
    if (this.seed) this.rnd = seeded(this.seed * 64 + (v ? 40 + this.judge++ : 0) + (v ? 0 : this.normal++) * 97);
    const pickOne = a => a[Math.floor(this.rnd() * a.length)];
    const first = this.opening && this.id < 2;
    const n = first ? this.id : v ? this.day.max : Math.floor(this.rnd() * (this.day.max + 1));
    const pool = [...this.day.tops], tops = []; while (tops.length < n) tops.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]);
    const base = first ? this.day.bases[0] : pickOne(this.day.bases);
    const wait = this.day.wait * this.team.wait * (this.ups.includes('wait') ? 1.2 : 1) * (v === 'salt' ? .8 : 1);
    this.guests[i] = { id: this.id++, kind: v || pickOne(GUESTS.filter(k => !this.guests.some(g => g && g.kind === k))), vip: v, show: v ? PEEK : Infinity, base, tops, wait, left: wait };
    this.emit('enter', { i }); return true;
  }
  // 방해를 받으면 효과가 끝난 뒤 3초까지는 다음 방해를 미룹니다.
  hit(k) { if (this.hits.length < 3) this.hits.push(k); }
  strike(k) {
    this.shield = ATTACKS[k].sec + 3;
    if (k === 'lid') this.fog = ATTACKS.lid.sec;
    if (k === 'rude') this.rude++;
    if (k === 'fire') { const m = this.machines.find(m => m.state === 'cook') || this.machines.find(m => m.state === 'idle') || this.machines[0]; m.off = ATTACKS.fire.sec; }
    this.emit('hit', { k });
  }
  // 진상 손님은 원래 손님 순서를 건드리지 않고 빈자리에 끼어듭니다.
  barge() {
    const i = [1, 0, 2].find(k => !this.guests[k]); if (i === undefined) return;
    const r = seeded((this.seed || 1) * 64 + 50 + this.rudes++), one = a => a[Math.floor(r() * a.length)], wait = this.day.wait * .5;
    this.guests[i] = { id: this.id++, kind: one(GUESTS.filter(k => !this.guests.some(g => g && g.kind === k))), rude: true, vip: null, show: Infinity, base: one(this.day.bases), tops: [one(this.day.tops)], wait, left: wait };
    this.rude--; this.emit('enter', { i });
  }
  tick(dt) {
    if (this.over) return;
    dt = Math.max(0, dt); this.t += dt; this.fog = Math.max(0, this.fog - dt); this.shield -= dt;
    if (this.hits.length && this.shield <= 0 && this.t < this.day.sec) this.strike(this.hits.shift());
    if (this.rude && this.t < this.day.sec) this.barge();
    const p = Math.min(1, this.t / this.day.sec);
    this.pace = this.day.rival * p;
    if (this.t < this.day.sec) { this.next -= dt; if (this.next <= 0) this.next = this.spawn() ? this.day.gap * (.8 + this.rnd() * .4) : .6; }
    this.machines.forEach((m, i) => {
      if (m.off > 0) { m.off = Math.max(0, m.off - dt); return; }
      if (m.state === 'idle' || m.state === 'burnt') return;
      const c = this.cookTime(m);
      // 뒤집거나 저어야 하는 음식은 누를 때까지 멈춰 있다가, 5초를 넘기면 탑니다.
      if (this.needFlip(m)) { m.hold = (m.hold || 0) + dt; if (m.hold > 5) { m.state = 'burnt'; this.burnt++; this.emit('burnt', { i }); } return; }
      m.t += dt;
      if (m.state === 'cook' && m.t >= c) { m.state = 'done'; this.emit('done', { i }); }
      if (m.state === 'done' && !this.day.practice && m.t >= c + this.keepTime(m)) { m.state = 'burnt'; this.burnt++; this.emit('burnt', { i }); }
    });
    this.guests.forEach((g, i) => {
      if (!g || this.day.practice) return; g.left -= dt; g.show -= dt;
      if (g.left <= 0) { this.guests[i] = null; this.combo = 0; this.lost++; this.emit('leave', { i }); }
    });
    if (this.day.practice && this.served >= 2) { this.over = true; this.emit('over'); }
    if (this.t >= this.day.sec && this.guests.every(g => !g)) { this.over = true; this.emit('over'); }
    if (this.t >= this.day.sec + 12) { this.over = true; this.emit('over'); }
  }
  needFlip(m) { const at = BASES[m.base].at; return m.state === 'cook' && !!at && m.acts < at.length && m.t >= this.cookTime(m) * at[m.acts]; }
  machine(i) {
    const m = this.machines[i];
    if (m.off > 0) return this.emit('no', { text: '불이 꺼졌어요. 잠깐 기다리세요' });
    if (m.state === 'idle') { Object.assign(m, { state: 'cook', t: 0, acts: 0, hold: 0 }); return this.emit('start', { i }); }
    if (m.state === 'burnt') { m.state = 'idle'; return this.emit('clean', { i }); }
    if (this.needFlip(m)) { m.acts++; m.hold = 0; return this.emit('flip', { i }); }
    if (m.state !== 'done') return this.emit('no', { text: '아직 만드는 중이에요' });
    const p = this.plates.indexOf(null);
    if (p < 0) return this.emit('no', { text: '빈 접시가 없어요' });
    const fresh = m.t - this.cookTime(m) < 1.6;
    this.plates[p] = { base: m.base, tops: [], fresh }; this.sel = p; m.state = 'idle';
    this.emit('plate', { i: p, fresh });
  }
  top(k) {
    const p = this.plates[this.sel];
    if (!p) return this.emit('no', { text: '먼저 음식을 접시에 담으세요' });
    if (p.tops.includes(k)) p.tops = p.tops.filter(x => x !== k); else p.tops.push(k);
    this.emit('top', { i: this.sel, k });
  }
  plate(i) { if (this.plates[i]) { this.sel = i; this.emit('select', { i }); } }
  trash() { if (this.plates[this.sel]) { this.plates[this.sel] = null; this.reselect(); this.emit('trash'); } }
  reselect() { const n = this.plates.findIndex(Boolean); this.sel = n < 0 ? 0 : n; }
  same(p, g) { return p && g && p.base === g.base && p.tops.length === g.tops.length && p.tops.every(x => g.tops.includes(x)); }
  // 목표 금액을 넘으면 별 하나, 더 벌수록 두 개, 세 개
  get stars() { return this.day.stars.filter(x => this.sales >= x).length; }
  serve(i) {
    const g = this.guests[i]; if (!g) return;
    // 고른 접시가 안 맞아도 다른 접시가 맞으면 그걸 냅니다.
    const pi = this.same(this.plates[this.sel], g) ? this.sel : this.plates.findIndex(p => this.same(p, g));
    if (pi < 0) {
      if (!this.plates[this.sel]) return this.emit('no', { text: '아직 낼 음식이 없어요' });
      g.left -= g.wait * .15; this.combo = 0; if (g.vip) g.show = 2.5; return this.emit('wrong', { i });
    }
    const p = this.plates[pi]; this.combo++; this.best = Math.max(this.best, this.combo);
    const food = BASES[p.base].price + p.tops.reduce((a, k) => a + TOPS[k].price, 0);
    const tip = Math.min(this.combo - 1, 6) * 200 + (p.fresh ? 300 : 0) + (g.left / g.wait > .5 ? 300 : 0) + (this.ups.includes('tip') ? 300 : 0);
    const pay = Math.round((food * this.team.price * (g.vip ? 2 : 1) + tip) / 100) * 100;
    const had = this.stars; this.sales += pay; if (this.stars > had) this.emit('star', { n: this.stars }); this.served++; this.plates[pi] = null; this.guests[i] = null; this.reselect();
    if (this.guests.every(x => !x)) this.next = Math.min(this.next, .5);
    this.emit('sold', { i, pay, fresh: p.fresh, combo: this.combo, vip: g.vip });
  }
}
if (typeof module !== 'undefined') module.exports = { Shift, DAYS, dayOf, THEMES, LEVELS, BASES, TOPS, TEAMS, UPGRADES };
