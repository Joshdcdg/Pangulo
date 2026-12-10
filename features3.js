// Endless legislation (draft your own bills, bills from Congress), a reworked foreign policy,
// press conferences and save backups. Loaded after features2.js.

// ---------- 1. drafting your own bills ----------
const IDXN = { health: 'health', edu: 'education', infra: 'infrastructure', order: 'peace & order', drr: 'disaster prep', food: 'food security' };
const LAREAS = {
  health: ['Health', [
    ['Expand free coverage', -1, { spend: .15, pov: -.3, idx: { health: 5 } }, { labor: 4, youth: 3 }, null, ['Universal Health Coverage', 'Free Medicines', 'Barangay Health Centers']],
    ['Private hospital partnerships', .8, { growth: .03, idx: { health: 3 } }, { business: 6, labor: -2 }, null, ['Hospital Partnership', 'Health Investment']],
    ['Prevention and nutrition', 0, { spend: .05, idx: { health: 3 } }, { church: 2, youth: 1 }, null, ['Healthy Nation', 'Nutrition and Prevention']]]],
  edu: ['Education', [
    ['Free meals, books and fees', -1, { spend: .15, idx: { edu: 5 } }, { youth: 8 }, null, ['Education for All', 'Free School Meals and Books']],
    ['Skills and job training', .3, { growth: .04, idx: { edu: 3 } }, { business: 4, youth: 3 }, null, ['Skills and Jobs Training', 'Dual Training System']],
    ['Teachers and classrooms', -.3, { spend: .08, idx: { edu: 4 } }, { labor: 4, youth: 2 }, null, ['Quality Teachers', 'Classrooms for Every Child']]]],
  jobs: ['Jobs & wages', [
    ['Raise wages', -1.2, { infl: .25, pov: -.6, growth: -.05 }, { labor: 12, business: -10 }, null, ['Living Wage', 'Fair Pay']],
    ['Make hiring easier', 1, { growth: .1 }, { business: 10, labor: -10 }, null, ['Ease of Hiring', 'Labor Flexibility']],
    ['Public employment program', -.4, { spend: .1, pov: -.4 }, { labor: 6, youth: 4 }, null, ['Public Jobs Guarantee', 'Emergency Employment']]]],
  agri: ['Agriculture & food', [
    ['Subsidies for farmers', -.8, { spend: .08, idx: { food: 4 } }, { farmers: 10 }, null, ['Farmers Support', 'Seed and Fertilizer Subsidy']],
    ['Open food imports', 1, { infl: -.2, idx: { food: 2 } }, { farmers: -8, labor: 3 }, null, ['Cheaper Food', 'Food Import Liberalization']],
    ['Irrigation and farm roads', 0, { spend: .06, growth: .03, idx: { food: 3 } }, { farmers: 6 }, null, ['National Irrigation', 'Farm-to-Market Roads']]]],
  env: ['Environment & climate', [
    ['Renewable energy transition', -.6, { spend: .06, growth: -.03, idx: { drr: 6 } }, { youth: 6, business: -3 }, null, ['Renewable Energy Transition', 'Clean Energy']],
    ['Make polluters pay', -.2, { rev: .1, idx: { drr: 3 } }, { business: -4, youth: 4 }, null, ['Polluter Pays', 'Carbon Pricing']],
    ['Reforest the watersheds', -.4, { idx: { drr: 4 } }, { farmers: 3, church: 3 }, null, ['Reforestation', 'Watershed Protection']]]],
  infra: ['Infrastructure', [
    ['Public railways and transit', 0, { spend: .12, growth: .06, idx: { infra: 5 } }, { labor: 3 }, null, ['National Railway', 'Mass Transit']],
    ['Private builders, public roads', .8, { growth: .05, idx: { infra: 3 } }, { business: 5 }, null, ['Infrastructure Partnership', 'Build-Operate-Transfer Reform']],
    ['Rural roads and bridges', -.6, { spend: .08 }, { farmers: 6 }, { dev: 3 }, ['Rural Roads and Bridges', 'Island Connectivity']]]],
  digital: ['Digital & technology', [
    ['Broadband for all', -.2, { spend: .05, growth: .05, idx: { edu: 1 } }, { youth: 8 }, null, ['Broadband for All', 'Free Public Wi-Fi']],
    ['Digital government', .2, { rev: .05 }, { business: 3 }, { corr: -3 }, ['E-Government', 'Paperless Government']],
    ['Startups and innovation', .6, { growth: .06, rev: -.05 }, { business: 4, youth: 4 }, null, ['Startup and Innovation', 'Tech Industry']]]],
  order: ['Peace & order', [
    ['More police, tougher laws', 1, { spend: .06, idx: { order: 5 } }, { military: 3, youth: -3 }, { press: -2 }, ['Safer Streets', 'Police Modernization']],
    ['Faster courts', -.3, { spend: .04, idx: { order: 3 } }, { youth: 3 }, { corr: -2 }, ['Speedy Justice', 'Court Decongestion']],
    ['Drug rehab and prevention', -.5, { spend: .03, idx: { order: 2, health: 1 } }, { church: 4 }, null, ['Community Rehabilitation', 'Drug Prevention']]]],
  gov: ['Clean government', [
    ['Anti-corruption crackdown', 0, {}, { youth: 4, business: 3 }, { corr: -3, govRel: -6 }, ['Public Accountability', 'Anti-Corruption']],
    ['Merit-based civil service', -.2, {}, { youth: 2 }, { corr: -2, press: 3 }, ['Civil Service Reform', 'Merit Appointments']],
    ['Clean elections', -.5, {}, { youth: 5 }, { corr: -2.5, govRel: -4 }, ['Clean Elections', 'Campaign Finance Reform']]]],
  welfare: ['Social welfare', [
    ['Cash aid for poor families', -1, { spend: .15, pov: -1 }, { labor: 4, farmers: 3 }, null, ['Family Support', 'Conditional Cash Transfer']],
    ['Pensions for seniors', -.6, { spend: .1, pov: -.4 }, { church: 3, labor: 3 }, null, ['Social Pension', 'Senior Citizens Pension']],
    ['Homes for the homeless', -.4, { spend: .1, pov: -.4, idx: { infra: 1 } }, { labor: 5 }, null, ['Socialized Housing', 'Homes for All']]]],
  tax: ['Taxes', [
    ['Tax the rich', -.8, { rev: .25 }, { business: -5, labor: 3 }, null, ['Fair Share Tax', 'Luxury and Wealth Tax']],
    ['Cut income taxes', 1, { rev: -.3, growth: .08 }, { business: 6, labor: 2 }, null, ['Income Tax Relief', 'Tax Simplification']],
    ['Tax tobacco, alcohol and sugar', -.2, { rev: .15, idx: { health: 2 } }, { business: -2, church: 2 }, null, ['Health Tax', 'Sin Tax Reform']]]],
  defense: ['Defense', [
    ['Modernize the armed forces', .8, { spend: .08, mil: 3 }, { military: 8 }, { loyalty: 4 }, ['Armed Forces Modernization', 'Defense Capability']],
    ['Citizen reserve force', .5, { mil: 2 }, { military: 4, youth: -4 }, null, ['Reserve Force', 'Citizen Army']],
    ['Bigger coast guard', .3, { spend: .05, mil: 2 }, { military: 3, farmers: 2 }, null, ['Coast Guard Expansion', 'Maritime Security']]]],
  local: ['Local government', [
    ['Bigger share for provinces', -.3, { spend: .05 }, { farmers: 2 }, { govRel: 10 }, ['Fair Share for Provinces', 'Local Government Fund']],
    ['Regional development councils', 0, {}, {}, { govRel: 6, dev: 2 }, ['Regional Development', 'Countryside Development']],
    ['Stricter local audits', .2, {}, { youth: 3 }, { corr: -3, govRel: -8 }, ['Local Accountability', 'Local Audit Reform']]]]
};
const SCALES = [['Modest', .6, 0], ['Ambitious', 1, 4], ['Sweeping', 1.6, 10]];
let DR = { a: 'health', p: 0, s: 1 };
const scaleObj = (o, k) => { if (!o) return o; const r = {}; Object.entries(o).forEach(([x, v]) => { r[x] = typeof v === 'object' ? scaleObj(v, k) : +(v * k).toFixed(3); }); return r; };
const areaCount = a => (S.custom || []).filter(b => b.area === a && (S.laws.includes(b.id) || !S.bills[b.id] || ['house', 'senate'].includes(S.bills[b.id].st))).length;
function makeBill(a, p, s, author, id) {
  const A = LAREAS[a], P = A[1][p], sc = SCALES[s];
  const k = sc[1] * .7 ** areaCount(a);
  const used = new Set(BILLS.map(b => b.n));
  const base = `${pick(P[5])} Act of ${S.date.y}`; let n = base, i = 2; while (used.has(n)) n = `${base} (No. ${i++})`;
  S.cseq = (S.cseq || 0) + 1;
  const opp = {}; S.parties.forEach(x => opp[x.id] = -sc[2]);
  return { id: id || 'c' + S.cseq, n, ide: P[1], d: `${sc[0]} ${A[0].toLowerCase()} bill: ${P[0].toLowerCase()}.`, mods: scaleObj(P[2], k), g: scaleObj(P[3], k), fx: P[4] ? scaleObj(P[4], k) : undefined, opp, custom: 1, area: a, author: author || 'you' };
}
function regBill(b) { (S.custom = S.custom || []).push(b); if (!BILLS.find(x => x.id === b.id)) BILLS.push(b); }
function fxText(b) {
  const m = b.mods || {}, f = b.fx || {}, out = [];
  if (m.spend) out.push(`costs ${m.spend.toFixed(2)}% of GDP a year`);
  if (m.rev) out.push(`revenue ${m.rev > 0 ? '+' : ''}${m.rev.toFixed(2)}% of GDP`);
  if (m.growth) out.push(`growth ${m.growth > 0 ? '+' : ''}${m.growth.toFixed(2)}`);
  if (m.infl) out.push(`inflation ${m.infl > 0 ? '+' : ''}${m.infl.toFixed(2)}`);
  if (m.pov) out.push(`poverty ${m.pov.toFixed(1)} pts`);
  Object.entries(m.idx || {}).forEach(([k, v]) => out.push(`${IDXN[k] || k} ${v > 0 ? '+' : ''}${v.toFixed(1)}`));
  if (m.mil) out.push(`military +${m.mil.toFixed(1)}`);
  if (f.corr) out.push(`corruption ${f.corr.toFixed(1)}`);
  if (f.press) out.push(`press freedom ${f.press > 0 ? '+' : ''}${f.press.toFixed(1)}`);
  if (f.govRel) out.push(`governors ${f.govRel > 0 ? 'happier' : 'unhappy'}`);
  if (f.dev) out.push('poor regions develop');
  if (f.loyalty) out.push('military loyalty up');
  const g = Object.entries(b.g || {}).filter(([, v]) => Math.abs(v) >= 1).map(([k, v]) => `${v > 0 ? '+' : '−'}${k === 'church' && S.cid !== 'PHL' ? 'religious leaders' : (GROUPS[k] || k).toLowerCase()}`);
  return out.join(' · ') + (g.length ? `<br><small class="mut">Sectors: ${g.join(', ')}</small>` : '');
}
const draftCost = () => 3 + Math.floor((S.custom || []).filter(b => b.author === 'you' && S.laws.includes(b.id)).length / 3) * 2;
const ideoName = x => x <= -1 ? 'Left' : x < -.3 ? 'Centre-left' : x <= .3 ? 'Centre' : x < 1 ? 'Centre-right' : 'Right';
function draftHTML() {
  if (!LAREAS[DR.a]) DR.a = 'health';
  const A = LAREAS[DR.a], P = A[1][DR.p] || A[1][0], sc = SCALES[DR.s], k = sc[1] * .7 ** areaCount(DR.a);
  const prev = { mods: scaleObj(P[2], k), g: scaleObj(P[3], k), fx: P[4] ? scaleObj(P[4], k) : undefined };
  const ch0 = S.chambers[0].id, opp = {}; S.parties.forEach(x => opp[x.id] = -sc[2]);
  const f = forecast(ch0, P[1], opp, 0);
  const drafts = (S.custom || []).filter(b => !S.bills[b.id]).length;
  return `<div class="box draft"><b style="font-family:Archivo;font-size:17px">Draft a new bill</b>
   <p class="mut" style="margin:2px 0 8px;font-size:14px">Write your own law. There is always more to legislate. Each new law in the same area has a smaller effect than the last, and drafting costs more as your own laws pile up.</p>
   <label class="field">Policy area<select data-draft="a">${Object.entries(LAREAS).map(([id, x]) => `<option value="${id}" ${id === DR.a ? 'selected' : ''}>${x[0]}${areaCount(id) ? ` (${areaCount(id)} so far)` : ''}</option>`).join('')}</select></label>
   <label class="field" style="margin-top:6px">Approach<select data-draft="p">${A[1].map((x, i) => `<option value="${i}" ${i === DR.p ? 'selected' : ''}>${x[0]} · ${ideoName(x[1]).toLowerCase()}</option>`).join('')}</select></label>
   <div class="field" style="margin-top:6px"><span>Scale</span><div class="seg">${SCALES.map((x, i) => `<button data-drs="${i}" class="${i === DR.s ? 'on' : ''}">${x[0]}</button>`).join('')}</div></div>
   <p style="margin:8px 0 4px;font-size:14px"><b>Effects:</b> ${fxText(prev)}</p>
   <p style="margin:0 0 6px;font-size:14px">Support in the ${esc(S.chambers[0].n)} today: <b>${pct(f * 100, 0)}</b>${sc[2] ? ` (bigger bills face more resistance)` : ''}</p>
   <div class="btns"><button class="btn p" data-a="draft" ${S.pc < draftCost() || drafts >= 3 ? 'disabled' : ''}>Draft it · ${draftCost()} PC</button>${drafts >= 3 ? '<small class="mut">File or discard a draft first (3 at most).</small>' : ''}</div></div>`;
}
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.draft) return;
  DR[t.dataset.draft] = t.dataset.draft === 'a' ? t.value : +t.value; if (t.dataset.draft === 'a') DR.p = 0;
  const box = document.querySelector('.draft'); if (box) box.outerHTML = draftHTML();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-drs]'); if (!b) return;
  DR.s = +b.dataset.drs; const box = document.querySelector('.draft'); if (box) box.outerHTML = draftHTML();
});
ACT.draft = () => {
  if ((S.custom || []).filter(b => !S.bills[b.id]).length >= 3) return toast('File or discard a draft first (3 at most).');
  if (!needPC(draftCost())) return;
  const b = makeBill(DR.a, DR.p, DR.s); regBill(b);
  news(`Your allies drafted the ${b.n}.`, 'gov'); toast(`Drafted: ${b.n}. File it below.`);
};
ACT.discard = id => { S.custom = (S.custom || []).filter(b => b.id !== id); const i = BILLS.findIndex(b => b.id === id); if (i >= 0) BILLS.splice(i, 1); toast('Draft discarded.'); };
const _billRow = billRow;
billRow = function (B) {
  let h = _billRow(B);
  if (B.custom) {
    h = h.replace(`<b>${B.n}</b><small>${B.d}`, `<b>${esc(B.n)}</b><small><span class="pill">Your draft</span> ${B.d}<br>${fxText(B)}<br>`);
    if (!S.bills[B.id]) h = h.replace('</div></div>', `<button class="btn" data-a="discard" data-x="${B.id}">Discard</button></div></div>`);
  }
  return h;
};

