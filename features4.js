// Round 1 of the economy expansion: central bank & currency, IMF programs, state companies,
// flagship megaprojects, confidential funds, "why?" breakdowns and concrete campaign promises.

// ---------- shared helpers ----------
const OPENSEC = {};
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.sec) OPENSEC[d.dataset.sec] = d.open; }, true);
const sec = (id, title, body, sub) => `<details class="sec" data-sec="${id}" ${OPENSEC[id] ? 'open' : ''}><summary><b>${title}</b>${sub ? ` <small class="mut">${sub}</small>` : ''}</summary>${body}</details>`;
// short-term effects that decay like S.tmp, but tracked by source so "Why?" can name them
function addT(f, key, x) { S.tmp[f] += x; S.tsrc = S.tsrc || {}; (S.tsrc[f] = S.tsrc[f] || {})[key] = (S.tsrc[f][key] || 0) + x; }
function decayT() { Object.values(S.tsrc || {}).forEach(o => Object.keys(o).forEach(k => { o[k] *= .8; if (Math.abs(o[k]) < .001) delete o[k]; })); }
const tsrc = (f, k) => ((S.tsrc || {})[f] || {})[k] || 0;
const mo = () => S.date.y * 12 + S.date.m;
const g100 = x => S.gdp * x / 100; // % of GDP -> money
const sfm = x => (x < 0 ? '−' : '+') + fm(Math.abs(x));

// ---------- 1. central bank & currency ----------
const CBTYPES = [
  ['Hawkish technocrat', 9, 'Fights inflation first. Markets trust them.'],
  ['Pragmatic economist', 6, 'Balances growth and prices. Listens, sometimes.'],
  ['Party loyalist', 2, 'Does what you ask. Markets get nervous.']
];
function cbMigrate() {
  if (S.cbk) return;
  const n0 = +(C().infl + 2).toFixed(1);
  S.cbk = { n: personName(), t: 1, ind: 6, r: n0, n0, fx: 100, fx6: [100], res: 6, push: 0, pushT: 0 };
}
const cbTarget = () => { const k = S.cbk; return clamp(k.n0 + 1.3 * (S.infl - C().infl) - .4 * (C().pot - S.growth) + k.push * (1 - k.ind / 12), .5, 25); };
function cbMonthly() {
  const k = S.cbk;
  if (k.pushT > 0 && --k.pushT === 0) k.push = 0;
  k.r = clamp(k.r + (cbTarget() - k.r) * .35, .25, 30);
  const gap = k.r - k.n0;
  addT('growth', 'rates', -gap * .05); addT('infl', 'rates', -gap * .06);
  // currency: real-rate gap, budget, growth, trust in the central bank, debt stress
  const pull = (k.r - S.infl - 1.5) * .25 + balancePct() * .08 + (S.growth - 4) * .06 + (k.ind - 5) * .04 - Math.max(0, debtPct() - 70) * .02 - (S.imf && S.imf.fail ? .4 : 0) + (100 - k.fx) * .01;
  k.fx = clamp(k.fx * (1 + (pull + rnd(-.6, .6)) / 100), 40, 160);
  k.fx6.push(k.fx); if (k.fx6.length > 7) k.fx6.shift();
  const dep = (k.fx6[0] - k.fx) / k.fx6[0] * 100; // % fall over 6 months
  if (dep > 0) addT('infl', 'fx', dep * .015); else addT('infl', 'fx', dep * .006);
  addT('growth', 'fx', clamp(dep, -10, 10) * .004);
  k.res = clamp(k.res + (balancePct() > -3 ? .05 : -.05) + (dep > 5 ? -.3 : 0), .5, 14);
  if (dep > 14 && !S.over && !pendingEvent && !cd('fxcrisis')) currencyCrisis(dep);
}
function currencyCrisis(dep) {
  S.cds.fxcrisis = S.day + 365;
  showModal({ ev: 1, title: 'Currency crisis', text: `The ${C().cur.s} has lost ${dep.toFixed(0)}% of its value in six months. Importers panic, fuel prices jump and money flees the country. Reserves cover ${S.cbk.res.toFixed(1)} months of imports.`, choices: [
    { t: 'Defend the currency with reserves', h: 'Reserves ↓↓, currency steadies', f: () => { S.cbk.res = Math.max(.5, S.cbk.res - 2.5); S.cbk.fx *= 1.06; } },
    { t: 'Ask the central bank for an emergency hike', h: 'Rates up 3 points, growth ↓', f: () => { S.cbk.r += 3; S.cbk.fx *= 1.04; grp('business', -4); } },
    { t: 'Impose capital controls', h: 'Currency holds, investors ↓↓', f: () => { S.cbk.fx *= 1.03; grp('business', -10); Object.keys(S.rel).forEach(x => relc(x, -2)); } },
    { t: 'Call the IMF', h: 'Opens emergency talks', f: () => setTimeout(imfModal, 0) }
  ] });
}
ACT.cbpush = x => {
  if (!needPC(8)) return;
  const k = S.cbk; k.push = +x * 2; k.pushT = 6;
  const ok = Math.random() > k.ind / 11;
  if (k.ind >= 7) { k.fx *= .985; news(`Markets wobble after you publicly urge the central bank to ${+x < 0 ? 'cut' : 'raise'} rates.`, 'econ'); }
  toast(ok ? `Governor ${k.n} signals a ${+x < 0 ? 'cut' : 'hike'}.` : `Governor ${k.n} politely ignores you.`);
  if (!ok) k.push = 0;
};
ACT.cbappoint = () => {
  showModal({ title: 'Appoint a central bank governor', html: `<p>Replacing ${esc(S.cbk.n)} costs 15 political capital. Markets watch how independent your pick is.</p>`,
    choices: CBTYPES.map(([t, ind, d], i) => { const nm = personName(); return { t: `${nm} · ${t}`, h: d, f: () => {
      if (!needPC(15)) return; const k = S.cbk; k.n = nm; k.t = i; k.ind = ind + ri(-1, 1);
      k.fx *= 1 + (ind - 5) * .006; if (ind <= 3) { grp('business', -4); S.scandal += 2; }
      news(`${k.n} named central bank governor (${t.toLowerCase()}).`, 'econ'); tl(`New central bank governor: ${k.n}`, 'econ');
    } }; }).concat([{ t: 'Keep the current governor' }]) });
};
function cbHTML() {
  const k = S.cbk, dep = (k.fx6[0] - k.fx) / k.fx6[0] * 100;
  return sec('cb', 'Central bank & currency', `<p class="mut" style="font-size:14px">Governor <b>${esc(k.n)}</b> · ${CBTYPES[k.t][0].toLowerCase()} · independence ${k.ind}/10. Higher rates cool inflation and steady the currency but slow growth and raise the government's borrowing costs.</p>
    <div class="kpis"><div class="kpi"><small>Policy rate</small><b>${pct(k.r, 2)}</b><small>neutral ${pct(k.n0)}</small></div>
    <div class="kpi"><small>Currency</small><b class="${dep > 8 ? 'bad' : ''}">${k.fx.toFixed(0)}</b><small>${dep > 0 ? '▼' : '▲'} ${Math.abs(dep).toFixed(1)}% in 6 months</small></div>
    <div class="kpi"><small>Reserves</small><b class="${k.res < 3 ? 'bad' : ''}">${k.res.toFixed(1)}</b><small>months of imports</small></div></div>
    <div class="btns"><button class="btn" data-a="cbpush" data-x="-1" ${S.pc < 8 ? 'disabled' : ''}>Urge a rate cut · 8 PC</button><button class="btn" data-a="cbpush" data-x="1" ${S.pc < 8 ? 'disabled' : ''}>Urge a rate hike · 8 PC</button><button class="btn" data-a="cbappoint">Replace the governor</button></div>`,
    `${pct(k.r, 2)} · currency ${k.fx.toFixed(0)}`);
}
const _rate4 = rate;
rate = function () { let r = _rate4(); if (S.cbk) r += (S.cbk.r - S.cbk.n0) * .25; if (S.imfGradM > mo()) r -= .8; return Math.max(.5, r); };

