// Round 3: rival leaders abroad, random start conditions, a pandemic chain, your own health & family,
// cliffhanger chains, old decisions coming back, unlockable leader backgrounds, the Hall of Presidents
// and a shareable end-of-game card. Loaded after features5.js.

// ---------- meta progress (kept across games, in this browser) ----------
const MKEY = 'pangulo.meta.v1';
const meta = () => { try { return JSON.parse(localStorage.getItem(MKEY)) || { xp: 0, hall: [] }; } catch (e) { return { xp: 0, hall: [] }; } };
const saveMeta = m => { try { localStorage.setItem(MKEY, JSON.stringify(m)); } catch (e) { } };

// ---------- 1. leaders of neighbouring countries ----------
const LNAMES = {
  PHL: ['President', 'f'], IDN: ['President', 'f'], VNM: ['Party General Secretary', 'f'], MYS: ['Prime Minister', 'f'], THA: ['Prime Minister', 'f'],
  SGP: ['Prime Minister', null], CHN: ['President', null], USA: ['President', null], JPN: ['Prime Minister', null], AUS: ['Prime Minister', null], KOR: ['President', null], IND: ['Prime Minister', null]
};
const XNAMES = {
  SGP: ['Lim Wei Jie', 'Tan Hui Min', 'Ong Kah Seng'], CHN: ['Zhao Lianhe', 'Wen Guofeng', 'Liu Shaoming'], USA: ['Daniel Whitford', 'Karen Albright', 'Marcus Delaney'],
  JPN: ['Hayato Kurosawa', 'Emiko Tanabe', 'Shinji Morioka'], AUS: ['Graham Pollard', 'Fiona Keating', 'Liam Hargreaves'], KOR: ['Park Seo-jun', 'Han Mi-rae', 'Choi Dong-hyun'], IND: ['Arvind Rao', 'Meera Kulkarni', 'Sanjay Bhatia']
};
const PERS = { nat: ['Nationalist', 'Touchy about borders and pride. Holds grudges.'], prag: ['Pragmatist', 'Deals first, feelings later.'], strong: ['Strongman', 'Respects strength; dislikes lectures on rights.'], ref: ['Reformer', 'Values clean government and open trade.'] };
function foreignName(k) {
  if (XNAMES[k]) return pick(XNAMES[k]);
  const N = NAMES[k]; return N ? `${pick(N.f)} ${pick(N.l)}` : 'the new leader';
}
function ldrMigrate() {
  if (S.ldr) return;
  S.ldr = {};
  Object.keys(S.rel).filter(k => LNAMES[k]).forEach(k => { S.ldr[k] = { n: foreignName(k), per: pick(Object.keys(PERS)), mem: 0, yrs: rnd(1, 7), last: S.rel[k] }; });
}
function ldrMonthly() {
  Object.entries(S.ldr).forEach(([k, L]) => {
    const d = S.rel[k] - L.last; L.last = S.rel[k];
    L.mem = clamp(L.mem * .99 + d * (L.per === 'nat' ? .5 : L.per === 'prag' ? .15 : .3), -40, 40);
    S.rel[k] = clamp(S.rel[k] + L.mem * .02, -100, 100); L.last = S.rel[k];
    if (L.per === 'strong' && S.idx.press < 40) S.rel[k] += .05;
    if (L.per === 'ref' && S.idx.corr > 50) S.rel[k] -= .05;
    L.yrs -= 1 / 12;
    if (L.yrs <= 0) {
      const old = L.n, how = k === 'THA' && Math.random() < .2 ? 'a military coup' : k === 'VNM' || k === 'CHN' ? 'a party congress' : 'an election';
      Object.assign(L, { n: foreignName(k), per: pick(Object.keys(PERS)), mem: L.mem * .3, yrs: rnd(4, 9) });
      news(`${PARTNERS[k].n}: ${L.n} replaces ${old} after ${how}.`, 'gov');
      if (Math.random() < .5 && !pendingEvent && !S.over) showModal({ ev: 1, title: `A new leader in ${PARTNERS[k].n}`, text: `${L.n}, a ${PERS[L.per][0].toLowerCase()}, now leads ${PARTNERS[k].n}. How do you greet them?`, choices: [
        { t: 'Be the first to call', h: 'Good start', f: () => { L.mem += 8; relc(k, 4); } },
        { t: 'Invite them for a state visit', h: `−${fm(g100(.01))}, relations ↑`, f: () => { spend(g100(.01)); L.mem += 12; relc(k, 6); } },
        { t: 'Wait and see', f: () => { } }] });
    }
  });
  if (!pendingEvent && !S.over && Math.random() < .05) ldrIncident();
}
function ldrIncident() {
  const ks = Object.keys(S.ldr).filter(k => ASEAN.includes(k) && k !== S.cid); if (!ks.length) return;
  const k = pick(ks), L = S.ldr[k], P = PARTNERS[k];
  if (L.mem < -12) showModal({ ev: 1, title: `${L.n} has not forgotten`, text: `${P.n}'s ${LNAMES[k][0].toLowerCase()} ${L.n} remembers past slights and blocks your nominee for an ASEAN post.`, choices: [{ t: 'Swallow it', f: () => addAppr(-.5) }, { t: 'Protest publicly', h: 'Nationalists cheer, relations ↓', f: () => { relc(k, -6); addAppr(.5); } }] });
  else if (L.mem > 12) showModal({ ev: 1, title: `A favour from ${L.n}`, text: `${L.n} of ${P.n}, grateful for your past support, offers to back your candidate for a UN agency post.`, choices: [{ t: 'Accept with thanks', h: 'Prestige ↑', f: () => { addAppr(1); S.dip.inf += 10; } }] });
  else if (L.per === 'nat') showModal({ ev: 1, title: `Fishing dispute with ${P.n}`, text: `${P.n}'s coast guard detains ${ri(8, 30)} of your fishermen. ${L.n} calls them poachers.`, choices: [
    { t: 'Negotiate quietly', h: 'Slow, relations safe', f: () => { L.mem += 3; } }, { t: 'Demand their release publicly', h: 'Approval ↑, relations ↓', f: () => { relc(k, -8); L.mem -= 6; addAppr(1); } }] });
}
function leaderLine(k) { const L = S.ldr && S.ldr[k]; return L ? `<small class="mut">${LNAMES[k][0]} <b>${esc(L.n)}</b> · ${PERS[L.per][0].toLowerCase()}: ${PERS[L.per][1].toLowerCase()} ${L.mem > 8 ? 'Remembers your favours.' : L.mem < -8 ? 'Holds a grudge against you.' : ''}</small><br>` : ''; }