// ---------- 2. bills from Congress: sign or veto ----------
function congressBill() {
  if (sysInfo().one || S.over || pendingEvent || S.date.m === 10) return;
  const ps = S.parties.filter(p => p.id !== 'you' && (p.seats[S.chambers[0].id] || 0) > 0);
  if (!ps.length) return;
  const P = wPick(ps, p => p.seats[S.chambers[0].id]);
  const a = pick(Object.keys(LAREAS));
  const appr = LAREAS[a][1].map((x, i) => ({ i, d: Math.abs(x[1] - P.ide) + rnd(0, .8) })).sort((x, y) => x.d - y.d)[0].i;
  const b = makeBill(a, appr, Math.random() < .6 ? 0 : 1, P.id, 'k' + ((S.cseq || 0) + 1));
  b.opp = {}; const pass = S.chambers.every(c => forecast(c.id, b.ide, {}, 0, 3) + rnd(-.06, .06) > .5);
  if (!pass) { news(`A ${P.n} bill, the ${b.n}, died in committee.`, 'gov'); return; }
  const over = S.chambers.every(c => forecast(c.id, b.ide, {}, 0, 3) >= .67);
  showModal({ ev: 1, title: 'A bill on your desk', html: `<p>${esc(legisName())} passed the <b>${esc(b.n)}</b>, authored by ${esc(P.n)} (${ideoName(b.ide).toLowerCase()}). It needs your signature to become law.</p>
    <p style="font-size:14px"><b>Effects:</b> ${fxText(b)}</p><p class="mut" style="font-size:14px">${over ? 'It passed by more than two-thirds: Congress could override a veto.' : 'It passed narrowly: a veto would probably stick.'}</p>`,
    choices: [
      { t: 'Sign it into law', h: `${P.n} relations ↑`, f: () => { regBill(b); S.bills[b.id] = { st: 'house' }; enact(b.id); P.rel += 8; } },
      { t: 'Veto it', h: over ? 'They may override you' : `${P.n} relations ↓`, f: () => {
        P.rel -= 10;
        if (over && Math.random() < .7) { regBill(b); S.bills[b.id] = { st: 'house' }; enact(b.id); S.pc = Math.max(0, S.pc - 10); news(`${legisName()} overrides your veto of the ${b.n}.`, 'bad'); tl(`Veto overridden: ${b.n}`, 'law'); }
        else { news(`You vetoed the ${b.n}.`, 'gov'); tl(`Vetoed: ${b.n}`, 'law'); if (Math.abs(b.ide - S.parties[0].ide) > 1) S.tmp.appr += .5; }
      } }
    ] });
}