// ---------- 2. IMF ----------
const IB = () => S.imf || { vat0: S.tax.vat, sp0: S.spend, corr0: S.idx.corr, m0: mo() + 1 };
const IMFC = {
  deficit: ['Keep the deficit under 3% of GDP', () => balancePct() >= -3],
  vat: ['Raise the VAT by 2 points', () => S.tax.vat >= IB().vat0 + 2],
  spend: ['Cut total spending by 1.5% of GDP', () => S.spend <= IB().sp0 - 1.5],
  priv: ['Privatize a state company', () => (S.soe || []).some(x => !x.own && x.sold >= IB().m0)],
  cb: ['Guarantee central bank independence (7+)', () => S.cbk.ind >= 7],
  transp: ['Abolish confidential funds', () => (S.cf ? S.cf.lvl === 0 : true)],
  corr: ['Cut corruption by 4 points', () => S.idx.corr <= IB().corr0 - 4]
};
const imfAvail = () => !S.imf && !cd('imf') && (S.cash < g100(1) || debtPct() > 65 || ['BB', 'B', 'CCC'].includes(rating()) || (S.cbk && S.cbk.res < 3) || cd('fxcrisis'));
function imfModal() {
  if (S.imf) return toast('You already have an IMF program.');
  const need = ['B', 'CCC'].includes(rating()) ? 3 : 2, amt = g100(4);
  showModal({ title: 'Borrow from the IMF', html: `<p>The Fund offers <b>${fm(amt)}</b> at a low rate, paid in three tranches over a year. In return you must meet conditions, checked every four months. Miss them and the money stops.</p>
    <p class="mut" style="font-size:14px">Pick <b>${need}</b> conditions to negotiate. Unions and the left will protest; investors will cheer. A completed program cuts your borrowing costs for three years.</p>
    ${Object.entries(IMFC).filter(([k]) => k !== 'priv' || (S.soe || []).some(x => x.own)).map(([k, [n, t]]) => `<label class="row prom-o"><span class="l"><b>${n}</b><small>${t() ? 'Already met today' : 'Not met yet'}</small></span><input type="checkbox" data-imfc="${k}"></label>`).join('')}`,
    choices: [{ t: 'Sign the letter of intent', f: () => {
      const cs = [...document.querySelectorAll('[data-imfc]:checked')].map(x => x.dataset.imfc);
      if (cs.length < need) { toast(`Pick at least ${need} conditions.`); return setTimeout(imfModal, 0); }
      S.imf = { amt, conds: cs.slice(0, need + 1), rev: 0, fail: 0, next: mo() + 4, m0: mo(), vat0: S.tax.vat, sp0: S.spend, corr0: S.idx.corr };
      const t = amt * .4; S.cash += t; S.debt += t;
      grp('labor', -8); grp('youth', -5); grp('business', 6); addAppr(-3); if (S.opp) S.opp.pop += 3;
      S.parties.forEach(p => { if (p.id !== 'you' && p.ide < -.3) p.rel -= 8; });
      S.cbk.fx *= 1.05; S.cbk.res += 2; S.stats.imf = (S.stats.imf || 0) + 1;
      (S.seeds = S.seeds || []).push({ k: 'imf', d: S.day });
      news(`You signed an IMF program worth ${fm(amt)}. Unions call it a surrender.`, 'econ'); tl(`IMF program signed: ${fm(amt)}`, 'econ');
    } }, { t: 'Not now' }] });
}
document.addEventListener('change', e => { if (!e.target.dataset.imfc) return; const n = document.querySelectorAll('[data-imfc]:checked').length; document.querySelectorAll('[data-imfc]').forEach(x => { if (!x.checked) x.disabled = n >= 3; }); });
ACT.imf = () => imfModal();
function imfMonthly() {
  const I = S.imf; if (!I || mo() < I.next) return;
  const met = I.conds.filter(c => IMFC[c][1]()), missed = I.conds.filter(c => !IMFC[c][1]());
  I.rev++; I.next = mo() + 4;
  if (!missed.length || (missed.length === 1 && I.conds.length > 2 && Math.random() < .5)) {
    if (I.rev < 3) { const t = I.amt * .3; S.cash += t; S.debt += t; news(`IMF review ${I.rev} passed. Next tranche of ${fm(t)} released.`, 'good'); }
    else { S.imf = null; S.cds.imf = S.day + 720; graduate(); }
  } else {
    I.fail++; S.cbk.fx *= .97; grp('business', -4);
    news(`IMF review ${I.rev} failed: ${missed.map(c => IMFC[c][0].toLowerCase()).join('; ')}. The tranche is frozen.`, 'bad');
    if (I.fail >= 2) { S.imf = null; S.cds.imf = S.day + 720; S.cbk.fx *= .93; addAppr(-2); news('The IMF suspends your program. Markets slump.', 'bad'); tl('IMF program collapsed', 'econ'); }
  }
}
function graduate() {
  S.imfOK = 1; S.imfGradM = mo() + 36;
  showModal({ cer: 1, kick: 'IMF program completed', title: 'Back on our own feet', sub: 'The Fund praises your discipline. Borrowing costs fall for the next three years.', lines: ['Credit rating outlook: positive', 'Investors return'], choices: [{ t: 'Continue' }] });
  S.cbk.fx *= 1.04; grp('business', 6); tl('Completed the IMF program', 'econ');
}
function imfHTML() {
  const I = S.imf;
  if (!I) return sec('imf', 'IMF', `<p class="mut" style="font-size:14px">${imfAvail() ? 'Your finances qualify for an IMF program: a large, cheap loan with strict conditions.' : 'The IMF lends only when a country is in trouble: an empty treasury, high debt, a junk credit rating or a currency crisis.'}</p>
    <div class="btns"><button class="btn" data-a="imf" ${imfAvail() ? '' : 'disabled'}>Request an IMF program</button></div>`, S.imfGradM > mo() ? 'graduated · cheaper borrowing' : imfAvail() ? 'available' : '');
  return sec('imf', 'IMF program', `<p style="font-size:14px">Loan ${fm(I.amt)} · review ${I.rev + 1} of 3 in ${I.next - mo()} months${I.fail ? ` · <b class="bad">${I.fail} failed review</b>` : ''}</p>
    ${I.conds.map(c => `<div class="row"><div class="l"><b>${IMFC[c][0]}</b></div><span class="pill ${IMFC[c][1]() ? 'ally' : 'rival'}">${IMFC[c][1]() ? 'On track' : 'Off track'}</span></div>`).join('')}`, `review in ${I.next - mo()} mo`);
}