// ---------- 2. start conditions & leader backgrounds ----------
const MODS = {
  oil: ['Oil discovery', 'A large offshore gas field was just found.', () => { const o = S.soe.find(x => x.id === 'oil'); if (o) o.val *= 1.6; S.tmp.growth += 1.5; }],
  frail: ['Fragile coalition', 'Your coalition partners joined reluctantly.', () => S.parties.forEach(p => { if (p.coal && p.id !== 'you') p.rel -= 25; })],
  broke: ['Empty treasury', 'Your predecessor spent everything.', () => { S.cash = 0; S.debt += g100(8); }],
  boom: ['Boom times', 'The economy is roaring as you take office.', () => { S.growth += 1; S.tmp.growth += 2; }],
  storm: ['Typhoon aftermath', 'A super typhoon struck weeks before your inauguration.', () => { const r = pick(S.regions); r.dis = 6; r.pov += 3; r.unrest += 10; }],
  graft: ['Scandal-ridden predecessor', 'The outgoing government left a stench of corruption.', () => { S.idx.corr += 6; S.corrBase += 6; S.honey += 4; }],
  army: ['Loyal army', 'The generals backed your campaign.', () => { S.mil.loyalty += 12; }],
  feud: ['Feuding clans', 'Local strongmen are at war in the provinces.', () => Object.values(S.clans).forEach(c => { c.army = true; c.rel -= 20; })],
  press: ['Hostile press', 'The big networks backed your opponent.', () => S.med.out.forEach(o => o.st -= 30)],
  fx: ['Weak currency', 'Investors pulled out during the campaign.', () => { S.cbk.fx = 85; S.cbk.fx6 = [100, 95, 90, 85]; S.cbk.res = 3; }]
};
const PERKS = {
  none: ['No special background', 0, () => { }],
  op: ['Old political pro', 2000, () => { S.pc += 30; }, '+30 political capital and +1 every month'],
  econ: ['Economist', 4000, () => { S.cbk.ind = 8; S.cabinet.fin.comp = 9; }, 'A brilliant Finance Secretary and a trusted central bank'],
  dip: ['Career diplomat', 6000, () => { S.dip.inf += 30; Object.keys(S.rel).forEach(k => S.rel[k] += 5); }, '+30 diplomatic influence, warmer relations everywhere'],
  clean: ['Anti-corruption crusader', 9000, () => { S.idx.corr -= 6; S.corrBase -= 6; S.trust = 65; }, 'Lower corruption and higher public trust'],
  gen: ['Retired general', 12000, () => { S.mil.loyalty += 15; S.loyB += 10; }, 'The military trusts you'],
  star: ['Movie star', 16000, () => { S.honey += 10; S.med.out.forEach(o => o.st += 20); }, 'A long honeymoon and friendly media']
};
function applyStart() {
  if (!S) return;
  const m = meta(), pk = START.perk && PERKS[START.perk] && m.xp >= PERKS[START.perk][1] ? START.perk : 'none';
  S.perk = pk; PERKS[pk][2]();
  const picks = Object.keys(MODS).sort(() => Math.random() - .5).slice(0, START.mods === false ? 0 : 2);
  picks.forEach(k => MODS[k][2]()); S.mods0 = picks; computeMods();
  if (picks.length || pk !== 'none') showModal({ title: 'What you inherit', html: `${pk !== 'none' ? `<p><b>Your background: ${PERKS[pk][0]}.</b> ${PERKS[pk][3]}.</p>` : ''}${picks.map(k => `<p><b>${MODS[k][0]}.</b> ${MODS[k][1]}</p>`).join('')}`, choices: [{ t: 'Let\'s get to work' }] });
}
function perkSelect() {
  const m = meta();
  return `<label>Your background<select id="f-perk">${Object.entries(PERKS).map(([k, p]) => `<option value="${k}" ${m.xp < p[1] ? 'disabled' : ''}>${p[0]}${m.xp < p[1] ? ` · unlocks at ${p[1].toLocaleString()} legacy points` : p[3] ? ` · ${p[3]}` : ''}</option>`).join('')}</select></label>
   <label style="display:flex;flex-direction:row;align-items:flex-start;gap:8px;font-weight:400;font-size:14px"><input type="checkbox" id="f-mods" checked style="width:auto;margin:3px 0 0;flex:none"> Random start conditions (an oil find, a weak coalition, an empty treasury…)</label>
   <small class="mut">Lifetime legacy points: <b>${Math.round(m.xp).toLocaleString()}</b>. Every finished game adds its legacy score.</small>`;
}
(function () {
  const form = $('#start .form'); if (!form) return;
  $('#go').insertAdjacentHTML('beforebegin', `<div id="perkbox" class="perkbox">${perkSelect()}</div>`);
  form.insertAdjacentHTML('beforeend', `<button class="btn" id="hall-start" style="margin-top:10px">Hall of Presidents</button>`);
  $('#hall-start').onclick = () => hallModal();
  const go = $('#go'), prev = go.onclick;
  go.onclick = e => { START.perk = $('#f-perk')?.value || 'none'; START.mods = $('#f-mods')?.checked !== false; prev && prev.call(go, e); applyStart(); };
})();
const _ss6 = startScreen;
startScreen = function () { _ss6(); const b = $('#perkbox'); if (b) b.innerHTML = perkSelect(); };