// ---------- 3. foreign policy ----------
const AGR = {
  trade: ['Free trade agreement', 35, 6, 1, 'Tariffs fall both ways: growth and business up, farmers uneasy.', () => 1],
  inv: ['Investment treaty', 30, 4, 1, 'Protects their investors: more factories and capital.', P => P.inv >= .3],
  labor: ['Migrant worker protection pact', 20, 4, 0, 'Protects your workers there: remittances and OFW families gain.', P => P.ofw > 0],
  visa: ['Visa-free travel & tourism', 25, 3, 0, 'More tourists, students and business trips.', () => 1],
  climate: ['Climate & energy partnership', 25, 5, 0, 'Grants for renewables and disaster readiness.', (P, k) => ['JPN', 'EU', 'AUS', 'KOR', 'USA', 'SGP'].includes(k)],
  oda: ['Infrastructure aid package', 40, 5, 0, 'Soft loans for railways and ports. Adds some debt.', (P, k) => P.inv >= .6 || k === 'CHN' || k === 'GULF'],
  pact: ['Defense pact', 55, 8, 1, 'Joint exercises and equipment. Their rivals resent it.', P => P.pact]
};
const INTEREST = {
  USA: 'Security ties, base access, press freedom', CHN: 'Trade, infrastructure deals, quiet on the sea dispute', JPN: 'Infrastructure, disaster cooperation, stability',
  KOR: 'Trade, tourism, workers', AUS: 'Security, education, climate', EU: 'Human rights, rule of law, climate', GULF: 'Workers, energy, investment',
  RUS: 'Arms and oil sales', IND: 'Trade, defense, technology', SGP: 'Investment, rule of law', PHL: 'ASEAN unity, fisheries, trade', IDN: 'ASEAN unity, trade, sea borders',
  VNM: 'Sea disputes, trade', MYS: 'Borders, trade, workers', THA: 'Trade, tourism, ASEAN unity'
};
const RIVAL = { USA: 'CHN', CHN: 'USA', JPN: 'CHN', RUS: 'EU', EU: 'RUS', AUS: 'CHN' };
const ASEAN = ['PHL', 'IDN', 'VNM', 'MYS', 'THA', 'SGP'];
let SELW = null;
const D = () => S.dip;
function dipMigrate() {
  if (!S.dip) S.dip = { inf: 30, talks: {}, env: {}, cool: {} };
}
const agrOK = (k, t) => { const P = PARTNERS[k], A = AGR[t]; return A[5](P, k) && !(S.deals[k] || {})[t]; };
function ratifyOdds(k) {
  const si = sysInfo(); if (si.parl || si.one) return 1;
  const sen = S.chambers.find(c => c.id === 'senate');
  const ch = sen ? 'senate' : S.chambers[0].id, need = sen ? .67 : .5;
  const v = forecast(ch, 0, {}, 0, (S.rel[k] - 40) * .15 + 4);
  return clamp(.5 + (v - need) * 4, .05, .97);
}
function dipMonthly() {
  const d = D();
  d.inf = clamp(d.inf + 2 + (minEff('dfa') - 1) * 8 + (S.approval - 50) * .03 + (fund('def') > 1.1 ? .3 : 0), 0, 100);
  // agreements and envoys raise the level relations settle at (the engine pulls them toward a baseline)
  Object.keys(S.rel).forEach(k => {
    const dl = S.deals[k] || {}; const extra = ['inv', 'labor', 'visa', 'climate', 'oda'].filter(t => dl[t]).length * 3 + (d.env[k] ? 5 : 0);
    const rv = RIVAL[k] && S.deals[RIVAL[k]] && S.deals[RIVAL[k]].pact ? -6 : 0;
    S.rel[k] = clamp(S.rel[k] + (extra + rv) * .02, -100, 100);
  });
  // ongoing effects (growth from agreements is capped so stacking deals has diminishing value)
  let dg = 0;
  Object.entries(S.deals).forEach(([k, dl]) => {
    const P = PARTNERS[k]; if (!P) return;
    if (dl.inv) { dg += P.inv * .02; if ('business' in S.gT) S.gT.business += .2; }
    if (dl.labor) { dg += P.ofw * .03; if ('ofw' in S.gT) S.gT.ofw += .6; }
    if (dl.visa) { dg += .005; S.tmp.appr += .02; }
    if (dl.climate) S.cash += S.gdp * .0002;
  });
  S.tmp.growth += .1 * (1 - Math.exp(-dg / .1));
  // talks progress
  Object.entries(d.talks).forEach(([key, t]) => {
    const [k, type] = key.split('|'); const A = AGR[type];
    if (S.rel[k] < A[1] - 12) { delete d.talks[key]; news(`Talks on a ${A[0].toLowerCase()} with ${PARTNERS[k].n} collapsed as relations soured.`, 'bad'); return; }
    t.p += 100 / A[2] * rnd(.7, 1.2) * minEff('dfa') * (1 + (S.rel[k] - A[1]) / 120) * (d.env[k] ? 1.25 : 1);
    if (t.p < 100) return;
    delete d.talks[key];
    const odds = ratifyOdds(k);
    if (A[3] && odds < 1 && !pendingEvent) {
      const sen = S.chambers.find(c => c.id === 'senate');
      showModal({ ev: 1, title: `Ratify the ${A[0].toLowerCase()} with ${PARTNERS[k].n}?`, text: `Negotiators have finished the text. ${sen ? 'Two-thirds of the Senate must concur' : `A majority of ${legisName()} must approve`}. Chance it passes now: ${Math.round(odds * 100)}%.`,
        choices: [
          { t: 'Lobby hard, then vote', h: '−15 PC, better odds', f: () => ratify(k, type, needPC(15) ? Math.min(.97, odds + .2) : odds) },
          { t: 'Put it to a vote', h: `${Math.round(odds * 100)}% chance`, f: () => ratify(k, type, odds) },
          { t: 'Shelve it for now', h: 'Reopen talks later', f: () => { d.talks[key] = { p: 92 }; } }] });
    } else signAgr(k, type);
  });
  if (S.over || pendingEvent) return;
  if (Math.random() < .22) partnerRequest();
  if (S.date.m === 11 && ASEAN.includes(S.cid) && S.flags.asean !== S.date.y) aseanSummit();
}
function ratify(k, t, odds) {
  if (Math.random() < odds) return signAgr(k, t);
  news(`${legisName()} rejected the ${AGR[t][0].toLowerCase()} with ${PARTNERS[k].n}.`, 'bad'); relc(k, -6); S.dip.cool[k + t] = S.day + 180;
}
function signAgr(k, t) {
  const P = PARTNERS[k], A = AGR[t];
  (S.deals[k] = S.deals[k] || {})[t] = 1; relc(k, 6);
  if (t === 'trade') { grp('business', 5); grp('farmers', -3); }
  if (t === 'pact') { S.milB.navy += 3; S.milB.air += 2; S.loyB += 3; grp('military', 5); if (S.sea && (RIVAL[k] === S.sea.rival || k !== S.sea.rival)) { S.sea.b += 5; relc(S.sea.rival, -10); } if (RIVAL[k]) relc(RIVAL[k], -8); }
  if (t === 'oda') { const x = S.gdp * .012 * Math.max(.5, P.inv); S.cash += x; S.debt += x * .8; S.projIdx.infra = (S.projIdx.infra || 0) + 4; }
  if (t === 'climate') S.projIdx.drr = (S.projIdx.drr || 0) + 4;
  if (t === 'labor') grp('ofw', 8);
  computeMods();
  news(`${A[0]} signed with ${P.n}.`, 'good'); tl(`${A[0]} with ${P.n}`, 'dip'); toast(`Signed: ${A[0]} with ${P.n}`);
}
ACT.wsel = k => { SELW = k || null; renderPane(true); };
ACT.wtalk = x => {
  const [k, t] = x.split('|'); const A = AGR[t], cost = 10 + A[2] * 2;
  if (D().inf < cost) return toast('Not enough diplomatic influence.');
  D().inf -= cost; D().talks[k + '|' + t] = { p: 0 };
  news(`Talks opened with ${PARTNERS[k].n} on a ${A[0].toLowerCase()}.`, 'gov');
};
ACT.wcall = k => { relc(k, 3); S.cds['call' + k] = S.day + 30; toast(`Warm call with ${PARTNERS[k].n}.`); };
ACT.wvisit = k => { if (D().inf < 12) return toast('Not enough diplomatic influence.'); D().inf -= 12; spend(.02); relc(k, 10); if (RIVAL[k]) relc(RIVAL[k], -2); addAppr(.5); S.cds['sv' + k] = S.day + 180; news(`State visit to ${PARTNERS[k].n}.`, 'gov'); };
ACT.whost = k => { if (D().inf < 8) return toast('Not enough diplomatic influence.'); D().inf -= 8; spend(.01); relc(k, 7); S.cds['host' + k] = S.day + 240; grp('business', 1); news(`You hosted the leader of ${PARTNERS[k].n}.`, 'gov'); };
ACT.wenvoy = k => {
  const d = D(); if (d.env[k]) { delete d.env[k]; toast('Envoy recalled.'); return; }
  if (Object.keys(d.env).length >= 3) return toast('You can post 3 special envoys at most.');
  if (d.inf < 10) return toast('Not enough diplomatic influence.'); d.inf -= 10; d.env[k] = 1; toast(`Special envoy posted to ${PARTNERS[k].n}.`);
};
ACT.wloan = k => { if (D().inf < 10) return toast('Not enough diplomatic influence.'); D().inf -= 10; const P = PARTNERS[k]; const amt = S.gdp * .006 * (P.inv + .2); S.cash += amt; S.debt += amt * .8; relc(k, -2); S.cds['aid' + k] = S.day + 365; news(`${P.n} extends a ${fm(amt)} concessional loan.`, 'econ'); };
ACT.wsanction = k => confirmModal(`Downgrade ties with ${PARTNERS[k].n}?`, 'You recall your ambassador and suspend cooperation. Relations fall sharply; nationalists cheer.', () => { relc(k, -30); addAppr(1); Object.keys(D().talks).filter(x => x.startsWith(k + '|')).forEach(x => delete D().talks[x]); delete D().env[k]; news(`You downgraded diplomatic ties with ${PARTNERS[k].n}.`, 'bad'); render(); });
function partnerRequest() {
  const ks = Object.keys(S.rel).filter(k => S.rel[k] > -30);
  const k = wPick(ks, x => .5 + (PARTNERS[x].inv || .2) + (x === 'USA' || x === 'CHN' ? .8 : 0)); const P = PARTNERS[k];
  const R = [];
  if (k === 'USA') R.push([`${P.n} asks for expanded access to your military bases.`, [['Grant access', 'US ↑↑, China ↓↓, sea presence ↑', () => { relc('USA', 12); relc('CHN', -12); if (S.sea) S.sea.b += 3; grp('youth', -3); }], ['Decline politely', 'US ↓', () => relc('USA', -6)]]]);
  if (k === 'CHN') R.push([`${P.n} offers a big loan for a flagship bridge, built by its own firms.`, [['Accept the loan', `+${fm(S.gdp * .01)}, China ↑, US ↓, graft risk`, () => { S.cash += S.gdp * .01; S.debt += S.gdp * .01; relc('CHN', 10); relc('USA', -4); S.corrBase += .5; S.projIdx.infra = (S.projIdx.infra || 0) + 2; computeMods(); }], ['Decline', 'China ↓', () => relc('CHN', -5)]]]);
  if (k === 'GULF') R.push([`The ${P.n} want looser terms for hiring your domestic workers.`, [['Agree', 'Gulf ↑, overseas workers ↓', () => { relc('GULF', 10); grp('ofw', -8); }], ['Refuse and threaten a deployment ban', 'Gulf ↓, overseas workers ↑', () => { relc('GULF', -8); grp('ofw', 6); addAppr(.5); }]]]);
  if (k === 'EU') R.push([`The ${P.n} ties trade preferences to a human-rights dialogue.`, [['Accept the dialogue', 'EU ↑, press freedom ↑, military grumbles', () => { relc('EU', 10); S.idx.press += 2; grp('military', -3); }], ['Reject it as interference', 'EU ↓, nationalists cheer', () => { relc('EU', -8); addAppr(.5); }]]]);
  if (k === 'JPN') R.push([`${P.n} proposes joint disaster-response drills and early-warning systems.`, [['Welcome it', `−${fm(.02)}, Japan ↑, disaster prep ↑`, () => { spend(.02); relc('JPN', 8); S.projIdx.drr = (S.projIdx.drr || 0) + 2; computeMods(); }], ['Not now', 'Japan ↓ slightly', () => relc('JPN', -3)]]]);
  if (ASEAN.includes(k)) R.push([`${P.n} proposes joint patrols against smuggling and illegal fishing.`, [['Agree', `${P.n} ↑, fishers ↑`, () => { relc(k, 8); grp('farmers', 2); spend(.01); }], ['Decline', `${P.n} ↓`, () => relc(k, -4)]]]);
  if (RIVAL[k]) R.push([`${P.n} asks you to vote with it on a tense UN resolution.`, [['Vote with them', `${P.n} ↑, ${PARTNERS[RIVAL[k]]?.n || 'its rival'} ↓`, () => { relc(k, 8); relc(RIVAL[k], -6); }], ['Abstain', 'Both mildly annoyed', () => { relc(k, -3); relc(RIVAL[k], -1); }]]]);
  R.push([`${P.n} asks you to extradite a fugitive businessman hiding in your country.`, [['Extradite him', `${P.n} ↑, his allies ↓`, () => { relc(k, 8); grp('business', -2); }], ['Let the courts take their time', `${P.n} ↓`, () => relc(k, -4)]]]);
  const [txt, ch] = pick(R);
  showModal({ ev: 1, title: `A request from ${P.n}`, text: `${txt} Relations now: ${S.rel[k].toFixed(0)} (${relLabel(S.rel[k])}).`, choices: ch.map(([t, h, f]) => ({ t, h, f })) });
}
function aseanSummit() {
  S.flags.asean = S.date.y;
  const nb = ASEAN.filter(k => k in S.rel);
  showModal({ ev: 1, title: 'ASEAN summit', text: 'Southeast Asian leaders gather for the annual summit. What do you push for?', choices: [
    { t: 'A binding code of conduct at sea', h: 'Neighbours ↑, China ↓, sea tension ↓', f: () => { nb.forEach(k => relc(k, 4)); relc('CHN', -5); if (S.sea) S.sea.t = Math.max(0, S.sea.t - 4); } },
    { t: 'Deeper trade integration', h: 'Neighbours ↑, growth ↑', f: () => { nb.forEach(k => relc(k, 5)); S.tmp.growth += .2; grp('business', 2); } },
    { t: 'A regional disaster fund', h: 'Neighbours ↑, disaster prep ↑', f: () => { nb.forEach(k => relc(k, 3)); spend(.02); S.projIdx.drr = (S.projIdx.drr || 0) + 2; computeMods(); } },
    { t: 'Keep a low profile', h: 'Saves influence', f: () => { D().inf += 10; } }] });
}
paneWorld = function () {
  dipMigrate();
  const d = D(); const ks = Object.keys(S.rel).sort((a, b) => S.rel[b] - S.rel[a]);
  const al = ('USA' in S.rel && 'CHN' in S.rel) ? S.rel.USA - S.rel.CHN : null;
  const talks = Object.entries(d.talks);
  const head = `<h2>Foreign relations</h2><p class="mut">Spend <b>diplomatic influence</b> to visit, post envoys and negotiate agreements. Signed agreements keep paying off and lift how warm relations stay.</p>
   <div class="bar2"><span>Influence</span>${meter(d.inf)}<span>${Math.floor(d.inf)}</span></div><small class="mut">Grows each month with a capable Foreign Affairs Secretary and good approval.</small>
   ${al != null ? `<div class="align"><span>China</span><div class="atrack"><i style="left:${clamp(50 + al / 2, 2, 98)}%"></i></div><span>United States</span></div><p class="mut" style="text-align:center;margin:0;font-size:13px">${Math.abs(al) < 25 ? 'Balanced: both powers court you.' : al > 0 ? 'Leaning toward the United States.' : 'Leaning toward China.'}</p>` : ''}
   ${talks.length ? `<h3>Negotiations</h3>${talks.map(([key, t]) => { const [k, ty] = key.split('|'); return `<div class="bar2"><span>${AGR[ty][0]} · ${PARTNERS[k].n}</span>${meter(t.p, 'g')}<span>${Math.min(99, Math.floor(t.p))}%</span></div>`; }).join('')}` : ''}
   <h3>Partners <small>tap one for details</small></h3>`;
  return head + ks.map(k => {
    const v = S.rel[k], dl = S.deals[k] || {}, P = PARTNERS[k], open = SELW === k;
    const signed = Object.keys(AGR).filter(t => dl[t]);
    const card = `<div class="wcard ${open ? 'open' : ''}" data-a="wsel" data-x="${open ? '' : k}"><b>${P.n}</b>${d.env[k] ? ' <span class="pill">Envoy</span>' : ''} <span class="pill ${relCls(v)}">${relLabel(v)}</span>
      <div class="bar2"><span>Relations</span>${meter((v + 100) / 2, v < 0 ? 'r' : '')}<span>${v.toFixed(0)}</span></div>${signed.length ? `<small class="mut">${signed.map(t => AGR[t][0]).join(' · ')}</small>` : ''}</div>`;
    if (!open) return card;
    const rows = Object.entries(AGR).filter(([t]) => AGR[t][5](P, k)).map(([t, A]) => {
      const key = k + '|' + t, cost = 10 + A[2] * 2, ongoing = d.talks[key], cool = (d.cool[k + t] || 0) > S.day;
      return `<div class="row"><div class="l"><b>${A[0]}</b><small>${A[4]} Needs relations ${A[1]}+ · about ${A[2]} months${A[3] && ratifyOdds(k) < 1 ? ` · needs ratification (${Math.round(ratifyOdds(k) * 100)}% now)` : ''}</small></div>
       ${dl[t] ? '<span class="pill ally">Signed</span>' : ongoing ? `<span class="pill">${Math.floor(ongoing.p)}%</span>` : `<button class="btn" data-a="wtalk" data-x="${key}" ${v < A[1] || d.inf < cost || cool ? 'disabled' : ''}>Negotiate · ${cost} inf.</button>`}</div>`;
    }).join('');
    return card + `<div class="box wdet"><small class="mut">They care about: ${INTEREST[k] || 'Trade and stability'}</small>
      <div class="btns"><button class="btn" data-a="wcall" data-x="${k}" ${cd('call' + k) ? 'disabled' : ''}>Call · free</button><button class="btn" data-a="wvisit" data-x="${k}" ${cd('sv' + k) || d.inf < 12 ? 'disabled' : ''}>State visit · 12 inf.</button><button class="btn" data-a="whost" data-x="${k}" ${cd('host' + k) || d.inf < 8 ? 'disabled' : ''}>Host their leader · 8 inf.</button>
       <button class="btn" data-a="wenvoy" data-x="${k}" ${!d.env[k] && d.inf < 10 ? 'disabled' : ''}>${d.env[k] ? 'Recall envoy' : 'Post a special envoy · 10 inf.'}</button><button class="btn" data-a="wloan" data-x="${k}" ${v < 40 || cd('aid' + k) || d.inf < 10 ? 'disabled' : ''} title="Needs relations 40+">Ask for a loan · 10 inf.</button><button class="btn" data-a="wsanction" data-x="${k}">Downgrade ties</button></div>
      <h3 style="margin-top:10px">Agreements</h3>${rows}</div>`;
  }).join('');
};

