// UI: start screen, map, briefing panel, modals and the game loop.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let paneHover = false, TAB = 'ov', OVL = 'appr', SEL = null, taxDraft = null, modalQ = [], modalOpen = false, prevSpeed = 1, loopId = null;

function fm(x) {
  const c = COUNTRIES[S ? S.cid : 'PHL'].cur; const v = x * c.r; const a = Math.abs(v);
  const t = a >= 1000 ? `${(v / 1000).toLocaleString('en-US', { maximumFractionDigits: a >= 10000 ? 0 : 1 })}T` : a >= 1 ? `${v.toFixed(a >= 100 ? 0 : 1)}B` : `${Math.round(v * 1000)}M`;
  return c.s + (c.s.length > 1 ? ' ' : '') + t;
}
const pct = (x, d = 1) => `${x.toFixed(d)}%`;
const meter = (v, cls = '') => `<div class="meter ${cls}"><i style="width:${clamp(v, 0, 100)}%"></i></div>`;
const pips = n => '●'.repeat(Math.round(n / 2)) + '○'.repeat(5 - Math.round(n / 2));
const relLabel = v => (v > 40 ? 'Ally' : v > 10 ? 'Friendly' : v > -20 ? 'Neutral' : 'Rival');
const relCls = v => (v > 25 ? 'ally' : v < -20 ? 'rival' : '');
const cd = k => (S.cds[k] || 0) > S.day;
const cdLeft = k => Math.max(0, (S.cds[k] || 0) - S.day);
function toast(t) { const box = $('#toast'); if ([...box.children].some(c => c.textContent === t)) return; while (box.children.length >= 3) box.firstChild.remove(); const d = document.createElement('div'); d.textContent = t; box.appendChild(d); setTimeout(() => d.remove(), 3200); }

// ---------- start screen ----------
const raysSVG = () => Array.from({ length: 8 }, (_, i) => `<path d="M0,-46 L7,-22 L0,-26 L-7,-22Z" fill="#f5c518" transform="rotate(${i * 45})"/>`).join('');
const legisName = () => (S && S.legisN) || COUNTRIES[S ? S.cid : 'PHL'].legis;
function sunRays() { document.querySelectorAll('.rays').forEach(g => { g.innerHTML = raysSVG(); }); }
function onNews(t) { const k = $('#ticker'); if (!k || !S || $('#game').hidden) return; k.innerHTML = `<b>${dstr(S.date)}</b> ${esc(t)}`; k.classList.remove('flash'); void k.offsetWidth; k.classList.add('flash'); }
function charterCeremony(was, y, ch) {
  const si = sysInfo(), lines = [`${y.toFixed(1)}% of voters said yes in the plebiscite.`];
  if (si.parl && !S.legisN) { S.chambers = [{ id: 'house', n: 'National Parliament', seats: S.chambers[0].seats }]; S.legisN = 'Parliament'; lines.push(C().chambers.length > 1 ? 'The Senate is abolished. Laws now pass a single National Parliament.' : 'The legislature becomes the National Parliament.'); }
  if (!si.parl && SYSTEMS[was].parl && C().chambers.length > 1) { S.chambers = C().chambers.map(([id, n, seats]) => ({ id, n, seats })); S.legisN = null; S.parties.forEach(p => { if (p.seats.senate == null) p.seats.senate = 0; }); lines.push('The Senate is restored alongside the House.'); }
  if (S.oldTitle !== si.title) lines.push(`The head of government is now the ${si.title}. You take the new office.`);
  if (si.fed && !SYSTEMS[was].fed) lines.push('Regions become autonomous federal states. Governors gain power, so their loyalty matters more.');
  if (!si.fed && SYSTEMS[was].fed) lines.push('Federal states are merged back into a unitary republic.');
  if (S.limit !== S.oldLimit) lines.push(S.limit === 0 ? 'Term limits are abolished.' : `The leader may now serve ${S.limit === 1 ? 'a single term' : S.limit + ' terms'}.`);
  if (si.parl) lines.push('You must keep a majority in Parliament, or face a vote of no confidence.');
  lines.push(`Next ${S.elec.type === 'mid' ? 'midterm' : 'general'} election: ${MON[S.elec.m - 1]} ${S.elec.y}.`);
  S.honey += 6;
  buildTabs();
  showModal({ cer: 1, kick: `A new constitution · ${dstr(S.date)}`, old: SYSTEMS[was].n, title: si.n, sub: `${si.title} ${S.name} leads the new republic.`, lines, choices: [{ t: 'Proclaim the new republic' }] });
}
function yearReview() {
  const Y = S.yr, yr = S.date.y - 1;
  const da = S.approval - Y.appr, gr = (S.gdp / Y.gdp - 1) * 100, laws = S.laws.length - Y.laws;
  const verdict = da > 5 ? 'A strong year. The public is warming to you.' : da < -5 ? 'A rough year. Your support slipped badly.' : 'A steady year with no big swings.';
  const top = S.news.filter(n => n.d.endsWith(yr) && ['event', 'good', 'bad'].includes(n.k)).slice(0, 4);
  showModal({ title: `${yr} in review`, html: `<p>${verdict}</p><div class="kpis">
    <div class="kpi"><small>Approval</small><b>${pct(S.approval, 0)}</b><small class="${da >= 0 ? 'good' : 'bad'}">${da >= 0 ? '+' : ''}${da.toFixed(1)} pts</small></div>
    <div class="kpi"><small>Economy grew</small><b>${pct(gr)}</b></div>
    <div class="kpi"><small>Poverty</small><b>${pct(natPov(S))}</b><small>${(natPov(S) - Y.pov).toFixed(1)} pts</small></div>
    <div class="kpi"><small>Debt / GDP</small><b>${pct(debtPct(), 0)}</b><small>${(debtPct() - Y.debt).toFixed(1)} pts</small></div>
    <div class="kpi"><small>Laws passed</small><b>${laws}</b></div><div class="kpi"><small>Projects done</small><b>${Y.proj}</b></div></div>
    ${top.length ? `<h3 style="margin:14px 0 4px">Headlines</h3>${top.map(n => `<div class="news ${n.k}">${esc(n.t)}</div>`).join('')}` : ''}`, choices: [{ t: `On to ${S.date.y}` }] });
  S.yr = { y: S.date.y, appr: S.approval, gdp: S.gdp, pov: natPov(S), laws: S.laws.length, proj: 0, debt: debtPct() };
}
const START = { cid: 'PHL', ide: 0, mode: 'career', diff: 'normal' };
const CBLURB = {
  PHL: ['Full detail', '17 regions, 10 key cities, Congress and Senate, charter change, typhoons, the West Philippine Sea.'],
  IDN: ['', '6 island regions, two 5-year terms, Papuan separatists, the Natuna Sea.'],
  VNM: ['', '3 regions, one-party rule, a Party Congress every 5 years.'],
  MYS: ['', '4 regions, a parliament where you must keep a majority.'],
  THA: ['', '6 regions, a powerful military and an appointed Senate.']
};
function startScreen() {
  $('#start').hidden = false; $('#game').hidden = true;
  $('#countries').innerHTML = Object.entries(COUNTRIES).map(([id, c]) => {
    const m = MAPS[id];
    return `<button class="cty ${START.cid === id ? 'on' : ''}" data-c="${id}">${CBLURB[id][0] ? `<span class="tag">${CBLURB[id][0]}</span>` : ''}
      <svg viewBox="${m.vb}" aria-hidden="true">${Object.values(m.r).map(r => `<path d="${r.d}"/>`).join('')}</svg>
      <b>${c.n}</b><small>${CBLURB[id][1]}</small></button>`;
  }).join('');
  fillHome();
  $('#f-scen').innerHTML = SCENARIOS.filter(s => !s.need || s.need(COUNTRIES[START.cid])).map(s => `<option value="${s.id}">${s.n}: ${s.d}</option>`).join('');
  modeHint();
  const sv = readSaves();
  $('#saves').innerHTML = Object.keys(sv).length ? '<b style="font-size:14px">Saved games</b>' + Object.entries(sv).map(([k, v]) => `<div class="sv"><span>${k === 'auto' ? 'Autosave' : 'Slot ' + k}<br><small class="mut">${esc(v.label)}</small></span><button class="btn p" data-load="${k}">Load</button></div>`).join('') : '';
}
function fillHome() {
  const c = COUNTRIES[START.cid];
  $('#f-home').innerHTML = c.regions.map(r => `<option value="${r.id}" ${r.id === (START.cid === 'PHL' ? 'r7' : '') ? 'selected' : ''}>${r.n}</option>`).join('');
}
function modeHint() {
  const t = { career: 'Serve your term under real rules: elections, term limits, impeachment, coups.', sandbox: 'Play as long as you like. Crises still hurt, but you are never removed.', scenario: 'Reach one goal before your first term ends.' };
  $('#mode-hint').textContent = t[START.mode];
  $('#scen-wrap').hidden = START.mode !== 'scenario';
}
document.addEventListener('click', e => {
  const c = e.target.closest('.cty'); if (c) { START.cid = c.dataset.c; startScreen(); return; }
  const sg = e.target.closest('.seg button');
  if (sg) {
    const seg = sg.parentElement; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === sg));
    if (seg.id === 'f-ide') START.ide = +sg.dataset.v; if (seg.id === 'f-mode') { START.mode = sg.dataset.v; modeHint(); } if (seg.id === 'f-diff') START.diff = sg.dataset.v;
    return;
  }
  const ld = e.target.closest('[data-load]'); if (ld) { if (loadSave(ld.dataset.load)) enterGame(); return; }
});
$('#go').onclick = () => {
  newGame({ cid: START.cid, ide: START.ide, mode: START.mode, diff: START.diff, scen: $('#f-scen').value, home: $('#f-home').value,
    name: $('#f-name').value.trim() || 'The Leader', party: $('#f-party').value.trim() || 'New Nation Party' });
  enterGame();
  showModal({ cer: 1, kick: `Oath of office · ${dstr(S.date)}`, title: `${sysInfo().title} ${S.name}`, sub: `${S.parties[0].n} takes power in ${S.cid === "PHL" ? "the Philippines" : C().n}. Opposition leader: ${S.opp.n}.`, lines: ['Press play or the space bar to start time; 1, 2 and 3 change speed.', 'Click a region on the map to manage it.', 'Use the tabs to run the budget, cabinet, bills, military and diplomacy.'], choices: [{ t: 'Begin my term', f: () => { S.resume = 1; } }] });
};