// ---------- 3. pandemic ----------
function pandMonthly() {
  const P = S.pand;
  if (!P) {
    if (S.day > 900 && !S.flags.pand && Math.random() < .004 && !pendingEvent && !S.over) {
      S.flags.pand = 1; S.pand = { st: 'abroad', inf: 0, lock: 0, vax: 0, m: 0, deaths: 0 };
      showModal({ ev: 1, title: 'A new virus spreads abroad', text: 'A fast-spreading respiratory virus is filling hospitals overseas. Health officials expect it to reach us within weeks.', choices: [
        { t: 'Close the borders now', h: 'Slows its arrival; tourism and trade hurt', f: () => { S.pand.border = 1; addT('growth', 'pand', -.5); } },
        { t: 'Screen arrivals and prepare hospitals', h: `−${fm(g100(.1))}`, f: () => { spend(g100(.1)); S.pand.prep = 1; } },
        { t: 'Don\'t cause panic', h: 'Business as usual', f: () => { } }] });
    }
    return;
  }
  P.m++;
  if (P.st === 'abroad') { if (P.m >= (P.border ? 4 : 2)) { P.st = 'here'; P.inf = P.prep ? 2 : 4; news('The first local cases of the new virus are confirmed.', 'bad'); tl('Pandemic reaches the country', 'ev'); lockModal(); } return; }
  const r0 = 1.35 - P.lock * .2 - P.vax / 150 + (P.prep ? -.05 : 0) - (S.idx.health - 50) * .004;
  P.inf = clamp(P.inf * r0 + rnd(-.3, .3), 0, 40);
  const hosp = P.inf * (1 - P.vax / 120) / Math.max(.5, deptEff('health'));
  P.deaths += hosp * S.pop * 6;
  addT('growth', 'pand', -P.lock * .35 - P.inf * .04); addT('appr', 'pand', -hosp * .08 - P.lock * (P.m > 6 ? .25 : .08));
  if (P.vax > 0 && P.vax < 95) P.vax = Math.min(95, P.vax + (P.vaxR || 0) * deptEff('health'));
  if (P.m % 4 === 0 && P.inf > 3 && !pendingEvent) lockModal();
  if (P.vaxR == null && P.m >= 6 && !pendingEvent) vaxModal();
  if ((P.vax > 70 || P.inf < .3) && P.m > 4) {
    P.st = 'over'; P.lock = 0; tl(`Pandemic over: ${Math.round(P.deaths).toLocaleString()} deaths`, 'ev');
    showModal({ cer: 1, kick: 'The pandemic is over', title: 'We made it through', sub: `${Math.round(P.deaths).toLocaleString()} lives lost over ${P.m} months.`, lines: [`${P.vax.toFixed(0)}% vaccinated`, 'Schools and offices reopen'], choices: [{ t: 'Honour the frontliners' }] });
    S.pandDone = { deaths: P.deaths }; S.pand = null;
  }
}
function lockModal() {
  const P = S.pand;
  showModal({ ev: 1, title: `Virus update: ${P.inf > 10 ? 'hospitals are overwhelmed' : P.inf > 4 ? 'cases are climbing' : 'cases are steady'}`, text: `About ${(P.inf * 0.1).toFixed(1)}% of people are infected right now. Current restrictions: ${['none', 'masks and distancing', 'partial lockdown', 'strict lockdown'][P.lock]}. People are ${P.lock >= 2 && P.m > 6 ? 'exhausted by the restrictions' : 'anxious'}.`, choices: [
    { t: 'Lift the restrictions', h: 'Economy ↑, cases ↑', f: () => { P.lock = 0; } },
    { t: 'Masks and distancing', h: 'Mild', f: () => { P.lock = 1; } },
    { t: 'Partial lockdown', h: 'Cases ↓, growth ↓', f: () => { P.lock = 2; spend(g100(.15)); } },
    { t: 'Strict lockdown with cash aid', h: `Cases ↓↓, growth ↓↓, −${fm(g100(.4))}`, f: () => { P.lock = 3; spend(g100(.4)); grp('labor', 3); } }] });
}
function vaxModal() {
  const P = S.pand;
  const opts = [['USA', 'American vaccines', 1.4], ['CHN', 'Chinese vaccines', 1.1], ['JPN', 'Vaccines donated via Japan', .9], ['EU', 'European vaccines', 1.3]].filter(([k]) => k in S.rel);
  showModal({ ev: 1, title: 'Vaccines are ready', text: 'Manufacturers abroad have approved vaccines, but every country wants them first. Whose do you buy? Your relations decide how fast doses arrive.', choices: opts.map(([k, n, c]) => ({ t: n, h: `Relations with ${PARTNERS[k].n}: ${S.rel[k].toFixed(0)} · −${fm(g100(.2 * c))}`, f: () => {
    spend(g100(.2 * c)); P.vaxR = clamp(2 + S.rel[k] / 12, 1.5, 10); P.vax = 1; relc(k, 5); if (S.ldr && S.ldr[k]) S.ldr[k].mem += 8; news(`First doses of ${n.toLowerCase()} arrive.`, 'good');
  } })) });
}
function pandHTML() {
  const P = S.pand; if (!P || P.st === 'abroad') return P ? '<div class="alert">A new virus is spreading abroad.</div>' : '';
  return `<div class="box"><b>Pandemic</b> · month ${P.m}<div class="bar2"><span>Infections</span>${meter(P.inf * 2.5, 'r')}<span>${(P.inf * .1).toFixed(1)}%</span></div><div class="bar2"><span>Vaccinated</span>${meter(P.vax, 'g')}<span>${P.vax.toFixed(0)}%</span></div>
    <small class="mut">${['No restrictions', 'Masks and distancing', 'Partial lockdown', 'Strict lockdown'][P.lock]} · ${Math.round(P.deaths).toLocaleString()} deaths so far</small>
    <div class="btns">${['Lift all', 'Masks', 'Partial lockdown', 'Strict lockdown'].map((n, i) => `<button class="btn ${P.lock === i ? 'p' : ''}" data-a="lock" data-x="${i}">${n}</button>`).join('')}</div></div>`;
}
ACT.lock = x => { if (S.pand) { S.pand.lock = +x; if (+x >= 2) spend(g100(+x === 3 ? .2 : .08)); } };