// ---------- 4. press conferences ----------
const PQ = [
  [s => s.infl > 4, s => `Prices are up ${pct(s.infl)} this year. What will you do for families?`, [['Announce targeted subsidies', s => { spend(.03); addAppr(1.5); s.tmp.infl += .1; }], ['Say it is global and temporary', s => addAppr(Math.random() < .5 ? .5 : -.8)], ['Blame hoarders and order raids', s => { addAppr(1); grp('business', -3); }]]],
  [s => s.scandal > 15, () => 'Reporters press you on the corruption allegations.', [['Promise a full, independent probe', s => { s.scandal = Math.max(0, s.scandal - 6); addAppr(.5); }], ['Deny everything', s => { s.scandal += Math.random() < .5 ? -3 : 6; }], ['Attack the media as biased', s => { s.idx.press -= 2; s.scandal += 3; grp('youth', -3); addAppr(.3); }]]],
  [s => s.sea && s.sea.t > 45, s => `Is your government too soft in the ${s.sea.n}?`, [['Vow to defend every inch', s => { addAppr(1.5); relc(s.sea.rival, -5); s.sea.t += 4; }], ['Call for calm diplomacy', s => { relc(s.sea.rival, 3); addAppr(-1); }], ['Announce more patrols', s => { s.sea.b += 2; spend(.02); addAppr(.5); }]]],
  [s => s.unemp > 5.5 || s.growth < 3, s => `Unemployment is ${pct(s.unemp)} and growth ${pct(s.growth)}. Where are the jobs?`, [['Point to new investments coming', s => addAppr(s.growth > 4 ? 1 : -.5)], ['Announce an emergency jobs program', s => { spend(.04); grp('labor', 4); addAppr(1); }], ['Ask for patience', () => addAppr(-.5)]]],
  [s => s.laws.length > 0, s => `What does the ${BILLS.find(b => b.id === s.laws[s.laws.length - 1]).n} mean for ordinary people?`, [['Explain the benefits plainly', () => addAppr(1)], ['Promise more reforms soon', s => { addAppr(.5); s.pc += 4; }], ['Thank Congress for its work', s => s.parties.forEach(p => p.coal && (p.rel += 3))]]],
  [s => s.opp, s => `Opposition leader ${s.opp.n} says your government has failed. Your answer?`, [['Point to your record', s => addAppr(s.approval > 50 ? 1 : -1)], ['Ignore the question', () => { }], ['Hit back hard', s => { s.opp.pop -= 2; addAppr(-.5); s.scandal += 1; }]]],
  [s => s.regions.some(r => r.dis > 0), s => `Victims in ${s.regions.find(r => r.dis > 0).n} say help is slow. Is it?`, [['Fly there tomorrow', s => { s.regions.find(r => r.dis > 0).boost += 5; s.pc = Math.max(0, s.pc - 2); addAppr(.5); }], ['Order agencies to move faster', () => addAppr(.5)], ['Defend the response', () => addAppr(-1)]]],
  [() => true, () => 'What is your top priority for the coming year?', [['Jobs and the economy', () => { grp('business', 3); }], ['Fighting poverty', () => { grp('labor', 2); grp('farmers', 2); }], ['War on corruption', () => { grp('youth', 3); }]]],
  [s => s.vpx && s.vpx.rel < -10, s => `Vice President ${s.vpx.n} criticized you again. Is the VP still part of your team?`, [['We are one team', s => { s.vpx.rel += 5; addAppr(.3); }], ['The VP speaks for themselves', () => { }], ['The VP should resign from the cabinet', s => { s.vpx.rel -= 10; s.vpx.post = null; }]]],
  [() => true, () => 'There are rumours about your health. How are you feeling?', [['Laugh it off and do push-ups', () => addAppr(.8)], ['Release your medical records', s => { s.idx.press += 1; addAppr(.3); }], ['Refuse to answer', s => { s.scandal += 2; }]]]
];
function pressConference(auto) {
  const qs = PQ.filter(q => { try { return q[0](S); } catch (e) { return false; } }).sort(() => Math.random() - .5).slice(0, 3);
  S.cds.press = S.day + 90;
  const ask = i => {
    if (i >= qs.length) { news('You held a press conference at the palace.', 'gov'); return; }
    const q = qs[i];
    showModal({ title: `Press conference · question ${i + 1} of ${qs.length}`, text: q[1](S), choices: q[2].map(([t, f]) => ({ t, f: () => { f(S); ask(i + 1); } })) });
  };
  if (auto) showModal({ ev: 1, title: 'The press corps demands answers', text: 'With questions piling up, reporters are camped outside the palace. You face them now.', choices: [{ t: 'Face the cameras', f: () => ask(0) }, { t: 'Hide from the press', h: 'Scandal ↑, approval ↓', f: () => { S.scandal += 4; addAppr(-1); } }] });
  else ask(0);
}
ACT.press = () => pressConference(false);