// ---------- game frame ----------
function enterGame() {
  $('#start').hidden = true; $('#game').hidden = false;
  SEL = null; TAB = 'ov'; taxDraft = null;
  buildMap(); buildTabs(); buildOverlays();
  setSpeed(0); render();
  if (!loopId) loop();
}
const TABS = [['ov', 'Nation'], ['rg', 'Region'], ['ec', 'Economy'], ['gv', 'Government'], ['cg', 'Congress'], ['sc', 'Security'], ['wd', 'World'], ['nw', 'News']];
function buildTabs() {
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<button data-a="tab" data-x="${k}" class="${TAB === k ? 'on' : ''}">${k === 'cg' ? esc(legisName()) : n}</button>`).join('');
}
const OVLS = {
  appr: { n: 'Approval', v: r => r.appr, lo: 20, hi: 80, st: ['#c8102e', '#f2e6c9', '#1d4ed8'], f: v => pct(v, 0) },
  pov: { n: 'Poverty', v: r => r.pov, lo: 0, hi: 40, st: ['#fff4c2', '#f59e0b', '#9f1239'], f: v => pct(v) },
  unrest: { n: 'Unrest', v: r => r.unrest, lo: 0, hi: 80, st: ['#e7f0de', '#f59e0b', '#7f1d1d'], f: v => v.toFixed(0) },
  ins: { n: 'Armed groups', v: r => insSum(r), lo: 0, hi: 60, st: ['#eef1f6', '#f0a35e', '#7c2d12'], f: v => v.toFixed(0) },
  dev: { n: 'Development', v: r => r.dev, lo: 20, hi: 90, st: ['#e8f0ff', '#6b9cf0', '#0b2a6f'], f: v => v.toFixed(0) },
  gov: { n: 'Governors', v: r => r.gov.rel, lo: -60, hi: 60, st: ['#c8102e', '#e9e5dc', '#1d4ed8'], f: v => relLabel(v) }
};
function buildOverlays() {
  $('#overlays').innerHTML = Object.entries(OVLS).map(([k, o]) => `<button data-a="ovl" data-x="${k}" class="${OVL === k ? 'on' : ''}">${o.n}</button>`).join('');
}
function hex(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
function colorAt(st, t) {
  t = clamp(t, 0, 1) * (st.length - 1); const i = Math.min(st.length - 2, Math.floor(t)); const f = t - i;
  const a = hex(st[i]), b = hex(st[i + 1]);
  return `rgb(${a.map((x, k) => Math.round(x + (b[k] - x) * f)).join(',')})`;
}
function buildMap() {
  const m = MAPS[S.cid];
  const svg = $('#map'); svg.setAttribute('viewBox', m.vb); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const [, , W] = m.vb.split(' ').map(Number);
  const k = W / 740;
  svg.innerHTML = `<g id="mreg">${S.regions.map(r => `<path data-r="${r.id}" d="${m.r[r.id].d}"/>`).join('')}</g>
    <g id="mdis"></g>
    <g>${S.cities.map(c => { const p = m.c[c.id]; return p ? `<circle class="city" data-c="${c.id}" cx="${p[0]}" cy="${p[1]}" r="${6 * k}"/><text class="cityl" ${c.la ? 'text-anchor="end"' : ''} x="${p[0] + (c.la ? -9 : 9) * k}" y="${p[1] + 5 * k}" style="font-size:${15 * k}px">${esc(c.n)}</text>` : ''; }).join('')}</g>
    <g>${S.regions.map(r => { const l0 = m.r[r.id].l; if (!l0) return ''; const near = Object.values(m.c).some(p => Math.hypot(p[0] - l0[0], p[1] - l0[1]) < 26 * k); const l = [l0[0], l0[1] - (near ? 16 * k : 0)]; return l ? `<text class="lbl" text-anchor="middle" x="${l[0]}" y="${l[1]}" style="font-size:${14 * k}px">${esc(r.s)}</text>` : ''; }).join('')}</g>`;
}
function renderMap() {
  const o = OVLS[OVL];
  document.querySelectorAll('#mreg path').forEach(p => {
    const r = reg(p.dataset.r);
    p.style.fill = colorAt(o.st, (o.v(r) - o.lo) / (o.hi - o.lo));
    p.classList.toggle('sel', SEL === r.id);
  });
  const sel = document.querySelector('#mreg .sel'); if (sel) sel.parentNode.appendChild(sel);
  const m = MAPS[S.cid]; const k = +m.vb.split(' ')[2] / 740;
  $('#mdis').innerHTML = S.regions.filter(r => r.dis > 0 || r.ml > 0).map(r => { const l = m.r[r.id].l; return l ? `<circle class="dis" cx="${l[0] + 14 * k}" cy="${l[1] - 16 * k}" r="${6 * k}"/>` : ''; }).join('');
  $('#legend').innerHTML = `<b>${o.n}</b><div class="bar" style="background:linear-gradient(90deg,${o.st.join(',')})"></div><div class="ends"><span>${OVL === 'gov' ? 'Rival' : OVL === 'appr' ? pct(o.lo, 0) : o.lo}</span><span>${OVL === 'gov' ? 'Ally' : OVL === 'appr' ? pct(o.hi, 0) : o.hi + '+'}</span></div>${S.regions.some(r => r.dis > 0 || r.ml > 0) ? '<div class="mut" style="margin-top:4px"><span style="color:var(--red)">●</span> Disaster or martial law</div>' : ''}`;
}
const mapEl = $('#map');
mapEl.addEventListener('mousemove', e => {
  const p = e.target.closest('[data-r],[data-c]'); const tip = $('#tip');
  if (!p) { tip.hidden = true; return; }
  const box = $('.mapwrap').getBoundingClientRect();
  if (p.dataset.r) {
    const r = reg(p.dataset.r);
    tip.innerHTML = `<b>${esc(r.n)}</b><br>${OVLS[OVL].n}: ${OVLS[OVL].f(OVLS[OVL].v(r))}${OVL !== 'appr' ? `<br>Approval: ${pct(r.appr, 0)}` : ''}<br><span class="mut">Gov. ${esc(r.gov.n)}</span>`;
  } else {
    const c = S.cities.find(x => x.id === p.dataset.c);
    tip.innerHTML = `<b>${esc(c.n)}</b><br>Mayor ${esc(c.mayor.n)} · ${relLabel(c.mayor.rel)}<br><span class="mut">${esc(c.issue)}</span>`;
  }
  tip.hidden = false;
  const x = e.clientX - box.left + 14, y = e.clientY - box.top + 14;
  tip.style.left = Math.min(x, box.width - 250) + 'px'; tip.style.top = Math.min(y, box.height - 90) + 'px';
});
mapEl.addEventListener('mouseleave', () => { $('#tip').hidden = true; });
mapEl.addEventListener('click', e => {
  const p = e.target.closest('[data-r],[data-c]'); if (!p) return;
  SEL = p.dataset.r || S.cities.find(x => x.id === p.dataset.c).r;
  TAB = 'rg'; buildTabs(); render();
  if (innerWidth <= 900) $('.panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ---------- top bar ----------
function renderTop() {
  $('#t-country').textContent = C().n;
  $('#t-leader').textContent = `${sysInfo().title} ${S.name}`;
  $('#t-date').textContent = dstr(S.date);
  const items = [
    ['Approval', pct(S.approval, 0), S.approval < 35],
    ['Treasury', fm(S.cash), S.cash < 1],
    ['Political capital', Math.floor(S.pc)],
    ['Growth', pct(S.growth), S.growth < 2],
    ['Inflation', pct(S.infl), S.infl > 5]
  ];
  $('#t-stats').innerHTML = items.map(([a, b, w]) => `<div class="chip ${w ? 'warn' : ''}"><small>${a}</small><b>${b}</b></div>`).join('');
  document.querySelectorAll('.speeds button').forEach(b => b.classList.toggle('on', +b.dataset.sp === S.speed));
}
function setSpeed(x) { if (!S) return; S.speed = x; document.querySelectorAll('.speeds button').forEach(b => b.classList.toggle('on', +b.dataset.sp === x)); }
document.querySelectorAll('.speeds button').forEach(b => b.onclick = () => { if (!modalOpen && !S.over) setSpeed(+b.dataset.sp); });
document.addEventListener('keydown', e => {
  if ($('#game').hidden || modalOpen || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === ' ') { e.preventDefault(); setSpeed(S.speed ? 0 : (prevSpeed || 1)); if (S.speed) prevSpeed = S.speed; }
  if (['1', '2', '3'].includes(e.key)) { setSpeed(+e.key); prevSpeed = +e.key; }
});

function render() {
  if (!S || $('#game').hidden) return;
  renderTop(); renderMap(); renderPane();
}
function renderPane(force) {
  const ae = document.activeElement;
  if (!force && ae && $('#pane').contains(ae) && (ae.type === 'range' || ae.tagName === 'SELECT')) return;
  const y = $('#pane').scrollTop;
  $('#pane').innerHTML = ({ ov: paneOverview, rg: paneRegion, ec: paneEconomy, gv: paneGov, cg: paneCongress, sc: paneSecurity, wd: paneWorld, nw: paneNews })[TAB]();
  $('#pane').scrollTop = y;
}

// ---------- panes ----------
function spark(vals, color, h = 56) {
  if (vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), rg = mx - mn || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * 100).toFixed(2)},${(28 - (v - mn) / rg * 26).toFixed(2)}`).join(' ');
  return `<svg class="spark" style="height:${h}px" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
function alerts() {
  const a = [];
  const add = (t, y) => a.push(`<div class="alert ${y ? 'y' : ''}">${t}</div>`);
  if (S.impeach) add(`Impeachment: ${S.impeach.stage === 'house' ? 'House' : 'Senate'} vote in ${S.impeach.days} days.`);
  if (S.infl > 5) add(`Inflation is ${pct(S.infl)}. Prices are hurting families.`);
  if (S.growth < 2) add(`The economy is stalling at ${pct(S.growth)} growth.`);
  if (balancePct() < -6) add(`The deficit is ${pct(-balancePct())} of GDP. Debt is piling up.`);
  if (debtPct() > 80) add(`Debt is ${pct(debtPct(), 0)} of GDP; credit rating ${rating()}.`);
  if (S.mil.loyalty < 40) add(`Military loyalty is only ${S.mil.loyalty.toFixed(0)}. Coup risk is rising.`);
  if (S.scandal > 35) add(`Scandal pressure is high (${S.scandal.toFixed(0)}). Watch out for impeachment.`);
  if (coalSeats('house') <= chamberSize('house') / 2) add(`Your coalition lacks a majority in the ${S.chambers[0].n}.`);
  S.regions.filter(r => r.unrest > 60).forEach(r => add(`Unrest is boiling in ${r.n} (${r.unrest.toFixed(0)}).`));
  if (S.sea && S.sea.t > 75) add(`Tension in the ${S.sea.n} is dangerous (${S.sea.t.toFixed(0)}).`);
  if (S.cash < 1) add('The treasury is nearly empty. New spending will be borrowed.', 1);
  if (S.pc >= 150) add(`You have ${Math.floor(S.pc)} political capital. Spend it on bills and reforms.`, 1);
  const e = S.elec; const mo = (e.y - S.date.y) * 12 + e.m - S.date.m;
  if (mo <= 6 && mo >= 0) add(`${e.type === 'mid' ? 'Midterm elections' : e.type === 'congress' ? 'Party Congress' : 'General elections'} in ${mo} month${mo === 1 ? '' : 's'}.`, 1);
  return a.join('') || '<p class="mut">No urgent problems. Use the calm to push your agenda.</p>';
}
function paneOverview() {
  const h = S.hist;
  const ga = (S.gdp * 1000 / S.pop);
  const goals = SCENARIOS.filter(s => !s.need || s.need(C()));
  const sc = S.mode === 'scenario' ? SCENARIOS.find(x => x.id === S.scen) : null;
  return `<div class="hero"><div><div class="big-n">${pct(S.approval, 0)}</div><small class="mut">national approval</small></div><div style="flex:1">${spark(h.map(x => x.a), 'var(--red)')}</div></div>
  ${sc ? `<div class="box"><b>Scenario: ${sc.n}</b><br><small>${sc.d} Deadline: ${MON[(scenDeadline() - 1) % 12]} ${Math.floor((scenDeadline() - 1) / 12)}.</small></div>` : ''}
  <div class="box"><b>Opposition leader:</b> ${esc(S.opp.n)} (${esc(party(S.opp.p)?.n || '')}) · popularity ${S.opp.pop.toFixed(0)}${S.agenda ? `<br><b>Your agenda this year:</b> ${({ econ: 'jobs and the economy', pov: 'fighting poverty', corr: 'war on corruption', sec: 'peace, order and sovereignty' })[S.agenda]}` : ''}</div>
  <h3>Situation</h3>${alerts()}
  <h3>Economy</h3>
  <div class="kpis">
    <div class="kpi"><small>GDP</small><b>${fm(S.gdp)}</b></div>
    <div class="kpi"><small>Per person</small><b>US$${Math.round(ga).toLocaleString()}</b></div>
    <div class="kpi"><small>Growth</small><b>${pct(S.growth)}</b></div>
    <div class="kpi"><small>Inflation</small><b>${pct(S.infl)}</b></div>
    <div class="kpi"><small>Unemployment</small><b>${pct(S.unemp)}</b></div>
    <div class="kpi"><small>Poverty</small><b>${pct(natPov(S))}</b></div>
    <div class="kpi"><small>Debt / GDP</small><b>${pct(debtPct(), 0)}</b></div>
    <div class="kpi"><small>Budget balance</small><b class="${balancePct() < -4 ? 'bad' : ''}">${pct(balancePct())}</b></div>
    <div class="kpi"><small>Credit rating</small><b>${rating()}</b></div>
  </div>
  <div class="bar2" style="margin-top:8px"><span>Growth trend</span>${spark(h.map(x => x.g), 'var(--navy2)', 34)}<span>${pct(S.growth)}</span></div>
  <div class="bar2"><span>Inflation trend</span>${spark(h.map(x => x.i), '#d9a400', 34)}<span>${pct(S.infl)}</span></div>
  <h3>Sectors <small>satisfaction</small></h3>
  ${Object.entries(S.groups).map(([k, v]) => `<div class="bar2"><span>${k === 'church' && S.cid !== 'PHL' ? 'Religious leaders' : GROUPS[k]}</span>${meter(v, v < 35 ? 'r' : v > 60 ? 'g' : '')}<span>${v.toFixed(0)}</span></div>`).join('')}
  <h3>National goals</h3>
  ${goals.map(g => `<div class="row"><div class="l"><b>${S.seen['goal_' + g.id] ? '✓ ' : ''}${g.n}</b><small>${g.d}</small></div>${S.seen['goal_' + g.id] ? `<span class="pill ally">${S.seen['goal_' + g.id]}</span>` : '<span class="pill">Open</span>'}</div>`).join('')}
  <h3>Latest news</h3>${S.news.slice(0, 6).map(newsItem).join('')}`;
}
const newsItem = n => `<div class="news ${n.k}"><time>${n.d}</time>${esc(n.t)}</div>`;
function paneNews() { return `<h2>News</h2><p class="mut">Everything that happened during your administration.</p>${S.news.map(newsItem).join('')}`; }

function projMonths(P) { return Math.round(P.mo * (1.35 - (S.cabinet.infra?.comp || 5) * .05)); }
function projList(where, kind) {
  const busy = where.proj.map(p => p.id);
  const urban = kind === 'city' ? ['rail', 'flood', 'airport', 'port', 'hosp', 'housing', 'ecozone', 'univ'] : null;
  const prog = where.proj.map(p => { const P = PROJECTS.find(x => x.id === p.id); return `<div class="row"><div class="l"><b>${P.n}</b><small>${Math.ceil(p.left / 30)} months left</small><div class="prog"><i style="width:${(1 - p.left / p.tot) * 100}%"></i></div></div></div>`; }).join('');
  const avail = PROJECTS.filter(P => !busy.includes(P.id) && !where.built.includes(P.id) && (!urban || urban.includes(P.id)));
  const fxs = P => [P.gr && `growth +${P.gr}`, P.dev && `development +${P.dev}`, P.pov && `poverty ${P.pov}`, P.res && 'flood protection', P.idx && Object.keys(P.idx)[0]].filter(Boolean).join(', ');
  return `${prog}${where.built.length ? `<p class="mut" style="font-size:14px">Built: ${where.built.map(id => PROJECTS.find(x => x.id === id).n).join(', ')}</p>` : ''}
  ${avail.map(P => `<div class="row"><div class="l"><b>${P.n}</b><small>${fm(P.c)} · ${projMonths(P)} months · ${fxs(P)}</small></div><button class="btn" data-a="build" data-x="${kind}|${where.id}|${P.id}">Build</button></div>`).join('')}`;
}
function paneRegion() {
  if (!SEL) {
    return `<h2>Regions</h2><p class="mut">Click a region on the map or in this table.</p>
    <table class="t"><thead><tr><th>Region</th><th class="n">Approval</th><th class="n">Poverty</th><th class="n">Unrest</th></tr></thead><tbody>
    ${S.regions.slice().sort((a, b) => a.appr - b.appr).map(r => `<tr class="click" data-a="sel" data-x="${r.id}"><td>${esc(r.n)}</td><td class="n">${pct(r.appr, 0)}</td><td class="n">${pct(r.pov)}</td><td class="n">${r.unrest.toFixed(0)}</td></tr>`).join('')}</tbody></table>`;
  }
  const r = reg(SEL); const g = r.gov; const gp = party(g.p);
  const ins = Object.entries(r.ins).filter(([k, v]) => v > 0);
  const cities = S.cities.filter(c => c.r === r.id);
  const gpp = r.gdpS * S.gdp * 1000 / r.pop;
  return `<div class="btns" style="margin:0 0 8px"><button class="btn" data-a="sel" data-x="">← All regions</button></div>
  <h2>${esc(r.n)}</h2><p class="mut">${r.pop.toFixed(1)} million people · ${pct(r.gdpS * 100)} of the economy${r.id === S.home ? ' · your home region' : ''}</p>
  ${r.dis > 0 ? `<div class="alert">Recovering from a disaster.</div>` : ''}${r.ml > 0 ? `<div class="alert">Under martial law: ${r.ml} days left.</div>` : ''}
  <div class="kpis">
    <div class="kpi"><small>Approval</small><b>${pct(r.appr, 0)}</b></div>
    <div class="kpi"><small>Poverty</small><b>${pct(r.pov)}</b></div>
    <div class="kpi"><small>Per person</small><b>US$${Math.round(gpp).toLocaleString()}</b></div>
    <div class="kpi"><small>Development</small><b>${r.dev.toFixed(0)}</b></div>
    <div class="kpi"><small>Unrest</small><b class="${r.unrest > 60 ? 'bad' : ''}">${r.unrest.toFixed(0)}</b></div>
    <div class="kpi"><small>Disaster prep</small><b>${Math.min(99, S.idx.drr + r.resB).toFixed(0)}</b></div>
  </div>
  <div class="btns"><button class="btn p" data-a="visit" data-x="${r.id}" ${cd('visit' + r.id) || S.pc < 5 ? 'disabled' : ''}>Visit region · 5 PC</button>${cd('visit' + r.id) ? `<small class="mut">Next visit in ${cdLeft('visit' + r.id)} days</small>` : ''}</div>
  <h3>Governor</h3>
  <div class="box"><b>${esc(g.n)}</b> <span class="pill ${relCls(g.rel)}">${relLabel(g.rel)}</span> <span class="pill" style="border-color:${gp?.c}">${esc(gp?.n || 'Independent')}</span>${g.dyn ? ' <span class="pill">Political dynasty</span>' : ''}
    <div class="bar2"><span>Relationship</span>${meter((g.rel + 100) / 2, g.rel < -20 ? 'r' : '')}<span>${g.rel.toFixed(0)}</span></div>
    <div class="btns"><button class="btn" data-a="meetGov" data-x="${r.id}" ${S.pc < 4 ? 'disabled' : ''}>Meet · 4 PC</button><button class="btn" data-a="fundGov" data-x="${r.id}">Special fund · ${fm(.05)}</button><button class="btn" data-a="probeGov" data-x="${r.id}" ${S.pc < 12 ? 'disabled' : ''}>Investigate · 12 PC</button></div></div>
  ${ins.length ? `<h3>Armed groups</h3>${ins.map(([k, v]) => `<div class="bar2"><span>${C().ins[k]}</span>${meter(v, 'r')}<span>${v.toFixed(0)}</span></div>`).join('')}
    <div class="btns"><button class="btn" data-a="milop" data-x="${r.id}" ${cd('op' + r.id) || S.pc < 5 ? 'disabled' : ''}>Military operation · 5 PC</button><button class="btn w" data-a="martial" data-x="${r.id}" ${r.ml > 0 || S.pc < 30 ? 'disabled' : ''}>Declare martial law · 30 PC</button></div>` : ''}
  ${cities.length ? `<h3>Cities</h3>${cities.map(c => `<div class="box"><b>${esc(c.n)}</b> <small class="mut">${c.pop} M · ${esc(c.issue)}</small><br><small>Mayor ${esc(c.mayor.n)} (${esc(party(c.mayor.p)?.n || 'Independent')})</small> <span class="pill ${relCls(c.mayor.rel)}">${relLabel(c.mayor.rel)}</span>
     <div class="btns"><button class="btn" data-a="meetMayor" data-x="${c.id}" ${S.pc < 3 ? 'disabled' : ''}>Meet mayor · 3 PC</button></div>
     <details><summary style="cursor:pointer;margin-top:6px;font-weight:600">City projects</summary>${projList(c, 'city')}</details></div>`).join('')}` : ''}
  <h3>Regional projects <small>paid from the treasury; borrowed if empty</small></h3>${projList(r, 'reg')}`;
}

function paneEconomy() {
  const c = C();
  if (!taxDraft) taxDraft = { ...S.tax };
  const td = taxDraft; const changed = Object.keys(td).some(k => td[k] !== S.tax[k]);
  const fc = changed ? taxForecast() : null;
  const T = [['inc', 'Income tax', 0, 45], ['corp', 'Corporate tax', 0, 40], ['vat', 'Value-added tax', 0, 25], ['tar', 'Import tariffs', 0, 25]];
  return `<h2>Economy & budget</h2><p class="mut">Spending changes take effect now. Tax changes must pass ${esc(legisName())}.</p>
  <div class="kpis">
    <div class="kpi"><small>Revenue</small><b>${pct(revPct())}</b><small>of GDP</small></div>
    <div class="kpi"><small>Spending</small><b>${pct(spendPct())}</b><small>of GDP</small></div>
    <div class="kpi"><small>Interest</small><b>${pct(interestPct())}</b><small>${pct(rate())} rate</small></div>
    <div class="kpi"><small>Balance</small><b id="ec-bal" class="${balancePct() < -4 ? 'bad' : ''}">${pct(balancePct())}</b><small id="ec-bal2">${fm(S.gdp * balancePct() / 100 / 12)}/month</small></div>
    <div class="kpi"><small>Treasury</small><b>${fm(S.cash)}</b></div>
    <div class="kpi"><small>Debt</small><b>${fm(S.debt)}</b><small>${pct(debtPct(), 0)} of GDP · ${rating()}</small></div>
  </div>
  <div class="btns"><button class="btn" data-a="bonds">Issue bonds · +${fm(S.gdp * .01)}</button><button class="btn" data-a="repay" ${S.cash < S.gdp * .01 ? 'disabled' : ''}>Repay debt · −${fm(S.gdp * .01)}</button></div>
  <h3>Taxes <small>current → proposed</small></h3>
  ${S.taxBill ? `<div class="box">A tax reform package is in the ${esc(S.chambers.find(x => x.id === S.taxBill.st).n)}: vote in ${S.taxBill.days} days.</div>` : ''}
  ${T.map(([k, n, a, b]) => `<div class="slider"><span>${n}</span><input type="range" min="${a}" max="${b}" step="1" value="${td[k]}" data-tax="${k}" ${S.taxBill ? 'disabled' : ''} aria-label="${n}"><output>${td[k]}%</output><small>now ${S.tax[k]}% · start ${c.tax[k]}%</small></div>`).join('')}
  ${changed && !S.taxBill ? `<div class="box">Revenue would be about <b>${pct(fc.rev)}</b> of GDP (now ${pct(revPct())}). Forecast support in the ${esc(S.chambers[0].n)}: <b>${pct(fc.yes * 100, 0)}</b>.
    <div class="btns"><button class="btn p" data-a="taxSend">Send to ${esc(legisName())} · 10 PC</button><button class="btn" data-a="taxReset">Reset</button></div></div>` : ''}
  <h3>National budget <small>share of spending · % of baseline funding</small></h3>
  <div class="slider"><span><b>Total spending</b></span><input type="range" min="8" max="40" step=".5" value="${S.spend}" data-spend="1" aria-label="Total spending"><output>${pct(S.spend)}</output><small>of GDP (start ${c.spend}%)${S.mods.spend ? `, plus ${pct(S.mods.spend, 2)} from laws` : ''}${S.eos.austerity ? ', minus 6% austerity' : ''}</small></div>
  ${DEPTS.map(([k, n]) => `<div class="slider"><span>${n}</span><input type="range" min="0" max="45" step="1" value="${S.alloc[k]}" data-alloc="${k}" aria-label="${n}"><output id="o-${k}">${pct(allocShare(k) * 100, 0)}</output><small id="f-${k}">${Math.round(fund(k) * 100)}% of baseline funding</small></div>`).join('')}
  <h3>National indicators</h3>
  ${[['edu', 'Education'], ['health', 'Health care'], ['infra', 'Infrastructure'], ['order', 'Public order'], ['drr', 'Disaster preparedness'], ['food', 'Food security'], ['press', 'Press freedom'], ['corr', 'Corruption']].map(([k, n]) => `<div class="bar2"><span>${n}</span>${meter(S.idx[k], k === 'corr' ? 'r' : '')}<span>${S.idx[k].toFixed(0)}</span></div>`).join('')}
  <p class="mut" style="font-size:14px">Indicators move slowly toward what your budget, ministers and laws support. Corruption leaks money from every department.</p>`;
}
function taxForecast() {
  const old = S.tax; S.tax = taxDraft; const rev = revPct(); S.tax = old;
  const up = rev > revPct();
  const ide = up ? -.8 : .8;
  const extra = -(taxDraft.vat - S.tax.vat) * 2.5 - Math.max(0, rev - revPct()) * 3;
  return { rev, ide, extra, yes: forecast(S.chambers[0].id, ide, {}, 0, extra) };
}
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.tax) { taxDraft[t.dataset.tax] = +t.value; t.nextElementSibling.textContent = t.value + '%'; }
  if (t.dataset.spend) { S.spend = +t.value; t.nextElementSibling.textContent = pct(S.spend); liveBudget(); }
  if (t.dataset.alloc) { S.alloc[t.dataset.alloc] = +t.value; liveBudget(); }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset.tax) renderPane(true); if (t.dataset.tax || t.dataset.spend || t.dataset.alloc) renderTop(); });
function liveBudget() {
  DEPTS.forEach(([k]) => { const o = $('#o-' + k), f = $('#f-' + k); if (o) o.textContent = pct(allocShare(k) * 100, 0); if (f) f.textContent = `${Math.round(fund(k) * 100)}% of baseline funding`; });
  const b = $('#ec-bal'); if (b) { b.textContent = pct(balancePct()); $('#ec-bal2').textContent = `${fm(S.gdp * balancePct() / 100 / 12)}/month`; }
}

function paneGov() {
  const c = C(); const si = sysInfo();
  const e = S.elec;
  const elName = e.type === 'mid' ? 'Midterm elections' : e.type === 'congress' ? 'Party Congress' : si.parl ? 'General election' : 'Presidential election';
  let cha = '';
  if (c.cha) {
    if (S.cha) {
      const ch = S.cha;
      cha = `<div class="box"><b>Charter change in progress</b><br>Proposal: ${SYSTEMS[ch.sys].n}, ${ch.limit === 0 ? 'no term limit' : ch.limit === 1 ? 'single term' : ch.limit + ' terms'}.<br>
       Stage: ${ch.stage === 'congress' ? 'Constituent Assembly vote' : ch.stage === 'concon' ? 'Constitutional Convention drafting' : 'Plebiscite campaign'} · ${ch.days} days left.
       ${ch.stage === 'pleb' ? `<br>Plebiscite forecast: <b>${pct(chaYes(), 0)} yes</b><div class="btns"><button class="btn p" data-a="chaCamp" ${S.pc < 10 ? 'disabled' : ''}>Campaign · 10 PC (+3%)</button></div>` : ''}</div>`;
    } else {
      const opts = ['presidential', 'fedpres', 'parl', 'fedparl'];
      const conass = S.chambers.map(ch => forecast(ch.id, 0, {}, 0, (S.approval - 50) * .2 - 4));
      cha = `<div class="box"><b>Charter change</b><p style="font-size:14px">Amend the constitution: change the system of government or the term limit. Needs three-fourths of ${esc(legisName())} (Constituent Assembly) or an elected convention, then a majority in a national plebiscite.</p>
        <label class="field">New system<select id="cha-sys">${opts.map(o => `<option value="${o}" ${o === S.sys ? 'selected' : ''}>${SYSTEMS[o].n}</option>`).join('')}</select></label>
        <label class="field" style="margin-top:6px">Term limit for the leader<select id="cha-lim"><option value="1" ${S.limit === 1 ? 'selected' : ''}>Single term</option><option value="2" ${S.limit === 2 ? 'selected' : ''}>Two terms</option><option value="0" ${S.limit === 0 ? 'selected' : ''}>No limit</option></select></label>
        <p style="font-size:14px;margin-top:8px">Constituent Assembly support now: ${conass.map((v, i) => `${S.chambers[i].n} ${pct(v * 100, 0)}`).join(', ')} (75% needed).</p>
        <div class="btns"><button class="btn p" data-a="chaStart" data-x="conass" ${S.pc < 40 ? 'disabled' : ''}>Constituent Assembly · 40 PC</button><button class="btn" data-a="chaStart" data-x="concon" ${S.pc < 25 ? 'disabled' : ''}>Convention · 25 PC + ${fm(.3)}</button></div></div>`;
    }
  }
  return `<h2>Government</h2>
  <div class="box"><b>${si.n}</b><br>${si.title} ${esc(S.name)} · term ${S.termNo}${S.limit ? ` of ${S.limit}` : ''} (${c.term} years)<br>
   Next: <b>${elName}</b>, ${MON[e.m - 1]} ${e.y}${S.mode === 'sandbox' ? ' · Sandbox: you cannot be removed' : ''}</div>
  ${cha}
  <h3>Cabinet <small>competence · loyalty · integrity</small></h3>
  ${POSTS.map(p => { const m = S.cabinet[p.id]; return `<div class="row"><div class="l"><b>${p.n}</b><small>${esc(m.n)} · ${esc(party(m.p)?.n || 'Technocrat')}${p.fx ? ' · ' + p.fx : ''}</small><span class="pips" title="Competence ${m.comp}">${pips(m.comp)}</span> <span class="pips" title="Loyalty ${m.loy}">${pips(m.loy)}</span> <span class="pips ${m.integ <= 4 ? 'bad' : ''}" title="Integrity ${m.integ}">${pips(m.integ)}</span></div><button class="btn" data-a="appoint" data-x="${p.id}">Replace</button></div>`; }).join('')}
  <h3>Executive orders <small>no vote needed</small></h3>
  ${EOS.map(e => `<div class="row"><div class="l"><b>${e.n}</b><small>${e.d}</small></div>${S.eos[e.id] ? `<button class="btn" data-a="eo" data-x="${e.id}">Revoke</button>` : `<button class="btn p" data-a="eo" data-x="${e.id}" ${S.pc < e.pc ? 'disabled' : ''}>Sign · ${e.pc} PC</button>`}</div>`).join('')}`;
}

function billRow(B) {
  const st = S.bills[B.id];
  const ch0 = S.chambers[0].id;
  const f0 = forecast(ch0, B.ide, B.opp, 0), f1 = forecast(ch0, B.ide, B.opp, 20);
  const fs = S.chambers[1] ? ` · ${S.chambers[1].n}: ${pct(forecast(S.chambers[1].id, B.ide, B.opp, 0) * 100, 0)}` : '';
  const ideo = B.ide <= -1 ? 'Left' : B.ide < -.3 ? 'Centre-left' : B.ide <= .3 ? 'Centre' : B.ide < 1 ? 'Centre-right' : 'Right';
  if (st && (st.st === 'house' || st.st === 'senate')) return `<div class="row"><div class="l"><b>${st.repeal ? 'Repeal: ' : ''}${B.n}</b><small>In the ${esc(S.chambers.find(x => x.id === st.st).n)} · vote in ${st.days} days${st.urgent ? ' · urgent' : ''}</small></div></div>`;
  const cool = st && st.st === 'failed' && st.until > S.day;
  return `<div class="row"><div class="l"><b>${B.n}</b><small>${B.d} <span class="pill">${ideo}</span><br>Support: ${S.chambers[0].n} ${pct(f0 * 100, 0)}${fs}${cool ? ` · can refile in ${st.until - S.day} days` : ''}</small></div>
   <div class="btns" style="flex-direction:column"><button class="btn" data-a="file" data-x="${B.id}|0" ${cool || S.pc < 5 ? 'disabled' : ''}>File · 5 PC</button><button class="btn p" data-a="file" data-x="${B.id}|1" ${cool || S.pc < 35 ? 'disabled' : ''} title="Certify urgent and lobby hard: ${pct(f1 * 100, 0)} support">Push · 35 PC</button></div></div>`;
}
function paneCongress() {
  const c = C();
  const avail = BILLS.filter(b => (!b.only || b.only.includes(S.cid)) && !S.laws.includes(b.id));
  const active = avail.filter(b => ['house', 'senate'].includes(S.bills[b.id]?.st));
  const rest = avail.filter(b => !active.includes(b));
  const repealing = S.laws.filter(id => ['house', 'senate'].includes(S.bills[id]?.st));
  return `<h2>${esc(legisName())}</h2><p class="mut">Bills need a majority in each chamber. Coalition parties and good relations bring votes; “Push” certifies a bill urgent and spends capital lobbying.</p>
  ${S.chambers.map(ch => { const n = ch.seats; return `<h3>${esc(ch.n)} <small>${coalSeats(ch.id)} of ${n} with you</small></h3><div class="seats">${S.parties.slice().sort((a, b) => b.coal - a.coal).map(p => `<i title="${esc(p.n)}: ${p.seats[ch.id]}" style="width:${p.seats[ch.id] / n * 100}%;background:${p.c};opacity:${p.coal ? 1 : .55}"></i>`).join('')}<span class="half"></span></div>`; }).join('')}
  <h3>Parties</h3>
  ${S.parties.map(p => `<div class="row"><div class="l"><b><span style="color:${p.c}">■</span> ${esc(p.n)}${p.id === 'you' ? ' (yours)' : ''}</b><small>${S.chambers.map(ch => `${p.seats[ch.id]} ${ch.id === 'house' ? 'seats' : 'senators'}`).join(' · ')} · ${p.ide <= -1 ? 'left' : p.ide < -.3 ? 'centre-left' : p.ide <= .3 ? 'centre' : p.ide < 1 ? 'centre-right' : 'right'}${p.pork ? ' · wants local funds' : ''}${p.coal && p.id !== 'you' ? ' · <b>in coalition</b>' : ''}</small>${p.id !== 'you' ? `<div class="bar2"><span>Relations</span>${meter((p.rel + 100) / 2, p.rel < 0 ? 'r' : '')}<span>${p.rel.toFixed(0)}</span></div>` : ''}</div>
   ${p.id === 'you' ? '' : `<div class="btns" style="flex-direction:column">${p.coal ? `<button class="btn" data-a="expel" data-x="${p.id}">Drop</button>` : `<button class="btn p" data-a="invite" data-x="${p.id}" ${p.rel < 40 || S.pc < 15 ? 'disabled' : ''} title="Needs relations 40+">Invite · 15 PC</button>`}<button class="btn" data-a="meetParty" data-x="${p.id}" ${S.pc < 5 ? 'disabled' : ''}>Meet · 5 PC</button><button class="btn" data-a="pork" data-x="${p.id}">Pork · ${fm(.08)}</button></div>`}</div>`).join('')}
  ${active.length || repealing.length ? `<h3>Bills in progress</h3>${active.map(billRow).join('')}${repealing.map(id => `<div class="row"><div class="l"><b>Repeal: ${BILLS.find(b => b.id === id).n}</b><small>vote in ${S.bills[id].days} days</small></div></div>`).join('')}` : ''}
  <h3>Bills you can file</h3>${rest.map(billRow).join('')}
  <h3>Laws enacted <small>${S.laws.length}</small></h3>${S.laws.length ? S.laws.map(id => { const B = BILLS.find(b => b.id === id); return `<div class="row"><div class="l"><b>${B.n}</b></div>${S.bills[id]?.repeal ? '' : `<button class="btn" data-a="repeal" data-x="${id}" ${S.pc < 25 ? 'disabled' : ''}>Repeal · 25 PC</button>`}</div>`; }).join('') : '<p class="mut">None yet.</p>'}
  ${BILLS.filter(b => S.bills[b.id]?.st === 'struck').map(b => `<p class="bad" style="font-size:14px">Struck down by the Supreme Court: ${b.n}</p>`).join('')}`;
}

function paneSecurity() {
  const c = C(); const ins = Object.keys(c.ins);
  const totIns = k => sum(S.regions.map(r => r.ins[k] || 0));
  const sea = S.sea;
  return `<h2>Security</h2>
  <h3>Armed forces <small>defense funding ${Math.round(fund('def') * 100)}% of baseline</small></h3>
  ${[['army', 'Army'], ['navy', 'Navy'], ['air', 'Air force'], ['loyalty', 'Loyalty to you']].map(([k, n]) => `<div class="bar2"><span>${n}</span>${meter(S.mil[k], k === 'loyalty' && S.mil[k] < 40 ? 'r' : '')}<span>${S.mil[k].toFixed(0)}</span></div>`).join('')}
  <div class="bar2"><span>Public order</span>${meter(S.idx.order)}<span>${S.idx.order.toFixed(0)}</span></div>
  <h3>Procurement</h3>
  ${S.arms.map(a => `<div class="row"><div class="l"><b>${ARMS.find(x => x.id === a.id).n}</b><small>arrives in ${Math.ceil(a.left / 30)} months</small></div></div>`).join('')}
  ${ARMS.map(A => `<div class="row"><div class="l"><b>${A.n}</b><small>${fm(A.c)} · ${A.mo} months · ${Object.entries(A.b).map(([k, v]) => `${k} +${v}`).join(', ')}</small></div><button class="btn" data-a="buy" data-x="${A.id}">Buy</button></div>`).join('')}
  ${ins.length ? `<h3>Internal conflicts</h3>${ins.map(k => { const t = S.talks[k]; return `<div class="box"><b>${c.ins[k]}</b> <small class="mut">total strength ${totIns(k).toFixed(0)}</small>
    ${t ? `<br><small>Peace talks: ${Math.min(100, t.p).toFixed(0)}%. Military operations slow the talks.</small><div class="prog"><i style="width:${Math.min(100, t.p)}%"></i></div>` : totIns(k) > 0 ? `<div class="btns"><button class="btn p" data-a="talks" data-x="${k}" ${S.pc < 15 ? 'disabled' : ''}>Open peace talks · 15 PC</button></div>` : '<br><small class="good">Defeated or at peace.</small>'}</div>`; }).join('')}
    <table class="t"><thead><tr><th>Region</th>${ins.map(k => `<th class="n">${c.ins[k].split(' ')[0]}</th>`).join('')}<th></th></tr></thead><tbody>
    ${S.regions.filter(r => insSum(r) > 0).map(r => `<tr><td>${esc(r.s)}${r.ml > 0 ? ' <span class="pill rival">ML</span>' : ''}</td>${ins.map(k => `<td class="n">${(r.ins[k] || 0).toFixed(0)}</td>`).join('')}<td class="n"><button class="btn" data-a="milop" data-x="${r.id}" ${cd('op' + r.id) || S.pc < 5 ? 'disabled' : ''}>Operation</button></td></tr>`).join('')}</tbody></table>` : ''}
  ${sea ? `<h3>${sea.n}</h3>
    <div class="bar2"><span>Tension</span>${meter(sea.t, sea.t > 70 ? 'r' : 'y')}<span>${sea.t.toFixed(0)}</span></div>
    <div class="bar2"><span>Your presence</span>${meter(sea.p)}<span>${sea.p.toFixed(0)}</span></div>
    <div class="bar2"><span>Relations: ${PARTNERS[sea.rival].n}</span>${meter((S.rel[sea.rival] + 100) / 2, S.rel[sea.rival] < 0 ? 'r' : '')}<span>${S.rel[sea.rival].toFixed(0)}</span></div>
    ${[['patrol', 'Coast guard patrol surge', `${fm(.05)} · presence ↑, tension ↑`], ['exercise', 'Joint exercise with allies', '10 PC · allies ↑, rival ↓↓'], ['protest', 'Diplomatic protest', '3 PC · approval ↑, rival ↓'], ['talk', 'Bilateral talks with ' + PARTNERS[sea.rival].n, '8 PC · tension ↓↓, nationalists ↓'], ['arb', 'Take the case to an international tribunal', '25 PC · once']].map(([k, n, h]) => `<div class="row"><div class="l"><b>${n}</b><small>${h}${cd('sea' + k) ? ` · ready in ${cdLeft('sea' + k)} days` : ''}</small></div><button class="btn" data-a="sea" data-x="${k}" ${cd('sea' + k) || (k === 'arb' && sea.arb) ? 'disabled' : ''}>Go</button></div>`).join('')}` : ''}`;
}

function paneWorld() {
  const ks = Object.keys(S.rel).sort((a, b) => S.rel[b] - S.rel[a]);
  return `<h2>Foreign relations</h2><p class="mut">Good relations bring investment, trade and support. Getting closer to one great power can cool another.</p>
  ${ks.map(k => { const v = S.rel[k], d = S.deals[k] || {}, P = PARTNERS[k]; return `<div class="box"><b>${P.n}</b> <span class="pill ${relCls(v)}">${relLabel(v)}</span>${d.trade ? ' <span class="pill">Trade deal</span>' : ''}${d.pact ? ' <span class="pill">Defense pact</span>' : ''}
   <div class="bar2"><span>Relations</span>${meter((v + 100) / 2, v < 0 ? 'r' : '')}<span>${v.toFixed(0)}</span></div>
   <div class="btns"><button class="btn" data-a="dip" data-x="call|${k}" ${cd('call' + k) ? 'disabled' : ''}>Call</button><button class="btn" data-a="dip" data-x="visit|${k}" ${cd('sv' + k) || S.pc < 5 ? 'disabled' : ''}>State visit</button>
   ${d.trade ? '' : `<button class="btn" data-a="dip" data-x="trade|${k}" ${v < 35 || S.pc < 15 ? 'disabled' : ''} title="Needs relations 35+">Trade deal · 15 PC</button>`}
   <button class="btn" data-a="dip" data-x="aid|${k}" ${v < 40 || cd('aid' + k) ? 'disabled' : ''} title="Needs relations 40+">Ask for loan</button>
   ${P.pact && !d.pact ? `<button class="btn" data-a="dip" data-x="pact|${k}" ${v < 55 || S.pc < 20 ? 'disabled' : ''} title="Needs relations 55+">Defense pact · 20 PC</button>` : ''}
   <button class="btn" data-a="dip" data-x="expel|${k}">Expel ambassador</button></div></div>`; }).join('')}`;
}

// ---------- actions ----------
const needPC = n => { if (S.pc < n) { toast('Not enough political capital.'); return false; } S.pc -= n; return true; };
const ACT = {
  tab: x => { TAB = x; buildTabs(); renderPane(true); $('#pane').scrollTop = 0; },
  ovl: x => { OVL = x; buildOverlays(); renderMap(); },
  sel: x => { SEL = x || null; renderMap(); renderPane(true); $('#pane').scrollTop = 0; },
  visit: id => { if (!needPC(5)) return; const r = reg(id); r.boost += 9; r.unrest -= 5; S.cds['visit' + id] = S.day + 60; news(`You visited ${r.n}.`, 'gov'); toast(`Visited ${r.n}`); },
  meetGov: id => { if (!needPC(4)) return; reg(id).gov.rel += 12; toast('The governor appreciated the meeting.'); },
  fundGov: id => { const r = reg(id); spend(.05); r.gov.rel += 20; r.devB += .5; S.corrBase += .3; toast(`Special fund released to ${r.n}.`); },
  probeGov: id => {
    if (!needPC(12)) return; const r = reg(id);
    if (Math.random() < r.gov.corr / 100) { news(`Governor ${r.gov.n} of ${r.n} was suspended after an anti-graft probe.`, 'good'); r.gov = official(r.mus, 0); S.corrBase -= 1; S.tmp.appr += 1; toast('The probe found evidence. The governor was suspended.'); }
    else { r.gov.rel -= 30; r.boost -= 3; toast('The probe found nothing. The governor is furious.'); }
  },
  meetMayor: id => { if (!needPC(3)) return; S.cities.find(c => c.id === id).mayor.rel += 12; toast('The mayor appreciated the meeting.'); },
  build: x => {
    const [kind, id, pid] = x.split('|'); const where = kind === 'city' ? S.cities.find(c => c.id === id) : reg(id); const P = PROJECTS.find(p => p.id === pid);
    spend(P.c); const days = projMonths(P) * 30; where.proj.push({ id: pid, left: days, tot: days });
    news(`Construction began on a ${P.n.toLowerCase()} in ${where.n}.`, 'econ'); toast(`${P.n} started`);
  },
  milop: id => {
    if (!needPC(5)) return; const r = reg(id); spend(.03); S.cds['op' + id] = S.day + 30;
    let hit = 0;
    Object.keys(r.ins).forEach(k => { if (r.ins[k] > 0) { const d = rnd(5, 12) * (S.mil.army / 50); r.ins[k] = Math.max(0, r.ins[k] - d); hit += d; if (S.talks[k]) S.talks[k].ops++; } });
    if (Math.random() < .15) { r.boost -= 8; S.tmp.appr -= 1; S.idx.press -= 1; news(`Civilians were killed in a military operation in ${r.n}. Human rights groups demand an inquiry.`, 'bad'); toast('Civilian casualties reported.'); }
    else { news(`Military operation in ${r.n} weakens armed groups.`, 'sec'); toast(`Operation succeeded (−${hit.toFixed(0)}).`); }
  },
  martial: id => {
    const r = reg(id);
    confirmModal('Declare martial law?', `Martial law in ${r.n} for 60 days crushes armed groups fast, but hurts approval, press freedom and relations with Western partners. Costs 30 PC.`, () => {
      if (!needPC(30)) return; r.ml = 60; S.idx.press -= 4; relc('EU', -6); relc('USA', -3); S.loyB += 4; grp('church', -5);
      news(`Martial law declared in ${r.n}.`, 'bad'); render();
    });
  },
  talks: k => { if (!needPC(15)) return; S.talks[k] = { p: 5, ops: 0 }; const rr = S.regions.find(r => r.ins[k] > 0); if (rr) follow('spoiler', ri(60, 130), { k, r: rr.id }); grp('military', -4); news(`Peace talks opened with ${C().ins[k]}.`, 'gov'); },
  bonds: () => { const x = S.gdp * .01; S.cash += x; S.debt += x; toast(`Raised ${fm(x)} from bonds.`); },
  repay: () => { const x = S.gdp * .01; if (S.cash < x) return; S.cash -= x; S.debt = Math.max(0, S.debt - x); toast(`Repaid ${fm(x)} of debt.`); },
  taxReset: () => { taxDraft = null; },
  taxSend: () => {
    if (!needPC(10)) return; const f = taxForecast();
    S.taxBill = { t: { ...taxDraft }, st: S.chambers[0].id, days: 25, lobby: 0, ide: f.ide, extra: f.extra };
    news('Tax reform package sent to ' + legisName() + '.', 'gov'); taxDraft = null;
  },
  appoint: post => {
    const P = POSTS.find(p => p.id === post);
    const coal = S.parties.filter(p => p.coal && p.id !== 'you');
    const cands = [minister('you'), minister('you'), minister(coal.length ? pick(coal).id : 'you'), minister(null, true)];
    showModal({ title: `Appoint: ${P.n}`, text: `Current: ${S.cabinet[post].n}. Choose a replacement. Appointees must be confirmed by ${legisName()}; coalition partners like getting posts. Costs 5 PC.`,
      choices: [...cands.map(m => ({ t: `${m.n} · ${party(m.p)?.n || 'Technocrat'}`, h: `Competence ${m.comp} · Loyalty ${m.loy} · Integrity ${m.integ}`, f: () => {
        if (!needPC(5)) return;
        const ok = Math.random() < .55 + coalSeats(S.chambers[0].id) / chamberSize(S.chambers[0].id) * .5 - (m.integ < 4 ? .15 : 0);
        if (!ok) { news(`${legisName()} rejected the appointment of ${m.n} as ${P.n} Secretary.`, 'bad'); toast('Appointment rejected.'); return; }
        const old = S.cabinet[post]; if (old.p && old.p !== 'you' && party(old.p)) party(old.p).rel -= 6;
        S.cabinet[post] = m; if (m.p && m.p !== 'you') party(m.p).rel += 10;
        news(`${m.n} confirmed as ${P.n} Secretary.`, 'gov');
      } })), { t: 'Keep the current secretary' }] });
  },
  eo: id => {
    const E = EOS.find(e => e.id === id);
    if (S.eos[id]) { delete S.eos[id]; news(`Executive order revoked: ${E.n}.`, 'gov'); }
    else { if (!needPC(E.pc)) return; S.eos[id] = 1; news(`Executive order signed: ${E.n}.`, 'gov'); if (id === 'crackdown' && Math.random() < .2) news('Human rights groups challenge the crackdown in the Supreme Court.', 'bad'); }
    computeMods();
  },
  chaStart: m => startCha($('#cha-sys').value, +$('#cha-lim').value, m),
  chaCamp: () => { if (!needPC(10)) return; S.cha.camp += 3; },
  file: x => { const [id, push] = x.split('|'); proposeBill(id, +push ? 20 : 0, +push === 1, false); },
  repeal: id => proposeBill(id, 10, false, true),
  invite: id => { if (!needPC(15)) return; const p = party(id); if (Math.random() < .5 + (p.rel - 40) / 60) { p.coal = true; news(`${p.n} joined your coalition.`, 'gov'); toast(`${p.n} joined your coalition`); } else { p.rel -= 5; toast(`${p.n} turned down your offer.`); } },
  expel: id => { const p = party(id); p.coal = false; p.rel -= 25; news(`${p.n} was dropped from the coalition.`, 'gov'); },
  meetParty: id => { if (!needPC(5)) return; party(id).rel += 8; toast('Productive meeting with party leaders.'); },
  pork: id => { spend(.08); party(id).rel += 15; S.corrBase += .5; S.scandal += 1; toast('Projects promised in their districts.'); },
  buy: id => { const A = ARMS.find(a => a.id === id); spend(A.c); S.arms.push({ id, left: A.mo * 30 }); S.loyB += 2; news(`Ordered: ${A.n}.`, 'sec'); toast(`Ordered ${A.n}`); },
  sea: k => {
    const s = S.sea; const rv = s.rival;
    if (k === 'patrol') { spend(.05); s.b += 3; s.t += 4; addAppr(1); }
    if (k === 'exercise') { if (!needPC(10)) return; s.b += 3; s.t += 8; relc('USA', 5); relc('JPN', 4); relc('AUS', 3); relc(rv, -10); grp('military', 4); }
    if (k === 'protest') { if (!needPC(3)) return; relc(rv, -4); addAppr(1.5); }
    if (k === 'talk') { if (!needPC(8)) return; s.t -= 12; relc(rv, 8); addAppr(-2); grp('military', -3); }
    if (k === 'arb') { if (!needPC(25)) return; s.arb = 1; s.b += 8; relc(rv, -20); ['USA', 'JPN', 'EU', 'AUS'].forEach(x => relc(x, 4)); addAppr(4); news(`You filed a case before an international tribunal over the ${s.n}.`, 'gov'); }
    s.t = clamp(s.t, 0, 100); S.cds['sea' + k] = S.day + (k === 'arb' ? 99999 : 30); toast('Done.');
  },
  dip: x => {
    const [a, k] = x.split('|'); const P = PARTNERS[k];
    const balance = () => { if (k === 'USA') relc('CHN', -2); if (k === 'CHN') relc('USA', -2); };
    if (a === 'call') { relc(k, 3); S.cds['call' + k] = S.day + 30; toast(`Warm call with ${P.n}.`); }
    if (a === 'visit') { if (!needPC(5)) return; spend(.02); relc(k, 10); balance(); addAppr(.5); S.cds['sv' + k] = S.day + 180; news(`State visit to ${P.n}.`, 'gov'); }
    if (a === 'trade') { if (!needPC(15)) return; (S.deals[k] = S.deals[k] || {}).trade = 1; grp('business', 5); grp('farmers', -2); news(`Free trade agreement signed with ${P.n}.`, 'good'); }
    if (a === 'aid') { const amt = S.gdp * .006 * (P.inv + .2); S.cash += amt; S.debt += amt * .8; relc(k, -2); S.cds['aid' + k] = S.day + 365; news(`${P.n} extends a ${fm(amt)} concessional loan.`, 'econ'); }
    if (a === 'pact') { if (!needPC(20)) return; (S.deals[k] = S.deals[k] || {}).pact = 1; S.milB.navy += 3; S.milB.air += 2; if (S.sea) { S.sea.b += 5; relc(S.sea.rival, -10); } grp('military', 5); news(`Defense pact signed with ${P.n}.`, 'gov'); }
    if (a === 'expel') { confirmModal(`Expel the ambassador of ${P.n}?`, 'Relations will fall sharply. Nationalists will cheer.', () => { relc(k, -30); addAppr(1); news(`You expelled the ambassador of ${P.n}.`, 'bad'); render(); }); }
  },
  menu: () => menuModal()
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || !S) return;
  ACT[b.dataset.a]?.(b.dataset.x ?? '');
  if (!['tab', 'ovl', 'sel', 'menu'].includes(b.dataset.a)) render();
});
$('#menu-btn').onclick = () => menuModal();
$('.panel').addEventListener('mouseenter', () => { paneHover = true; });
$('.panel').addEventListener('mouseleave', () => { paneHover = false; if (S && !$('#game').hidden) renderPane(); });

// ---------- modals ----------
function showModal(m) { modalQ.push(m); if (!modalOpen) nextModal(); }
function nextModal() {
  const m = modalQ.shift();
  if (!m) { modalOpen = false; $('#modal').hidden = true; if (S && !S.over) setSpeed(S.resume || 0); render(); return; }
  if (!modalOpen && S) { S.resume = S.speed; setSpeed(0); }
  modalOpen = true;
  $('#modal').hidden = false;
  $('#modal').classList.toggle('cer', !!m.cer);
  if (m.cer) {
    $('#modal-card').innerHTML = `<div class="cbody"><svg class="csun" viewBox="-50 -50 100 100" aria-hidden="true"><g>${raysSVG()}</g><circle r="17" fill="#f5c518"/></svg>
      <div class="kick">${esc(m.kick || '')}</div>${m.old ? `<div class="old">${esc(m.old)}</div>` : ''}<h2 class="new">${esc(m.title)}</h2>${m.sub ? `<p class="csub">${esc(m.sub)}</p>` : ''}
      <ul class="clines">${(m.lines || []).map((l, i) => `<li style="animation-delay:${1.3 + i * .35}s">${esc(l)}</li>`).join('')}</ul>
      ${(m.choices || []).map((c, i) => `<button class="choice cgo" data-ch="${i}" style="animation-delay:${1.6 + (m.lines || []).length * .35}s"><b>${esc(c.t)}</b></button>`).join('')}</div>`;
  } else
  $('#modal-card').innerHTML = `<div class="head ${m.ev ? 'ev' : ''}">${m.ev ? `<small>${S ? dstr(S.date) : ''}</small>` : ''}<h2>${esc(m.title)}</h2></div><div class="body">${m.html || `<p>${esc(m.text || '')}</p>`}
    ${(m.choices || []).map((c, i) => `<button class="choice" data-ch="${i}"><b>${esc(c.t)}</b>${c.h ? `<small>${esc(c.h)}</small>` : ''}</button>`).join('')}</div>`;
  $('#modal-card').querySelectorAll('[data-ch]').forEach(b => b.onclick = () => {
    const c = m.choices[+b.dataset.ch];
    if (m.ev && S) tl(`${m.title} → ${c.t}`, 'ev');
    if (c.f) c.f();
    if (m.ev) pendingEvent = null;
    if (S && S.over && !S.over.cont) return;
    if (m.keep) return;
    nextModal();
  });
  setTimeout(() => $('#modal-card').querySelector('button')?.focus(), 30);
}
function confirmModal(title, text, f) { showModal({ title, text, choices: [{ t: 'Yes, do it', f }, { t: 'Cancel' }] }); }
function menuModal() {
  const sv = readSaves();
  showModal({ title: 'Menu', text: '', html: `<p class="mut">Saves are kept in this browser. The game also autosaves every month.</p>`,
    choices: [
      ...['1', '2', '3'].map(k => ({ t: `Save to slot ${k}`, h: sv[k] ? `Overwrites: ${sv[k].label}` : 'Empty', f: () => toast(writeSave(k) ? `Saved to slot ${k}` : 'Could not save in this browser.') })),
      { t: 'How to play', f: () => showModal({ title: 'How to play', html: HELP, choices: [{ t: 'Got it' }] }) },
      { t: 'Quit to main menu', h: 'Unsaved progress since the last autosave is lost', f: () => { setSpeed(0); modalQ = []; modalOpen = false; $('#modal').hidden = true; startScreen(); } },
      { t: 'Back to the game' }
    ] });
}
const HELP = `<p><b>Time.</b> Days pass in real time. Pause with the space bar or the pause button; 1, 2 and 3 set the speed. Events pause the game until you decide.</p>
<p><b>Political capital (PC)</b> is your clout. It grows each month with your approval and a good Executive Secretary. Spend it on bills, appointments, executive orders, visits and security actions.</p>
<p><b>Regions.</b> Click a region to see its governor, armed groups, cities and projects. Regional approval adds up to your national approval. Allied governors help; rivals drag you down.</p>
<p><b>Economy.</b> Set total spending and how it is split. Departments funded above baseline improve their indicators slowly. Taxes need a vote. Deficits pile up debt, which raises interest costs.</p>
<p><b>${'Congress'}.</b> Bills need a majority in each chamber. Build a coalition, keep parties happy and push bills when your approval is high.</p>
<p><b>Staying in power.</b> In Career mode you can be impeached, lose a no-confidence vote, be toppled by People Power or a coup, or lose an election. When your term ends, choose a successor.</p>`;

function showEnding() {
  modalQ = [];
  const o = S.over; const L = legacy();
  const titles = { term: 'Your term is over', impeach: 'Removed from office', coup: 'Overthrown', people: 'People Power', election: 'Defeated', noconf: 'No confidence', congress: 'Replaced by the Party', scenwin: 'Scenario complete!', scenlose: 'Scenario failed' };
  const gpc = (S.gdp / S.pop) / (S.start.gdp / S.start.pop);
  const goals = SCENARIOS.filter(s => S.seen['goal_' + s.id]).map(s => s.n);
  modalOpen = false;
  showModal({ title: titles[o.kind] || 'The end', keep: 0, html: `<p>${esc(o.text)}</p><div style="display:flex;gap:16px;align-items:end;margin:10px 0"><div class="score">${L}</div><div class="mut">legacy score</div></div>
    <div class="kpis"><div class="kpi"><small>Income per person</small><b>${gpc >= 1 ? '+' : ''}${pct((gpc - 1) * 100)}</b></div><div class="kpi"><small>Poverty</small><b>${pct(S.start.pov)} → ${pct(natPov(S))}</b></div><div class="kpi"><small>Final approval</small><b>${pct(S.approval, 0)}</b></div>
    <div class="kpi"><small>Debt / GDP</small><b>${pct(debtPct(), 0)}</b></div><div class="kpi"><small>Laws passed</small><b>${S.laws.length}</b></div><div class="kpi"><small>Years served</small><b>${((S.day) / 365).toFixed(1)}</b></div></div>
    <p class="mut" style="margin-top:10px">${goals.length ? 'Goals reached: ' + goals.join(', ') + '.' : 'No national goals reached.'}</p>`,
    choices: [{ t: 'Keep playing in Sandbox mode', h: 'No term limits, no removal', f: () => { S.mode = 'sandbox'; S.over = null; S.limit = 0; S.termNo++; S.termStart = { y: S.date.y, m: S.date.m }; S.midDone = 0; setElection(); S.impeach = null; S.lowMonths = 0; S.mil.loyalty = Math.max(S.mil.loyalty, 45); S.tmp.appr += 10; } },
      { t: 'Return to the main menu', f: () => { S.over.cont = 0; modalQ = []; modalOpen = false; $('#modal').hidden = true; startScreen(); } }] });
}

// ---------- loop ----------
function loop() {
  const MS = { 1: 1300, 2: 550, 3: 180 };
  let last = performance.now(), acc = 0;
  loopId = setInterval(() => {
    const now = performance.now(); const dt = Math.min(500, now - last); last = now;
    if (!S || $('#game').hidden || modalOpen || !S.speed || S.over) { acc = 0; return; }
    acc += dt; let n = 0; const m0 = S.date.m;
    try {
      while (acc >= spdMs(S.speed) && n < 6 && !modalOpen && !S.over) { dayTick(); acc -= spdMs(S.speed); n++; }
    } catch (err) { console.error(err); setSpeed(0); toast('Something went wrong; game paused.'); }
    if (n) { renderTop(); if (S.date.m !== m0) { renderMap(); if (!paneHover) renderPane(); } else if (!paneHover && S.day % 10 === 0 && ['cg', 'rg', 'sc'].includes(TAB)) renderPane(); }
  }, 40);
}
sunRays();
startScreen();