// ---------- 4. your health & family ----------
function famMigrate() {
  if (S.fam && S.fam.who === S.name) return;
  const sur = S.name.split(' ').pop();
  S.fam = { age: ri(52, 66), hp: ri(75, 92), sp: `${pick(NAMES[S.cid].f)} ${sur}`, kids: [0, 1, 2].slice(0, ri(1, 3)).map(() => ({ n: `${pick(NAMES[S.cid].f)} ${sur}`, age: ri(20, 38) })), stress: 0, hid: 0, who: S.name };
}
function famMonthly() {
  const F = S.fam;
  if (S.date.m === 1) { F.age++; F.kids.forEach(k => k.age++); }
  F.stress = clamp(F.stress * .9 + (S.approval < 35 ? 2 : 0) + (S.impeach ? 3 : 0) + ((S.mov || []).length) * .5 + (S.pand && S.pand.st === 'here' ? 1 : 0), 0, 40);
  F.hp = clamp(F.hp - Math.max(0, F.age - 58) * .05 - Math.max(0, F.age - 75) * .1 - F.stress * .01 + (F.rest ? .8 : .1) - (Math.random() < .01 ? ri(5, 15) : 0), 0, 100); F.rest = 0;
  if (pendingEvent || S.over) return;
  if (F.hp < 45 && !cd('health') && Math.random() < .15) healthScare();
  else if (Math.random() < .035) familyEvent();
  if (F.hp <= 0) { F.hp = 30; endGame('health', `Your health failed. Doctors ordered you to step down, and you resigned at age ${F.age}.`); }
}
function healthScare() {
  const F = S.fam; S.cds.health = S.day + 200;
  showModal({ ev: 1, title: 'A health scare', text: `You collapse during a cabinet meeting. Doctors find a serious heart condition and recommend surgery and rest. Your health: ${F.hp.toFixed(0)}/100. You are ${F.age}.`, choices: [
    { t: 'Tell the nation and have the surgery', h: 'Health ↑↑, a month away, sympathy', f: () => { F.hp += 30; addAppr(1); S.pc = Math.max(0, S.pc - 10); } },
    { t: 'Hide it and keep working', h: 'No downtime; risky if it leaks', f: () => { F.hp += 5; F.hid++; if (Math.random() < .4) { S.scandal += 10; news('Leaked hospital records show you hid a serious illness.', 'bad'); } } },
    { t: 'Cut your workload', h: 'Health ↑, political capital ↓ for months', f: () => { F.hp += 15; S.pc = Math.max(0, S.pc - 25); } }] });
}
function familyEvent() {
  const F = S.fam, kid = pick(F.kids);
  const E = [
    [`Your child ${kid.n} lands a government contract`, `${kid.n}'s company won a ${fm(g100(.05))} road contract. Reporters are asking questions.`, [['Make them withdraw', 'Clean, family upset', () => { S.trust = clamp((S.trust || 50) + 3, 0, 100); }], ['Defend the bidding as fair', 'Scandal ↑', () => { S.scandal += 8; S.corrBase += .3; }]]],
    [`${F.sp}'s shopping spree`, `Photos of ${F.sp} buying luxury bags abroad while families struggle at home go viral.`, [['Apologize for it', 'Approval steadies', () => addAppr(-.3)], ['Say it was their own money', 'Approval ↓', () => { addAppr(-1.5); S.scandal += 3; }]]],
    [`${F.sp} launches a charity`, `${F.sp} starts a foundation for street children, praised across the country.`, [['Join the launch', 'Approval ↑', () => addAppr(1.2)], ['Let them have the spotlight', 'Approval ↑ slightly', () => addAppr(.6)]]],
    [`${kid.n} wants to run for office`, `${kid.n}, ${kid.age}, wants to run for governor of your home region.`, [['Back the run', 'Dynasty grows; critics cry foul', () => { kid.pol = 1; const r = reg(S.home) || S.regions[0]; r.gov = { n: kid.n, p: 'you', rel: 90, corr: 30, dyn: true }; S.scandal += 3; grp('youth', -2); }], ['Ask them to wait', 'Family tension', () => { F.stress += 3; }]]],
    ['A family vacation', 'Your family begs you to take a week off.', [['Go', 'Health ↑, opponents mock you', () => { F.rest = 1; F.hp += 6; addAppr(-.3); }], ['Work through it', 'Stress ↑', () => { F.stress += 4; }]]]
  ];
  if (S.camp) E.push([`${F.sp} hits the campaign trail`, `${F.sp} offers to campaign for you across the provinces.`, [['Gladly', 'Campaign ↑', () => { S.camp.m += 2; }], ['Keep family out of it', '', () => { }]]]);
  const [t, x, ch] = pick(E);
  showModal({ ev: 1, title: t, text: x, choices: ch.map(([a, h, f]) => ({ t: a, h, f })) });
}
function famHTML() {
  const F = S.fam;
  return sec('fam', 'You & your family', `<div class="bar2"><span>Your health</span>${meter(F.hp, F.hp < 40 ? 'r' : F.hp > 70 ? 'g' : '')}<span>${F.hp.toFixed(0)}</span></div>
    <p style="font-size:14px">Age ${F.age}. Spouse: ${esc(F.sp)}. Children: ${F.kids.map(k => `${esc(k.n)} (${k.age}${k.pol ? ', in politics' : ''})`).join(', ')}.</p>
    <p class="mut" style="font-size:14px">Crises and bad polls wear you down. Rest when you can: if your health gives out, you must resign.</p>
    <div class="btns"><button class="btn" data-a="rest" ${cd('rest') ? 'disabled' : ''}>Take a week off</button></div>`, `health ${F.hp.toFixed(0)} · age ${F.age}`);
}
ACT.rest = () => { S.fam.hp += 8; S.fam.stress -= 5; S.pc = Math.max(0, S.pc - 5); S.cds.rest = S.day + 120; toast('You rest at the summer palace for a week.'); };