// ---------- 3. state companies ----------
const SOEDEF = {
  air: ['national airline', .5, -.02, 'Flies the flag. Often loses money; unions strike.', 'labor'],
  power: ['power utility', 1.6, .05, 'Keeps the lights on. Its prices hit every household.', 'labor'],
  oil: ['oil and gas company', 2.4, .11, 'The biggest cash cow, if well run. Profits swing with oil prices.', 'business'],
  bank: ['state bank', 1.8, .09, 'Lends to farmers and small firms; tempting for political loans.', 'business'],
  rail: ['railway company', .5, -.06, 'Needs subsidies but moves millions of commuters.', 'labor'],
  lotto: ['national lottery', .25, .3, 'Pure profit for charity and health programs, with scandal risk.', 'church'],
  port: ['ports authority', .6, .1, 'Collects fees on every container.', 'business']
};
const SOEN = {
  PHL: { air: 'Haribon Airways', power: 'Liwanag Power Corp.', oil: 'Bagong Langis Energy', bank: 'Bangko ng Bayan', rail: 'Riles ng Bayan', lotto: 'National Charity Lottery', port: 'Pantalan Authority' },
  IDN: { air: 'Rajawali Air', power: 'Listrik Nusantara', oil: 'Minyak Nusantara Energi', bank: 'Bank Usaha Bangsa', rail: 'Kereta Bangsa', lotto: 'Lotre Amal Nasional', port: 'Pelabuhan Samudra' },
  VNM: { air: 'Sen Vang Air', power: 'Anh Sang Power', oil: 'Dau Khi Phuong Nam', bank: 'Hong Ha State Bank', rail: 'Duong Sat Thong Nhat', lotto: 'National Welfare Lottery', port: 'Ben Cang Authority' },
  MYS: { air: 'Helang Air', power: 'Tenaga Suria', oil: 'Minyak Bumi Holdings', bank: 'Bank Seri Rakyat', rail: 'Keretapi Semenanjung', lotto: 'Loteri Kebajikan', port: 'Pelabuhan Selat' },
  THA: { air: 'Hongsa Airways', power: 'Siam Grid Authority', oil: 'Chao Phraya Petroleum', bank: 'Golden Land State Bank', rail: 'Thai Rail Authority', lotto: 'Government Welfare Lottery', port: 'Gulf Ports Authority' }
};
function soeMigrate() {
  if (S.soe) return;
  const ids = Object.keys(SOEDEF).filter(k => k !== 'lotto' || S.cid !== 'MYS');
  S.soe = ids.map(id => ({ id, n: (SOEN[S.cid] || SOEN.PHL)[id], own: 1, val: SOEDEF[id][1] * rnd(.8, 1.2), eff: ri(35, 60), price: 0, crony: Math.random() < .3 ? 1 : 0, ceo: personName(), sold: 0, prof: 0 }));
}
const soeMargin = x => Math.min(.35, SOEDEF[x.id][2] + (x.eff - 50) * .0025 + x.price * .035 + (x.id === 'oil' ? (S.oilP || 0) : 0));
const soeProfit = x => x.own ? g100(x.val) * soeMargin(x) / 12 : 0; // per month
const soeNetYear = () => sum((S.soe || []).map(soeProfit)) * 12;
function soeMonthly() {
  S.oilP = clamp((S.oilP || 0) * .95 + rnd(-.01, .01), -.08, .08);
  let div = 0;
  S.soe.forEach(x => {
    if (!x.own) return;
    const p = soeProfit(x); x.prof = p * 12;
    if (p > 0) div += p * .8;
    else div += p; // losses are covered by the treasury
    x.eff = clamp(x.eff + ((x.crony ? 35 : 62) - x.eff) * .02 + rnd(-1, 1), 5, 95);
    if (x.crony && Math.random() < .01) { S.scandal += 6; news(`Auditors flag irregular contracts at ${x.n}, run by a political appointee.`, 'bad'); }
    if (['air', 'rail', 'power'].includes(x.id) && Math.random() < (x.eff < 35 ? .02 : .006) + (x.price > 0 ? .01 : 0) && !pendingEvent && !S.over) soeStrike(x);
    if (x.price > 0) { addT('infl', 'soe', x.price * (x.id === 'power' || x.id === 'oil' ? .05 : .015)); addT('appr', 'soe', -x.price * .08); }
    if (x.price < 0) { addT('infl', 'soe', x.price * .03); addT('appr', 'soe', -x.price * .05); }
  });
  S.cash += div; S.soeDiv = div * 12;
  if (S.cash < 0) { S.debt -= S.cash; S.cash = 0; }
}
function soeStrike(x) {
  showModal({ ev: 1, title: `Strike at ${x.n}`, text: `Workers at the ${SOEDEF[x.id][0]} walk out over pay and conditions. ${x.id === 'air' ? 'Flights are grounded.' : x.id === 'rail' ? 'Commuters are stranded.' : 'Rotating blackouts begin.'}`, choices: [
    { t: 'Give them a raise', h: `−${fm(g100(x.val) * .02)} a year in profit, labor ↑`, f: () => { x.eff -= 4; grp('labor', 4); } },
    { t: 'Negotiate slowly', h: 'Some disruption, growth ↓ slightly', f: () => { addT('growth', 'soe', -.15); addAppr(-1); } },
    { t: 'Break the strike', h: 'Labor ↓↓, efficiency ↑', f: () => { x.eff += 6; grp('labor', -8); S.regions[0].unrest += 6; } }
  ] });
}
ACT.soe = v => {
  const [id, a] = v.split('|'); const x = S.soe.find(s => s.id === id); if (!x) return;
  if (a === 'pro') { if (!needPC(6)) return; x.crony = 0; x.ceo = personName(); x.eff += 3; news(`A professional manager, ${x.ceo}, takes over ${x.n}.`, 'econ'); }
  if (a === 'crony') { x.crony = 1; x.ceo = personName(); S.pc += 8; const p = S.parties.find(p => p.coal && p.id !== 'you'); if (p) p.rel += 6; news(`${x.ceo}, a party ally, is named head of ${x.n}.`, 'gov'); }
  if (a === 'up') { x.price = Math.min(2, x.price + 1); news(`${x.n} raises its prices.`, 'econ'); }
  if (a === 'down') { x.price = Math.max(-2, x.price - 1); news(`${x.n} cuts its prices.`, 'econ'); }
  if (a === 'inv') { const c = g100(x.val) * .15; spend(c); x.val *= 1.08; x.eff += 4; news(`You invest ${fm(c)} to expand ${x.n}.`, 'econ'); }
  if (a === 'sell') confirmModal(`Privatize ${x.n}?`, `Buyers offer about ${fm(soeSalePrice(x))} (based on its value and how well it is run). You lose its yearly dividends of ${fm(Math.max(0, x.prof))}. Business cheers; unions protest.`, () => {
    if (!needPC(12)) return; const v = soeSalePrice(x); S.cash += v; x.own = 0; x.sold = mo(); grp('business', 6); grp('labor', -6);
    if (x.crony) { S.scandal += 8; news(`Critics say ${x.n} was sold cheaply to a presidential friend.`, 'bad'); }
    news(`${x.n} privatized for ${fm(v)}.`, 'econ'); tl(`Privatized ${x.n} for ${fm(v)}`, 'econ'); (S.seeds = S.seeds || []).push({ k: 'priv', d: S.day, x: x.n }); render();
  });
  if (a === 'buy') confirmModal(`Nationalize ${x.n}?`, `Buying it back costs about ${fm(g100(x.val) * 1.1)}. Its profits return to the treasury. Investors will be uneasy.`, () => {
    if (!needPC(12)) return; spend(g100(x.val) * 1.1); x.own = 1; x.eff = 55; grp('business', -8); grp('labor', 5); news(`The state takes back ${x.n}.`, 'econ'); render();
  });
};
const soeSalePrice = x => g100(x.val) * (.55 + x.eff / 110) * (x.crony ? .8 : 1);
function soeHTML() {
  const net = soeNetYear();
  return sec('soe', 'State companies', `<p class="mut" style="font-size:14px">Their profits pay dividends into the treasury; their losses are covered by it. Professional managers run them better; political appointees earn you favours. Raising prices brings in money but feeds inflation and anger.</p>
    ${S.soe.map(x => {
      const d = SOEDEF[x.id];
      if (!x.own) return `<div class="row"><div class="l"><b>${esc(x.n)}</b><small>Private since ${MON[(x.sold - 1) % 12]} ${Math.floor((x.sold - 1) / 12)}</small></div><button class="btn" data-a="soe" data-x="${x.id}|buy">Nationalize</button></div>`;
      return `<div class="row soe"><div class="l"><b>${esc(x.n)}</b> <span class="pill ${x.prof >= 0 ? 'ally' : 'rival'}">${sfm(x.prof)}/yr</span><small>${d[0][0].toUpperCase() + d[0].slice(1)} · ${d[3]}<br>Run by ${esc(x.ceo)} (${x.crony ? 'political appointee' : 'professional'}) · efficiency ${x.eff.toFixed(0)} · prices ${['very low', 'low', 'normal', 'high', 'very high'][x.price + 2]} · worth ${fm(g100(x.val))}</small>
        <div class="btns">${x.crony ? `<button class="btn" data-a="soe" data-x="${x.id}|pro" ${S.pc < 6 ? 'disabled' : ''}>Hire a professional · 6 PC</button>` : `<button class="btn" data-a="soe" data-x="${x.id}|crony">Appoint an ally · +8 PC</button>`}
        <button class="btn" data-a="soe" data-x="${x.id}|up" ${x.price >= 2 ? 'disabled' : ''}>Raise prices</button><button class="btn" data-a="soe" data-x="${x.id}|down" ${x.price <= -2 ? 'disabled' : ''}>Cut prices</button>
        <button class="btn" data-a="soe" data-x="${x.id}|inv">Invest · ${fm(g100(x.val) * .15)}</button><button class="btn" data-a="soe" data-x="${x.id}|sell">Privatize</button></div></div></div>`;
    }).join('')}`, `${sfm(net)} a year to the treasury`);
}

