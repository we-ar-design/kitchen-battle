// 음식, 토핑, 기계 그림(SVG)과 손님 그림(img 폴더)입니다.
const g3 = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
// 토핑은 그릇 안 제자리에 얹혀서 진짜 한 그릇처럼 보입니다.
const LAYER = {
  seaweed: `<path d="M74 40l4-32 22 4-4 34z" fill="#2f4a3d"/><path d="M62 38l1-30 20-1 2 34z" fill="#3f6652"/><path d="M69 16l5 1M71 25l5-1" stroke="#fff" stroke-width="2"/>`,
  kimchi: `<path d="M20 44c-2-12 10-18 18-15 8-4 16 3 15 11 0 10-10 13-18 12-8 1-14-2-15-8z" fill="#d6321f"/><path d="M27 42q6-8 13-6M35 47q6-5 12-5" fill="none" stroke="#ffc49b" stroke-width="3.5"/>`,
  cheese: `<path d="M36 40c10-9 40-10 50-1 6 5 2 9-2 10v13c0 6-8 6-8 0V52c-4 2-8 2-11 2v18c0 7-9 7-9 0V54c-8 0-14-2-18-5-5-3-6-6-2-9z" fill="#ffd84a"/><path d="M46 42q12-5 24-3" fill="none" stroke="#fff3b8" stroke-width="4"/>`,
  scallion: `<g fill="#7cc05f">${[[26, 40], [39, 34], [36, 47], [50, 42], [49, 53]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7.5" ry="6"/><ellipse cx="${x}" cy="${y}" rx="2.6" ry="2" fill="#eef8e2" stroke-width="2"/>`).join('')}</g>`,
  boiled: `<ellipse cx="86" cy="39" rx="17" ry="14" fill="#fff" transform="rotate(-14 86 39)"/><circle cx="86" cy="40" r="8" fill="#ffb52e"/><path d="M83 37q2-2 5-2" fill="none" stroke="#fff" stroke-width="2.5"/>`,
  roll: `<g transform="rotate(10 84 30)"><rect x="64" y="4" width="17" height="44" rx="7" fill="#e0a64c"/><rect x="85" y="1" width="17" height="46" rx="7" fill="#e0a64c"/><ellipse cx="72.5" cy="10" rx="5.5" ry="4" fill="#26352c"/><ellipse cx="93.5" cy="7" rx="5.5" ry="4" fill="#26352c"/></g>`,
  peas: `<g fill="#74c04a">${[[26, 40], [38, 34], [36, 46], [49, 40], [47, 51]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.5"/><path d="M${x - 2} ${y - 2}h1" stroke="#fff"/>`).join('')}</g>`,
  shrimp: `<path d="M74 48c-8-20 18-32 28-14" fill="none" stroke-width="18"/><path d="M74 48c-8-20 18-32 28-14" fill="none" stroke="#ff9d7a" stroke-width="12"/><path d="M75 32l7 5M85 24l4 7M97 25l-2 7" stroke="#d9553a" stroke-width="2.5"/><path d="M68 46l-6 10 11 1 5-7z" fill="#d9553a"/>`,
  fried: `<path d="M34 48c-2-12 12-12 20-15 12-6 28-3 32 6 7 5 3 15-9 16-12 5-40 6-43-7z" fill="#fff"/><circle cx="60" cy="44" r="9" fill="#ffb21f"/><path d="M56 41q3-3 6-2" fill="none" stroke="#fff" stroke-width="2.5"/>`,
  cuke: `<g fill="#3f7d43"><circle cx="72" cy="22" r="15"/><circle cx="93" cy="28" r="15"/></g><g fill="#d5ecb4" stroke-width="2"><circle cx="72" cy="22" r="10"/><circle cx="93" cy="28" r="10"/></g><path d="M69 19v2M75 20v2M71 26v1M90 25v2M96 26v2M92 32v1" stroke="#7fa65a" stroke-width="2.5"/>`,
  berry: `<g transform="rotate(-12 36 40)"><path d="M20 34c2-10 30-10 32 0 1 10-9 23-16 24-7-1-17-14-16-24z" fill="#e8304a"/><path d="M36 30l-12-5 6-1 1-6 5 5 6-5 0 6 7 1z" fill="#58a544"/><path d="M29 38v2M37 40v2M44 37v2M33 47v2M40 47v2" stroke="#ffe08a" stroke-width="2.5"/></g>`,
  banana: `<g fill="#fff0ae"><ellipse cx="80" cy="34" rx="12" ry="10"/><ellipse cx="96" cy="40" rx="12" ry="10"/><ellipse cx="80" cy="50" rx="12" ry="9"/></g><path d="M78 33h.5M82 35h.5M94 39h.5M98 41h.5M78 49h.5M82 51h.5" stroke="#b98a3a"/>`,
  scoop: `<path d="M38 42c-3-34 47-34 44 0 6 3 5 11-2 11-3 7-10 6-12 1-3 5-11 5-13 0-3 5-11 4-13-2-8 0-9-8-4-10z" fill="#ffd3dc"/><path d="M47 30q3-9 11-11" fill="none" stroke="#fff" stroke-width="4"/>`,
  stick: `<g transform="rotate(12 84 28)"><rect x="70" y="0" width="9" height="48" rx="4.5" fill="#6b3d24"/><rect x="85" y="4" width="9" height="44" rx="4.5" fill="#6b3d24"/><path d="M71 10l7-4M71 20l7-4M86 14l7-4M86 24l7-4" stroke="#ffe9c9" stroke-width="2.5"/></g>`,
  egg: `<ellipse cx="86" cy="40" rx="17" ry="14" fill="#fff" transform="rotate(-14 86 40)"/><circle cx="86" cy="41" r="7.5" fill="#ff9a26"/><path d="M83 38q2-2 5-2" fill="none" stroke="#fff" stroke-width="2.5"/>`,
};
const tempura = x => `<g transform="translate(${x} 0)"><path d="M34 12l-3-13 9 5 7-5-1 13z" fill="#e4572b"/><path d="M24 52c-5-9 1-13-2-21-2-10 5-21 17-21 11 0 18 9 15 19-2 9 3 14-1 23z" fill="#eab04f"/><path d="M31 23l3 5M42 20l-2 6M33 38l4 3M46 35l-3 5" stroke="#b97a26" stroke-width="2.5"/></g>`;
const skewer = (x, k) => `<g transform="rotate(${k} ${x} 50)"><path d="M${x} 52V-4" stroke-width="7"/><path d="M${x} 52V-4" stroke="#d8b27a" stroke-width="3"/><rect x="${x - 14}" y="5" width="28" height="14" rx="6" fill="#e2a95a"/><rect x="${x - 12}" y="18" width="25" height="14" rx="6" fill="#eebb72"/><rect x="${x - 14}" y="31" width="28" height="15" rx="6" fill="#e2a95a"/></g>`;
const rod = (a, b, c, d) => `<path d="M${a} ${b}L${c} ${d}" stroke-width="17"/><path d="M${a} ${b}L${c} ${d}" stroke="#ff8752" stroke-width="11"/><path d="M${a + 1} ${b - 2}l${(c - a) * .5} ${(d - b) * .5}" stroke="#ffd0b0" stroke-width="2.5"/>`;
const cakes = [44, 33, 22].map((y, i) => `<path d="M20 ${y - 4}v7c4 15 76 15 80 0v-7z" fill="#d98f3e"/><ellipse cx="60" cy="${y - 4}" rx="40" ry="12" fill="${i === 2 ? '#e9ae5c' : '#f0c67e'}"/>`).join('');
const FILL = {
  odeng: `<ellipse cx="60" cy="47" rx="45" ry="16" fill="#e8c37c"/>${skewer(34, -8)}${skewer(86, 8)}${skewer(60, 0)}<path d="M20 50q12 10 24 10M76 60q14-1 22-8" fill="none" stroke="#fff3d0"/>`,
  fry: `<ellipse cx="60" cy="48" rx="44" ry="14" fill="#fff"/>${tempura(-6)}${tempura(48)}${tempura(21)}`,
  tteok: `<ellipse cx="60" cy="47" rx="45" ry="16" fill="#cf2f16"/>${rod(30, 38, 52, 32)}${rod(66, 32, 90, 40)}${rod(28, 50, 50, 46)}${rod(70, 52, 92, 50)}<path d="M50 38l20-6 4 16-18 4z" fill="#e6b36e"/>${rod(46, 56, 70, 57)}`,
  jjajang: `<ellipse cx="60" cy="47" rx="45" ry="16" fill="#f3cf7a"/><path d="M20 48q8-9 16 0M26 54q8-8 14 2M84 50q8-9 15-1M78 56q8-8 14 0" fill="none" stroke-width="2.5"/><path d="M28 45c0-13 16-21 32-20 18-1 32 8 33 19-3 11-18 9-25 8-6 7-15 7-20 0-8 3-18 2-20-7z" fill="#3d2318"/><path d="M42 36h7v6h-7zM62 32h8v6h-8zM76 42h7v5h-7zM54 45h7v5h-7z" fill="#9a6a42" stroke-width="2"/><path d="M36 38q6-7 15-8" fill="none" stroke="#a5755a"/>`,
  tangsu: `<ellipse cx="60" cy="48" rx="44" ry="14" fill="#fff"/><g fill="#e9a842"><path d="M18 46c-2-14 10-20 20-16 8 4 10 14 4 21-8 6-22 4-24-5z"/><path d="M78 50c-6-10 2-22 13-21 11 2 14 14 8 21-6 5-17 5-21 0z"/><path d="M38 30c0-13 14-19 24-14 9 5 9 16 2 21-10 5-25 4-26-7z"/><path d="M60 30c2-11 15-13 22-7 6 7 3 16-5 18-9 1-18-3-17-11z"/><path d="M40 50c-2-13 12-18 23-15 12 3 15 13 8 19-9 6-28 7-31-4z"/></g><path d="M44 24q16-10 34 2 14 6 12 14-6 4-10-2-6 8-14 0-8 8-14 0-8 2-8-14z" fill="#e2622b"/><path d="M52 24q8-4 14 0" fill="none" stroke="#ffc9a3"/><path d="M38 40l9 3M84 34l6 5" stroke="#6fb04c" stroke-width="5"/>`,
  bokkeum: `<path d="M15 47c4-24 22-31 45-31s41 7 45 31c-6 22-84 22-90 0z" fill="#f6d27a"/><path d="M34 34l5 2M58 24l5-2M80 34l5 2M50 44l5 1M70 46l5-2" stroke-width="2.2"/><path d="M42 28h5M68 30h5M30 46h5M88 46h5M60 36h5" stroke="#e36a35" stroke-width="6"/><path d="M50 34h4M76 24h4M40 42h4M82 42h4M64 52h4" stroke="#6fb04c" stroke-width="6"/>`,
  bingsu: `<path d="M15 47C14 16 38 0 60 0s46 16 45 47c-6 22-84 22-90 0z" fill="#f4fbff"/><path d="M30 30l7 3M46 14l5 4M72 12l-4 5M88 30l-7 3M58 24l5 2" stroke="#a9cbdc"/><path d="M24 50c6-10 66-10 72 0-6 14-66 14-72 0z" fill="#7c3327"/><path d="M36 50h4M50 53h4M64 50h4M78 53h4" stroke="#c98673" stroke-width="4"/>`,
  waffle: `<ellipse cx="60" cy="38" rx="43" ry="24" fill="#c8812f"/><ellipse cx="60" cy="33" rx="43" ry="23" fill="#eab25c"/><path d="M34 16l38 39M50 11l42 37M22 28l28 27M86 16L46 55M70 11L28 48M98 28L70 54" stroke="#b97727" stroke-width="4"/><path d="M40 28c8-8 36-9 42 2 4 6-2 12-6 8-4 8-10 7-12 0-4 6-12 6-13-1-6 2-14-3-11-9z" fill="#8c4a1f" stroke-width="2.5"/>`,
  pancake: `${cakes}<path d="M36 16c10-8 40-8 48 1 4 5 2 18-4 17-5 0-3-11-8-11-4 0-3 7-7 7-5 0-3-7-8-7-6 0-3 14-9 14-7 0-16-15-12-21z" fill="#a9541f" stroke-width="2.5"/><path d="M52 9l14-3 5 7-14 4z" fill="#fff0a0"/>`,
  ramen: `<ellipse cx="60" cy="47" rx="45" ry="16" fill="#e4572b"/><g fill="none" stroke="${INK}" stroke-width="8"><path d="M24 46q9-10 18 0t18 0 18 0 17-2M32 54q9-8 18 0t18 0 17-2"/></g><g fill="none" stroke="#ffd98a" stroke-width="4.5"><path d="M24 46q9-10 18 0t18 0 18 0 17-2M32 54q9-8 18 0t18 0 17-2"/></g>`,
  rice: `<path d="M15 47c4-24 22-31 45-31s41 7 45 31c-6 22-84 22-90 0z" fill="#fffdf6"/><path d="M34 34l5 2M50 25l5-2M66 28l5 2M82 36l4-2M58 40l5 1M42 46l5-2M74 48l5 1" stroke-width="2.2"/>`,
  dumpling: `<ellipse cx="60" cy="48" rx="45" ry="15" fill="#8a5a34"/><path d="M14 47c2-18 14-25 26-22 8 2 12 10 12 22-6 9-32 9-38 0z" fill="#f0c67c"/><path d="M68 47c0-14 6-22 16-23 12-1 21 9 22 23-6 9-32 9-38 0z" fill="#f0c67c"/><path d="M36 53c0-20 10-29 24-29s24 9 24 29c-8 9-40 9-48 0z" fill="#f7d592"/><path d="M48 32l4 8M60 28v9M72 32l-4 8" fill="none"/><path d="M42 53q18 7 36 0" fill="none" stroke="#b56a25" stroke-width="5"/>`,
};
const BOWL = { ramen: ['#2f7fa6', '#e9f4f7'], rice: ['#7a4a8f', '#f1e4f5'], dumpling: ['#3b3a45', '#dddbe2'],
  odeng: ['#c9a24a', '#f7ebc8'], fry: ['#4f8f7c', '#e4f1ec', 1], tteok: ['#4f8f7c', '#e4f1ec'],
  jjajang: ['#f4f1ea', '#fff'], tangsu: ['#b5382a', '#fbe6df', 1], bokkeum: ['#b5382a', '#fbe6df'],
  bingsu: ['#8cc4d8', '#e8f6fb'], waffle: ['#e6899b', '#fdecef', 1], pancake: ['#e6899b', '#fdecef', 1] };
// 셋째 값이 있으면 납작한 접시, 없으면 우묵한 그릇입니다.
const vessel = (c, flat) => flat ? `<path d="M42 66h36l5 12H37z" fill="${c}"/><path d="M8 46h104c-6 20-28 27-52 27S14 66 8 46z" fill="${c}"/>` : `<path d="M10 46h100c0 32-18 54-34 58H44C28 100 10 78 10 46z" fill="${c}"/>`;
// 높이 쌓인 음식은 뒤쪽 토핑이 가려지므로 앞에 꽂습니다.
const TALL = new Set(['odeng', 'fry', 'tangsu', 'bokkeum', 'bingsu', 'waffle', 'pancake']);
function dish(base, tops = [], steam) {
  const [c, inn, flat] = BOWL[base], has = k => tops.includes(k) ? LAYER[k] : '', back = ['seaweed', 'roll', 'cuke', 'stick'].map(has).join('');
  return `<svg viewBox="0 0 120 112" aria-hidden="true"><g ${g3}>
    ${vessel(c, flat)}<ellipse cx="60" cy="46" rx="50" ry="19" fill="${inn}"/>
    ${TALL.has(base) ? '' : back}${FILL[base]}${TALL.has(base) ? back : ''}${['kimchi', 'scallion', 'peas', 'berry', 'egg', 'boiled', 'shrimp', 'banana', 'cheese', 'fried', 'scoop'].map(has).join('')}
    ${flat ? '<path d="M24 60q10 6 20 7" fill="none" stroke="#fff" opacity=".6" stroke-width="4"/>' : '<path d="M28 82q6 10 15 14" fill="none" stroke="#fff" opacity=".55" stroke-width="5"/>'}
    ${steam && base !== 'bingsu' ? '<path d="M42 14q-6-7 0-12M62 10q-6-6 0-10" fill="none" stroke="#fff" stroke-width="4"/>' : ''}</g></svg>`;
}
const topIcon = k => `<svg viewBox="${{ seaweed: '56 2 50 48', kimchi: '14 22 46 34', cheese: '28 28 66 52', egg: '64 22 44 36', scallion: '14 24 46 38', boiled: '64 20 44 36', roll: '56 -4 54 56', peas: '15 23 45 38', shrimp: '56 12 56 50', fried: '26 24 68 38', cuke: '52 3 62 44', berry: '14 14 46 48', banana: '62 18 52 46', scoop: '26 10 68 52', stick: '56 -6 56 58' }[k]}" aria-hidden="true"><g ${g3}>${LAYER[k]}</g></svg>`;

const BODY = {
  ramen: `<path d="M22 18h76v70H22z" fill="#e4573c"/><path d="M14 88h92v16H14z" fill="#8d2c1c"/><circle cx="82" cy="32" r="6" fill="#ffd21f"/><path d="M48 18V8h24v10" fill="#b9402a"/>`,
  rice: `<rect x="8" y="16" width="104" height="82" rx="9" fill="#dfe7ea"/><rect x="90" y="26" width="14" height="62" rx="5" fill="#a9bac1"/><circle cx="97" cy="38" r="3" fill="#ffd21f"/><path d="M93 54h8M93 64h8" stroke-width="2.5"/>`,
  dumpling: `<path d="M6 66h108l-8 24H14z" fill="#4a4955"/><path d="M12 60h96v10H12z" fill="#2a2932"/><path d="M26 90v12M94 90v12" stroke-width="7"/><path d="M44 80h32" stroke="#ffd21f" stroke-width="5"/>`,
};
// 위가 열린 조리 도구: 음식을 먼저 그리고 도구 앞면으로 아래를 가립니다. [앞면, 음식 x, 음식 y, 크기]
const pot = c => `<path d="M16 56h88v30c0 8-6 12-12 12H28c-6 0-12-4-12-12z" fill="${c}"/><path d="M4 64h12M104 64h12" stroke-width="7"/><path d="M11 50h98v10H11z" fill="#eef0f2"/>`;
const fryer = `<path d="M14 52h92l-9 36c-1 6-6 9-11 9H34c-5 0-10-3-11-9z" fill="#55565e"/><path d="M9 47h102v9H9z" fill="#f0b73c"/><path d="M98 47l16-16" stroke-width="8"/>`;
const OPEN = {
  odeng: [pot('#c9ccd1'), 60, 50, .72], fry: [fryer, 60, 50, .68],
  tteok: ['<path d="M8 56h104l-8 26H16z" fill="#8d9097"/><path d="M4 51h112v9H4z" fill="#c9ccd1"/><path d="M28 82v14M92 82v14" stroke-width="7"/>', 60, 47, .84],
  jjajang: [pot('#8d3a2c'), 60, 52, .72], tangsu: [fryer, 60, 50, .72],
  bokkeum: ['<path d="M6 54h88c-3 26-22 38-44 38S9 80 6 54z" fill="#3a3a42"/><path d="M92 58l24-12" stroke-width="9"/>', 50, 53, .8],
  waffle: ['<path d="M8 62h104l-6 30H14z" fill="#55565e"/><path d="M8 56h104v9H8z" fill="#c9ccd1"/><path d="M48 80h24" stroke="#ffd21f" stroke-width="5"/>', 60, 48, .86],
  pancake: [BODY.dumpling, 60, 50, .78],
};
const SHAVER = '<path d="M20 90h80v14H20z" fill="#4f8fa8"/><path d="M84 30h14v64H84z" fill="#6fb3cb"/><path d="M22 6h76v30H22z" fill="#8cc4d8"/><circle cx="34" cy="20" r="6" fill="#fff"/><path d="M50 14h38M50 23h26" stroke="#fff" stroke-width="4"/>';
const CHAR = '<path d="M-24 14l4-22 14-9 16 4 13 14-2 14z" fill="#26252b"/><path d="M-10 2l6 6M6-6l3 9" stroke="#ff6a2b"/><path d="M-10-22q-9-8 0-16M8-22q-9-8 0-16" fill="none" stroke="#6f7076" stroke-width="6"/>';
function machineArt(m) {
  const on = m.state === 'cook', done = m.state === 'done', burnt = m.state === 'burnt', idle = m.state === 'idle', b = m.base;
  const bowl = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k}) translate(-60 -56)">${vessel(BOWL[b][0], BOWL[b][2])}${FILL[b]}</g>`;
  const at = (x, y) => `<g transform="translate(${x} ${y})">${CHAR}</g>`;
  let art;
  if (OPEN[b]) {
    const [front, x, y, k] = OPEN[b], n = m.acts || 0, turn = BASES[b].act === '뒤집기!' ? `${k} ${n ? k : -k}` : `${n % 2 ? -k : k} ${k}`;
    const food = idle || (on && b === 'waffle') ? '' : burnt ? at(x, y - 8) : `<g transform="translate(${x} ${y}) scale(${turn}) translate(-60 -${BASES[b].act === '뒤집기!' ? 34 : 48})">${FILL[b].replace(/^<ellipse cx="60" cy="4[78]"[^>]*>/, '')}</g>`;
    const lid = b === 'waffle' ? on ? '<path d="M10 56c0-34 100-34 100 0z" fill="#77787f"/><path d="M60 30V20" stroke-width="8"/>' : '<path d="M14 30c4-26 88-26 92 0z" fill="#77787f" opacity=".9"/>' : '';
    art = (on ? '' : lid) + food + (on ? lid : '') + front + (on ? '<path d="M34 107c-5-7 2-9 2-15 6 5 7 10 4 15zM58 107c-5-7 2-9 2-15 6 5 7 10 4 15zM82 107c-5-7 2-9 2-15 6 5 7 10 4 15z" fill="#ff8a2b" stroke-width="2"/>' : '');
  } else if (b === 'bingsu') {
    art = SHAVER + (idle ? '' : burnt ? '<path d="M24 90c0-12 50-14 56 0z" fill="#bfe3f0"/><path d="M40 84h8M58 82h6" stroke="#fff"/>' : bowl(53, 68, .5)) + (on ? '<path d="M46 40v3M54 40v6M61 40v3" stroke="#8cc4d8"/>' : '');
  } else if (b === 'dumpling') {
    art = BODY.dumpling + (idle ? '' : burnt ? at(60, 52) : `<g transform="translate(60 46) scale(.62 ${m.acts ? .62 : -.62}) translate(-60 -40)">${FILL.dumpling.replace(/<ellipse[^>]*>/, '')}</g>`);
  } else {
    const win = b === 'rice' ? `<rect x="16" y="26" width="66" height="62" rx="6" fill="${on ? '#ffe28a' : '#4c5a63'}"/>` : `<path d="M32 36h56v52H32z" fill="${on ? '#ffb199' : '#8d2c1c'}"/>`, x = b === 'rice' ? 48 : 60;
    art = BODY[b] + win + (idle ? '' : burnt ? at(x, 62) : bowl(x, 57, .56));
  }
  return `<svg viewBox="0 0 120 108" aria-hidden="true"><g ${g3}>${art}${done ? '<path d="M12 12l6 6M108 12l-6 6M60 1v6" stroke="#ffd21f" stroke-width="5"/>' : ''}</g></svg>`;
}