// ---------- 5. cliffhangers ----------
const CHAINS = {
  report: { t: 'The Senate report on contract kickbacks', start: () => `A Senate committee will release its report on kickbacks in government contracts in 30 days.`, days: 30,
    pre: [['Cooperate fully', () => { S.chain.c = 1; }], ['Lobby the senators', () => { if (needPC(15)) S.chain.c = 2; }], ['Attack the committee as partisan', () => { S.chain.c = 3; S.med.out.forEach(o => o.st -= 4); }]],
    end: () => { const bad = S.idx.corr / 100 + (S.cf.heat || 0) / 50 - (S.chain.c === 2 ? .25 : 0) + (S.chain.c === 3 ? .1 : 0) > .55; if (bad) { S.scandal += 18; addAppr(-2); return 'The report names two of your cabinet secretaries. The opposition smells blood.'; } addAppr(1.5); return 'The report clears your administration. Your critics go quiet.'; } },
  storm: { t: 'Super typhoon approaching', start: () => `A super typhoon will make landfall in 3 days. Forecasters fear the worst.`, days: 3,
    pre: [['Order mass evacuations', () => { spend(g100(.05)); S.chain.c = 1; }], ['Pre-position relief goods', () => { spend(g100(.03)); S.chain.c = 2; }], ['Trust local officials', () => { S.chain.c = 0; }]],
    end: () => { const r = pick(S.regions), sev = clamp(1.2 - S.idx.drr / 100 - S.chain.c * .2, .2, 1); r.dis = 4; r.pov += sev * 4; r.unrest += sev * 10; addAppr(sev > .6 ? -2 : 1); return `The typhoon hits ${r.n}. ${sev > .6 ? 'Hundreds are dead; survivors ask where the government was.' : 'Thanks to preparation, casualties are few. Even critics praise the response.'}`; } },
  hostage: { t: 'Workers held hostage abroad', start: () => `Militants abroad seize ${ri(6, 24)} of your overseas workers and set a deadline in 14 days.`, days: 14,
    pre: [['Negotiate through allies', () => { S.chain.c = 1; S.dip.inf -= 10; }], ['Pay a quiet ransom', () => { S.chain.c = 2; S.cf.heat += 5; }], ['Refuse to deal with terrorists', () => { S.chain.c = 0; }]],
    end: () => { const ok = Math.random() < [.4, .75, .8][S.chain.c]; if (ok) { addAppr(2); grp('ofw', 6); return 'The workers come home safe. Families weep at the airport.'; } addAppr(-2.5); grp('ofw', -6); return 'The deadline passes. Two hostages are killed before the rest are freed.'; } },
  whisper: { t: 'Whispers in the barracks', start: () => `Intelligence warns a group of officers will meet in 20 days to discuss "the nation's future".`, days: 20,
    pre: [['Reassign the ringleaders now', () => { S.chain.c = 1; grp('military', -3); }], ['Raise military pay', () => { S.chain.c = 2; spend(g100(.05)); S.loyB += 5; }], ['Ignore it', () => { S.chain.c = 0; }]],
    end: () => { if (S.chain.c || S.mil.loyalty > 50) return 'The meeting never happens. The officers stay in their barracks.'; S.mil.loyalty -= 8; return 'The officers met. Loyalty in the ranks has slipped.'; } }
};
function chainMonthly() {
  if (S.chain || pendingEvent || S.over || Math.random() > .035) return;
  const k = pick(Object.keys(CHAINS)); const Ch = CHAINS[k];
  S.chain = { k, at: S.day + Ch.days, c: 0 };
  showModal({ ev: 1, title: Ch.t, text: Ch.start() + ' What do you do before then?', choices: Ch.pre.map(([t, f]) => ({ t, f })) });
}
const _fd6 = typeof featDaily === 'function' ? featDaily : null;
featDaily = function () {
  if (_fd6) _fd6();
  if (S.chain && S.day >= S.chain.at && !pendingEvent && !modalOpen) {
    const Ch = CHAINS[S.chain.k]; const txt = Ch.end(); tl(`${Ch.t}: ${txt}`, 'ev'); S.chain = null;
    showModal({ ev: 1, title: Ch.t, text: txt, choices: [{ t: 'Continue' }] });
  }
};
function chainHTML() { if (!S.chain) return ''; const Ch = CHAINS[S.chain.k], d = S.chain.at - S.day; return `<div class="alert y">⏳ ${Ch.t}: ${d <= 0 ? 'any moment now' : `${d} day${d === 1 ? '' : 's'} to go`}.</div>`; }