// ---------- 4. flagship megaprojects ----------
const MEGA = {
  subway: ['Capital Subway', 2.4, 60, 'Underground rail beneath the capital.', { gr: .15, infra: 4, dev: [[0, 10]], appr0: 8 }],
  hsr: ['North–South High-Speed Railway', 3.2, 72, 'Bullet trains linking the main cities.', { gr: .2, infra: 5, dev: [[1, 6], [2, 6]] }],
  airport: ['New International Airport', 1.8, 48, 'A modern gateway for tourists and cargo.', { gr: .12, infra: 2, dev: [[0, 4]] }],
  nuke: ['Nuclear Power Plant', 2.8, 84, 'Cheap, steady power. Some fear an accident.', { gr: .2, infl: -.2, protest: 1 }],
  bridge: ['Island-Link Mega Bridge', 1.6, 54, 'Joins two islands with a 30-km bridge.', { gr: .08, dev: [[-1, 8], [-2, 8]] }],
  dam: ['Mega Dam & Irrigation', 1.4, 48, 'Water for farms and cities; villages must move.', { food: 6, drr: 3, farm: 4, protest: 1 }],
  port: ['Deep-Sea Port & Industrial Zone', 1.4, 42, 'Factories and shipping jobs.', { gr: .15, dev: [[-3, 6]] }],
  capital: ['New Administrative Capital', 4.5, 96, 'A planned capital away from the congested old one.', { gr: .1, dev: [[-1, 14]], appr0: -3 }]
};
const FIN = {
  budget: ['National budget', 'Paid from the treasury as it is built.', () => true],
  jpn: ['Japanese soft loan', 'Cheap, careful, fewer overruns. Needs relations with Japan 35+.', () => (S.rel.JPN ?? -99) >= 35],
  chn: ['Chinese loan', 'Built faster, but overruns and graft are common. The US frowns.', () => (S.rel.CHN ?? -99) >= 15],
  ppp: ['Public–private partnership', 'Private builders pay 60% and charge tolls for decades.', () => S.groups.business >= 45]
};
const megaReg = i => i >= 0 ? S.regions[Math.min(i, S.regions.length - 1)] : S.regions[S.regions.length + i] || S.regions[0];
function megaMonthly() {
  (S.mega || []).forEach(m => {
    if (m.done || m.pause) return;
    const M = MEGA[m.id];
    const speed = (m.fin === 'chn' ? 1.25 : 1) * clamp(deptEff('infra'), .5, 1.4) * (1 - Math.max(0, S.idx.corr - 40) * .005) * (m.slow > 0 ? .4 : 1);
    if (m.slow > 0) m.slow--;
    const step = 100 / M[2] * speed;
    const cost = g100(M[1]) * m.over * step / 100;
    const share = m.fin === 'ppp' ? .4 : 1;
    if (m.fin === 'budget' || m.fin === 'ppp') spend(cost * share); else { S.debt += cost; S.cash += 0; }
    m.spent += cost * share; m.p = Math.min(100, m.p + step);
    if (m.fin === 'chn' && Math.random() < .015) { S.scandal += 5; news(`Reports of kickbacks on the ${M[0]} contract.`, 'bad'); }
    if (!pendingEvent && !S.over && Math.random() < (m.fin === 'jpn' ? .02 : m.fin === 'chn' ? .05 : .035)) megaSnag(m);
    if (m.p >= 100) megaDone(m);
  });
}
function megaSnag(m) {
  const M = MEGA[m.id];
  const k = pick(['over', 'delay', 'protest']);
  if (k === 'over') showModal({ ev: 1, title: `${M[0]}: cost overrun`, text: `Contractors say the ${M[0]} will cost ${Math.round((.15 + Math.random() * .15) * 100)}% more than planned.`, choices: [
    { t: 'Pay it', h: 'Cost ↑', f: () => { m.over *= 1.22; } },
    { t: 'Scale it down', h: 'Cheaper, smaller benefits', f: () => { m.over *= 1.05; m.small = 1; } },
    { t: 'Investigate the contractors', h: 'Months of delay, corruption ↓', f: () => { m.slow = 6; S.idx.corr -= 1; } }] });
  else if (k === 'delay') showModal({ ev: 1, title: `${M[0]}: right-of-way dispute`, text: 'Landowners and informal settlers along the route refuse to move. Courts issue a temporary restraining order.', choices: [
    { t: 'Pay generous compensation', h: `−${fm(g100(.05))}`, f: () => spend(g100(.05)) },
    { t: 'Relocate families to new housing', h: 'Slower, but fair', f: () => { m.slow = 4; grp('labor', 2); } },
    { t: 'Clear the route by force', h: 'Fast, unrest ↑', f: () => { S.regions[0].unrest += 8; S.scandal += 4; (S.seeds = S.seeds || []).push({ k: 'demol', d: S.day, x: M[0] }); } }] });
  else showModal({ ev: 1, title: `${M[0]}: protest at the site`, text: 'Environmental groups and residents block the construction site.', choices: [
    { t: 'Hold public consultations', h: 'Delay, goodwill', f: () => { m.slow = 3; grp('youth', 3); } },
    { t: 'Ignore them', h: 'Youth ↓', f: () => { grp('youth', -4); } }] });
}
function megaDone(m) {
  const M = MEGA[m.id], e = M[4], k = m.small ? .6 : 1;
  m.done = 1; m.dm = mo();
  S.projGr += (e.gr || 0) * k; S.projIdx.infra = (S.projIdx.infra || 0) + (e.infra || 0) * k;
  if (e.food) S.projIdx.food = (S.projIdx.food || 0) + e.food * k; if (e.drr) S.projIdx.drr = (S.projIdx.drr || 0) + e.drr * k;
  (e.dev || []).forEach(([i, v]) => { const r = megaReg(i); r.devB += v * k; r.boost += 8; });
  if (e.farm) grp('farmers', e.farm); if (e.infl) addT('infl', 'mega', e.infl * 5);
  if (m.fin === 'ppp') { addAppr(-1); grp('business', 4); }
  addAppr(3); computeMods(); S.stats.mega = (S.stats.mega || 0) + 1; S.stats.proj++;
  tl(`Inaugurated the ${M[0]}`, 'build');
  showModal({ cer: 1, kick: 'Ribbon-cutting', title: M[0], sub: `Completed ${dstr(S.date)} after ${mo() - m.m0} months.`, lines: [`Total public cost ${fm(m.spent)}`, m.small ? 'Built at a reduced scale' : 'Built in full', 'Crowds turn out for the opening'], choices: [{ t: 'Cut the ribbon' }] });
}
ACT.mega = id => {
  const M = MEGA[id];
  if ((S.mega || []).filter(m => !m.done).length >= 2) return toast('You can build two flagship projects at a time.');
  showModal({ title: `Build the ${M[0]}?`, html: `<p>${M[3]} Estimated cost <b>${fm(g100(M[1]))}</b> over about ${Math.round(M[2] / 12)} years. Choose how to pay for it.</p>`,
    choices: Object.entries(FIN).map(([k, [n, d, ok]]) => ({ t: n + (ok() ? '' : ' (not available)'), h: d, f: () => {
      if (!ok()) return toast('That financing is not available now.');
      if (!needPC(15)) return;
      (S.mega = S.mega || []).push({ id, fin: k, p: 0, over: 1, spent: 0, m0: mo(), slow: 0 });
      if (k === 'chn') { relc('CHN', 6); relc('USA', -3); } if (k === 'jpn') relc('JPN', 5);
      if (M[4].protest) { grp('church', -3); grp('youth', -3); (S.seeds = S.seeds || []).push({ k: 'mega', d: S.day, x: M[0] }); }
      if (M[4].appr0) addAppr(M[4].appr0 / 2);
      news(`Groundbreaking: the ${M[0]} (${n.toLowerCase()}).`, 'econ'); tl(`Broke ground on the ${M[0]}`, 'build');
    } })).concat([{ t: 'Not now' }]) });
};
ACT.megapause = id => { const m = S.mega.find(x => x.id === id && !x.done); if (m) { m.pause = !m.pause; toast(m.pause ? 'Construction paused.' : 'Construction resumed.'); } };
function megaHTML() {
  const act = (S.mega || []).filter(m => !m.done), done = (S.mega || []).filter(m => m.done);
  const avail = Object.keys(MEGA).filter(id => !(S.mega || []).some(m => m.id === id));
  return sec('mega', 'Flagship projects', `<p class="mut" style="font-size:14px">Huge, multi-year works that define a presidency. Expect delays and overruns. Up to two at a time; each costs 15 PC to launch.</p>
    ${act.map(m => `<div class="row"><div class="l"><b>${MEGA[m.id][0]}</b><small>${FIN[m.fin][0]} · spent ${fm(m.spent)}${m.over > 1.01 ? ` · ${Math.round((m.over - 1) * 100)}% over budget` : ''}${m.pause ? ' · <b>paused</b>' : m.slow ? ' · delayed' : ''}</small><div class="bar2"><span>Progress</span>${meter(m.p, 'g')}<span>${m.p.toFixed(0)}%</span></div></div><button class="btn" data-a="megapause" data-x="${m.id}">${m.pause ? 'Resume' : 'Pause'}</button></div>`).join('')}
    ${done.length ? `<p style="font-size:14px">Completed: ${done.map(m => MEGA[m.id][0]).join(' · ')}</p>` : ''}
    ${avail.map(id => `<div class="row"><div class="l"><b>${MEGA[id][0]}</b><small>${MEGA[id][3]} About ${fm(g100(MEGA[id][1]))}, ${Math.round(MEGA[id][2] / 12)} years.</small></div><button class="btn" data-a="mega" data-x="${id}" ${act.length >= 2 || S.pc < 15 ? 'disabled' : ''}>Launch</button></div>`).join('')}`,
    act.length ? act.map(m => `${MEGA[m.id][0].split(' ').slice(-1)[0]} ${m.p.toFixed(0)}%`).join(' · ') : `${done.length} completed`);
}

