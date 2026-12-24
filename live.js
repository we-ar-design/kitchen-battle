/* 실시간 대결: 서버 없이 같은 네트워크의 두 기기를 바로 연결합니다.
   방장이 만든 초대 링크(#room=)와 친구의 답장 코드(KB1.)를 한 번씩 주고받으면 연결됩니다. */
const ROOM_DAY = 1; // 2라운드 규칙(80초, 음식 3종, 토핑 2개)으로 한 판
const liveOk = () => 'RTCPeerConnection' in window && /^(localhost|127\.0\.0\.1|we-ar-design\.github\.io)$/.test(location.hostname);

const b64 = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));

// 연결에 꼭 필요한 값만 추려 링크를 짧게 만듭니다.
const packSdp = sdp => [
  sdp.match(/a=ice-ufrag:(\S+)/)[1], sdp.match(/a=ice-pwd:(\S+)/)[1], sdp.match(/a=fingerprint:sha-256 (\S+)/i)[1].replace(/:/g, ''),
  [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].slice(0, 6).map(m => m[1] + '|' + m[2]),
];
const goodSdp = ([u, p, f, c]) => /^[\w+/]{4,64}$/.test(u) && /^[\w+/]{22,128}$/.test(p) && /^[0-9A-F]{64}$/i.test(f) && Array.isArray(c) && c.length > 0 && c.length <= 6 && c.every(x => /^[\w.:-]{3,64}\|\d{1,5}$/.test(x));
const makeSdp = ([u, p, f, c], setup, withPath) => ['v=0', 'o=- 1 1 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  ...(withPath ? c.map((x, i) => { const [a, port] = x.split('|'); return `a=candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${a} ${port} typ host`; }) : []),
  `a=ice-ufrag:${u}`, `a=ice-pwd:${p}`, `a=fingerprint:sha-256 ${f.toUpperCase().match(/../g).join(':')}`, `a=setup:${setup}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:65536', ''].join('\r\n');

const Live = {
  pc: null, dc: null, me: null, foe: null,
  open() {
    this.leave();
    const pc = this.pc = new RTCPeerConnection({ iceServers: [] });
    pc.onconnectionstatechange = () => { if (this.pc === pc && ['failed', 'closed'].includes(pc.connectionState)) this.lost(); };
    return pc;
  },
  // 이 기기의 주소를 다 모을 때까지 기다립니다.
  gathered(pc) { return new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); },
  async host(set) {
    const pc = this.open(); this.isHost = true; this.set = set; this.wire(pc.createDataChannel('game'));
    await pc.setLocalDescription(await pc.createOffer()); await this.gathered(pc);
    this.key = packSdp(pc.localDescription.sdp); if (!goodSdp(this.key)) throw Error('주소 없음');
    return this.key;
  },
  async accept(text) {
    const m = String(text).match(/KB1\.([\w-]{20,})/); if (!m) throw Error('답장 코드가 아니에요. KB1로 시작하는 글을 붙여넣어 주세요.');
    let a; try { a = unb64(m[1]); } catch { throw Error('답장 코드가 잘렸어요. 처음부터 끝까지 복사해 주세요.'); }
    if (!Array.isArray(a) || !Array.isArray(a[1]) || !goodSdp(a[1])) throw Error('답장 코드가 잘렸어요. 처음부터 끝까지 복사해 주세요.');
    if (a[0] !== this.key[0]) throw Error('다른 방의 답장이에요. 지금 보낸 초대 링크로 다시 참가해 달라고 해주세요.');
    await this.pc.setRemoteDescription({ type: 'answer', sdp: makeSdp(a[1], 'active', true) });
  },
  async join(room) {
    const pc = this.open(); this.isHost = false; this.set = room; pc.ondatachannel = e => this.wire(e.channel);
    // 답장이 전달되는 동안 시간 초과가 나지 않게, 찾아가는 쪽은 방장만 맡습니다.
    await pc.setRemoteDescription({ type: 'offer', sdp: makeSdp(room.sdp, 'actpass', false) });
    await pc.setLocalDescription(await pc.createAnswer()); await this.gathered(pc);
    const mine = packSdp(pc.localDescription.sdp); if (!goodSdp(mine)) throw Error('주소 없음');
    return 'KB1.' + b64([room.sdp[0], mine]);
  },
  wire(dc) {
    this.dc = dc;
    dc.onopen = () => this.send({ t: 'hi', name: this.name });
    dc.onclose = () => { if (this.dc === dc) this.lost(); };
    dc.onmessage = e => { if (this.dc !== dc) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') this.got(m); };
  },
  send(m) { if (this.dc?.readyState === 'open') this.dc.send(JSON.stringify(m)); },
  got(m) {
    const L = run.live, money = v => Number.isInteger(v) && v >= 0 && v < 1e6;
    if (m.t === 'hi' && !this.foe) {
      this.foe = cleanName(m.name) || '친구';
      const team = this.isHost ? this.set.team : this.set.team === 'black' ? 'white' : 'black';
      run = { team, theme: this.set.theme, level: this.set.level, day: ROOM_DAY, ups: [], purse: 0, total: 0, stars: 0, combo: 0, served: 0, live: { name: this.foe, sales: 0 } };
      tone(988, .15, 'triangle'); return lobby();
    }
    if (!L) return;
    if (m.t === 'ready') { L.foeReady = true; this.check(); }
    if (m.t === 'go' && !this.isHost && Number.isInteger(m.seed) && m.seed > 0 && m.seed < 1e6) this.count(m.seed);
    if (m.t === 'sales' && money(m.v)) L.sales = m.v;
    if (m.t === 'hit' && Object.hasOwn(ATTACKS, m.k) && shift && shift.live) shift.hit(m.k);
    if (m.t === 'over' && money(m.v)) { L.sales = m.v; L.foeOver = true; if (L.mine) liveResult(); }
    if (m.t === 'bye') this.lost();
  },
  ready() { run.live.meReady = true; this.send({ t: 'ready' }); this.check(); },
  check() {
    const L = run.live; lobbyState();
    if (this.isHost && L.meReady && L.foeReady && !L.going) { const seed = 1 + Math.floor(Math.random() * 999998); this.send({ t: 'go', seed }); this.count(seed); }
  },
  count(seed) {
    const L = run.live; if (L.going) return;
    Object.assign(L, { going: true, seed, sales: 0, mine: null, foeOver: false }); audio();
    let n = 3; const step = () => { if (run.live !== L || this.gone) return; if (!n) { L.going = L.meReady = L.foeReady = false; return open(); } if (!$('#ready')) lobby(); $('#ready').disabled = true; $('#ready').textContent = n; tone(660, .1); n--; setTimeout(step, 800); }; step();
  },
  lost() {
    if (this.gone || !this.pc) return; this.gone = true; const L = run.live;
    if (!L) { $('#net') && ($('#net').textContent = '연결되지 않았어요. 두 기기가 같은 와이파이인지 확인하고 다시 만들어 주세요.'); return; }
    if (L.mine) return L.foeOver ? ($('#rematch') && lostNote()) : liveResult();
    if (shift && shift.live) { L.left = true; return; }
    lostPage();
  },
  leave() {
    if (this.dc) this.send({ t: 'bye' });
    const { pc, dc } = this; this.pc = this.dc = this.foe = null; this.gone = false; if (run.live) run.live = null;
    // 마지막 인사가 전달될 시간을 잠깐 줍니다.
    if (pc) setTimeout(() => { dc?.close(); pc.close(); }, 200);
  },
};
addEventListener('pagehide', () => { if (Live.dc) Live.send({ t: 'bye' }); });

const nameField = () => `<label for="who">상대에게 보일 이름</label><input id="who" maxlength="8" autocomplete="off" placeholder="8글자까지" value="${cleanName(get('apron-name') || '')}">`;
const takeName = () => { const n = cleanName($('#who').value); set('apron-name', n); return Live.name = n || '친구'; };
async function hand(text, title, note) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, text }); $('#net').textContent = note; return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); $('#net').textContent = '복사했어요. ' + note; }
  catch { $('#net').innerHTML = '아래 글을 모두 선택해 복사하세요.<textarea class="raw" readonly aria-label="보낼 글"></textarea>'; const a = $('.raw'); a.value = text; a.onfocus = () => a.select(); }
}
const badge = r => `<div class="goal"><span>${THEMES[r.theme].name}, ${LEVELS[r.level].name}</span><strong>실시간 대결</strong><span>${DAYS[ROOM_DAY].sec}초 한 판, 같은 와이파이에서만 돼요</span></div>`;

/* 방 만들기 */
function room(team) {
  const r = { team, theme: pick.theme, level: pick.level };
  show(`<div class="paper room"><p class="tag">${TEAMS[team].name}로 참가해요</p><h1>방 만들기</h1>${badge(r)}${nameField()}
    <button class="go" id="link">1. 초대 링크 보내기</button>
    <label for="reply">2. 친구가 보낸 답장 붙여넣기</label><textarea id="reply" rows="2" placeholder="KB1로 시작하는 글" autocomplete="off" spellcheck="false" disabled></textarea>
    <p id="net" role="status">친구가 들어올 때까지 이 화면을 닫지 마세요.</p><button class="plain" id="out">나가기</button></div>`, 'page');
  $('#out').onclick = () => menu(team);
  const made = Live.host(r).catch(() => null);
  $('#link').onclick = async () => {
    const name = takeName(), key = await made; if (!$('#link')) return;
    if (!key) { $('#net').textContent = '이 브라우저에서는 방을 만들 수 없어요. 크롬이나 사파리로 열어 주세요.'; return; }
    $('#reply').disabled = false;
    hand(`[주방전쟁] ${name}의 실시간 대결 초대! 같은 와이파이에서 열어 주세요.\n${duelBase()}#room=${b64([1, name, team, r.theme, r.level, key])}`, '주방전쟁 실시간 대결', '친구가 답장 코드를 보내 줄 거예요.');
  };
  $('#reply').oninput = async e => {
    if (e.target.value.trim().length < 20) return;
    try { takeName(); await Live.accept(e.target.value); e.target.disabled = true; $('#net').textContent = '연결하는 중이에요.'; } catch (x) { $('#net').textContent = /[가-힣]/.test(x.message) ? x.message : '연결하지 못했어요. 방을 다시 만들어 주세요.'; }
  };
}
function readRoom() {
  try {
    const [v, name, team, theme, level, sdp] = unb64(location.hash.match(/^#room=([\w-]+)$/)[1]);
    return v === 1 && Object.hasOwn(TEAMS, team) && Object.hasOwn(THEMES, theme) && Object.hasOwn(LEVELS, level) && Array.isArray(sdp) && goodSdp(sdp) ? { name: cleanName(name) || '친구', team, theme, level, sdp } : null;
  } catch { return null; }
}
/* 초대받은 쪽 */
function joinPage(r) {
  const team = r.team === 'black' ? 'white' : 'black';
  show(`<div class="versus">${chefImg(team)}<b>대</b>${chefImg(r.team)}</div><div class="paper room"><p class="tag">${TEAMS[team].name}로 참가해요</p><h1>${r.name}의 초대</h1>${badge(r)}${nameField()}
    <button class="go" id="link">답장 코드 보내기</button><p id="net" role="status">${r.name}에게 답장 코드를 보내면 바로 연결돼요.</p><button class="plain" id="out">나가기</button></div>`, 'page');
  $('#out').onclick = leaveDuel;
  let code = null;
  $('#link').onclick = async () => {
    takeName(); code = code || Live.join(r).catch(() => null); const c = await code; if (!$('#link')) return;
    if (!c) { $('#net').textContent = '이 브라우저에서는 참가할 수 없어요. 크롬이나 사파리로 열어 주세요.'; code = null; return; }
    hand(c, '주방전쟁 답장 코드', `${r.name}에게 보내고 이 화면에서 기다리세요.`);
  };
}
/* 대기실 */
function lobby() {
  const L = run.live;
  show(`<div class="versus">${chefImg(run.team)}<b>대</b>${chefImg(foeOf())}</div><div class="paper"><p class="tag">연결됐어요</p><h1>${L.name}와의 대결</h1>
    <p>${THEMES[run.theme].name}, ${LEVELS[run.level].name}. ${DAYS[ROOM_DAY].sec}초 동안 더 많이 벌면 이겨요.</p>
    <h2>연속 성공으로 방해하세요</h2><ul class="attacks">${Object.values(ATTACKS).map(a => `<li><b>${a.combo}연속</b><span><strong>${a.name}</strong>${a.note}</span></li>`).join('')}</ul>
    <button class="go" id="ready"></button><p id="net" role="status"></p><div class="duo"><button class="sub" id="learn">하는 법 배우기</button><button class="sub" id="out">나가기</button></div></div>`, 'page');
  $('.paper h1').textContent = `${josa(L.name, '과', '와')}의 대결`;
  $('#ready').onclick = () => { tone(980); Live.ready(); }; $('#learn').onclick = lesson; $('#out').onclick = leaveDuel; lobbyState();
}
function lobbyState() {
  const L = run.live, b = $('#ready'); if (!b || L.going) return;
  b.disabled = !!L.meReady; b.textContent = L.meReady ? '준비 완료' : '준비';
  $('#net').textContent = L.meReady ? `${josa(L.name, '이', '가')} 준비하기를 기다려요.` : L.foeReady ? `${josa(L.name, '은', '는')} 준비됐어요!` : '둘 다 준비를 누르면 시작해요.';
}
/* 결과 */
function liveEnd(s) {
  const L = run.live; L.mine = { sales: s.sales, served: s.served, best: s.best, hits: s.sent || 0 };
  Live.send({ t: 'over', v: s.sales });
  if (L.foeOver || L.left || Live.gone) return liveResult();
  show(`<div class="paper end"><span class="chef">${chefImg(run.team)}</span><h1>영업 끝!</h1><p>${josa(L.name, '이', '가')} 마무리하는 중이에요.</p></div>`, 'page');
}
function liveResult() {
  const L = run.live, m = L.mine, gone = !L.foeOver, gap = m.sales - L.sales, win = gone || gap > 0;
  show(`<div class="paper end"><span class="chef">${chefImg(run.team, win ? 1 : gap ? 2 : 0)}</span><p>${THEMES[run.theme].name}, ${LEVELS[run.level].name}</p><h1>${win ? '승리!' : gap ? '패배!' : '무승부!'}</h1>
    <p>${gone ? `${josa(L.name, '이', '가')} 대결에서 나갔어요.` : win ? `${josa(L.name, '을', '를')} ${won(gap)} 차이로 이겼어요.` : gap ? `${won(-gap)} 차이로 졌어요.` : '두 사람의 매출이 똑같아요.'}</p>
    <dl><div class="big"><dt>내 매출</dt><dd>${won(m.sales)}</dd></div><div><dt>${L.name}의 매출</dt><dd>${won(L.sales)}</dd></div><div><dt>최고 연속 성공</dt><dd>${m.best}번</dd></div><div><dt>방해한 횟수</dt><dd>${m.hits}번</dd></div></dl>
    ${gone ? '' : '<button class="go" id="rematch">한 판 더</button>'}<p id="net" role="status"></p><button class="sub" id="out">그만하기</button></div>`, 'page');
  if (win) { app.classList.add('won'); [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', i * .14, .08)); }
  if ($('#rematch')) $('#rematch').onclick = () => { L.mine = null; lobby(); };
  $('#out').onclick = leaveDuel;
}
const lostNote = () => { $('#rematch').remove(); $('#net').textContent = `${josa(run.live.name, '과', '와')}의 연결이 끊겼어요.`; };
function lostPage() {
  const n = run.live.name;
  show(`<div class="paper end"><h1>연결 끊김</h1><p>${josa(n, '과', '와')}의 연결이 끊겼어요. 방을 새로 만들어 주세요.</p><button class="go" id="out">처음으로</button></div>`, 'page');
  $('#out').onclick = leaveDuel;
}