// ---------- 5. save backups ----------
function backupModal() {
  showModal({ title: 'Back up or restore your saves', html: `<p>Saves live only in this browser. Download a backup to move them to another phone or computer, or to keep them safe.</p>
    <div class="btns"><button class="btn p" id="bk-dl">Download backup file</button><button class="btn" id="bk-cp">Copy backup code</button></div>
    <h3>Restore</h3><p class="mut" style="font-size:14px">Restoring replaces the saves in this browser.</p>
    <div class="btns"><label class="btn" style="cursor:pointer">Choose a backup file<input type="file" id="bk-file" accept=".json,application/json" hidden></label></div>
    <textarea id="bk-code" rows="3" placeholder="…or paste a backup code here" style="width:100%;margin-top:8px;font:13px monospace;border-radius:8px;border:1.5px solid var(--line);padding:6px;background:var(--paper);color:var(--ink)"></textarea>
    <div class="btns"><button class="btn" id="bk-paste">Restore from code</button></div>`, choices: [{ t: 'Done' }] });
  const data = () => localStorage.getItem(SKEY) || '{}';
  const restore = txt => { try { const o = JSON.parse(txt); if (typeof o !== 'object' || !Object.values(o).every(v => v && v.s)) throw 0; localStorage.setItem(SKEY, JSON.stringify(o)); toast(`Restored ${Object.keys(o).length} save${Object.keys(o).length === 1 ? '' : 's'}. Load one from the main menu.`); } catch (e) { toast('That backup could not be read.'); } };
  $('#bk-dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data()], { type: 'application/json' })); a.download = `pangulo-saves-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  $('#bk-cp').onclick = () => { navigator.clipboard?.writeText(data()).then(() => toast('Backup code copied.'), () => { $('#bk-code').value = data(); toast('Copy the code from the box below.'); }); };
  $('#bk-file').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(restore); };
  $('#bk-paste').onclick = () => restore($('#bk-code').value.trim());
}
menuModal = function () {
  const sv = readSaves();
  showModal({ title: 'Menu', html: `<p class="mut">Saves are kept in this browser. The game also autosaves every month.</p>`,
    choices: [
      ...['1', '2', '3'].map(k => ({ t: `Save to slot ${k}`, h: sv[k] ? `Overwrites: ${sv[k].label}` : 'Empty', f: () => toast(writeSave(k) ? `Saved to slot ${k}` : 'Could not save in this browser.') })),
      { t: 'Back up or restore saves', h: 'Move your games to another device', f: () => setTimeout(backupModal, 0) },
      { t: 'Settings', h: 'Game speed, briefings, year-in-review', f: () => settingsModal() },
      { t: 'How to play', f: () => showModal({ title: 'How to play', html: HELP, choices: [{ t: 'Got it' }] }) },
      { t: 'Quit to main menu', h: 'Unsaved progress since the last autosave is lost', f: () => { setSpeed(0); modalQ = []; modalOpen = false; $('#modal').hidden = true; startScreen(); } },
      { t: 'Back to the game' }
    ] });
};
$('#start .form').insertAdjacentHTML('beforeend', '<button class="btn" id="bk-start" style="margin-top:10px">Back up or restore saves</button>');
$('#bk-start').onclick = () => backupModal();