// ---------- 5. confidential funds ----------
const CFL = [['None', 0], ['Modest', .015], ['Large', .05]];
function cfMigrate() { if (!S.cf) S.cf = { lvl: 0, bal: 0, heat: 0, used: 0 }; }
function cfMonthly() {
  const f = S.cf, a = g100(CFL[f.lvl][1]) / 12;
  if (a) { spend(a); f.bal += a; }
  f.heat = Math.max(0, f.heat * .985 - .05);
  if (f.lvl === 2) addT('appr', 'cf', -.03);
  if (f.heat > 8 && Math.random() < f.heat / 400 && !pendingEvent && !S.over) {
    const h = f.heat; f.heat *= .4; f.exposed = (f.exposed || 0) + 1;
    S.scandal += h * .8; addAppr(-h * .1); (S.seeds = S.seeds || []).push({ k: 'cf', d: S.day, h });
    showModal({ ev: 1, title: 'Auditors question your confidential funds', text: `State auditors found ${fm(f.used * .4)} in confidential spending with no receipts. The opposition demands an inquiry.`, choices: [
      { t: 'Release what records you can', h: 'Scandal eases, heat ↓', f: () => { S.scandal -= 5; f.heat *= .5; } },
      { t: 'Invoke national security', h: 'Scandal lingers', f: () => { S.idx.press -= 1; } }] });
  }
}
ACT.cflvl = x => { S.cf.lvl = +x; if (+x === 2) { S.scandal += 3; news('Your budget includes large confidential funds. The opposition calls them a slush fund.', 'bad'); } };
ACT.cfuse = x => {
  const f = S.cf, cost = g100(.004);
  if (f.bal < cost) return toast('Not enough left in the confidential funds.');
  f.bal -= cost; f.used += cost;
  if (x === 'gov') { const r = S.regions.filter(r => r.gov.p !== 'you').sort((a, b) => a.gov.rel - b.gov.rel)[0] || S.regions[0]; r.gov.rel += 30; f.heat += 4; toast(`Governor ${r.gov.n} of ${r.n} is suddenly friendlier.`); }
  if (x === 'scan') { S.scandal = Math.max(0, S.scandal - 12); f.heat += 7; toast('Some stories quietly disappear.'); }
  if (x === 'camp') { if (S.camp) S.camp.m += 2; else addAppr(1.5); f.heat += 5; toast('A well-funded "information drive" begins.'); }
  if (x === 'mil') { S.loyB += 6; f.heat += 5; toast('Generals receive generous "allowances".'); }
};
function cfHTML() {
  const f = S.cf, cost = g100(.004);
  return sec('cf', 'Confidential funds', `<p class="mut" style="font-size:14px">Money spent without receipts, for "security" and "intelligence". Useful in a pinch, but every use adds risk of an audit scandal, and the courts may come after you once you leave office.</p>
    <div class="field"><span>Yearly allocation</span><div class="seg">${CFL.map(([n, v], i) => `<button data-a="cflvl" data-x="${i}" class="${f.lvl === i ? 'on' : ''}">${n}${v ? ` · ${fm(g100(v))}` : ''}</button>`).join('')}</div></div>
    <div class="bar2"><span>Balance ${fm(f.bal)}</span>${meter(f.heat * 3, f.heat > 15 ? 'r' : '')}<span>${f.heat > 15 ? 'Hot' : f.heat > 6 ? 'Warm' : 'Quiet'}</span></div>
    <div class="btns">${[['gov', 'Win over a hostile governor'], ['scan', 'Make a scandal go away'], ['camp', S.camp ? 'Fund a campaign blitz' : 'Fund an image campaign'], ['mil', 'Keep the generals happy']].map(([k, n]) => `<button class="btn" data-a="cfuse" data-x="${k}" ${f.bal < cost ? 'disabled' : ''}>${n} · ${fm(cost)}</button>`).join('')}</div>`,
    f.lvl ? `${fm(f.bal)} available` : 'none');
}