// 손님. 기다릴수록 표정이 나빠집니다. (0 신남, 1 지루함, 2 화남)
const guestArt = (g, mood) => `<img src="img/${g.vip || g.kind}-${mood}.webp" alt="" draggable="false">`;
// 표정이 바뀔 때 깜빡이지 않게 미리 받아 둡니다.
const FACES = [...GUESTS, 'salt', 'rice', 'black', 'white'].flatMap(k => [0, 1, 2].map(m => { const i = new Image(); i.src = `img/${k}-${m}.webp`; return i; }));

// 대결 무대: 천장 조명과 편의점 식재료 진열대
const shelfRow = (y, seed) => Array.from({ length: 26 }, (_, i) => { const c = ['#5b7f8f', '#a5533f', '#a68a3c', '#5b7d5f', '#7d7f86'][(i * 3 + seed) % 5], h = 24 + (i * 7 + seed * 5) % 12; return `<rect x="${10 + i * 30}" y="${y - h}" width="20" height="${h}" rx="3" fill="${c}"/>`; }).join('');
const LAMPS = [90, 245, 400, 555, 710];
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const boards = [150, 212, 274].map(y => `<path d="M0 ${y}h800v6H0z" fill="#3a3a40"/>`).join('');
const SET = {
  store: [150, 212, 274].map((y, i) => shelfRow(y, i)).join('') + boards,
  market: rep(20, i => `<path d="M${i * 40} 92h40v44a20 14 0 0 1-40 0z" fill="${i % 2 ? '#e8e2d4' : '#b8452f'}"/>`) + '<path d="M0 84h800v10H0z" fill="#3a3a40"/><path d="M0 210h800v90H0z" fill="#5a4632"/><path d="M0 210h800v8H0z" fill="#8a6d4c"/>' + rep(10, i => `<path d="M${20 + i * 80} 210v-20c0-6 4-8 8-8h28c4 0 8 2 8 8v20z" fill="#8d9097"/><path d="M${32 + i * 80} 172q-6-8 0-14M${48 + i * 80} 172q-6-8 0-14" fill="none" stroke="#c9ccd1" stroke-width="4"/>`),
  china: rep(8, i => `<path d="M${i * 100 + 8} 110h84v180h-84z" fill="#4a1d17"/><path d="M${i * 100 + 22} 124h56v152h-56zM${i * 100 + 50} 124v152M${i * 100 + 22} 174h56M${i * 100 + 22} 226h56M${i * 100 + 36} 174v52M${i * 100 + 64} 174v52" fill="none" stroke="#a8432f" stroke-width="5"/>`) + rep(7, i => `<path d="M${50 + i * 117} 60v34" stroke="#d6a743" stroke-width="3"/><ellipse cx="${50 + i * 117}" cy="112" rx="24" ry="19" fill="#d0361f"/><path d="M${38 + i * 117} 94h24v5h-24zM${38 + i * 117} 126h24v5h-24z" fill="#d6a743"/><path d="M${50 + i * 117} 131v18" stroke="#d6a743" stroke-width="4"/>`),
  sweet: boards + rep(13, i => `<path d="M${16 + i * 62} 150v-16h34v16zM${20 + i * 62} 134c0-16 26-16 26 0z" fill="${['#e6899b', '#f0dcb0', '#9a6a4a'][i % 3]}"/><circle cx="${33 + i * 62}" cy="119" r="4" fill="#d0361f"/>`) + rep(13, i => `<path d="M${14 + i * 62} 212l6-26h28l6 26z" fill="${['#f0dcb0', '#9a6a4a', '#e6899b'][i % 3]}"/><path d="M${17 + i * 62} 186c4-14 30-14 34 0z" fill="#f6eee6"/>`) + rep(13, i => `<ellipse cx="${34 + i * 62}" cy="262" rx="20" ry="11" fill="${['#9a6a4a', '#e6899b', '#f0dcb0'][i % 3]}"/><ellipse cx="${34 + i * 62}" cy="259" rx="7" ry="3.5" fill="#17171a"/>`),
};
const backdrop = theme => `<svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 0h800v360H0z" fill="#17171a"/>
  <g opacity=".55">${SET[theme]}</g>
  <path d="M0 300h800v60H0z" fill="#2b2b30"/><path d="M0 300h800v3H0z" fill="#55555c"/>
  <g fill="#fff6df" opacity=".09">${LAMPS.map(x => `<path d="M${x - 14} 26h28l70 334h-168z"/>`).join('')}</g>
  <path d="M0 8h800M0 20h800${rep(34, i => `M${i * 24} 20l12-12 12 12`)}" fill="none" stroke="#4a4a52" stroke-width="2.5"/>
  ${LAMPS.map(x => `<path d="M${x - 11} 18h22l5 13h-32z" fill="#0b0b0d" stroke="#55555c" stroke-width="2"/><path d="M${x - 13} 31h26v4h-26z" fill="#fff3cf"/>`).join('')}</svg>`;
// 심사위원 주문이 가려졌을 때 보이는 뚜껑
const LID = `<svg viewBox="0 0 120 112" aria-hidden="true"><g ${g3}><path d="M14 82c0-62 92-62 92 0z" fill="#c9ccd1"/><path d="M6 82h108v11H6z" fill="#8d9097"/><circle cx="60" cy="29" r="7" fill="#8d9097"/><path d="M30 68c2-14 9-21 18-25" fill="none" stroke="#fff" stroke-width="5"/></g><text x="60" y="77" text-anchor="middle" font-family="Black Han Sans" font-size="38" fill="${INK}">?</text></svg>`;