// ---------- 6. old decisions come back ----------
function memoCapture() {
  S.memo = S.memo || [];
  const seen = new Set(S.memo.map(m => m.k + m.d));
  (S.seeds || []).forEach(s => { if (!seen.has(s.k + s.d)) S.memo.push({ ...s, at: S.day + ri(400, 1800) }); });
  (S.mega || []).filter(m => m.done && m.fin === 'chn' && !m.mem).forEach(m => { m.mem = 1; S.memo.push({ k: 'chnmega', d: S.day, x: MEGA[m.id][0], at: S.day + ri(500, 2000) }); });
  S.tl.filter(t => /Disarmed the (.+) private army/.test(t.t)).forEach(t => { const x = t.t.match(/Disarmed the (.+) private army/)[1]; if (!S.memo.some(m => m.k === 'clan' && m.x === x)) S.memo.push({ k: 'clan', d: S.day, x, at: S.day + ri(300, 1500) }); });
}
const CALLB = {
  imf: m => ['The IMF years, remembered', 'Economists now credit the IMF program you signed with today\'s stable prices, but unions still hold "Never Again" rallies on its anniversary.', [['Thank the economic team', () => { grp('business', 3); }], ['Apologize to workers for the pain', () => { grp('labor', 4); grp('business', -2); }]]],
  priv: m => [`${m.x}, years after the sale`, `The new private owners of ${m.x} have doubled fares and cut routes to poor provinces. Commuters blame you for selling it.`, [['Regulate their prices', () => { grp('business', -3); addAppr(1); }], ['Defend the sale', () => addAppr(-1)]]],
  mega: m => [`The ${m.x} controversy returns`, `Villagers moved for the ${m.x} say promised compensation never came. Their story leads the evening news.`, [['Pay them now', () => spend(g100(.05))], ['Order an inquiry', () => { S.pc -= 5; }]]],
  demol: m => ['The families you evicted', `Years after demolitions for the ${m.x}, a documentary follows the evicted families. It wins awards and anger.`, [['Meet the families', () => { addAppr(.8); S.pc -= 4; }], ['Ignore it', () => addAppr(-1)]]],
  cf: () => ['The confidential funds, again', 'A former aide publishes a memoir describing how your confidential funds were really spent.', [['Sue for libel', () => { S.idx.press -= 2; S.scandal += 4; }], ['Stay silent', () => { S.scandal += 7; }]]],
  shut: m => [`The ${m.x} shutdown, revisited`, `Journalists from the closed ${m.x} launch an online channel. Its first show: your government's record on press freedom.`, [['Give them an interview', () => { S.med.out.forEach(o => o.st += 3); }], ['Block it', () => { S.idx.press -= 4; grp('youth', -4); }]]],
  violent: m => [`Anniversary of the ${m.x} dispersal`, `Thousands mark the anniversary of the day police beat ${m.x} protesters. The victims' families demand justice.`, [['Apologize and compensate', () => { spend(g100(.02)); addAppr(1); }], ['Defend the police', () => { grp('youth', -4); S.mil.loyalty += 2; }]]],
  spy: () => ['The wiretap files resurface', 'More pages from the old wiretap leak surface, naming journalists you spied on.', [['Order a full disclosure', () => { S.scandal += 3; S.trust = clamp((S.trust || 50) + 4, 0, 100); }], ['Deny again', () => { S.scandal += 8; }]]],
  chnmega: m => [`Cracks in the ${m.x}`, `Engineers find cracks in the ${m.x}, built fast with a Chinese loan. It must close for repairs.`, [['Make the contractor pay', () => { relc('CHN', -5); }], ['Fix it at public cost', () => spend(g100(.1))]]],
  clan: m => [`The ${m.x} clan strikes back`, `Years after you disarmed them, the ${m.x} clan's new leader wins a governorship and swears revenge on your allies.`, [['Investigate the election', () => { S.pc -= 8; }], ['Make peace with them', () => { S.corrBase += .3; }]]]
};
function memoMonthly() {
  if (pendingEvent || S.over || !S.memo) return;
  const m = S.memo.find(x => x.at <= S.day && !x.done && CALLB[x.k]); if (!m) return;
  m.done = 1; const [t, x, ch] = CALLB[m.k](m);
  showModal({ ev: 1, title: t, text: x, choices: ch.map(([a, f]) => ({ t: a, f })) });
}