// ---------- 6. "why is this happening?" ----------
function whyList(kind) {
  const c = C(), L = [];
  const t = (f, k) => tsrc(f, k);
  if (kind === 'growth') {
    let inv = 0; Object.entries(S.rel).forEach(([k, v]) => { inv += (PARTNERS[k]?.inv || 0) * (v - S.rel0[k]) * .006; });
    const deals = Object.values(S.deals).filter(x => x.trade).length;
    const remit = c.remit * ((S.rel.GULF - 45) * .006 + ((S.groups.ofw ?? 50) - 50) * .004);
    const avgUn = sum(S.regions.map(r => r.unrest * r.pop)) / S.pop;
    const known = ['rates', 'fx', 'soe', 'mega'].reduce((a, k) => a + t('growth', k), 0);
    L.push(['Underlying potential', c.pot, 1], ['Infrastructure', (S.idx.infra - c.idx.infra) * .05], ['Education', (S.idx.edu - c.idx.edu) * .03], ['Health', (S.idx.health - c.idx.health) * .01],
      ['Tax burden', -(revPct() - S.rev0) * .25], ['Government spending', (spendPct() - c.spend) * .12], ['Foreign investment (relations)', inv], ['Trade deals', (1 - .85 ** deals) * 1.1], ['Remittances', remit],
      ['Laws', S.mods.growth], ['Completed projects', S.projGr], ['Unrest', -Math.max(0, avgUn - 25) * .03], ['Corruption', -(S.idx.corr - c.idx.corr) * .03], ['Debt burden', -Math.max(0, debtPct() - 90) * .05],
      ['Trade Secretary', (minEff('trade') - 1)], ['Interest rates', t('growth', 'rates')], ['Currency', t('growth', 'fx')], ['State company strikes', t('growth', 'soe')], ['Recent events', S.tmp.growth - known]);
    return { now: S.growth, unit: '%', L, note: 'Growth moves a quarter of the way to its target each month, plus random swings.' };
  }
  if (kind === 'infl') {
    const known = ['rates', 'fx', 'soe', 'mega'].reduce((a, k) => a + t('infl', k), 0);
    L.push(['Normal inflation here', c.infl, 1], ['Budget deficit', (-balancePct() + S.def0) * .25], ['Overheating economy', (S.growth - c.pot) * .3], ['VAT', (S.tax.vat - c.tax.vat) * .15], ['Laws & orders', S.mods.infl],
      ['Food security', -(S.idx.food - c.idx.food) * .03], ['Interest rates', t('infl', 'rates')], ['Currency', t('infl', 'fx')], ['State company prices', t('infl', 'soe')], ['Recent events', S.tmp.infl - known]);
    return { now: S.infl, unit: '%', L, note: 'Inflation moves 30% of the way to its target each month.' };
  }
  if (kind === 'appr') {
    const N = nationalMood();
    const known = ['soe', 'cf'].reduce((a, k) => a + t('appr', k), 0);
    L.push(['Baseline', 46, 1], ['Economic growth', (S.growth - 4) * 2.4], ['Prices', -(S.infl - 3) * 2.4], ['Jobs', -(S.unemp - c.unemp) * 2.5], ['Health care', (S.idx.health - c.idx.health) * .15], ['Schools', (S.idx.edu - c.idx.edu) * .1],
      ['Peace & order', (S.idx.order - c.idx.order) * .2], ['Infrastructure', (S.idx.infra - c.idx.infra) * .1], ['Corruption', -(S.idx.corr - c.idx.corr) * .25], ['Sector moods', groupTerm()], ['Honeymoon', S.honey],
      ['Scandals', -S.scandal * .15], ['Taxes', -Math.max(0, revPct() - S.rev0) * 1.5 + Math.max(0, S.rev0 - revPct()) * .6], ['Laws & orders', S.mods.appr], ['State company prices', t('appr', 'soe')], ['Confidential funds', t('appr', 'cf')], ['Recent events', S.tmp.appr - known],
      ['Regions (governors, poverty, unrest, home turf)', S.approval - N]);
    return { now: S.approval, unit: '%', L, note: 'Each region\'s approval drifts toward the national mood plus its own local factors.' };
  }
  if (kind === 'cash') {
    const y = S.gdp / 100;
    L.push(['Tax revenue', revPct() * y, 1], ['Government spending', -spendPct() * y], ['Interest on debt', -interestPct() * y], ['State company dividends', S.soeDiv || 0], ['Confidential funds', -g100(CFL[S.cf.lvl][1])],
      ['Flagship projects (budget share)', -sum((S.mega || []).filter(m => !m.done && !m.pause && (m.fin === 'budget' || m.fin === 'ppp')).map(m => g100(MEGA[m.id][1]) * m.over / MEGA[m.id][2] * 12 * (m.fin === 'ppp' ? .4 : 1)))]);
    return { now: sum(L.map(x => x[1])), unit: 'm', L, note: 'Yearly cash flow. When the treasury runs dry, the shortfall is borrowed and added to the debt.' };
  }
}
function whyModal(kind) {
  const W = whyList(kind); if (!W) return;
  const T = { growth: 'Why is growth where it is?', infl: 'Why are prices rising?', appr: 'Why do people feel this way?', cash: 'Where is the money going?' }[kind];
  const f = v => W.unit === 'm' ? `${v >= 0 ? '+' : '−'}${fm(Math.abs(v))}` : `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`;
  const items = W.L.filter(x => x[2] || Math.abs(x[1]) >= (W.unit === 'm' ? S.gdp * .0002 : .02));
  const base = items.filter(x => x[2]), rest = items.filter(x => !x[2]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const mx = Math.max(...rest.map(x => Math.abs(x[1])), .01);
  const tot = sum(items.map(x => x[1]));
  showModal({ title: T, html: `<p class="mut" style="font-size:14px">${W.note}</p>
    ${base.map(x => `<div class="why"><span>${x[0]}</span><b>${W.unit === 'm' ? fm(x[1]) : x[1].toFixed(1)}</b></div>`).join('')}
    ${rest.map(x => `<div class="why"><span>${x[0]}</span><i class="${x[1] < 0 ? 'neg' : 'pos'}" style="width:${Math.abs(x[1]) / mx * 45}%"></i><b class="${x[1] < 0 ? 'bad' : 'good'}">${f(x[1])}</b></div>`).join('')}
    <div class="why tot"><span>${W.unit === 'm' ? 'Net per year' : 'Target'}</span><b>${W.unit === 'm' ? fm(tot) : tot.toFixed(1) + W.unit}</b></div>${W.unit !== 'm' ? `<div class="why"><span>Now</span><b>${W.now.toFixed(1)}${W.unit}</b></div>` : ''}`,
    choices: [{ t: 'Close' }] });
}
ACT.why = k => whyModal(k);
const _rt4 = renderTop;
renderTop = function () {
  _rt4();
  const map = ['appr', 'cash', null, 'growth', 'infl'];
  [...document.querySelectorAll('#t-stats .chip')].forEach((c, i) => { if (map[i]) { c.dataset.a = 'why'; c.dataset.x = map[i]; c.title = 'Tap to see why'; c.classList.add('tap'); } });
};

// ---------- 7. concrete campaign promises ----------
const PVERB = { road: 'Build an expressway', bridge: 'Build an inter-island bridge', airport: 'Upgrade the airport', irrig: 'Build an irrigation network', port: 'Expand the seaport', rail: 'Build a commuter railway' };
function concreteProm(sp) {
  const id = sp.join(':'); if (PROMS.find(p => p.id === id)) return id;
  const [kind, a, b] = sp; let P;
  if (kind === 'mega') { const M = MEGA[a], full = M[2] <= 60; P = { n: () => full ? `Build the ${M[0]}` : `Get the ${M[0]} half built`, t: () => (S.mega || []).some(m => m.id === a && (full ? m.done : m.p >= 50)), pr: () => { const m = (S.mega || []).find(m => m.id === a); return m ? (m.done ? 'Completed' : `${m.p.toFixed(0)}% built`) : 'Not started. Launch it in Economy → Flagship projects'; } }; }
  if (kind === 'proj') { const Pj = PROJECTS.find(x => x.id === a), r = () => reg(b); P = { n: () => `${PVERB[a] || 'Build a ' + Pj.n.toLowerCase()} in ${reg(b)?.n}`, t: (s, B) => r() && r().built.filter(x => x === a).length > (B.pb?.[a + b] || 0), pr: () => r()?.proj.some(p => p.id === a) ? 'Under construction' : 'Not started. Select the region to build it' }; }
  if (kind === 'law') { const L = BILLS.find(x => x.id === a); if (!L) return null; P = { n: () => `Pass the ${L.n}`, t: s => s.laws.includes(a), pr: s => S.bills[a] && ['house', 'senate'].includes(S.bills[a].st) ? 'In Congress' : 'Not filed yet' }; }
  if (kind === 'deal') { P = { n: () => `Sign a ${AGR[b][0].toLowerCase()} with ${PARTNERS[a].n}`, t: s => (s.deals[a] || {})[b], pr: () => S.dip && S.dip.talks[a + '|' + b] ? `Negotiating, ${Math.floor(S.dip.talks[a + '|' + b].p)}%` : 'No talks yet. Open them in World' }; }
  if (kind === 'peace') { P = { n: () => `Make peace with ${C().ins[a]}`, t: s => s.seen['peace_' + a], pr: () => S.talks[a] ? `Talks at ${Math.floor(S.talks[a].p)}%` : 'No talks yet' }; }
  if (kind === 'keep') { const x = () => S.soe.find(s => s.id === a); P = { hold: 1, n: () => `Never sell ${x()?.n}`, bad: () => x() && !x().own, pr: () => 'Holding' }; }
  if (kind === 'noimf') P = { hold: 1, n: () => 'Never go begging to the IMF', bad: () => !!S.imf, pr: () => 'Holding' };
  if (kind === 'profit') { const x = () => S.soe.find(s => s.id === a); P = { n: () => `Turn ${x()?.n} profitable`, t: () => x() && x().own && x().prof > 0, pr: () => x() ? `${sfm(x().prof)} a year now` : '' }; }
  if (!P) return null;
  PROMS.push({ id, ...P }); return id;
}
function concreteOffer() {
  const o = [];
  Object.keys(MEGA).filter(id => !(S.mega || []).some(m => m.id === id)).sort(() => Math.random() - .5).slice(0, 2).forEach(id => o.push(['mega', id]));
  const rs = [...S.regions].sort((a, b) => b.pov - a.pov).slice(0, 6).sort(() => Math.random() - .5);
  ['rail', 'bridge', 'airport', 'irrig', 'port', 'road'].filter(id => PROJECTS.find(p => p.id === id)).sort(() => Math.random() - .5).slice(0, 2).forEach((pid, i) => rs[i] && o.push(['proj', pid, rs[i].id]));
  BILLS.filter(b => !b.custom && (!b.only || b.only.includes(S.cid)) && !S.laws.includes(b.id) && Math.abs(b.ide - S.parties[0].ide) < 1.2).sort(() => Math.random() - .5).slice(0, 2).forEach(b => o.push(['law', b.id]));
  const dk = Object.keys(S.rel).filter(k => S.rel[k] > 15).sort(() => Math.random() - .5)[0]; const dt = dk && Object.keys(AGR).find(t => AGR[t][5](PARTNERS[dk], dk) && !(S.deals[dk] || {})[t]);
  if (dt) o.push(['deal', dk, dt]);
  const ins = Object.keys(C().ins || {}).find(k => S.regions.some(r => (r.ins[k] || 0) > 8)); if (ins) o.push(['peace', ins]);
  const loss = S.soe.find(x => x.own && x.prof < 0); if (loss) o.push(['profit', loss.id]);
  o.push(Math.random() < .5 ? ['noimf'] : ['keep', pick(S.soe.filter(x => x.own)).id]);
  o.push(['notax']);
  return o;
}
promisePicker = function () {
  if (!S || S.over) return;
  const key = tkey(); if (S.prom && S.prom.key === key) return;
  const b = promBase(); b.pb = {}; S.regions.forEach(r => r.built.forEach(x => b.pb[x + r.id] = (b.pb[x + r.id] || 0) + 1));
  S.prom = { key, b, dl: promDeadline(), list: [] };
  const offer = concreteOffer().map(sp => sp[0] === 'notax' ? { id: 'notax', sp } : { id: concreteProm(sp), sp }).filter(x => x.id);
  showModal({ title: 'Your inaugural address', html: `<p>The nation is listening. Pick up to <b>three promises</b>: real things people can see. Kept promises build trust and legacy; broken ones cost you. They are judged ${MON[S.prom.dl % 12]} ${Math.floor(S.prom.dl / 12)}.</p>
    ${offer.map(o => { const p = promDef(o.id); return `<label class="row prom-o"><span class="l"><b>${esc(p.n(b))}</b><small>${p.hold ? 'Keep this true all term. One slip breaks it.' : 'Deliver before the deadline.'} Now: ${esc(p.pr(S, b))}</small></span><input type="checkbox" data-prom="${o.id}"></label>`; }).join('')}`,
    choices: [{ t: 'Deliver the speech', f: () => {
      const ids = [...document.querySelectorAll('[data-prom]:checked')].map(x => x.dataset.prom).slice(0, 3);
      S.prom.list = ids.map(id => ({ id, n: promDef(id).n(b), st: 'open', sp: (offer.find(o => o.id === id) || {}).sp }));
      if (ids.length) { news(`Inaugural address: ${S.prom.list.map(p => p.n.toLowerCase()).join('; ')}.`, 'gov'); tl(`Promised: ${S.prom.list.map(p => p.n).join(' · ')}`, 'prom'); }
      else { S.trust -= 5; news('Your inaugural address made no concrete promises. Pundits call it empty.', 'bad'); }
    } }] });
};

// ---------- hooks ----------
const _fmig4 = featMigrate;
featMigrate = function () {
  _fmig4(); cbMigrate(); soeMigrate(); cfMigrate();
  (S.prom?.list || []).forEach(p => { if (p.sp && !promDef(p.id)) concreteProm(p.sp); });
};
const _fmo4 = featMonthly;
featMonthly = function () {
  decayT();
  try { cbMonthly(); imfMonthly(); soeMonthly(); megaMonthly(); cfMonthly(); } catch (e) { console.error(e); }
  _fmo4();
};
const _pe4 = paneEconomy;
paneEconomy = function () {
  const h = _pe4();
  const extra = `<div class="btns"><button class="btn" data-a="why" data-x="cash">Where is the money going?</button><button class="btn" data-a="why" data-x="growth">Why is growth ${pct(S.growth)}?</button><button class="btn" data-a="why" data-x="infl">Why is inflation ${pct(S.infl)}?</button></div>`
    + cbHTML() + imfHTML() + soeHTML() + megaHTML() + cfHTML();
  const i = h.indexOf('<h3>Taxes');
  return i < 0 ? h + extra : h.slice(0, i) + extra + h.slice(i);
};
const _mb4 = makeBrief;
makeBrief = function () {
  _mb4(); if (!S.brief) return;
  const it = S.brief.items;
  if (imfAvail() && S.cash < g100(.5)) it.push({ p: 5, t: 'The treasury is empty. The IMF could lend us money, with conditions.', a: 'tab', x: 'ec', b: 'Economy' });
  const loss = S.soe.filter(x => x.own && x.prof < 0); if (loss.length && Math.random() < .3) it.push({ p: 2, t: `${loss[0].n} is losing ${fm(-loss[0].prof)} a year. A professional manager or higher prices could fix it.`, a: 'tab', x: 'ec', b: 'Economy' });
  if (S.cf.heat > 15) it.push({ p: 4, t: 'Auditors are sniffing around the confidential funds. Lie low for a while.', a: 'tab', x: 'ec', b: 'Economy' });
  S.brief.items = it.sort((a, b) => b.p - a.p).slice(0, 4);
};
ACH.push(
  ['ribbon', 'Builder of nations', 'Complete a flagship megaproject.', s => (s.stats.mega || 0) >= 1],
  ['imfgrad', 'Graduated', 'Complete an IMF program.', s => !!s.imfOK],
  ['cashcow', 'Profitable state', 'Earn dividends from state companies of 0.5% of GDP in a year.', s => (s.soeDiv || 0) >= s.gdp * .005]
);
document.head.insertAdjacentHTML('beforeend', `<style>
details.sec{border:1.5px solid var(--line);border-radius:10px;margin:10px 0;background:var(--paper)}
details.sec>summary{cursor:pointer;padding:10px 12px;list-style:none;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
details.sec>summary::before{content:'▸';transition:transform .15s}details.sec[open]>summary::before{transform:rotate(90deg)}
details.sec>summary::-webkit-details-marker{display:none}
details.sec>*:not(summary){margin-left:12px;margin-right:12px}details.sec[open]{padding-bottom:8px}
.row.soe{flex-direction:column;align-items:stretch}
.why{display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid var(--line);font-size:14px}
.why span{flex:1}.why i{display:block;height:8px;border-radius:4px;max-width:45%}.why i.pos{background:#1d7a46}.why i.neg{background:#c8102e}
.why b{min-width:64px;text-align:right}.why.tot{border-top:2px solid var(--ink);border-bottom:0;font-weight:700}
.why b.good{color:#1d7a46}.why b.bad,.kpi b.bad{color:#c8102e}
.chip.tap{cursor:pointer}.chip.tap:hover{outline:1px solid rgba(255,255,255,.5)}
</style>`);