// ---------- hooks ----------
const _fm3 = featMigrate;
featMigrate = function () {
  _fm3(); dipMigrate();
  (S.custom || []).forEach(b => { if (!BILLS.find(x => x.id === b.id)) BILLS.push(b); });
};
const _loadSave3 = loadSave;
loadSave = function (slot) {
  for (let i = BILLS.length - 1; i >= 0; i--) if (BILLS[i].custom) BILLS.splice(i, 1);
  try { const sv = readSaves()[slot]; (sv ? JSON.parse(sv.s).custom || [] : []).forEach(b => BILLS.push(b)); } catch (e) { }
  return _loadSave3(slot);
};
const _newGame3 = newGame;
newGame = function (o) { for (let i = BILLS.length - 1; i >= 0; i--) if (BILLS[i].custom) BILLS.splice(i, 1); _newGame3(o); };
const _fmo3 = featMonthly;
featMonthly = function () {
  _fmo3();
  try {
    dipMonthly();
    if (Math.random() < .14) congressBill();
    if (S.scandal > 40 && !cd('press') && !pendingEvent && Math.random() < .3) pressConference(true);
  } catch (e) { console.error(e); }
};
const _mb3 = makeBrief;
makeBrief = function () {
  _mb3(); if (!S.brief) return;
  const it = S.brief.items, d = S.dip;
  if (d && d.inf >= 60) { const k = Object.keys(S.rel).filter(k => Object.keys(AGR).some(t => agrOK(k, t) && S.rel[k] >= AGR[t][1] && !d.talks[k + '|' + t])).sort((a, b) => S.rel[b] - S.rel[a])[0]; if (k) it.push({ p: 4, t: `We have ${Math.floor(d.inf)} diplomatic influence. ${PARTNERS[k].n} is open to a new agreement.`, a: 'tab', x: 'wd', b: 'World' }); }
  const avail = BILLS.filter(b => (!b.only || b.only.includes(S.cid)) && !S.laws.includes(b.id) && !b.custom).length;
  if (!avail && !(S.custom || []).some(b => !S.bills[b.id])) it.push({ p: 3, t: 'Every bill on the books has been dealt with. Draft a new one in Congress.', a: 'tab', x: 'cg', b: 'Draft' });
  S.brief.items = it.sort((a, b) => b.p - a.p).slice(0, 4);
};
const _cg3 = paneCongress;
paneCongress = function () {
  let h = _cg3(); const i = h.indexOf('<h3>Bills you can file</h3>');
  if (i >= 0) h = h.slice(0, i) + draftHTML() + h.slice(i);
  return h.replace('<h3>Bills you can file</h3>', `<h3>Bills you can file</h3>${BILLS.some(b => (!b.only || b.only.includes(S.cid)) && !S.laws.includes(b.id)) ? '' : '<p class="mut">No bills left to file. Draft a new one above.</p>'}`);
};
const _ov3 = paneOverview;
paneOverview = function () {
  const h = _ov3(); const i = h.indexOf('<h3>Situation</h3>');
  const btn = `<div class="btns" style="margin-bottom:4px"><button class="btn" data-a="press" ${cd('press') ? 'disabled' : ''}>${cd('press') ? `Next press conference in ${cdLeft('press')} days` : 'Hold a press conference'}</button></div>`;
  return i < 0 ? h : h.slice(0, i) + btn + h.slice(i);
};
TLK.dip = 'Diplomacy';
ACH.push(
  ['drafter', 'Legislator-in-chief', 'Enact 5 bills you drafted yourself.', s => (s.custom || []).filter(b => b.author === 'you' && s.laws.includes(b.id)).length >= 5],
  ['diplomat', 'Master diplomat', 'Sign 6 international agreements.', s => Object.values(s.deals).reduce((a, d) => a + Object.values(d).filter(Boolean).length, 0) >= 6],
  ['balanced', 'Friends with everyone', 'Keep both the US and China at relations 40+.', s => 'USA' in s.rel && s.rel.USA >= 40 && s.rel.CHN >= 40]
);
document.head.insertAdjacentHTML('beforeend', `<style>
.box.draft{border:2px dashed var(--navy2)}
.wcard{background:var(--paper2);border-radius:10px;padding:8px 10px;margin:6px 0;cursor:pointer;border:1.5px solid transparent}
.wcard:hover{border-color:var(--line)}.wcard.open{border-color:var(--navy2);border-radius:10px 10px 0 0;margin-bottom:0}
.box.wdet{border-radius:0 0 10px 10px;margin-top:0;border:1.5px solid var(--navy2);border-top:0}
.align{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;font-weight:700}
.atrack{flex:1;height:8px;border-radius:4px;background:linear-gradient(90deg,#c8102e,var(--line) 35%,var(--line) 65%,#1d4ed8);position:relative}
.atrack i{position:absolute;top:-4px;width:16px;height:16px;border-radius:50%;background:var(--paper);border:3px solid var(--ink);transform:translateX(-50%)}
</style>`);