// ---------- 7. Hall of Presidents & share card ----------
const grade = L => L >= 2500 ? 'A+' : L >= 1800 ? 'A' : L >= 1300 ? 'B' : L >= 900 ? 'C' : L >= 500 ? 'D' : 'F';
function recordHall() {
  if (!S.over || S.over.rec) return; S.over.rec = 1;
  const m = meta(), L = legacy(), yrs = Math.max(0, S.date.y - (S.lstart || S.start).y);
  m.xp += L; m.hall = (m.hall || []).concat([{ n: S.name, c: C().n, t: sysInfo().title, y0: (S.lstart || S.start).y, y1: S.date.y, L, how: S.over.kind, d: Date.now(), perk: S.perk || 'none', diff: S.diff }]).sort((a, b) => b.L - a.L).slice(0, 50);
  const before = Object.entries(PERKS).filter(([, p]) => p[1] && m.xp - L < p[1] && m.xp >= p[1]).map(([, p]) => p[0]);
  saveMeta(m); if (before.length) setTimeout(() => toast(`Unlocked background: ${before.join(', ')}`), 600);
}
const HOW = { term: 'Served the full term', impeach: 'Impeached', coup: 'Overthrown', people: 'Toppled by protests', election: 'Lost an election', noconf: 'Lost a confidence vote', congress: 'Replaced by the party', scenwin: 'Completed the scenario', scenlose: 'Ran out of time', dynend: 'Dynasty fell', party: 'Lost the party leadership', health: 'Resigned for health reasons' };
function hallModal(back) {
  const m = meta(), H = m.hall || [];
  if (back) { modalQ = []; modalOpen = false; }
  showModal({ title: 'Hall of Presidents', html: `<p class="mut">Every leader you have played in this browser, ranked by legacy. Lifetime legacy points: <b>${Math.round(m.xp).toLocaleString()}</b>.</p>
    ${H.length ? `<table class="t"><thead><tr><th>#</th><th>Leader</th><th>Years</th><th>How it ended</th><th class="n">Legacy</th></tr></thead><tbody>${H.slice(0, 25).map((h, i) => `<tr><td>${i + 1}</td><td><b>${esc(h.n)}</b><br><small class="mut">${esc(h.t)} of ${esc(h.c)}</small></td><td>${h.y0}–${h.y1}</td><td>${HOW[h.how] || esc(h.how)}</td><td class="n"><b>${grade(h.L)}</b> ${h.L}</td></tr>`).join('')}</tbody></table>` : '<p>No finished games yet. Your first presidency will appear here.</p>'}
    <h3>Backgrounds</h3>${Object.entries(PERKS).filter(([k]) => k !== 'none').map(([, p]) => `<div class="row"><div class="l"><b>${p[0]}</b><small>${p[3]}</small></div><span class="pill ${m.xp >= p[1] ? 'ally' : ''}">${m.xp >= p[1] ? 'Unlocked' : `${p[1].toLocaleString()} pts`}</span></div>`).join('')}`,
    choices: [{ t: back ? 'Back' : 'Close', f: back ? () => setTimeout(showEnding, 0) : null }] });
}
function shareCard() {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const L = legacy(), gpc = (S.gdp / S.pop) / (S.start.gdp / S.start.pop), yrs = Math.max(0, S.date.y - (S.lstart || S.start).y);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b2a6f'); g.addColorStop(1, '#081a45'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); x.translate(W / 2, 250); x.fillStyle = '#f5c518';
  for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(-14, -70); x.lineTo(0, -150); x.lineTo(14, -70); x.fill(); }
  x.beginPath(); x.arc(0, 0, 58, 0, Math.PI * 2); x.fill(); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#f5c518'; x.font = '700 34px Archivo, sans-serif'; x.fillText('PANGULO · NATION BUILDER', W / 2, 470);
  x.fillStyle = '#fff'; x.font = '800 72px Archivo, sans-serif'; x.fillText(S.name, W / 2, 570);
  x.font = '400 38px "Source Sans 3", sans-serif'; x.fillStyle = '#cdd6f4'; x.fillText(`${sysInfo().title} of ${C().n} · ${(S.lstart || S.start).y}–${S.date.y}`, W / 2, 630);
  x.fillText(HOW[S.over?.kind] || 'Still in office', W / 2, 680);
  x.fillStyle = '#f5c518'; x.font = '800 220px Archivo, sans-serif'; x.fillText(grade(L), W / 2, 900);
  x.fillStyle = '#fff'; x.font = '600 40px "Source Sans 3", sans-serif'; x.fillText(`Legacy score ${L}`, W / 2, 960);
  const stats = [['Income per person', `${gpc >= 1 ? '+' : ''}${((gpc - 1) * 100).toFixed(0)}%`], ['Poverty', `${S.start.pov.toFixed(0)}% → ${natPov(S).toFixed(0)}%`], ['Approval', `${S.approval.toFixed(0)}%`], ['Promises kept', `${S.stats.kept || 0}/${(S.stats.kept || 0) + (S.stats.broken || 0)}`]];
  stats.forEach(([a, b], i) => { const cx = 150 + (i % 2) * 400 + 120, cy = 1060 + Math.floor(i / 2) * 120; x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(cx - 180, cy - 60, 360, 100); x.fillStyle = '#cdd6f4'; x.font = '400 28px "Source Sans 3", sans-serif'; x.fillText(a, cx, cy - 20); x.fillStyle = '#fff'; x.font = '700 40px Archivo, sans-serif'; x.fillText(b, cx, cy + 25); });
  x.fillStyle = '#8fa0c8'; x.font = '400 26px "Source Sans 3", sans-serif'; x.fillText('Free to play, no ads · joshdcdg.github.io/Pangulo', W / 2, 1310);
  cv.toBlob(b => {
    const f = new File([b], `pangulo-${S.name.replace(/\s+/g, '-').toLowerCase()}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'My presidency in Pangulo' }).catch(() => { });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Share card saved as an image.'); }
  }, 'image/png');
}
const _se6 = showEnding;
showEnding = function () {
  recordHall(); _se6();
  const body = document.querySelector('#modal-card .body');
  if (body && !body.querySelector('.share6')) {
    body.insertAdjacentHTML('afterbegin', `<div class="btns share6" style="margin-bottom:8px"><button class="btn p" id="sh6">Share your presidency</button><button class="btn" id="hall6">Hall of Presidents</button></div>`);
    $('#sh6').onclick = shareCard; $('#hall6').onclick = () => hallModal(true);
  }
};

