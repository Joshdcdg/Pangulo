// Simulation engine. S is the whole game state (saved as JSON).
let S = null;
const DIFF = {
  easy: { n: 'Easy', ev: .7, sev: .7, pc: 1.4, opp: -8, vol: .6 },
  normal: { n: 'Normal', ev: 1, sev: 1, pc: 1, opp: 0, vol: 1 },
  hard: { n: 'Hard', ev: 1.35, sev: 1.3, pc: .75, opp: 8, vol: 1.4 }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const C = () => COUNTRIES[S.cid];
const sum = a => a.reduce((x, y) => x + y, 0);
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const sysInfo = () => SYSTEMS[S.sys];
const reg = id => S.regions.find(r => r.id === id);
const party = id => S.parties.find(p => p.id === id);
const natPov = s => sum(s.regions.map(r => r.pov * r.pop)) / sum(s.regions.map(r => r.pop));
const dstr = d => `${MON[d.m - 1]} ${d.d}, ${d.y}`;

function personName(muslim) {
  const N = NAMES[S.cid];
  return muslim && N.mf ? `${pick(N.mf)} ${pick(N.ml)}` : `${pick(N.f)} ${pick(N.l)}`;
}
function randParty(bias) {
  const ps = S.parties;
  const w = ps.map(p => p.seats.house + (p.id === 'you' ? bias || 0 : 0));
  let x = Math.random() * sum(w);
  for (let i = 0; i < ps.length; i++) { x -= w[i]; if (x <= 0) return ps[i].id; }
  return ps[0].id;
}
function official(muslim, rel) {
  const p = randParty(40);
  const pr = party(p);
  return { n: personName(muslim), p, rel: rel ?? (p === 'you' ? ri(45, 70) : pr.coal ? ri(20, 45) : ri(-40, 15)), corr: ri(10, 80), dyn: Math.random() < .55 };
}
function minister(partyId, tech) {
  return { n: personName(), p: partyId || null, comp: tech ? ri(5, 9) : ri(3, 8), loy: tech ? ri(2, 6) : ri(4, 9), integ: ri(2, 9) };
}

function newGame(o) {
  const c = COUNTRIES[o.cid];
  S = {
    v: 1, cid: o.cid, mode: o.mode, scen: o.scen, diff: o.diff, name: o.name, home: o.home,
    date: { y: c.start[0], m: c.start[1], d: c.start[2] }, speed: 0, day: 0,
    pop: c.pop, gdp: c.gdp, growth: c.pot, infl: c.infl, unemp: c.unemp, debt: c.debt * c.gdp / 100, cash: c.cash,
    tax: { ...c.tax }, spend: c.spend, alloc: { ...c.alloc }, idx: { ...c.idx }, corrBase: c.idx.corr,
    mil: { ...c.mil }, milB: { army: 0, navy: 0, air: 0 }, loyB: 0,
    sea: c.sea ? { n: c.sea.n, rival: c.sea.rival, t: c.sea.t, p: c.sea.p, b: 0, arb: 0 } : null,
    groups: {}, gMod: {}, gT: {}, approval: 60, honey: 14, pc: 40, scandal: 0,
    sys: c.sys, limit: c.limit, termNo: 1, termStart: { y: c.start[0], m: c.start[1] },
    tmp: { appr: 0, growth: 0, infl: 0 }, laws: [], eos: {}, bills: {}, rel: { ...c.rel }, deals: {}, cds: {},
    talks: {}, arms: [], projGr: 0, projIdx: {}, news: [], hist: [], taxBill: null, cha: null, impeach: null, over: null,
    seen: {}, lowMonths: 0
  };
  c.groups.forEach(g => { S.groups[g] = 50; S.gMod[g] = 0; S.gT[g] = 0; });
  const P = { id: 'you', n: o.party, ide: o.ide, c: '#0b2a6f', rel: 100, coal: true, seats: {} };
  S.parties = [P, ...c.parties.map(p => ({ id: p.id, n: p.n, ide: p.ide, c: p.c, pork: p.pork, rel: 0, coal: false, seats: {} }))];
  S.parties.slice(1).forEach(p => { p.rel = clamp(55 - Math.abs(p.ide - o.ide) * 22 + ri(-8, 8), -40, 80); });
  // coalition: up to two nearest parties
  S.parties.slice(1).sort((a, b) => Math.abs(a.ide - o.ide) - Math.abs(b.ide - o.ide)).slice(0, 2).forEach(p => { p.coal = true; p.rel = Math.max(p.rel, 50); });
  c.chambers.forEach(([id, n, seats], ci) => {
    const youShare = ci === 0 ? .3 : .26;
    const base = c.parties.map(p => (ci === 0 ? p.h : (p.s ?? p.h)));
    const tot = sum(base);
    let left = seats - Math.round(seats * youShare);
    P.seats[id] = seats - left;
    S.parties.slice(1).forEach((p, i) => { p.seats[id] = Math.round(left * base[i] / tot); });
    const diff = seats - sum(S.parties.map(p => p.seats[id]));
    S.parties[1].seats[id] += diff;
  });
  S.chambers = c.chambers.map(([id, n, seats]) => ({ id, n, seats }));
  S.regions = c.regions.map(r => {
    const lean = (r.id === o.home ? 12 : 0) + ri(-6, 6);
    return {
      id: r.id, n: r.n, s: r.s, pop: r.pop * c.pop / sum(c.regions.map(x => x.pop)), gdpS: r.gdp, pov: r.pov, pov0: r.pov,
      ins: { ...r.ins }, risk: r.risk, mus: r.mus, lean, appr: 60 + lean, unrest: 15 + r.pov * .5, dev: 0, devB: 0, resB: 0,
      gov: null, boost: 0, ml: 0, proj: [], built: [], dis: 0
    };
  });
  const gdpTot = sum(S.regions.map(r => r.gdpS));
  S.regions.forEach(r => {
    r.gdpS /= gdpTot;
    r.dev0 = clamp(Math.round(30 + 55 * Math.sqrt(r.gdpS * S.gdp / r.pop / (S.gdp / S.pop)) / 2.2), 20, 90);
    r.dev = r.dev0;
    r.gov = official(r.mus);
  });
  S.cities = c.cities.map(x => ({ ...x, mayor: official(reg(x.r).mus), proj: [], built: [] }));
  S.cabinet = {};
  POSTS.forEach(p => {
    const coal = S.parties.filter(x => x.coal).map(x => x.id);
    S.cabinet[p.id] = minister(Math.random() < .6 ? 'you' : Math.random() < .5 ? pick(coal) : null);
    S.cabinet[p.id].comp = ri(4, 7);
  });
  S.rel0 = { ...c.rel };
  S.start = { gdp: S.gdp, pov: natPov(S), pop: S.pop, y: S.date.y };
  computeMods(); S.rev0 = revPct(); S.def0 = balancePct();
  setElection();
  for (let i = 0; i < 6; i++) updateRegions(true);
  S.approval = natAppr();
  migrate();
  pushHist();
  news(`${o.name} takes office as ${sysInfo().title} of ${c.n === 'Philippines' ? 'the Philippines' : c.n}.`, 'gov');
}

function migrate() {
  S.follow = S.follow || []; S.evc = S.evc || {}; S.tl = S.tl || []; S.ach = S.ach || {}; S.flags = S.flags || {}; S.stats = S.stats || { proj: 0, fest: 0 };
  if (!S.opp) { const op = S.parties.filter(p => !p.coal).sort((a, b) => (b.seats.house || 0) - (a.seats.house || 0))[0] || S.parties[1]; S.opp = { n: personName(), p: op.id, pop: ri(36, 46) }; }
  if (typeof featMigrate === 'function') featMigrate();
  if (!S.yr) S.yr = { y: S.date.y, appr: S.approval, gdp: S.gdp, pov: natPov(S), laws: S.laws.length, proj: 0, debt: debtPct() };
}
function tl(t, k) { if (!S.tl) S.tl = []; S.tl.unshift({ d: dstr(S.date), t, k: k || 'gov' }); if (S.tl.length > 300) S.tl.pop(); }
const effA = () => S.approval + (S.cb || 0);
function setElection() {
  const c = C();
  const ts = S.termStart;
  if (sysInfo().parl || sysInfo().one) {
    S.elec = { y: ts.y + c.term, m: c.elecMonth, type: sysInfo().one ? 'congress' : 'general' };
  } else if (c.midterm && !S.midDone) {
    S.elec = { y: ts.y + c.midterm - (c.elecMonth < ts.m ? 0 : 1), m: c.elecMonth, type: 'mid' };
    if (S.elec.y < ts.y + 1) S.elec.y = ts.y + c.midterm;
  } else {
    S.elec = { y: ts.y + c.term - (c.elecMonth < ts.m ? 0 : 1), m: c.elecMonth, type: 'general' };
  }
}

// ---------- derived values ----------
function computeMods() {
  const m = { growth: 0, infl: 0, pov: 0, rev: 0, spend: 0, ins: 0, mil: 0, idx: {}, spendCut: 0, corr: 0, order: 0, press: 0, appr: 0 };
  S.laws.forEach(id => {
    const b = BILLS.find(x => x.id === id); const md = b.mods || {};
    ['growth', 'infl', 'pov', 'rev', 'spend', 'ins', 'mil'].forEach(k => m[k] += md[k] || 0);
    Object.entries(md.idx || {}).forEach(([k, v]) => m.idx[k] = (m.idx[k] || 0) + v);
  });
  EOS.forEach(e => {
    if (!S.eos[e.id]) return;
    Object.entries(e.on).forEach(([k, v]) => { if (k === 'order' || k === 'press') m.idx[k] = (m.idx[k] || 0) + v; else m[k] += v; });
  });
  Object.entries(S.projIdx).forEach(([k, v]) => m.idx[k] = (m.idx[k] || 0) + v);
  S.mods = m;
}
function allocShare(d) { return S.alloc[d] / sum(Object.values(S.alloc)); }
function spendPct() { return S.spend * (1 - S.mods.spendCut) + S.mods.spend; }
function fund(d) {
  const c = C();
  const base = c.spend * c.alloc[d] / sum(Object.values(c.alloc));
  return Math.max(.05, S.spend * (1 - S.mods.spendCut) * allocShare(d) / base);
}
function minEff(post) { const m = S.cabinet[post]; return m ? .7 + m.comp * .06 : .7; }
function leak() { return 1 - (S.idx.corr - 40) * .004; }
function deptEff(d) { const p = POSTS.find(x => x.d === d); return fund(d) * (p ? minEff(p.id) : 1) * leak(); }
function revPct() {
  const t = S.tax;
  const coll = 1.3 - S.idx.corr * .006 + ((S.cabinet.fin?.comp || 5) - 5) * .015;
  return ((t.inc * .2 + t.corp * .11 + t.vat * .5 + t.tar * .12) / 100 * coll + .025) * 100 + S.mods.rev;
}
function rate() { const dp = debtPct(); return 2.8 + Math.max(0, dp - 40) * .06 + Math.max(0, dp - 90) * .1; }
function debtPct() { return S.debt / S.gdp * 100; }
function interestPct() { return debtPct() * rate() / 100; }
function balancePct() { return revPct() - spendPct() - interestPct(); }
function rating() {
  const sc = debtPct() + Math.max(0, -balancePct() - 3) * 6 + (S.idx.corr - 50) * .3;
  return sc < 35 ? 'A' : sc < 50 ? 'A-' : sc < 62 ? 'BBB+' : sc < 72 ? 'BBB' : sc < 85 ? 'BBB-' : sc < 100 ? 'BB' : sc < 120 ? 'B' : 'CCC';
}
function coalSeats(ch) { return sum(S.parties.filter(p => p.coal).map(p => p.seats[ch] || 0)); }
function chamberSize(ch) { return S.chambers.find(c => c.id === ch).seats; }
function insSum(r) { return sum(Object.values(r.ins)); }
function natAppr() { return sum(S.regions.map(r => r.appr * r.pop)) / sum(S.regions.map(r => r.pop)); }
function groupTerm() { return sum(Object.values(S.groups).map(v => (v - 50) * .05)); }

function nationalMood() {
  const c = C();
  return 46 + (S.growth - 4) * 2.4 - (S.infl - 3) * 2.4 - (S.unemp - c.unemp) * 2.5
    + (S.idx.health - c.idx.health) * .15 + (S.idx.edu - c.idx.edu) * .1 + (S.idx.order - c.idx.order) * .2 + (S.idx.infra - c.idx.infra) * .1
    - (S.idx.corr - c.idx.corr) * .25 + groupTerm() + S.honey + S.tmp.appr + S.mods.appr - S.scandal * .15
    - Math.max(0, revPct() - S.rev0) * 1.5 + Math.max(0, S.rev0 - revPct()) * .6;
}

function updateRegions(init) {
  const N = nationalMood();
  const cityBy = {};
  S.cities.forEach(ct => { cityBy[ct.r] = (cityBy[ct.r] || 0) + (ct.mayor.rel > 30 ? 1.5 : ct.mayor.rel < -30 ? -1.5 : 0); });
  const avgDev = sum(S.regions.map(r => r.dev)) / S.regions.length;
  S.regions.forEach(r => {
    const rural = clamp(1 - r.dev / 100, .2, .9);
    // development
    const devT = r.dev0 + r.devB + (deptEff('infra') - 1) * 10 + (fund('local') - 1) * 6 + (sysInfo().fed ? (r.dev > avgDev ? 3 : -1) : 0);
    r.dev = clamp(r.dev + (devT - r.dev) * .04, 5, 99);
    if (!init) {
      // poverty
      const dp = -(S.growth - 2) * .03 - (deptEff('welfare') - 1) * .25 - (deptEff('agri') - 1) * .12 * rural
        + (S.infl - 4) * .035 + S.mods.pov / 12 + (r.dis > 0 ? .15 : 0);
      r.pov = clamp(r.pov + dp * (r.pov / 15 + .2), .5, 80);
      // insurgency
      Object.keys(r.ins).forEach(k => {
        if (r.ins[k] <= 0) return;
        const drift = .06 * (r.pov - 15) + .04 * (r.unrest - 30) - .05 * (S.idx.order - 45) - (S.mil.army - 45) * .03
          + S.mods.ins - (r.ml > 0 ? 6 : 0) - (S.talks[k] ? .6 : 0) - (sysInfo().fed && r.mus ? .8 : 0);
        r.ins[k] = clamp(r.ins[k] + drift * .3 * DIFF[S.diff].sev, 0, 100);
        if (r.ins[k] < .6) { r.ins[k] = 0; news(`${C().ins[k] || 'Armed groups'} have been driven out of ${r.n}.`, 'sec'); }
      });
    }
    const unT = Math.max(0, (45 - r.appr) * 1 + r.pov * .4 + insSum(r) * .25 + (r.ml > 0 ? 10 : 0) + (r.dis > 0 ? 8 : 0) + (S.eos.crackdown ? 3 : 0));
    r.unrest = clamp(r.unrest + (unT - r.unrest) * .2, 0, 100);
    // governor relation
    const g = r.gov; const gp = party(g.p);
    const relT = 5 + (fund('local') - 1) * 40 + (r.appr - 50) * .3 + (g.p === 'you' ? 40 : gp && gp.coal ? 20 : -5) + (S.mods.govRel || 0) + (S.govRelB || 0);
    g.rel = clamp(g.rel + (relT - g.rel) * .05, -100, 100);
    const govT = g.rel * (sysInfo().fed ? .1 : .06);
    const target = N + (r.provT || 0) + r.lean + (r.dev - r.dev0) * .3 - (r.pov - r.pov0) * .6 - insSum(r) * .08 - (r.ml > 0 ? 8 : 0) + govT + r.boost + (cityBy[r.id] || 0);
    r.appr = clamp(r.appr + (target - r.appr) * (init ? .5 : .2), 2, 98);
    r.boost *= .8;
    if (r.dis > 0) r.dis--;
    if (r.ml > 0) r.ml = Math.max(0, r.ml - 30);
  });
  S.cities.forEach(ct => {
    const r = reg(ct.r);
    const relT = (r.appr - 50) * .4 + (ct.mayor.p === 'you' ? 35 : party(ct.mayor.p)?.coal ? 15 : -8) + (S.mods.govRel || 0) * .5;
    ct.mayor.rel = clamp(ct.mayor.rel + (relT - ct.mayor.rel) * .05, -100, 100);
  });
}

// ---------- time ----------
function dayTick() {
  if (S.over && !S.over.cont) return;
  S.day++;
  const d = S.date;
  d.d++;
  if (d.d > MDAYS[d.m - 1]) { d.d = 1; d.m++; if (d.m > 12) { d.m = 1; d.y++; } monthTick(); }
  // bills in Congress
  Object.entries(S.bills).forEach(([id, b]) => {
    if (b.st === 'house' || b.st === 'senate') { b.days--; if (b.days <= 0) chamberVote(id); }
  });
  if (S.taxBill && --S.taxBill.days <= 0) chamberVote('tax');
  if (S.cha) chaTick();
  if (S.impeach && --S.impeach.days <= 0) impeachStep();
  // projects
  S.regions.forEach(r => r.proj.forEach(p => p.left--));
  S.cities.forEach(c => c.proj.forEach(p => p.left--));
  finishProjects();
  S.arms.forEach(a => a.left--);
  S.arms.filter(a => a.left <= 0).forEach(a => {
    const A = ARMS.find(x => x.id === a.id);
    Object.entries(A.b).forEach(([k, v]) => S.milB[k] += v);
    if (A.sea && S.sea) S.sea.b += A.sea;
    news(`Delivered: ${A.n}.`, 'sec');
  });
  S.arms = S.arms.filter(a => a.left > 0);
  if (!pendingEvent && Math.random() < 1.05 * DIFF[S.diff].ev / 30) maybeEvent();
  calendarEvents();
  if (typeof featDaily === 'function') featDaily();
}

function finishProjects() {
  const done = (list, r, where) => {
    list.filter(p => p.left <= 0).forEach(p => {
      const P = PROJECTS.find(x => x.id === p.id);
      r.devB += P.dev; S.projGr += P.gr || 0; r.resB += P.res || 0;
      if (P.pov) r.pov = Math.max(.5, r.pov + P.pov);
      Object.entries(P.idx || {}).forEach(([k, v]) => S.projIdx[k] = (S.projIdx[k] || 0) + v);
      Object.entries(P.g || {}).forEach(([k, v]) => { if (k in S.gMod) S.gMod[k] += v; });
      r.boost += P.ap * 2; where.built.push(p.id); if (S.yr) S.yr.proj++; S.stats.proj++; if (P.c >= 1.2) tl(`${P.n} completed in ${where.n}`, 'build');
      computeMods();
      news(`${P.n} completed in ${where.n}.`, 'econ');
    });
    return list.filter(p => p.left > 0);
  };
  S.regions.forEach(r => r.proj = done(r.proj, r, r));
  S.cities.forEach(c => c.proj = done(c.proj, reg(c.r), c));
}

function monthTick() {
  const c = C(), D = DIFF[S.diff];
  computeMods();
  // indices
  const tgt = {
    edu: c.idx.edu + 22 * Math.log(deptEff('edu')), health: c.idx.health + 22 * Math.log(deptEff('health')),
    infra: c.idx.infra + 20 * Math.log(deptEff('infra')), order: c.idx.order + 18 * Math.log(deptEff('police')) - (S.idx.corr - c.idx.corr) * .1,
    drr: c.idx.drr + 22 * Math.log(deptEff('env')), food: c.idx.food + 18 * Math.log(deptEff('agri')),
    press: c.idx.press - S.regions.filter(r => r.ml > 0).length * 3
  };
  Object.keys(tgt).forEach(k => { tgt[k] += S.mods.idx[k] || 0; S.idx[k] = clamp(S.idx[k] + (tgt[k] - S.idx[k]) * .06, 1, 99); });
  S.corrBase += S.mods.corr;
  const integ = sum(POSTS.map(p => 5 - (S.cabinet[p.id]?.integ ?? 5))) * .5;
  const govC = sum(S.regions.map(r => r.gov.corr - 45)) / S.regions.length * .15;
  const corrT = S.corrBase + integ + govC - (minEff('jus') - 1) * 25 + (sysInfo().fed ? 4 : 0);
  S.idx.corr = clamp(S.idx.corr + (corrT - S.idx.corr) * .05, 2, 99);
  // military
  ['army', 'navy', 'air'].forEach(k => {
    const t = c.mil[k] + 20 * Math.log(deptEff('def')) + S.milB[k] + S.mods.mil;
    S.mil[k] = clamp(S.mil[k] + (t - S.mil[k]) * .05, 1, 99);
  });
  const loyT = c.mil.loyalty + 25 * Math.log(fund('def')) + ((S.cabinet.def?.loy || 5) - 5) * 2 + (S.approval - 50) * .2 + S.loyB;
  S.mil.loyalty = clamp(S.mil.loyalty + (loyT - S.mil.loyalty) * .08, 1, 99);
  S.loyB *= .95;
  // economy
  let inv = 0;
  Object.entries(S.rel).forEach(([k, v]) => { inv += (PARTNERS[k]?.inv || 0) * (v - S.rel0[k]) * .006; });
  const deals = Object.values(S.deals).filter(x => x.trade).length;
  const remit = c.remit * ((S.rel.GULF - 45) * .006 + ((S.groups.ofw ?? 50) - 50) * .004);
  const avgUn = sum(S.regions.map(r => r.unrest * r.pop)) / S.pop;
  const g = c.pot + (S.idx.infra - c.idx.infra) * .05 + (S.idx.edu - c.idx.edu) * .03 + (S.idx.health - c.idx.health) * .01
    - (revPct() - S.rev0) * .25 + (spendPct() - c.spend) * .12 + inv + (1 - .85 ** deals) * 1.1 + remit + S.mods.growth + S.projGr
    - Math.max(0, avgUn - 25) * .03 - (S.idx.corr - c.idx.corr) * .03 - Math.max(0, debtPct() - 90) * .05
    + (minEff('trade') - 1) * 1 + S.tmp.growth + rnd(-.4, .4) * D.vol;
  S.growth += (g - S.growth) * .25;
  S.gdp *= 1 + S.growth / 1200;
  S.pop *= 1 + .011 / 12;
  const it = c.infl + (-balancePct() + S.def0) * .25 + (S.growth - c.pot) * .3 + (S.tax.vat - c.tax.vat) * .15 + S.mods.infl + S.tmp.infl
    - (S.idx.food - c.idx.food) * .03 + rnd(-.3, .3) * D.vol;
  S.infl = clamp(S.infl + (it - S.infl) * .3, -2, 40);
  const ut = c.unemp - (S.growth - c.pot) * .4 - (S.idx.edu - c.idx.edu) * .02;
  S.unemp = clamp(S.unemp + (ut - S.unemp) * .2, .5, 30);
  const bal = S.gdp * balancePct() / 100 / 12;
  S.cash += bal;
  if (S.cash < 0) { S.debt += -S.cash; S.cash = 0; }
  if (S.cash > S.gdp * .08) { /* keep reserves but excess also earns nothing */ }
  ['appr', 'growth', 'infl'].forEach(k => S.tmp[k] *= .8);
  S.honey *= .85;
  S.scandal = Math.max(0, S.scandal * .93 - .5);
  // groups
  const G = {
    business: 50 + (S.growth - 4) * 4 - (S.tax.corp - c.tax.corp) * 1.2 - (S.tax.inc - c.tax.inc) * .4 - (S.idx.corr - c.idx.corr) * .3,
    labor: 50 - (S.unemp - c.unemp) * 4 - (S.infl - 3) * 3,
    farmers: 50 + (deptEff('agri') - 1) * 30 + (S.idx.food - c.idx.food) * .3,
    church: 55 - (S.idx.press < 35 ? 6 : 0),
    military: 45 + (fund('def') - 1) * 35 + (S.mil.loyalty - 50) * .3,
    youth: 50 + (S.idx.edu - c.idx.edu) * .4 - (S.unemp - c.unemp) * 3 + (S.idx.press - c.idx.press) * .2,
    ofw: 50 + (S.rel.GULF - 45) * .3
  };
  Object.keys(S.groups).forEach(k => {
    const t = clamp(G[k] + S.gMod[k] + S.gT[k], 0, 100);
    S.groups[k] = clamp(S.groups[k] + (t - S.groups[k]) * .15, 0, 100);
    S.gT[k] *= .9;
  });
  // relations drift
  Object.keys(S.rel).forEach(k => {
    const base = S.rel0[k] + (S.deals[k]?.trade ? 8 : 0) + (S.deals[k]?.pact ? 8 : 0);
    S.rel[k] = clamp(S.rel[k] + (base - S.rel[k]) * .02, -100, 100);
  });
  // sea
  if (S.sea) {
    const pT = c.sea.p + (S.mil.navy - c.mil.navy) * .8 + S.sea.b;
    S.sea.p = clamp(S.sea.p + (pT - S.sea.p) * .05, 0, 100);
    const tT = c.sea.t + (S.sea.p - c.sea.p) * .3 - (S.rel[S.sea.rival] - S.rel0[S.sea.rival]) * .3;
    S.sea.t = clamp(S.sea.t + (tT - S.sea.t) * .08, 0, 100);
  }
  // talks
  Object.keys(S.talks).forEach(k => {
    const t = S.talks[k];
    t.p += rnd(3, 9) * minEff('es') - t.ops * 4;
    t.ops = 0;
    if (Math.random() < .04 * DIFF[S.diff].sev) { delete S.talks[k]; news(`Peace talks with ${C().ins[k]} have collapsed.`, 'sec'); }
    else if (t.p >= 100) {
      delete S.talks[k];
      S.regions.forEach(r => { if (r.ins[k]) r.ins[k] = Math.round(r.ins[k] * .25); });
      S.tmp.appr += 4; S.seen['peace_' + k] = 1; tl(`Peace agreement signed with ${C().ins[k]}`, 'peace');
      news(`A peace agreement was signed with ${C().ins[k]}.`, 'sec');
    }
  });
  // parties drift
  S.parties.forEach(p => {
    if (p.id === 'you') return;
    const t = 50 - Math.abs(p.ide - S.parties[0].ide) * 18 + (p.coal ? 15 : -5) + (S.approval - 50) * .3 + (p.pork ? (fund('local') - 1) * 40 : 0) - DIFF[S.diff].opp;
    p.rel = clamp(p.rel + (t - p.rel) * .05, -100, 100);
    if (p.coal && p.rel < 10 && Math.random() < .3) { p.coal = false; news(`${p.n} has left your governing coalition.`, 'gov'); }
  });
  updateRegions();
  if (typeof featMonthly === 'function') featMonthly();
  S.approval = natAppr();
  S.pc = clamp(S.pc + (2 + S.approval / 12 + (minEff('es') - 1) * 10 + (coalSeats('house') > chamberSize('house') / 2 ? 2 : 0) + (sysInfo().parl ? 1 : 0)) * DIFF[S.diff].pc, 0, 200);
  // EO ongoing group effects
  EOS.forEach(e => { if (S.eos[e.id]) { Object.entries(e.g || {}).forEach(([k, v]) => { if (k in S.gT) S.gT[k] += v * .15; }); Object.entries(e.rel || {}).forEach(([k, v]) => { if (k in S.rel) S.rel[k] += v; }); } });
  if (S.opp) { const op = party(S.opp.p); if (op && op.coal) { const alt = S.parties.find(p => !p.coal && p.id !== 'you'); if (alt) S.opp.p = alt.id; } S.opp.pop = clamp(S.opp.pop + ((50 - (S.approval - 50) * .6 + S.scandal * .2) - S.opp.pop) * .06 + rnd(-1, 1), 10, 85); }
  pushHist();
  if (S.date.m === 1 && S.yr && typeof yearReview === 'function') yearReview();
  checkThreats();
  checkElection();
  checkScenario();
  autosave();
}

function pushHist() {
  S.hist.push({ k: `${MON[S.date.m - 1]} ${S.date.y}`, a: +S.approval.toFixed(1), g: +S.growth.toFixed(2), i: +S.infl.toFixed(2), d: +debtPct().toFixed(1), p: +natPov(S).toFixed(1) });
  if (S.hist.length > 240) S.hist.shift();
}

function news(t, k) {
  S.news.unshift({ d: dstr(S.date), t, k: k || 'misc' });
  if (S.news.length > 120) S.news.pop();
  if (typeof onNews === 'function') onNews(t);
}

// ---------- Congress ----------
function support(p, ide, opp, lobby, extra) {
  if (p.id === 'you') return 95;
  return 50 - Math.abs(p.ide - ide) * 18 + (p.rel - 50) * .45 + (p.coal ? 18 : 0) + ((opp || {})[p.id] || 0) + (lobby || 0) * .6
    + (S.approval - 50) * .3 - DIFF[S.diff].opp + (extra || 0);
}
const frac = s => 1 / (1 + Math.exp(-(s - 50) / 8));
function forecast(ch, ide, opp, lobby, extra) {
  return sum(S.parties.map(p => (p.seats[ch] || 0) * frac(support(p, ide, opp, lobby, extra)))) / chamberSize(ch);
}
function billIde(id) { return id === 'tax' ? S.taxBill.ide : (BILLS.find(b => b.id === id)?.ide ?? 0) * (S.bills[id]?.repeal ? -1 : 1); }
function billOpp(id) {
  if (id === 'tax') return {};
  const b = BILLS.find(x => x.id === id); const o = { ...(b.opp || {}) };
  if (S.bills[id]?.repeal) Object.keys(o).forEach(k => o[k] = -o[k]);
  return o;
}
function proposeBill(id, lobby, urgent, repeal) {
  const cost = 5 + lobby + (urgent ? 10 : 0) + (repeal ? 10 : 0);
  if (S.pc < cost) return toast('Not enough political capital.');
  S.pc -= cost;
  S.bills[id] = { st: 'house', days: urgent ? 8 : 25, lobby, urgent, repeal };
  const b = BILLS.find(x => x.id === id);
  news(`${repeal ? 'Repeal of the ' : ''}${b.n} filed in the ${S.chambers[0].n}${urgent ? ', certified urgent' : ''}.`, 'gov');
  render();
}
function chamberVote(id) {
  const isTax = id === 'tax';
  const b = isTax ? S.taxBill : S.bills[id];
  const ch = b.st;
  const name = isTax ? 'Tax Reform Package' : (b.repeal ? 'Repeal of the ' : '') + BILLS.find(x => x.id === id).n;
  const yes = clamp(forecast(ch, billIde(id), billOpp(id), b.lobby, isTax ? b.extra : 0) + rnd(-.04, .04), 0, 1);
  const chamber = S.chambers.find(c => c.id === ch);
  const yv = Math.round(yes * chamber.seats);
  if (yes > .5) {
    const next = S.chambers[S.chambers.findIndex(c => c.id === ch) + 1];
    news(`${chamber.n} passes ${name}, ${yv}–${chamber.seats - yv}.`, 'gov');
    if (next) { b.st = next.id; b.days = b.urgent ? 6 : 20; }
    else enact(id);
  } else {
    news(`${chamber.n} rejects ${name}, ${yv}–${chamber.seats - yv}.`, 'bad');
    S.pc = Math.max(0, S.pc - 5);
    if (isTax) S.taxBill = null; else { b.st = 'failed'; b.until = S.day + 90; }
  }
  render();
}
function enact(id) {
  if (id === 'tax') {
    S.tax = { ...S.taxBill.t }; S.taxBill = null; news('Tax Reform Package signed into law.', 'gov');
    toast('Tax reform signed into law'); return;
  }
  const B = BILLS.find(x => x.id === id), st = S.bills[id];
  if (st.repeal) {
    S.laws = S.laws.filter(x => x !== id); delete S.bills[id];
    Object.entries(B.g || {}).forEach(([k, v]) => { if (k in S.gMod) S.gMod[k] -= v; });
    computeMods(); news(`${B.n} repealed.`, 'gov'); toast(`Repealed: ${B.n}`); return;
  }
  st.st = 'law'; S.laws.push(id);
  const fx = B.fx || {};
  if (fx.corr) S.corrBase += fx.corr, S.idx.corr = clamp(S.idx.corr + fx.corr / 2, 1, 99);
  if (fx.press) S.idx.press = clamp(S.idx.press + fx.press, 1, 99);
  if (fx.govRel) { S.mods.govRel = (S.mods.govRel || 0); S.govRelB = (S.govRelB || 0) + fx.govRel; }
  if (fx.loyalty) S.loyB += fx.loyalty;
  if (fx.unrest) S.regions.forEach(r => r.unrest += fx.unrest);
  if (fx.cost) spend(fx.cost);
  if (fx.dev) S.regions.forEach(r => { if (r.dev < 50) r.devB += fx.dev; });
  if (fx.regIns && reg(fx.regIns[0])) { const r = reg(fx.regIns[0]); Object.keys(r.ins).forEach(k => r.ins[k] = Math.max(0, r.ins[k] + fx.regIns[1])); }
  Object.entries(B.g || {}).forEach(([k, v]) => { if (k in S.gMod) S.gMod[k] += v; });
  Object.entries(B.rel || {}).forEach(([k, v]) => { if (k in S.rel) S.rel[k] += v; });
  if (B.temp) S.tmp.appr += B.temp;
  computeMods();
  news(`${B.n} signed into law.`, 'gov'); tl(`Signed into law: ${B.n}`, 'law');
  toast(`Signed into law: ${B.n}`);
  // court challenge
  if ((id === 'antiterror' || id === 'deathpen') && Math.random() < .25) {
    setTimeout(() => { if (S.laws.includes(id)) { S.laws = S.laws.filter(x => x !== id); S.bills[id] = { st: 'struck' }; computeMods(); news(`The Supreme Court struck down parts of the ${B.n} as unconstitutional.`, 'bad'); render(); } }, 100);
  }
}
function spend(x) { S.cash -= x; if (S.cash < 0) { S.debt += -S.cash; S.cash = 0; } }

// ---------- charter change ----------
function startCha(sys, limit, method) {
  const cost = method === 'conass' ? 40 : 25;
  if (S.pc < cost) return toast('Not enough political capital.');
  S.pc -= cost;
  if (method === 'concon') spend(.3);
  S.cha = { sys, limit, method, stage: method === 'conass' ? 'congress' : 'concon', days: method === 'conass' ? 30 : 240, camp: 0 };
  if (limit !== S.limit && (limit === 0 || limit > S.limit)) {
    S.regions.forEach(r => r.unrest += 8); S.gT.church && (S.gT.church -= 8); S.gT.youth -= 10; S.scandal += 10;
    news('Critics warn the charter change is a power grab to extend your term.', 'bad');
  }
  news(`Charter change launched through a ${method === 'conass' ? 'Constituent Assembly' : 'Constitutional Convention'}.`, 'gov');
  render();
}
function chaYes() {
  const ch = S.cha; let y = 42 + (S.approval - 50) * .7 + ch.camp;
  if (SYSTEMS[ch.sys].fed && !sysInfo().fed) y += 4;
  if (SYSTEMS[ch.sys].parl && !sysInfo().parl) y -= 3;
  if (ch.limit === 0 || ch.limit > S.limit) y -= 12;
  return clamp(y, 5, 95);
}
function chaTick() {
  const ch = S.cha;
  if (--ch.days > 0) return;
  if (ch.stage === 'congress') {
    const ok = S.chambers.every(c => forecast(c.id, 0, {}, 0, (S.approval - 50) * .2 - 4) + rnd(-.03, .03) >= .75);
    if (!ok) { news('The Constituent Assembly failed to reach the three-fourths vote. Charter change is dead.', 'bad'); S.cha = null; return; }
    news('Congress approves the proposed amendments. A national plebiscite is scheduled in 60 days.', 'gov');
    ch.stage = 'pleb'; ch.days = 60;
  } else if (ch.stage === 'concon') {
    news('The Constitutional Convention submits a new draft. A plebiscite is scheduled in 60 days.', 'gov');
    ch.stage = 'pleb'; ch.days = 60;
  } else {
    const y = clamp(chaYes() + rnd(-4, 4), 1, 99);
    if (y > 50) {
      const was = S.sys; S.oldLimit = S.limit; S.oldTitle = sysInfo().title; S.oldChambers = S.chambers.map(c => c.n); S.sys = ch.sys; S.limit = ch.limit;
      if (SYSTEMS[was].parl !== SYSTEMS[S.sys].parl) {
        if (sysInfo().parl && S.chambers.length > 1) { S.chambers = [S.chambers[0]]; }
        S.termStart = { y: S.date.y, m: S.date.m }; S.termNo = 1;
      }
      setElection();
      news(`Plebiscite approves the new constitution, ${y.toFixed(1)}% yes. The country is now a ${sysInfo().n.toLowerCase()}.`, 'gov');
      S.seen.cha = 1; tl(`New constitution ratified: ${sysInfo().n}`, 'cha');
      charterCeremony(was, y, ch);
    } else {
      news(`Voters reject the charter change in the plebiscite, ${y.toFixed(1)}% yes.`, 'bad');
      S.tmp.appr -= 5; S.pc = Math.max(0, S.pc - 20);
    }
    S.cha = null;
  }
}

// ---------- threats ----------
function endGame(kind, text) {
  if (S.mode === 'sandbox') {
    news(`(Sandbox) You survived: ${text}`, 'bad');
    S.tmp.appr += 8; S.scandal = 0; S.impeach = null;
    return showModal({ title: 'Sandbox: you stay in power', text: text + ' In Sandbox mode you are not removed, but the crisis cost you dearly.', choices: [{ t: 'Carry on' }] });
  }
  S.over = { kind, text };
  setSpeed(0);
  showEnding();
}
function checkThreats() {
  const D = DIFF[S.diff];
  const ncr = S.regions[0];
  if (S.approval < 22 && ncr.unrest > 70) S.lowMonths++; else S.lowMonths = 0;
  if (S.lowMonths >= 2 && !pendingEvent) return fireEvent(EVENTS.find(e => e.id === 'peoplepower'));
  if (S.mil.loyalty < 28 && S.approval < 40 && Math.random() < .12 * D.sev && !pendingEvent) return fireEvent(EVENTS.find(e => e.id === 'coup'));
  if (!sysInfo().parl && !sysInfo().one && !S.impeach && S.scandal > 50 && S.approval < 36 && Math.random() < .25 * D.sev) startImpeach();
  if (sysInfo().parl && coalSeats('house') < chamberSize('house') / 2) noConfidence();
  if (debtPct() > 130 && !S.seen.default) { S.seen.default = 1; fireEvent(EVENTS.find(e => e.id === 'default')); }
}
function startImpeach() {
  S.impeach = { stage: 'house', days: 30, lobby: 0 };
  news('An impeachment complaint has been filed against you in the House.', 'bad');
  showModal({ title: 'Impeachment complaint filed', text: `Opposition lawmakers accuse you of betrayal of public trust. The House votes in 30 days; one-third of members can send you to trial in the Senate. Your approval is ${S.approval.toFixed(0)}%.`, choices: [
    { t: 'Rally allies in Congress', h: '−30 PC, fewer defections', f: () => { if (S.pc >= 30) { S.pc -= 30; S.impeach.lobby = 30; } else toast('Not enough PC'); } },
    { t: 'Address the nation', h: '+approval, small', f: () => { S.tmp.appr += 4; } },
    { t: 'Let the process run', h: '' }
  ] });
}
function impeachVotes(ch, need) {
  const scan = S.scandal;
  return sum(S.parties.map(p => {
    if (p.id === 'you') return 0;
    const s = p.coal ? 30 + scan * .25 + (35 - S.approval) * .6 - S.impeach.lobby * .6 - p.rel * .2 : 62 + scan * .2 + (40 - S.approval) * .4 - p.rel * .2;
    return (p.seats[ch] || 0) * frac(s);
  }));
}
function impeachStep() {
  const im = S.impeach;
  if (im.stage === 'house') {
    const v = impeachVotes('house'); const n = chamberSize('house');
    if (v >= n / 3) {
      news(`The House impeaches you, ${Math.round(v)} votes (one-third needed: ${Math.ceil(n / 3)}). Trial moves to the Senate.`, 'bad');
      if (!S.chambers.find(c => c.id === 'senate')) return endGame('impeach', 'You were removed from office by impeachment.');
      im.stage = 'senate'; im.days = 45;
      showModal({ title: 'Impeached by the House', text: 'The Senate will sit as an impeachment court. Two-thirds of senators are needed to convict and remove you.', choices: [
        { t: 'Lobby senators hard', h: '−35 PC', f: () => { if (S.pc >= 35) { S.pc -= 35; im.lobby += 40; } else toast('Not enough PC'); } },
        { t: 'Mount a strong legal defense', h: '−₱ legal costs, +support', f: () => { spend(.02); im.lobby += 15; } },
        { t: 'Do nothing', h: '' }]
      });
    } else { news(`The impeachment complaint fails in the House with only ${Math.round(v)} votes.`, 'gov'); S.impeach = null; S.scandal *= .5; }
  } else {
    const v = impeachVotes('senate'); const n = chamberSize('senate');
    if (v >= n * 2 / 3) endGame('impeach', `The Senate convicted you, ${Math.round(v)}–${n - Math.round(v)}. You are removed from office.`);
    else { S.flags.survivor = 1; tl('Acquitted in the Senate impeachment trial', 'gov'); news(`The Senate acquits you: only ${Math.round(v)} of ${n} senators voted to convict.`, 'gov'); S.impeach = null; S.scandal = 0; S.tmp.appr += 3; }
  }
}
function noConfidence() {
  if (S.seen.nc === S.date.y * 12 + S.date.m) return;
  S.seen.nc = S.date.y * 12 + S.date.m;
  const yes = sum(S.parties.filter(p => !p.coal).map(p => (p.seats.house || 0) * frac(60 - p.rel * .3 + (45 - S.approval) * .5)));
  if (yes > chamberSize('house') / 2) endGame('noconf', 'You lost a vote of no confidence in parliament and must resign as Prime Minister.');
  else news('You survived a vote of no confidence despite lacking a formal majority.', 'gov');
}

// ---------- elections ----------
function checkElection() {
  const e = S.elec; if (!e) return;
  if (S.date.y > e.y || (S.date.y === e.y && S.date.m >= e.m)) runElection(e.type);
}
function seatSwing(ch, k) {
  const sw = (effA() - 50) / 100;
  const n = chamberSize(ch);
  const w = S.parties.map(p => Math.max(.005, (p.seats[ch] || 0) / n * (1 + (p.id === 'you' ? sw * 1.2 : p.coal ? sw * .5 : -sw * .5) * k + rnd(-.08, .08) * k)));
  const t = sum(w);
  let given = 0;
  S.parties.forEach((p, i) => { p.seats[ch] = Math.round(w[i] / t * n); given += p.seats[ch]; });
  const big = S.parties.reduce((a, b) => (b.seats[ch] > a.seats[ch] ? b : a));
  big.seats[ch] += n - given;
}
function localElections() {
  let won = 0;
  S.regions.forEach(r => {
    const keep = Math.random() < .35 + (r.gov.dyn ? .25 : 0);
    if (!keep) {
      const ally = Math.random() < .15 + r.appr / 100 * .7;
      const p = ally ? (Math.random() < .6 ? 'you' : (S.parties.find(x => x.coal && x.id !== 'you') || S.parties[0]).id) : pick(S.parties.filter(x => !x.coal)).id || 'you';
      r.gov = { n: personName(r.mus), p, rel: ally ? ri(30, 60) : ri(-50, 0), corr: ri(10, 80), dyn: Math.random() < .5 };
    }
    if (r.gov.p === 'you' || party(r.gov.p)?.coal) won++;
  });
  if (typeof featLocalElections === 'function') featLocalElections();
  S.cities.forEach(c => { if (Math.random() < .5) { const r = reg(c.r); const ally = Math.random() < .15 + r.appr / 100 * .7; c.mayor = { n: personName(r.mus), p: ally ? 'you' : pick(S.parties.filter(x => !x.coal)).id, rel: ally ? ri(30, 60) : ri(-50, 0), corr: ri(10, 80), dyn: Math.random() < .5 }; } });
  return won;
}
function runElection(type) {
  S.cb = S.camp ? clamp((S.camp.m - S.camp.om) * .5, -12, 12) : 0; S.campDone = S.camp; S.camp = null;
  const before = S.parties.map(p => ({ ...p.seats }));
  let summary = '';
  if (type === 'mid') {
    seatSwing('house', 1);
    if (S.chambers.find(c => c.id === 'senate')) seatSwing('senate', .5);
    const won = localElections();
    S.midDone = 1; if (coalSeats('house') > chamberSize('house') / 2) S.flags.midterm = 1; tl(`Midterm elections: coalition holds ${coalSeats('house')} of ${chamberSize('house')} seats`, 'elec');
    summary = `Midterm results: your coalition holds ${coalSeats('house')} of ${chamberSize('house')} House seats` + (S.chambers[1] ? ` and ${coalSeats('senate')} of ${chamberSize('senate')} Senate seats` : '') + `. Allies won ${won} of ${S.regions.length} governorships.`;
    news(summary, 'gov');
    setElection();
    return showModal({ title: 'Midterm elections', text: summary, choices: [{ t: 'Continue' }] });
  }
  // general / congress
  S.chambers.forEach(c => seatSwing(c.id, 1));
  const won = localElections();
  const legis = `Your coalition now holds ${coalSeats('house')} of ${chamberSize('house')} seats in the ${S.chambers[0].n}. Allies won ${won} of ${S.regions.length} regional governorships.`;
  if (sysInfo().one) {
    const support = effA() * .5 + sum(S.parties.slice(1).map(p => p.rel)) / (S.parties.length - 1) * .5;
    if (S.limit && S.termNo >= S.limit) return succession(legis);
    if (support >= 42 || S.mode === 'sandbox') { S.termNo++; S.termStart = { y: S.date.y, m: S.date.m }; setElection(); return showModal({ cer: 1, kick: 'Party Congress', title: `${sysInfo().title} ${S.name}`, sub: `Re-elected by the Party Congress for term ${S.termNo}.`, lines: [`Support index ${support.toFixed(0)}`, legis], choices: [{ t: 'Begin the new term' }] }); }
    return endGame('congress', `The Party Congress replaced you with a rival faction leader (support index ${support.toFixed(0)}).`);
  }
  if (sysInfo().parl) {
    // try to form a majority
    const need = chamberSize('house') / 2;
    S.parties.filter(p => !p.coal).sort((a, b) => b.rel - a.rel).forEach(p => { if (coalSeats('house') <= need && p.rel > 35) { p.coal = true; news(`${p.n} joins your coalition.`, 'gov'); } });
    if (coalSeats('house') > need || S.mode === 'sandbox') {
      S.termNo++; S.termStart = { y: S.date.y, m: S.date.m }; setElection();
      return showModal({ cer: 1, kick: 'General election won', title: `${sysInfo().title} ${S.name}`, sub: `You form the government for term ${S.termNo}.`, lines: [legis], choices: [{ t: 'Begin the new term' }] });
    }
    return endGame('election', `Your coalition lost its majority in the general election. ${legis}`);
  }
  // presidential
  S.midDone = 0;
  if (S.limit && S.termNo >= S.limit && S.mode !== 'sandbox') return succession(legis);
  const chance = clamp(.5 + (effA() - S.opp.pop) / 40, .03, .97);
  if (Math.random() < chance || S.mode === 'sandbox') {
    S.termNo++; S.termStart = { y: S.date.y, m: S.date.m + 1 }; S.honey = 8; setElection(); S.flags.reelect = 1; if (S.campDone && S.campDone.mate) S.vp = S.campDone.mate.n; tl(`Re-elected for term ${S.termNo}`, 'elec');
    const vs = clamp(50 + (S.approval - S.opp.pop) * .35 + rnd(-3, 3), 50.5, 80); S.opp = null; migrate(); return showModal({ cer: 1, kick: 'Inauguration', title: `${sysInfo().title} ${S.name}`, sub: `Re-elected with ${vs.toFixed(1)}% of the vote for term ${S.termNo}.`, lines: [legis, `New opposition leader: ${S.opp.n}`], choices: [{ t: 'Take the oath again' }] });
  }
  endGame('election', `You lost the presidential election. ${legis}`);
}
function succession(legis) {
  setSpeed(0);
  if (S.campDone && S.campDone.succ) return resolveSucc(S.campDone.succ);
  const cands = succCands();
  showModal({ title: 'Your term is ending', text: `The constitution bars you from running again. Your party's candidate will face opposition leader ${S.opp.n} (popularity ${S.opp.pop.toFixed(0)}). Choose your successor. Their chances depend on your approval (${S.approval.toFixed(0)}%) and their own popularity. ${legis}`,
    choices: cands.map(c => ({ t: `${c.n} (${party(c.p).n})`, h: `Popularity ${c.pop}, competence ${c.comp}`, f: () => {
      resolveSucc(c);
    } }))
  });
}
function succCands() { return [0, 1, 2].map(i => ({ n: personName(), pop: ri(25, 70), comp: ri(3, 9), p: i === 2 ? (S.parties.find(p => p.coal && p.id !== 'you')?.id || 'you') : 'you' })); }
function resolveSucc(c) {
  const ch = clamp(.45 + (effA() - 45) / 60 + (c.pop - S.opp.pop) / 80, .05, .95);
  const win = Math.random() < ch;
  tl(win ? `Your successor ${c.n} won the election` : `Your successor ${c.n} lost the election`, 'elec');
  S.over = { kind: 'term', win, succ: c.n, text: win ? `${c.n} won the election and will continue your programs.` : `${c.n} lost the election to opposition leader ${S.opp.n}.` };
  showEnding();
}
function checkScenario() {
  SCENARIOS.forEach(sc => { if (!S.seen['goal_' + sc.id] && (!sc.need || sc.need(C())) && sc.test(S)) { S.seen['goal_' + sc.id] = S.date.y; news(`Goal reached: ${sc.n}!`, 'good'); toast(`Goal reached: ${sc.n}`); } });
  if (S.mode === 'scenario') {
    const sc = SCENARIOS.find(x => x.id === S.scen);
    if (S.seen['goal_' + sc.id]) { S.over = { kind: 'scenwin', text: `You completed the scenario “${sc.n}” in ${S.date.y}.` }; setSpeed(0); showEnding(); }
    else if (S.date.y * 12 + S.date.m >= scenDeadline()) { S.over = { kind: 'scenlose', text: `Time ran out before you reached “${sc.n}”.` }; setSpeed(0); showEnding(); }
  }
}
function scenDeadline() { const c = C(); return (S.start.y + c.term - (c.elecMonth < c.start[1] ? 0 : 1)) * 12 + c.elecMonth - 1; }
function legacy() {
  const c = C();
  const gpc = (S.gdp / S.pop) / (S.start.gdp / S.start.pop);
  let sc = 500 + (gpc - 1) * 2000 + (S.start.pov - natPov(S)) * 25 + (S.approval - 50) * 8 + (c.idx.corr - S.idx.corr) * 6 + (60 - debtPct()) * 3 + S.laws.length * 10
    + Object.keys(S.seen).filter(k => k.startsWith('goal_')).length * 120;
  return Math.max(0, Math.round(sc));
}

// ---------- save ----------
const SKEY = 'pinoyPresidentSaves.v1';
function readSaves() { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } }
function writeSave(slot) {
  try {
    const all = readSaves();
    all[slot] = { at: new Date().toLocaleString(), label: `${C().n} · ${dstr(S.date)} · ${S.name}`, s: JSON.stringify(S) };
    localStorage.setItem(SKEY, JSON.stringify(all)); return true;
  } catch (e) { return false; }
}
function autosave() { if (!S.over) writeSave('auto'); }
function loadSave(slot) {
  const all = readSaves(); if (!all[slot]) return false;
  S = JSON.parse(all[slot].s); S.speed = 0; computeMods(); migrate(); return true;
}
