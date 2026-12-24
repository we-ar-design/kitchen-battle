/* 실시간 대결(2~4명): 서버 없이 같은 네트워크의 기기를 바로 연결합니다.
   방장이 만든 초대 링크(#room=) 하나로 세 명까지 들어오고, 친구마다 답장 코드(KB2.)를 한 번씩 보내면 연결됩니다.
   친구 기기는 방장하고만 연결되고, 매출과 방해는 방장이 나머지 사람에게 전해 줍니다. */
const ROOM_DAY = 1; // 2라운드 규칙(80초, 음식 3종, 토핑 2개)으로 한 판
const SEATS = 3; // 방장을 뺀 자리 수
const liveOk = () => 'RTCPeerConnection' in window && /^(localhost|127\.0\.0\.1|we-ar-design\.github\.io)$/.test(location.hostname);

const b64 = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));

// 연결에 꼭 필요한 값만 추려 링크를 짧게 만듭니다.
const packSdp = sdp => [
  sdp.match(/a=ice-ufrag:(\S+)/)[1], sdp.match(/a=ice-pwd:(\S+)/)[1], sdp.match(/a=fingerprint:sha-256 (\S+)/i)[1].replace(/:/g, ''),
  [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].slice(0, 4).map(m => m[1] + '|' + m[2]),
];
const str = (x, re) => typeof x === 'string' && re.test(x);
const goodKey = (u, p) => str(u, /^[\w+/]{4,64}$/) && str(p, /^[\w+/]{22,128}$/), goodPrint = f => str(f, /^[0-9A-F]{64}$/i);
const goodPath = c => Array.isArray(c) && c.length > 0 && c.length <= 4 && c.every(x => str(x, /^[\w.:-]{3,64}\|\d{1,5}$/));
const makeSdp = ([u, p, f, c], setup, withPath) => ['v=0', 'o=- 1 1 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  ...(withPath ? c.map((x, i) => { const [a, port] = x.split('|'); return `a=candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${a} ${port} typ host`; }) : []),
  `a=ice-ufrag:${u}`, `a=ice-pwd:${p}`, `a=fingerprint:sha-256 ${f.toUpperCase().match(/../g).join(':')}`, `a=setup:${setup}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:65536', ''].join('\r\n');


const Live = {
  seats: [], isHost: false, dc: null, turn: 0, nextId: 1,
  // 한 기기의 연결은 모두 같은 인증서를 써서 링크에 지문을 한 번만 담습니다.
  async peer() {
    this.cert = this.cert || RTCPeerConnection.generateCertificate({ name: 'ECDSA', namedCurve: 'P-256' });
    return new RTCPeerConnection({ iceServers: [], certificates: [await this.cert] });
  },
  // 이 기기의 주소를 다 모을 때까지 기다립니다.
  gathered(pc) { return new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); },

  /* 방장 */
  async host() {
    const turn = this.turn; this.isHost = true; this.seats = [];
    await Promise.all(Array.from({ length: SEATS }, (_, i) => this.seat(i, turn)));
  },
  async seat(i, turn) {
    const pc = await this.peer(); if (turn !== this.turn) return pc.close();
    const s = { i, pc, key: null, state: 'free', who: null }; this.seats[i] = s;
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) this.drop(s); };
    this.wire(s.dc = pc.createDataChannel('game'), m => this.fromGuest(s, m), null, () => this.drop(s));
    await pc.setLocalDescription(await pc.createOffer()); await this.gathered(pc);
    const k = packSdp(pc.localDescription.sdp); if (!goodKey(k[0], k[1]) || !goodPrint(k[2]) || !k[3].length) throw Error('주소 없음');
    s.key = k;
  },
  invite() { const k = this.seats.map(s => s?.key); return k.length === SEATS && k.every(Boolean) ? [k[0][2], k.map(x => [x[0], x[1]])] : null; },
  async accept(text) {
    const m = String(text).match(/KB2\.([\w-]{20,})/); if (!m) throw Error('답장 코드가 아니에요. KB2로 시작하는 글을 붙여넣어 주세요.');
    const cut = Error('답장 코드가 잘렸어요. 처음부터 끝까지 복사해 주세요.');
    let a; try { a = unb64(m[1]); } catch { throw cut; }
    if (!Array.isArray(a) || !goodPrint(a[0]) || !Array.isArray(a[1]) || !a[1].length || a[1].length > SEATS || !a[1].every(x => Array.isArray(x) && goodKey(x[1], x[2]) && goodPath(x[3]))) throw cut;
    if (this.seats.some(s => s.print === a[0])) throw Error('이미 들어온 친구의 답장이에요.');
    if (this.seats.every(s => s.state !== 'free')) throw Error('자리가 다 찼어요. 최대 4명까지 할 수 있어요.');
    const s = this.seats.find(s => s.state === 'free' && s.key && a[1].some(x => x[0] === s.key[0]));
    if (!s) throw Error('예전 초대 링크로 만든 답장이에요. 초대 링크를 새로 보내 주세요.');
    const [, u, p, c] = a[1].find(x => x[0] === s.key[0]); s.state = 'wait'; s.print = a[0]; refresh();
    try { await s.pc.setRemoteDescription({ type: 'answer', sdp: makeSdp([u, p, a[0], c], 'active', true) }); }
    catch (e) { this.drop(s); throw e; }
    setTimeout(() => { if (s.state === 'wait') this.drop(s); }, 20000);
  },
  fromGuest(s, m) {
    const L = run.live; if (!L) return;
    if (m.t === 'hi' && !s.who) {
      const n = t => L.players.filter(p => p.team === t).length, other = run.team === 'black' ? 'white' : 'black';
      let name = cleanName(m.name) || '친구', k = 2; const base = name; while (L.players.some(p => p.name === name)) name = base.slice(0, 7) + k++;
      s.who = this.nextId++; s.state = 'on';
      L.players.push({ id: s.who, name, team: n(other) <= n(run.team) ? other : run.team, ready: false });
      tone(988, .15, 'triangle'); this.roster(); refresh(`${josa(name, '이', '가')} 들어왔어요!`); return;
    }
    const id = s.who, p = L.players.find(p => p.id === id); if (!p) return;
    if (m.t === 'ready') { p.ready = true; this.roster(); refresh(); }
    if (m.t === 'bye') return this.drop(s);
    if (!L.field.some(f => f.id === id)) return;
    if (['sales', 'over'].includes(m.t) && money(m.v)) { this.all({ t: m.t, id, v: m.v }, s); this.mark(m.t, id, m.v); }
    if (m.t === 'hit' && Object.hasOwn(ATTACKS, m.k) && m.to !== id && L.field.some(f => f.id === m.to)) this.strike(m.k, m.to);
  },
  // 이름이 바뀌거나 누가 들어오고 나갈 때마다 전체 명단을 보냅니다.
  roster() { const list = run.live.players.map(p => [p.id, p.name, p.team, p.ready ? 1 : 0]); for (const s of this.seats) if (s?.who) this.say(s.dc, { t: 'room', me: s.who, list }); },
  all(m, but) { for (const s of this.seats) if (s?.who && s !== but) this.say(s.dc, m); },
  strike(k, to) { if (to === 0) { if (shift?.live) shift.hit(k); } else { const s = this.seats.find(s => s.who === to); if (s) this.say(s.dc, { t: 'hit', k }); } },
  canStart() { const L = run.live; return L.players.length > 1 && L.players.every(p => !p.id || p.ready) && !this.seats.some(s => s.state === 'wait'); },
  start() {
    if (run.live.going || !this.canStart()) return;
    const seed = 1 + Math.floor(Math.random() * 999998); this.roster(); this.all({ t: 'go', seed, ids: run.live.players.map(p => p.id) }); this.count(seed, run.live.players.map(p => p.id));
  },
  // 나간 친구의 자리는 새 연결로 바꿔 다시 쓸 수 있게 합니다.
  drop(s) {
    if (this.seats[s.i] !== s || s.gone) return; s.gone = true; const { who, state } = s, turn = this.turn, L = run.live;
    setTimeout(() => s.pc.close(), 200);
    this.seats[s.i] = { i: s.i, state: 'new' }; this.seat(s.i, turn).then(() => turn === this.turn && refresh()).catch(() => {});
    if (!L) return;
    if (who) { const p = L.players.find(p => p.id === who); L.players = L.players.filter(p => p.id !== who); this.all({ t: 'left', id: who }); this.roster(); this.mark('left', who); refresh(`${josa(p.name, '이', '가')} 나갔어요.`); }
    else if (state === 'wait') refresh('연결되지 않았어요. 같은 와이파이인지 확인하고, 초대 링크를 새로 보내 주세요.');
  },

  /* 초대받은 친구 */
  // 어느 자리가 비었는지 알 수 없어서, 모든 자리에 답장을 만들어 두고 방장이 하나를 고릅니다.
  async join(room) {
    const turn = this.turn; this.isHost = false; this.set = room; this.pcs = [];
    const mine = await Promise.all(room.keys.map(async ([u, p]) => {
      const pc = await this.peer(); if (turn !== this.turn) { pc.close(); throw Error('나감'); } this.pcs.push(pc);
      const lost = () => { if (this.pc === pc) this.lost(); };
      pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) lost(); };
      pc.ondatachannel = e => this.wire(e.channel, m => { if (this.pc === pc) this.fromHost(m); }, () => {
        if (this.pc) return; this.pc = pc; this.dc = e.channel; this.pcs.forEach(x => x !== pc && x.close()); this.tell({ t: 'hi', name: this.name });
      }, lost);
      // 답장이 전달되는 동안 시간 초과가 나지 않게, 찾아가는 쪽은 방장만 맡습니다.
      await pc.setRemoteDescription({ type: 'offer', sdp: makeSdp([u, p, room.print, []], 'actpass', false) });
      await pc.setLocalDescription(await pc.createAnswer()); await this.gathered(pc);
      const k = packSdp(pc.localDescription.sdp); if (!goodKey(k[0], k[1]) || !k[3].length) throw Error('주소 없음');
      return { print: k[2], row: [u, k[0], k[1], k[3]] };
    }));
    return 'KB2.' + b64([mine[0].print, mine.map(x => x.row)]);
  },
  fromHost(m) {
    const L = run.live;
    if (m.t === 'room') {
      if (!Array.isArray(m.list) || m.list.length > SEATS + 1) return;
      const list = m.list.filter(x => Array.isArray(x) && Number.isInteger(x[0]) && Object.hasOwn(TEAMS, x[2])).map(([id, name, team, ready]) => ({ id, name: cleanName(name) || '친구', team, ready: !!ready })), me = list.find(p => p.id === m.me);
      if (!me) return;
      if (!L) { run = { team: me.team, theme: this.set.theme, level: this.set.level, day: ROOM_DAY, ups: [], purse: 0, total: 0, stars: 0, combo: 0, served: 0, live: newRoom(list, m.me) }; tone(988, .15, 'triangle'); return lobby(); }
      L.players = list; return refresh();
    }
    if (!L) return;
    if (m.t === 'go' && Number.isInteger(m.seed) && m.seed > 0 && m.seed < 1e6 && Array.isArray(m.ids) && m.ids.includes(L.me)) this.count(m.seed, m.ids);
    if (['sales', 'over'].includes(m.t) && money(m.v)) this.mark(m.t, m.id, m.v);
    if (m.t === 'left') this.mark('left', m.id);
    if (m.t === 'hit' && Object.hasOwn(ATTACKS, m.k) && shift?.live) shift.hit(m.k);
    if (m.t === 'bye') this.lost();
  },
  lost() {
    if (this.cut || !this.pc) return; this.cut = true; const L = run.live; if (!L) return;
    const busy = L.mine || shift?.live; if (!L.shown && L.foes.some(p => !p.over && !p.left)) L.broken = true; for (const p of L.field) if (p.id !== L.me && !p.over) p.left = true;
    if (!busy) return lostPage();
    if (L.mine) L.shown ? lostNote() : finish();
  },

  /* 함께 쓰는 부분 */
  wire(dc, got, open, end) {
    dc.onopen = () => open && open(); dc.onclose = () => end();
    dc.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') got(m); };
  },
  say(dc, m) { if (dc?.readyState === 'open') dc.send(JSON.stringify(m)); },
  tell(m) { this.say(this.dc, m); },
  // 내 소식 보내기
  sales(v) { run.live.self.sales = v; this.isHost ? this.all({ t: 'sales', id: 0, v }) : this.tell({ t: 'sales', v }); },
  over(v) { Object.assign(run.live.self, { sales: v, over: true }); this.isHost ? this.all({ t: 'over', id: 0, v }) : this.tell({ t: 'over', v }); },
  // 방해는 남은 사람 가운데 매출이 가장 높은 사람에게 갑니다.
  attack(k) {
    const up = run.live.foes.filter(p => !p.left && !p.over), max = Math.max(...up.map(p => p.sales)), best = up.filter(p => p.sales === max); if (!best.length) return null;
    const p = best[Math.floor(Math.random() * best.length)]; this.isHost ? this.strike(k, p.id) : this.tell({ t: 'hit', k, to: p.id }); return p;
  },
  mark(t, id, v) {
    const L = run.live, p = L.field.find(p => p.id === id); if (!p || id === L.me) return;
    if (t === 'left') { if (!p.over) p.left = true; } else { p.sales = v; if (t === 'over') p.over = true; }
    if (L.mine && !L.shown) finish();
  },
  ready() { run.live.players.find(p => p.id === run.live.me).ready = true; this.tell({ t: 'ready' }); refresh(); },
  count(seed, ids) {
    const L = run.live; if (L.going) return;
    Object.assign(L, { going: true, seed, mine: null, shown: false, broken: false, field: L.players.filter(p => ids.includes(p.id)).map(p => ({ id: p.id, name: p.name, team: p.team, sales: 0, over: false, left: false })) }); audio();
    let n = 3; const step = () => {
      if (run.live !== L || this.cut) return;
      if (L.left) { L.going = false; return lobby(); }
      if (!n) { L.going = false; L.players.forEach(p => { p.ready = false; }); return open(); }
      if (!$('#ready')) lobby(); $('#ready').disabled = true; $('#ready').textContent = n; tone(660, .1); n--; setTimeout(step, 800);
    }; step();
  },
  bye() { this.isHost ? this.all({ t: 'bye' }) : this.tell({ t: 'bye' }); },
  leave() {
    this.bye(); this.turn++; const old = [...this.seats.map(s => s?.pc), ...(this.pcs || [])].filter(Boolean);
    this.seats = []; this.pcs = []; this.pc = this.dc = null; this.isHost = this.cut = false; this.nextId = 1; if (run.live) run.live = null;
    // 마지막 인사가 전달될 시간을 잠깐 줍니다.
    if (old.length) setTimeout(() => old.forEach(pc => pc.close()), 200);
  },
};
addEventListener('pagehide', () => Live.bye());
const money = v => Number.isInteger(v) && v >= 0 && v < 1e6;

// players는 지금 방에 있는 사람, field는 이번 판에서 겨루는 사람입니다. name, sales, left는 가장 앞선 상대의 값입니다.
const newRoom = (players, me) => ({
  players, me, field: [],
  get self() { return this.field.find(p => p.id === this.me) || {}; },
  get foes() { return this.field.filter(p => p.id !== this.me); },
  get top() { const a = this.foes.filter(p => !p.left), b = a.length ? a : this.foes; return b.length ? b.reduce((x, y) => y.sales > x.sales ? y : x) : { name: '친구', sales: 0, team: run.team === 'black' ? 'white' : 'black' }; },
  get name() { return this.top.name; }, get sales() { return this.top.sales; },
  get left() { return this.foes.length > 0 && this.foes.every(p => p.left); },
  get many() { return this.field.length > 2; },
  get ranks() { const a = [...this.field].sort((x, y) => x.left - y.left || y.sales - x.sales); a.forEach(p => { p.rank = 1 + a.filter(q => !q.left && q.sales > p.sales).length; }); return a; },
});

const nameField = () => `<label for="who">상대에게 보일 이름</label><input id="who" maxlength="8" autocomplete="off" placeholder="8글자까지" value="${cleanName(get('apron-name') || '')}">`;
const takeName = () => { const n = cleanName($('#who').value); set('apron-name', n); return Live.name = n || '친구'; };
async function hand(text, title, note) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, text }); $('#net').textContent = note; return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); $('#net').textContent = '복사했어요. ' + note; }
  catch { $('#net').innerHTML = '아래 글을 모두 선택해 복사하세요.<textarea class="raw" readonly aria-label="보낼 글"></textarea>'; const a = $('.raw'); a.value = text; a.onfocus = () => a.select(); }
}
const badge = r => `<div class="goal"><span>${THEMES[r.theme].name}, ${LEVELS[r.level].name}</span><strong>실시간 대결</strong><span>2~4명, ${DAYS[ROOM_DAY].sec}초 한 판, 같은 와이파이에서만 돼요</span></div>`;
const people = () => {
  const L = run.live, row = p => `<li><span class="face ${p.team}">${chefImg(p.team)}</span><strong>${p.name}${p.id === L.me ? ' (나)' : ''}</strong><em class="${p.ready || !p.id ? 'on' : ''}">${!p.id ? '방장' : p.ready ? '준비 완료' : '준비 전'}</em></li>`;
  return L.players.map(row).join('') + '<li class="empty">빈자리</li>'.repeat(Math.max(0, SEATS + 1 - L.players.length));
};
const attackList = () => `<h2>연속 성공으로 방해하세요</h2><ul class="attacks">${Object.values(ATTACKS).map(a => `<li><b>${a.combo}연속</b><span><strong>${a.name}</strong>${a.note}</span></li>`).join('')}</ul><p>셋 이상이면 매출이 가장 높은 상대에게 방해가 가요.</p>`;
const foot = '<div class="duo"><button class="sub" id="learn">하는 법 배우기</button><button class="sub" id="out">나가기</button></div>';

/* 방 만들기: 방장은 이 화면이 대기실을 겸합니다. */
function room(team) {
  Live.leave();
  run = { team, theme: pick.theme, level: pick.level, day: ROOM_DAY, ups: [], purse: 0, total: 0, stars: 0, combo: 0, served: 0, live: newRoom([{ id: 0, name: cleanName(get('apron-name') || '') || '방장', team, ready: false }], 0) };
  const made = Live.host(); made.catch(() => {}); Live.made = made; lobby();
}
const lobby = () => Live.isHost ? hostLobby() : guestLobby();
function hostLobby() {
  const L = run.live, saveName = () => { const n = cleanName($('#who').value); set('apron-name', n); L.players[0].name = n && !L.players.some(p => p.id && p.name === n) ? n : L.players[0].name; Live.roster(); refresh(); };
  show(`<div class="paper room"><p class="tag">${TEAMS[run.team].name}로 참가해요</p><h1>대결 방</h1>${badge(run)}${nameField()}
    <button class="sub" id="link">1. 초대 링크 보내기</button>
    <label for="reply">2. 친구가 보낸 답장 붙여넣기</label><textarea id="reply" rows="2" placeholder="KB2로 시작하는 글" autocomplete="off" spellcheck="false"></textarea>
    <ul class="people" id="people"></ul><p id="net" role="status">링크 하나로 세 명까지 초대할 수 있어요.</p>
    <button class="go" id="ready"></button>${attackList()}${foot}</div>`, 'page');
  $('#who').onchange = saveName; $('#out').onclick = leaveDuel; $('#learn').onclick = lesson; $('#ready').onclick = () => { saveName(); Live.start(); };
  $('#link').onclick = async () => {
    saveName(); await Live.made.catch(() => {}); if (!$('#link')) return; const k = Live.invite();
    if (!k) { $('#net').textContent = Live.seats.some(s => s?.key) ? '자리를 준비하는 중이에요. 잠시 뒤 다시 눌러 주세요.' : '이 브라우저에서는 방을 만들 수 없어요. 크롬이나 사파리로 열어 주세요.'; return; }
    const name = L.players[0].name;
    hand(`[주방전쟁] ${name}의 실시간 대결 초대! 같은 와이파이에서 열어 주세요. (선착순 3명)\n${duelBase()}#room=${b64([2, name, run.team, run.theme, run.level, ...k])}`, '주방전쟁 실시간 대결', '친구들이 답장 코드를 보내 줄 거예요.');
  };
  $('#reply').oninput = async e => {
    const box = e.target; if (box.value.trim().length < 20) return;
    try { await Live.accept(box.value); box.value = ''; $('#net').textContent = '연결하는 중이에요.'; } catch (x) { $('#net').textContent = /[가-힣]/.test(x.message) ? x.message : '연결하지 못했어요. 초대 링크를 새로 보내 주세요.'; }
  };
  refresh();
}
function guestLobby() {
  show(`<div class="paper room"><p class="tag">${TEAMS[run.team].name}로 참가해요</p><h1>연결됐어요</h1>${badge(run)}<ul class="people" id="people"></ul>
    <button class="go" id="ready"></button><p id="net" role="status"></p>${attackList()}${foot}</div>`, 'page');
  $('#ready').onclick = () => { tone(980); Live.ready(); }; $('#learn').onclick = lesson; $('#out').onclick = leaveDuel; refresh();
}
// 대기실을 보고 있을 때만 명단과 버튼을 고칩니다.
function refresh(note) {
  const L = run.live, b = $('#ready'); if (!L || !b || !$('#people')) { if (note && L?.shown && $('#net')) $('#net').textContent = note; return; }
  $('#people').innerHTML = people(); if (note) $('#net').textContent = note; if (L.going) return;
  if (Live.isHost) {
    const n = L.players.length, wait = L.players.filter(p => p.id && !p.ready).length;
    b.disabled = !Live.canStart(); b.textContent = n < 2 ? '친구를 기다려요' : wait ? `${wait}명이 준비 중이에요` : `${n}명이서 시작`;
  } else {
    const me = L.players.find(p => p.id === L.me); b.disabled = me.ready; b.textContent = me.ready ? '준비 완료' : '준비';
    $('#net').textContent = me.ready ? '방장이 시작하기를 기다려요.' : '준비를 누르면 방장이 시작할 수 있어요.';
  }
}
function readRoom() {
  try {
    const [v, name, team, theme, level, print, keys] = unb64(location.hash.match(/^#room=([\w-]+)$/)[1]);
    return v === 2 && Object.hasOwn(TEAMS, team) && Object.hasOwn(THEMES, theme) && Object.hasOwn(LEVELS, level) && goodPrint(print) && Array.isArray(keys) && keys.length === SEATS && keys.every(k => Array.isArray(k) && goodKey(k[0], k[1])) ? { name: cleanName(name) || '친구', team, theme, level, print, keys } : null;
  } catch { return null; }
}
/* 초대받은 쪽 */
function joinPage(r) {
  show(`<div class="versus">${chefImg('black')}<b>대</b>${chefImg('white')}</div><div class="paper room"><h1>${r.name}의 초대</h1>${badge(r)}${nameField()}
    <button class="go" id="link">답장 코드 보내기</button><p id="net" role="status">${r.name}에게 답장 코드를 보내면 바로 연결돼요.</p><p>흑과 백은 들어온 순서대로 나뉘어요.</p><button class="plain" id="out">나가기</button></div>`, 'page');
  $('#out').onclick = leaveDuel;
  let code = null;
  $('#link').onclick = async () => {
    takeName(); code = code || Live.join(r).catch(() => null); const c = await code; if (!$('#link')) return;
    if (!c) { $('#net').textContent = '이 브라우저에서는 참가할 수 없어요. 크롬이나 사파리로 열어 주세요.'; code = null; return; }
    hand(c, '주방전쟁 답장 코드', `${r.name}에게 보내고 이 화면에서 기다리세요.`);
  };
}

/* 대결 중 순위 */
const rankRow = L => L.ranks.map(p => `<li class="${p.id === L.me ? 'me' : ''}${p.left ? ' gone' : ''}"><span>${p.left ? '' : p.rank + '등 '}${p.id === L.me ? '나' : p.name}</span><b>${p.left ? '나감' : won(p.sales)}</b></li>`).join('');

/* 결과 */
function liveEnd(s) {
  const L = run.live; L.mine = { sales: s.sales, served: s.served, best: s.best, hits: s.sent || 0 }; L.shown = false;
  Live.over(s.sales); finish();
}
function finish() {
  const L = run.live, wait = L.foes.filter(p => !p.over && !p.left); if (!wait.length) return liveResult();
  show(`<div class="paper end"><span class="chef">${chefImg(run.team)}</span><h1>영업 끝!</h1><p>${josa(wait.map(p => p.name).join(', '), '이', '가')} 마무리하는 중이에요.</p></div>`, 'page');
}
function liveResult() {
  const L = run.live, m = L.mine, many = L.many; L.shown = true;
  const ranks = L.ranks, my = L.self.rank, tie = ranks.filter(p => !p.left && p.rank === my).length > 1, gone = L.left, gap = m.sales - L.sales, cut = many && L.broken;
  const win = !cut && (gone || my === 1 && !tie), last = !tie && !gone && ranks.every(p => p.left || p.rank <= my);
  const title = cut ? '대결 중단' : many && !gone ? `${tie ? '공동 ' : ''}${my}등!` : win ? '승리!' : tie ? '무승부!' : '패배!';
  const line = cut ? '방장과의 연결이 끊겨서 끝까지 겨루지 못했어요.' : gone ? (many ? '모두 대결에서 나갔어요.' : `${josa(L.name, '이', '가')} 대결에서 나갔어요.`)
    : win ? `${josa(L.name, '을', '를')} ${won(gap)} 차이로 이겼어요.` : tie && my === 1 ? '매출이 똑같아요.' : many ? `1등과 ${won(-gap)} 차이예요.` : `${won(-gap)} 차이로 졌어요.`;
  const rows = cut ? `<div class="big"><dt>내 매출</dt><dd>${won(m.sales)}</dd></div>` : many ? ranks.map(p => `<div class="${p.id === L.me ? 'big' : ''}"><dt>${p.left ? '' : p.rank + '등 '}${p.name}</dt><dd>${p.left ? '나감' : won(p.sales)}</dd></div>`).join('')
    : `<div class="big"><dt>내 매출</dt><dd>${won(m.sales)}</dd></div><div><dt>${L.name}의 매출</dt><dd>${won(L.sales)}</dd></div>`;
  show(`<div class="paper end"><span class="chef">${chefImg(run.team, win ? 1 : last ? 2 : 0)}</span><p>${THEMES[run.theme].name}, ${LEVELS[run.level].name}</p><h1>${title}</h1><p>${line}</p>
    <dl>${rows}<div><dt>최고 연속 성공</dt><dd>${m.best}번</dd></div><div><dt>방해한 횟수</dt><dd>${m.hits}번</dd></div></dl>
    ${Live.cut || !Live.isHost && gone && !many ? '' : `<button class="go" id="rematch">${Live.isHost && gone ? '대기실로 돌아가기' : '한 판 더'}</button>`}<p id="net" role="status"></p><button class="sub" id="out">그만하기</button></div>`, 'page');
  if (win) { app.classList.add('won'); [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', i * .14, .08)); }
  if ($('#rematch')) $('#rematch').onclick = () => { L.mine = null; L.shown = false; lobby(); };
  $('#out').onclick = leaveDuel;
}
const lostNote = () => { $('#rematch')?.remove(); if ($('#net')) $('#net').textContent = '방장과의 연결이 끊겼어요.'; };
function lostPage() {
  show(`<div class="paper end"><h1>연결 끊김</h1><p>방장과의 연결이 끊겼어요. 초대 링크를 새로 받아 주세요.</p><button class="go" id="out">처음으로</button></div>`, 'page');
  $('#out').onclick = leaveDuel;
}