// ---------- hooks ----------
const _fmig6 = featMigrate;
featMigrate = function () { _fmig6(); ldrMigrate(); famMigrate(); };
const _fmo6 = featMonthly;
featMonthly = function () {
  memoCapture(); famMigrate();
  _fmo6();
  try { ldrMonthly(); pandMonthly(); famMonthly(); chainMonthly(); memoMonthly(); if (S.perk === 'op') S.pc += 1; } catch (e) { console.error(e); }
};
const _po6 = paneOverview;
paneOverview = function () { const h = _po6(), i = h.indexOf('<h3>Situation</h3>'), x = chainHTML() + pandHTML(); return i < 0 ? h + x : h.slice(0, i) + x + h.slice(i); };
const _pg6 = paneGov;
paneGov = function () { return _pg6() + famHTML(); };
const _pw6 = paneWorld;
paneWorld = function () { let h = _pw6(); Object.keys(S.ldr || {}).forEach(k => { h = h.replace(`<div class="box wdet"><small class="mut">They care about`, `<div class="box wdet">${SELW === k ? leaderLine(k) : ''}<small class="mut">They care about`); }); return h; };
ACH.push(
  ['pandemic', 'We made it through', 'Lead the country through a pandemic.', s => !!s.pandDone],
  ['cliff', 'Nerves of steel', 'Live through 5 cliffhangers.', s => s.tl.filter(t => /^(The Senate report|Super typhoon|Rumours of a bank|Workers held|Whispers in)/.test(t.t)).length >= 5],
  ['oldage', 'Elder statesman', 'Still in office at 75.', s => s.fam && s.fam.age >= 75]
);
document.head.insertAdjacentHTML('beforeend', `<style>.perkbox{display:grid;gap:8px;margin:4px 0 14px}.perkbox label.row{display:flex;align-items:center;font-size:14px}</style>`);
