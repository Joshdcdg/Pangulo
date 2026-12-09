// Cabinet personalities, promises, the vice president, chamber leaders, crisis starts,
// dynasty mode, history charts and the phone layout. Loaded after features.js.

const mi = () => S.date.y * 12 + S.date.m - 1;
const tkey = () => `${S.gen || 0}.${S.termNo}.${S.termStart.y}.${S.termStart.m}`;
const hasVP = () => !sysInfo().parl && !sysInfo().one;
const oppParty = () => (S.parties.filter(p => !p.coal && p.id !== 'you').sort((a, b) => (b.seats.house || 0) - (a.seats.house || 0))[0] || S.parties[1]).id;
const wPick = (arr, w) => { let x = Math.random() * sum(arr.map(w)); for (const a of arr) { x -= w(a); if (x <= 0) return a; } return arr[0]; };
const genElecWithin = mo => { const e = S.elec; return e && e.type !== 'mid' && (e.y * 12 + e.m - 1) - mi() <= mo; };

// ---------- 2. cabinet personalities ----------
const TRAITS = {
  loyal: ['Loyalist', 'Sticks with you when times are hard.'],
  ambit: ['Ambitious', 'Wants your job. May quit to run against you.'],
  reform: ['Reformer', 'Pushes down corruption. Hates it when graft rises.'],
  oper: ['Fixer', 'Brings in political capital, but cuts corners.'],
  show: ['Showboat', 'Popular on TV. Sulks when ignored.'],
  tech: ['Technocrat', 'Competent and steady, no political base.']
};
function giveTrait(m, tech) {
  if (!m.tr) m.tr = tech || !m.p ? 'tech' : wPick(['loyal', 'ambit', 'reform', 'oper', 'show'], k => ({ loyal: .22, ambit: .18, reform: .18, oper: .2, show: .22 })[k]);
  if (m.mood == null) m.mood = clamp(58 + (m.loy - 5) * 4, 20, 90);
  return m;
}
const _minister = minister;
minister = function (partyId, tech) { return giveTrait(_minister(partyId, tech), tech); };
function cabinetMonthly() {
  POSTS.forEach(P => {
    const m = S.cabinet[P.id]; if (!m) return; giveTrait(m);
    let t = 50 + (S.approval - 50) * .5 + (m.loy - 5) * 4 + (P.d ? clamp((fund(P.d) - 1) * 60, -20, 20) : 0);
    if (m.tr === 'loyal') t = 70 + (t - 50) * .4;
    if (m.tr === 'ambit') t -= 8 + Math.max(0, 50 - S.approval) * .5;
    if (m.tr === 'show') t += cd('cab' + P.id) ? 10 : -8;
    if (m.tr === 'reform') t -= Math.max(0, S.idx.corr - 45) * .4;
    if (m.tr === 'tech') t += 5;
    if (m.p && m.p !== 'you') { const pp = party(m.p); t += !pp || !pp.coal ? -25 : (pp.rel - 50) * .15; }
    m.mood = clamp(m.mood + (t - m.mood) * .12, 0, 100);
    if (m.tr === 'oper') { S.pc += .8; S.corrBase += .03; }
    if (m.tr === 'reform') S.corrBase -= .04;
    if (m.tr === 'show') S.tmp.appr += .15;
  });
  if (S.over || pendingEvent) return;
  // an ambitious secretary quits to run against you
  const amb = POSTS.find(P => { const m = S.cabinet[P.id]; return m.tr === 'ambit' && m.mood < 35; });
  if (amb && genElecWithin(18) && !(S.limit && S.termNo >= S.limit) && S.flags.ambRun !== tkey() && Math.random() < .2) {
    const m = S.cabinet[amb.id]; S.flags.ambRun = tkey();
    S.cabinet[amb.id] = minister(null, true);
    S.opp = { n: m.n, p: oppParty(), pop: clamp(Math.max(S.opp ? S.opp.pop : 40, 40) + 5, 10, 85) };
    news(`${amb.n} Secretary ${m.n} resigns to run against you as the opposition's candidate.`, 'bad'); tl(`${m.n} quit the cabinet to run against you`, 'gov');
    return showModal({ ev: 1, title: `${m.n} quits to run against you`, text: `Your ${amb.n} Secretary resigned this morning and announced a run for the top job, backed by ${party(S.opp.p)?.n || 'the opposition'}. They know your government from the inside. A career official is acting secretary for now.`,
      choices: [{ t: 'Wish them luck', h: 'Look above it all' }, { t: 'Attack their record in office', h: '−5 PC, their popularity ↓', f: () => { if (needPC(5)) { S.opp.pop -= 4; S.scandal += 2; } } }, { t: 'Name a strong replacement now', h: 'Opens the appointment screen', f: () => setTimeout(() => ACT.appoint(amb.id), 50) }] });
  }
  const sad = POSTS.filter(P => S.cabinet[P.id].mood < 22).sort((a, b) => S.cabinet[a.id].mood - S.cabinet[b.id].mood)[0];
  if (sad && Math.random() < .3) {
    const m = S.cabinet[sad.id];
    const quit = () => {
      S.cabinet[sad.id] = minister(null, true); S.cabinet[sad.id].comp = Math.max(3, S.cabinet[sad.id].comp - 1);
      news(`${sad.n} Secretary ${m.n} resigned.`, 'gov');
      if (m.mood < 12 || m.tr === 'show') { S.scandal += 8; addAppr(-2); news(`${m.n} gives a tell-all interview about your government.`, 'bad'); }
      if (m.tr === 'ambit' && S.opp) S.opp.pop += 2;
    };
    showModal({ ev: 1, title: `${sad.n} Secretary threatens to resign`, text: `${m.n} (${TRAITS[m.tr][0].toLowerCase()}) says they are being ignored and their department starved. Morale in the department is collapsing.`,
      choices: [
        { t: 'Persuade them to stay', h: '−5 PC, mood ↑', f: () => { if (needPC(5)) m.mood += 30; else quit(); } },
        { t: 'Accept the resignation', h: m.mood < 12 ? 'They may go to the press' : 'A career official takes over', f: () => quit() }
      ] });
  }
}
ACT.cabtalk = id => { if (!needPC(2)) return; const m = S.cabinet[id]; m.mood = clamp(m.mood + 15, 0, 100); S.cds['cab' + id] = S.day + 60; toast(`Good talk with ${m.n}.`); };
ACT.appoint = post => {
  const P = POSTS.find(p => p.id === post);
  const coal = S.parties.filter(p => p.coal && p.id !== 'you');
  const cands = [minister('you'), minister('you'), minister(coal.length ? pick(coal).id : 'you'), minister(null, true)];
  const cur = S.cabinet[post];
  showModal({ title: `Appoint: ${P.n}`, text: `Current: ${cur.n} (${TRAITS[giveTrait(cur).tr][0]}, mood ${cur.mood.toFixed(0)}). Choose a replacement. ${legisName()} must confirm them; coalition partners like getting posts. Fired ministers who are unhappy or ambitious may talk to the press. Costs 5 PC.`,
    choices: [...cands.map(m => ({ t: `${m.n} · ${party(m.p)?.n || 'Technocrat'} · ${TRAITS[m.tr][0]}`, h: `Competence ${m.comp} · Loyalty ${m.loy} · Integrity ${m.integ} · ${TRAITS[m.tr][1]}`, f: () => {
      if (!needPC(5)) return;
      const ok = Math.random() < .55 + coalSeats(S.chambers[0].id) / chamberSize(S.chambers[0].id) * .5 - (m.integ < 4 ? .15 : 0) + (S.lead && S.lead[S.chambers[0].id] && leadAlly(S.chambers[0].id) ? .08 : 0);
      if (!ok) { news(`${legisName()} rejected the appointment of ${m.n} as ${P.n} Secretary.`, 'bad'); toast('Appointment rejected.'); return; }
      const old = S.cabinet[post]; if (old.p && old.p !== 'you' && party(old.p)) party(old.p).rel -= 6;
      S.cabinet[post] = m; m.mood = 62; if (m.p && m.p !== 'you') party(m.p).rel += 10;
      POSTS.forEach(q => { const o = S.cabinet[q.id]; if (o !== m && o.p && o.p === old.p) o.mood -= 5; });
      news(`${m.n} confirmed as ${P.n} Secretary.`, 'gov');
      if ((old.tr === 'ambit' || old.mood < 30) && Math.random() < .5) { S.scandal += 5; addAppr(-1); news(`Fired secretary ${old.n} gives a tell-all interview.`, 'bad'); }
      if (old.tr === 'show') addAppr(-1);
    } })), { t: 'Keep the current secretary' }] });
};
function cabinetHTML() {
  return `<h3>Cabinet <small>competence · loyalty · integrity · mood</small></h3>
  ${POSTS.map(p => { const m = giveTrait(S.cabinet[p.id]); return `<div class="row cab"><div class="l"><b>${p.n}</b><small>${esc(m.n)} · ${esc(party(m.p)?.n || 'Technocrat')}${p.fx ? ' · ' + p.fx : ''}</small>
    <span class="pill tr-${m.tr}" title="${TRAITS[m.tr][1]}">${TRAITS[m.tr][0]}</span> <span class="pips" title="Competence ${m.comp}">${pips(m.comp)}</span> <span class="pips" title="Loyalty ${m.loy}">${pips(m.loy)}</span> <span class="pips ${m.integ <= 4 ? 'bad' : ''}" title="Integrity ${m.integ}">${pips(m.integ)}</span>
    <div class="bar2 mood"><span>Mood</span>${meter(m.mood, m.mood < 30 ? 'r' : m.mood > 65 ? 'g' : '')}<span>${m.mood.toFixed(0)}</span></div></div>
    <div class="btns" style="flex-direction:column"><button class="btn" data-a="cabtalk" data-x="${p.id}" ${cd('cab' + p.id) || S.pc < 2 ? 'disabled' : ''}>Talk · 2 PC</button><button class="btn" data-a="appoint" data-x="${p.id}">Replace</button></div></div>`; }).join('')}`;
}

// ---------- 3. promises ----------
const peaceN = s => Object.keys(s.seen).filter(k => k.startsWith('peace_')).length;
const gpcNow = s => s.gdp / s.pop;
const PROMS = [
  { id: 'pov', n: b => 'Cut poverty by 4 points', ok: b => b.pov > 7, t: (s, b) => natPov(s) <= b.pov - 4, pr: (s, b) => `Poverty ${pct(natPov(s))}, target ${pct(b.pov - 4)}` },
  { id: 'income', n: b => 'Raise income per person by 15%', t: (s, b) => gpcNow(s) >= b.gpc * 1.15, pr: (s, b) => `Up ${pct((gpcNow(s) / b.gpc - 1) * 100)} so far` },
  { id: 'corr', n: b => 'Cut corruption by 10 points', ok: b => b.corr > 25, t: (s, b) => s.idx.corr <= b.corr - 10, pr: (s, b) => `Corruption ${s.idx.corr.toFixed(0)}, target ${(b.corr - 10).toFixed(0)}` },
  { id: 'build', n: b => 'Complete 8 projects', t: (s, b) => s.stats.proj - b.proj >= 8, pr: (s, b) => `${s.stats.proj - b.proj} of 8 done` },
  { id: 'laws', n: b => 'Sign 5 new laws', t: (s, b) => s.laws.length - b.laws >= 5, pr: (s, b) => `${s.laws.length - b.laws} of 5 signed` },
  { id: 'peace', n: b => 'Sign a peace agreement', ok: b => S.regions.some(r => insSum(r) > 8), t: (s, b) => peaceN(s) > b.peace, pr: () => Object.keys(S.talks).length ? 'Talks under way' : 'No talks yet' },
  { id: 'jobs', n: b => `Bring unemployment below ${Math.min(4.5, b.unemp - 1).toFixed(1)}%`, t: (s, b) => s.unemp < Math.min(4.5, b.unemp - 1), pr: s => `Unemployment ${pct(s.unemp)}` },
  { id: 'drr', n: b => 'Make the country disaster-ready (prep 60)', ok: b => b.drr < 55, t: s => s.idx.drr >= 60, pr: s => `Disaster prep ${s.idx.drr.toFixed(0)}` },
  { id: 'sea', n: b => 'Defend our seas (presence 70)', ok: b => S.sea && b.sea < 65, t: s => s.sea && s.sea.p >= 70, pr: s => `Presence ${s.sea ? s.sea.p.toFixed(0) : 0}` },
  { id: 'notax', hold: 1, n: b => 'No new taxes', bad: (s, b) => ['inc', 'corp', 'vat', 'tar'].some(k => s.tax[k] > b.tax[k] + .01), pr: () => 'Holding' },
  { id: 'infl', hold: 1, n: b => 'Keep inflation under 5%', bad: s => s.infl > 5, pr: s => `Inflation ${pct(s.infl)}` },
  { id: 'debt', hold: 1, n: b => `Keep debt under ${Math.round(b.debt + 6)}% of GDP`, bad: (s, b) => debtPct() > b.debt + 6, pr: () => `Debt ${pct(debtPct(), 0)} of GDP` }
];
const promDef = id => PROMS.find(p => p.id === id);
function promBase() { return { pov: natPov(S), gpc: gpcNow(S), corr: S.idx.corr, proj: S.stats.proj, laws: S.laws.length, peace: peaceN(S), unemp: S.unemp, tax: { ...S.tax }, debt: debtPct(), sea: S.sea ? S.sea.p : 0, drr: S.idx.drr }; }
function promDeadline() { return (S.termStart.y + C().term) * 12 + S.termStart.m - 1 - 4; }
function promisePicker() {
  if (!S || S.over) return;
  const key = tkey(); if (S.prom && S.prom.key === key) return;
  const b = promBase();
  S.prom = { key, b, dl: promDeadline(), list: [] };
  const offer = PROMS.filter(p => !p.ok || p.ok(b)).sort(() => Math.random() - .5).slice(0, 6);
  showModal({ title: 'Your inaugural address', html: `<p>The nation is listening. Pick up to <b>three promises</b>. Each kept promise builds public trust and your legacy; each broken one costs you. They are judged ${MON[S.prom.dl % 12]} ${Math.floor(S.prom.dl / 12)}, before the next election.</p>
    ${offer.map(p => `<label class="row prom-o"><span class="l"><b>${esc(p.n(b))}</b><small>${p.hold ? 'Keep this true all term. One slip breaks it.' : 'Reach this before the deadline.'} Now: ${esc(p.pr(S, b))}</small></span><input type="checkbox" data-prom="${p.id}"></label>`).join('')}`,
    choices: [{ t: 'Deliver the speech', f: () => {
      const ids = [...document.querySelectorAll('[data-prom]:checked')].map(x => x.dataset.prom).slice(0, 3);
      S.prom.list = ids.map(id => ({ id, n: promDef(id).n(b), st: 'open' }));
      if (ids.length) { news(`Inaugural address: ${S.prom.list.map(p => p.n.toLowerCase()).join('; ')}.`, 'gov'); tl(`Promised: ${S.prom.list.map(p => p.n).join(' · ')}`, 'prom'); }
      else { S.trust -= 5; news('Your inaugural address made no concrete promises. Pundits call it empty.', 'bad'); }
    } }] });
}
document.addEventListener('change', e => {
  if (!e.target.dataset.prom) return;
  const on = document.querySelectorAll('[data-prom]:checked').length;
  document.querySelectorAll('[data-prom]').forEach(x => { if (!x.checked) x.disabled = on >= 3; });
});
function settle(p, kept) {
  p.st = kept ? 'kept' : 'broken'; p.d = dstr(S.date);
  S.stats.kept = (S.stats.kept || 0) + (kept ? 1 : 0); S.stats.broken = (S.stats.broken || 0) + (kept ? 0 : 1);
  if (kept) { S.trust = clamp(S.trust + 12, 0, 100); addAppr(2); news(`Promise kept: ${p.n}.`, 'good'); toast(`✔ Promise kept: ${p.n}`); }
  else { S.trust = clamp(S.trust - 14, 0, 100); addAppr(-3); if (S.opp) S.opp.pop += 2; news(`Promise broken: ${p.n}. Critics pounce.`, 'bad'); toast(`✘ Promise broken: ${p.n}`); }
  tl(`Promise ${kept ? 'kept' : 'broken'}: ${p.n}`, 'prom');
}
function promMonthly() {
  S.tmp.appr += (S.trust - 50) * .012;
  const P = S.prom;
  if (P && P.key !== tkey()) { P.list.filter(p => p.st === 'open').forEach(p => { const d = promDef(p.id); settle(p, d.hold ? true : d.t(S, P.b)); }); }
  if (!S.prom || S.prom.key !== tkey()) { if (!S.over) promisePicker(); return; }
  P.list.filter(p => p.st === 'open').forEach(p => {
    const d = promDef(p.id);
    if (d.hold) { if (d.bad(S, P.b)) settle(p, false); else if (mi() >= P.dl) settle(p, true); }
    else if (d.t(S, P.b)) settle(p, true);
    else if (mi() >= P.dl) settle(p, false);
  });
}
function promHTML() {
  const P = S.prom; if (!P || !P.list.length) return '';
  return `<div class="box prom"><b>Your promises</b> <small class="mut">judged ${MON[P.dl % 12]} ${Math.floor(P.dl / 12)}</small>
    <div class="bar2"><span>Public trust</span>${meter(S.trust, S.trust < 35 ? 'r' : S.trust > 65 ? 'g' : '')}<span>${S.trust.toFixed(0)}</span></div>
    ${P.list.map(p => `<div class="row"><div class="l"><b>${esc(p.n)}</b><small>${p.st === 'open' ? esc(promDef(p.id).pr(S, P.b)) : p.d}</small></div><span class="pill ${p.st === 'kept' ? 'ally' : p.st === 'broken' ? 'rival' : ''}">${p.st === 'open' ? 'In progress' : p.st === 'kept' ? '✔ Kept' : '✘ Broken'}</span></div>`).join('')}</div>`;
}

// ---------- 4. the vice president ----------
const VPOSTS = ['Housing czar', 'Anti-drug czar', 'Education Secretary', 'Disaster response czar'];
function newVP(ally, n, pop) {
  const p = ally ? (Math.random() < .7 ? 'you' : (S.parties.find(x => x.coal && x.id !== 'you') || S.parties[0]).id) : oppParty();
  return { n: n || personName(), p, ally: ally ? 1 : 0, rel: ally ? ri(35, 65) : ri(-40, -5), pop: pop || ri(35, 58), post: null, key: tkey() };
}
function vpMonthly() {
  if (!hasVP()) { S.vpx = null; return; }
  if (!S.vpx) S.vpx = newVP(isPH() ? Math.random() < .55 : 1, S.vp);
  const v = S.vpx;
  if (v.key !== tkey()) { // a new term: a new VP is elected alongside
    const mate = S.campDone && S.campDone.mate;
    if (mate) { const win = !isPH() || Math.random() < clamp(.45 + (mate.pop - 40) / 80 + (S.approval - 50) / 100, .2, .9); S.vpx = win ? { ...newVP(1, mate.n, mate.pop), p: 'you' } : newVP(0); S.campDone.mate = null; news(win ? `Your running mate ${mate.n} wins the vice presidency.` : `Your running mate lost. ${S.vpx.n} of the opposition is the new Vice President.`, win ? 'good' : 'bad'); }
    S.vpx.key = tkey();
  }
  const V = S.vpx;
  S.vp = V.n;
  const t = V.ally ? 40 + (S.approval - 50) * .4 + (V.post ? 15 : 0) : -20 + (S.approval - 50) * .3 + (V.post ? 20 : 0);
  V.rel = clamp(V.rel + (t - V.rel) * .06, -100, 100);
  V.pop = clamp(V.pop + ((45 + (V.post ? 8 : 0) + (V.rel < 0 ? (50 - S.approval) * .4 : (S.approval - 50) * .3)) - V.pop) * .05 + rnd(-1, 1), 5, 90);
  if (V.rel > 40) S.tmp.appr += .1 * (V.rel - 40) / 20;
  if (V.rel < -20) S.tmp.appr -= .15;
  if (S.over || pendingEvent) return;
  if (V.rel < -25 && genElecWithin(24) && S.opp && V.pop > S.opp.pop - 3 && S.flags.vpRun !== tkey() && Math.random() < .25) {
    S.flags.vpRun = tkey(); if (V.p === 'you' || party(V.p)?.coal) V.p = oppParty(); V.ally = 0;
    S.opp = { n: V.n, p: V.p, pop: V.pop + 2 };
    news(`Vice President ${V.n} will lead the opposition in the coming election.`, 'bad'); tl(`Vice President ${V.n} became the opposition's leader`, 'gov');
    return showModal({ ev: 1, title: 'Your Vice President declares', text: `Vice President ${V.n} announced a run against your camp, with ${party(V.p)?.n || 'the opposition'} behind them. They keep the vice presidency, and its stage, until the election.`, choices: [{ t: 'Strip the VP of every post', h: 'Their popularity ↓, looks petty', f: () => { V.post = null; V.pop -= 3; S.opp.pop -= 3; addAppr(-1); } }, { t: 'Rise above it', h: '' }] });
  }
  if (V.rel < -15 && Math.random() < .07) {
    showModal({ ev: 1, title: `Vice President ${V.n} breaks ranks`, text: `${V.ally ? 'Once your ally, the' : 'Elected from a rival camp, the'} Vice President criticized your government in a fiery speech that dominated the news.`, choices: [
      { t: 'Ignore it', h: 'Approval ↓ slightly', f: () => addAppr(-1) },
      { t: 'Reach out privately', h: '−3 PC, relations ↑', f: () => { if (needPC(3)) V.rel += 18; } },
      ...(V.post ? [{ t: `Remove them as ${V.post}`, h: 'Relations ↓↓, their platform shrinks', f: () => { V.post = null; V.rel -= 20; V.pop -= 3; } }] : [])] });
  }
}
ACT.vpmeet = () => { if (!needPC(3)) return; S.vpx.rel += 12; S.cds.vpm = S.day + 45; toast('A long lunch with the Vice President.'); };
ACT.vppost = () => { if (!needPC(8)) return; const V = S.vpx; V.post = pick(VPOSTS); V.rel += 20; V.pop += 4; news(`Vice President ${V.n} joins the cabinet as ${V.post}.`, 'gov'); };
ACT.vpstrip = () => { const V = S.vpx; news(`Vice President ${V.n} was removed as ${V.post}.`, 'gov'); V.post = null; V.rel -= 25; V.pop -= 3; };
function vpHTML() {
  const V = S.vpx; if (!V || !hasVP()) return '';
  const vp = party(V.p);
  return `<h3>Vice President <small>${isPH() ? 'elected separately' : 'your running mate'}</small></h3>
  <div class="box"><b>${esc(V.n)}</b> <span class="pill" style="border-color:${vp?.c}">${esc(vp?.n || 'Independent')}</span> <span class="pill ${relCls(V.rel)}">${V.rel > 25 ? 'Ally' : V.rel < -10 ? 'Rival' : 'Neutral'}</span>${V.post ? ` <span class="pill">${esc(V.post)}</span>` : ''}
   <div class="bar2"><span>Relationship</span>${meter((V.rel + 100) / 2, V.rel < -10 ? 'r' : '')}<span>${V.rel.toFixed(0)}</span></div>
   <div class="bar2"><span>Popularity</span>${meter(V.pop)}<span>${V.pop.toFixed(0)}</span></div>
   <small class="mut">${V.rel < -10 ? 'A rival VP can run against you and lobbies for conviction in an impeachment.' : 'A loyal VP boosts your approval and can be your successor.'}</small>
   <div class="btns"><button class="btn" data-a="vpmeet" ${cd('vpm') || S.pc < 3 ? 'disabled' : ''}>Meet · 3 PC</button>${V.post ? `<button class="btn" data-a="vpstrip">Remove as ${esc(V.post)}</button>` : `<button class="btn" data-a="vppost" ${S.pc < 8 ? 'disabled' : ''}>Give a cabinet post · 8 PC</button>`}</div></div>`;
}
const _succCands = succCands;
succCands = function () {
  const c = _succCands(); const V = S.vpx;
  if (V && hasVP() && V.rel > 15 && (V.p === 'you' || party(V.p)?.coal)) c[0] = { n: V.n, pop: Math.round(V.pop), comp: ri(4, 8), p: V.p, vp: 1 };
  return c;
};
const vfe = EVENTS.find(e => e.id === 'vpfeud'); if (vfe) vfe.w = () => 0;

// ---------- 6. chamber leaders, blocs and leadership coups ----------
const ltitle = ch => ch === 'senate' ? 'Senate President' : sysInfo().parl ? 'Speaker of Parliament' : S.chambers.length > 1 ? 'Speaker of the House' : 'Speaker';
const leadAlly = ch => { const L = S.lead && S.lead[ch]; return L && L.rel > 20 && (L.p === 'you' || party(L.p)?.coal); };
const leadHostile = ch => { const L = S.lead && S.lead[ch]; return L && (L.rel < -10 || !(L.p === 'you' || party(L.p)?.coal)); };
const coalMaj = ch => coalSeats(ch) > chamberSize(ch) / 2;
function electLead(ch, quiet, side) {
  const coal = side != null ? side : coalMaj(ch);
  const ps = S.parties.filter(p => (p.coal ? 1 : 0) === (coal ? 1 : 0) && (p.seats[ch] || 0) > 0);
  const p = ps.length ? wPick(ps, x => x.seats[ch] * (x.id === 'you' ? 1.5 : 1)) : S.parties[0];
  S.lead[ch] = { n: personName(), p: p.id, rel: p.id === 'you' ? ri(50, 75) : coal ? ri(25, 55) : ri(-45, -5) };
  if (!quiet) news(`${S.lead[ch].n} (${p.n}) is elected ${ltitle(ch)}.`, coal ? 'gov' : 'bad');
}
function leadSync(quiet) {
  if (sysInfo().one) { S.lead = {}; return; }
  S.lead = S.lead || {};
  Object.keys(S.lead).forEach(k => { if (!S.chambers.find(c => c.id === k)) delete S.lead[k]; });
  S.chambers.forEach(c => { if (!S.lead[c.id]) electLead(c.id, quiet); });
}
function leadMonthly() {
  leadSync();
  Object.entries(S.lead).forEach(([ch, L]) => {
    const p = party(L.p); const side = L.p === 'you' || p?.coal;
    const t = (L.p === 'you' ? 55 : side ? 35 : -25) + (S.approval - 50) * .3;
    L.rel = clamp(L.rel + (t - L.rel) * .05, -100, 100);
  });
  if (S.over || pendingEvent) return;
  const shaky = S.chambers.map(c => c.id).filter(ch => { const L = S.lead[ch]; if (!L) return false; const side = L.p === 'you' || party(L.p)?.coal; return !!side !== coalMaj(ch); });
  const ch = shaky.find(() => Math.random() < .12); if (!ch) return;
  const L = S.lead[ch], incAlly = L.p === 'you' || party(L.p)?.coal, n = chamberSize(ch);
  const majSeats = coalMaj(ch) ? coalSeats(ch) : n - coalSeats(ch);
  const title = ltitle(ch), cname = S.chambers.find(c => c.id === ch).n;
  const resolve = ousted => { if (ousted) { tl(`${title} ${L.n} ousted`, 'gov'); electLead(ch, false, !incAlly); } else news(`${title} ${L.n} survives the leadership challenge.`, incAlly ? 'gov' : 'bad'); };
  showModal({ ev: 1, title: `Leadership coup in the ${cname}`, text: `A bloc of ${majSeats} members of the ${cname} is moving to oust ${title} ${L.n} (${party(L.p)?.n}), who no longer leads a majority. ${incAlly ? 'The challengers come from the opposition. Losing the chair means your bills can be stalled.' : 'The challengers are from your coalition. A friendly chair moves your bills faster.'}`,
    choices: incAlly ? [
      { t: `Defend ${L.n}`, h: '−12 PC, decent odds', f: () => resolve(!(needPC(12) && Math.random() < .65)) },
      { t: 'Stay out of it', h: 'They will probably fall', f: () => resolve(Math.random() < .7) },
      { t: 'Cut a deal with the challenger', h: `−${fm(.05)}, the new chair is less hostile`, f: () => { spend(.05); resolve(true); S.lead[ch].rel += 30; S.corrBase += .3; } }
    ] : [
      { t: 'Back the challenger', h: '−5 PC, likely success', f: () => resolve(needPC(5) ? Math.random() < .8 : Math.random() < .5) },
      { t: 'Stay out of it', h: 'A coin toss', f: () => resolve(Math.random() < .5) }
    ] });
}
ACT.lmeet = ch => { if (!needPC(4)) return; S.lead[ch].rel += 12; S.cds['lm' + ch] = S.day + 45; toast(`Met ${ltitle(ch)} ${S.lead[ch].n}.`); };
ACT.lcoup = ch => {
  if (!needPC(25)) return; const L = S.lead[ch];
  if (Math.random() < .45 + (coalSeats(ch) / chamberSize(ch) - .5) * 2) { news(`Your allies oust ${ltitle(ch)} ${L.n}.`, 'gov'); tl(`Engineered the ouster of ${ltitle(ch)} ${L.n}`, 'gov'); electLead(ch, false, true); toast('The coup succeeded.'); }
  else { L.rel -= 20; S.scandal += 3; news(`A move to oust ${ltitle(ch)} ${L.n} failed. They are furious.`, 'bad'); toast('The coup failed.'); }
};
function leadHTML() {
  if (!S.lead || !Object.keys(S.lead).length) return '';
  return `<h3>Leadership & blocs</h3>${S.chambers.map(c => {
    const L = S.lead[c.id]; if (!L) return '';
    const p = party(L.p), n = c.seats, side = L.p === 'you' || p?.coal, cs = coalSeats(c.id);
    const maj = side ? cs : n - cs, stable = !!side === coalMaj(c.id);
    return `<div class="row"><div class="l"><b>${ltitle(c.id)}: ${esc(L.n)}</b><small><span style="color:${p?.c}">■</span> ${esc(p?.n || '')} · majority bloc ${maj} of ${n} · minority ${n - maj}${stable ? '' : ' · <b class="bad">chair lacks a majority, coup likely</b>'}</small>
      <span class="pill ${leadAlly(c.id) ? 'ally' : leadHostile(c.id) ? 'rival' : ''}">${leadAlly(c.id) ? 'Ally: bills move faster' : leadHostile(c.id) ? 'Hostile: can stall your bills' : 'Neutral'}</span></div>
      <div class="btns" style="flex-direction:column"><button class="btn" data-a="lmeet" data-x="${c.id}" ${cd('lm' + c.id) || S.pc < 4 ? 'disabled' : ''}>Meet · 4 PC</button>${!side && coalMaj(c.id) ? `<button class="btn p" data-a="lcoup" data-x="${c.id}" ${S.pc < 25 ? 'disabled' : ''}>Oust · 25 PC</button>` : ''}</div></div>`;
  }).join('')}`;
}
const _forecast = forecast;
forecast = function (ch, ...a) { const v = _forecast(ch, ...a); return S && S.lead && S.lead[ch] ? clamp(v + (leadAlly(ch) ? .03 : leadHostile(ch) ? -.04 : 0), 0, 1) : v; };
const _chamberVote = chamberVote;
chamberVote = function (id) {
  const b = id === 'tax' ? S.taxBill : S.bills[id]; const before = b && b.st;
  _chamberVote(id);
  const b2 = id === 'tax' ? S.taxBill : S.bills[id];
  if (b2 && b2.st !== before && S.chambers.find(c => c.id === b2.st) && leadHostile(b2.st) && Math.random() < .6) {
    b2.days += 15; news(`${ltitle(b2.st)} ${S.lead[b2.st].n} is sitting on the bill. The vote is delayed.`, 'bad');
  }
};
const _impeachVotes = impeachVotes;
impeachVotes = function (ch) {
  const n = chamberSize(ch); let v = _impeachVotes(ch);
  if (S.lead && S.lead[ch]) v += leadHostile(ch) ? n * .05 : leadAlly(ch) ? -n * .04 : 0;
  if (S.vpx && hasVP()) v += S.vpx.rel < -20 ? n * .03 : S.vpx.rel > 40 ? -n * .02 : 0;
  return clamp(v, 0, n);
};

// ---------- 7. crisis starts ----------
const CRISES = [
  { id: 'x_rev', n: 'After the revolution', d: 'A people power uprising toppled the old regime. You inherit a restless army and a looted state. Win back the military (loyalty 60) and cut corruption 12 points.', yrs: 3,
    setup: () => { S.honey = 30; S.mil.loyalty = 30; S.regions[0].unrest += 20; S.idx.corr += 8; S.corrBase += 8; S.pc = 75; S.regions.forEach(r => Object.keys(r.ins).forEach(k => r.ins[k] *= 1.3)); },
    test: s => s.mil.loyalty >= 60 && s.idx.corr <= s.x0.corr - 12, pr: s => `Military loyalty ${s.mil.loyalty.toFixed(0)} of 60 · corruption ${s.idx.corr.toFixed(0)}, target ${(s.x0.corr - 12).toFixed(0)}`,
    lines: ['Military loyalty is only 30: coup plotters are watching.', 'Your honeymoon is huge. Spend it fast.', 'Cronies of the old regime still hold key posts.'] },
  { id: 'x_fin', n: 'Currency crisis', d: 'Capital has fled and the currency has crashed. Restore growth of 5% with inflation below 4%.', yrs: 3,
    setup: () => { S.growth = -3; S.infl = 10; S.debt += S.gdp * .2; S.cash = 0; S.groups.business = 30; S.unemp += 3; S.xs = { g: -4, i: 5, u: 0 }; },
    test: s => s.growth >= 5 && s.infl < 4, pr: s => `Growth ${pct(s.growth)} of 5% · inflation ${pct(s.infl)}, under 4% needed`,
    lines: ['The economy is shrinking 3% a year and prices are up 10%.', 'The treasury is empty and debt jumped 20 points of GDP.', 'Investors want discipline. Voters want relief.'] },
  { id: 'x_pan', n: 'Pandemic recovery', d: 'A pandemic has just ended, leaving millions jobless and poorer. Bring unemployment below 6% and poverty back to its pre-pandemic level.', yrs: 4,
    setup: () => { S.x0pre = natPov(S); S.unemp = 11; S.growth = -1; S.regions.forEach(r => r.pov *= 1.35); S.idx.health -= 8; S.debt += S.gdp * .15; S.xs = { g: -2.5, i: 0, u: 4 }; },
    test: s => s.unemp < 6 && natPov(s) <= s.x0pre, pr: s => `Unemployment ${pct(s.unemp)} · poverty ${pct(natPov(s))}, target ${pct(s.x0pre)}`,
    lines: ['Unemployment is 11%. Poverty is up by a third.', 'Hospitals are exhausted and debt is high.', 'Schools and shops are only now reopening.'] },
  { id: 'x_storm', n: 'Super-typhoon season', need: c => c.regions.some(r => r.risk.t), d: 'Forecasters warn of the worst storm season in decades. Get disaster prep to 60 and keep approval at 55%.', yrs: 3,
    setup: () => { S.idx.drr -= 15; [40, 110, 170, 260, 420, 560].forEach(d => follow('typhoon', d + ri(0, 20))); },
    test: s => s.idx.drr >= 60 && s.approval >= 55, pr: s => `Disaster prep ${s.idx.drr.toFixed(0)} of 60 · approval ${pct(s.approval, 0)} of 55%`,
    lines: ['Several major storms are expected in your first two years.', 'Disaster preparedness is badly underfunded.', 'Every response will be judged on live TV.'] },
  { id: 'x_div', n: 'Divided government', d: 'You won the top job but the opposition controls the legislature. Get 6 laws passed anyway.', yrs: 3,
    setup: () => { S.chambers.forEach(c => { const n = c.seats; S.parties.forEach(p => { if (p.coal) p.seats[c.id] = Math.round(p.seats[c.id] * .55); }); const opp = S.parties.filter(p => !p.coal); const left = n - sum(S.parties.map(p => p.seats[c.id])); opp.forEach((p, i) => p.seats[c.id] += Math.round(left / opp.length) + (i === 0 ? left - Math.round(left / opp.length) * opp.length : 0)); }); S.lead = null; },
    test: s => s.laws.length - s.x0.laws >= 6, pr: s => `${s.laws.length - s.x0.laws} of 6 laws`,
    lines: ['The opposition holds a majority in every chamber.', 'Its leaders chair the legislature.', 'Win over parties one by one, or govern by executive order.'] },
  { id: 'x_reb', n: 'Rebellion', need: c => Object.keys(c.ins).length, d: 'An armed rebellion has flared. Sign a peace agreement and bring unrest below 40 in every region.', yrs: 4,
    setup: () => { S.regions.forEach(r => { if (insSum(r) > 0) { Object.keys(r.ins).forEach(k => r.ins[k] = r.ins[k] * 2 + 5); r.unrest += 15; } }); S.mil.loyalty -= 5; },
    test: s => peaceN(s) > 0 && s.regions.every(r => r.unrest < 40), pr: s => `${peaceN(s) ? 'Peace signed' : 'No peace deal yet'} · worst unrest ${Math.max(...s.regions.map(r => r.unrest)).toFixed(0)}`,
    lines: ['Rebel strength has doubled in conflict areas.', 'Unrest is high and the army is stretched.', 'Talks or force? Both have costs.'] }
];
const crisis = () => S && S.mode === 'scenario' && CRISES.find(x => x.id === S.scen);
const _startScreen = startScreen;
startScreen = function () {
  _startScreen();
  const sel = $('#f-scen'); const c = COUNTRIES[START.cid];
  sel.innerHTML = `<optgroup label="National goals">${sel.innerHTML}</optgroup><optgroup label="Crisis starts">${CRISES.filter(x => !x.need || x.need(c)).map(x => `<option value="${x.id}">${x.n}: ${x.d}</option>`).join('')}</optgroup>`;
};
const _newGame = newGame;
newGame = function (o) {
  _newGame(o);
  S.lstart = { y: S.date.y, m: S.date.m }; S.gen = 0; S.dyn = [];
  const X = crisis();
  if (X) { X.setup(); computeMods(); for (let i = 0; i < 3; i++) updateRegions(true); S.approval = natAppr(); S.x0 = { corr: S.idx.corr, laws: S.laws.length }; S.xdl = mi() + X.yrs * 12; leadSync(true); S.hist = []; pushHist(); news(`Crisis: ${X.n}.`, 'bad'); }
};
const _go = $('#go').onclick;
$('#go').onclick = () => {
  _go();
  const X = crisis();
  if (X) showModal({ cer: 1, kick: `Crisis start · ${X.yrs} years to turn it around`, title: X.n, sub: X.d, lines: X.lines, choices: [{ t: 'Get to work' }] });
  promisePicker();
};
checkScenario = function () {
  SCENARIOS.forEach(sc => { if (!S.seen['goal_' + sc.id] && (!sc.need || sc.need(C())) && sc.test(S)) { S.seen['goal_' + sc.id] = S.date.y; news(`Goal reached: ${sc.n}!`, 'good'); toast(`Goal reached: ${sc.n}`); } });
  if (S.mode !== 'scenario') return;
  const X = crisis();
  if (X) {
    if (X.test(S)) { S.flags.xwin = 1; checkAch(); S.over = { kind: 'scenwin', text: `You overcame “${X.n}” by ${MON[S.date.m - 1]} ${S.date.y}.` }; setSpeed(0); showEnding(); }
    else if (mi() >= S.xdl) { S.over = { kind: 'scenlose', text: `Time ran out. “${X.n}” was not resolved: ${X.pr(S)}.` }; setSpeed(0); showEnding(); }
    return;
  }
  const sc = SCENARIOS.find(x => x.id === S.scen); if (!sc) return;
  if (S.seen['goal_' + sc.id]) { S.over = { kind: 'scenwin', text: `You completed the scenario “${sc.n}” in ${S.date.y}.` }; setSpeed(0); showEnding(); }
  else if (mi() + 1 >= scenDeadline()) { S.over = { kind: 'scenlose', text: `Time ran out before you reached “${sc.n}”.` }; setSpeed(0); showEnding(); }
};
function crisisMonthly() {
  if (!S.xs) return;
  S.tmp.growth += S.xs.g * .2; S.tmp.infl += S.xs.i * .2; S.unemp += S.xs.u * .2;
  ['g', 'i', 'u'].forEach(k => S.xs[k] *= .96);
  if (Math.abs(S.xs.g) + Math.abs(S.xs.i) + Math.abs(S.xs.u) < .2) S.xs = null;
}
function crisisHTML() {
  const X = crisis(); if (!X) return '';
  const left = S.xdl - mi();
  return `<div class="box camp"><b>Crisis: ${esc(X.n)}</b> <span class="pill">${left} months left</span><br><small>${esc(X.d)}</small><p style="margin:6px 0 0"><b>Progress:</b> ${esc(X.pr(S))}</p></div>`;
}

// ---------- 9. dynasty mode ----------
const surname = () => S.name.trim().split(/\s+/).pop();
function closeReign(how) {
  S.dyn = S.dyn || [];
  if (S.noReign) { S.noReign = 0; return; }
  S.dyn.push({ n: S.name, y0: (S.lstart || S.start).y, y1: S.date.y, how, score: legacy() });
}
function handover(name, sub, lines) {
  S.name = name; S.over = null; S.gen = (S.gen || 0) + 1;
  S.termNo = 1; S.termStart = { y: S.date.y, m: S.date.m }; S.midDone = 0; setElection();
  S.impeach = null; S.lowMonths = 0; S.honey = 14; S.cb = 0; S.camp = null; S.scandal = 0;
  S.mil.loyalty = Math.max(S.mil.loyalty, 42); S.tmp.appr += 6; S.pc = Math.max(S.pc, 40); S.trust = 50;
  if (S.mode === 'scenario') S.mode = 'career';
  S.start = { gdp: S.gdp, pov: natPov(S), pop: S.pop, y: S.date.y }; S.lstart = { y: S.date.y, m: S.date.m };
  S.yr = { y: S.date.y, appr: S.approval, gdp: S.gdp, pov: natPov(S), laws: S.laws.length, proj: 0, debt: debtPct() };
  POSTS.forEach(p => { S.cabinet[p.id].mood = 55; });
  S.opp = null; migrate();
  if (hasVP()) { S.vpx = newVP(1); S.vpx.gen = S.gen; }
  tl(`${sysInfo().title} ${name} took office`, 'elec');
  news(`${name} takes office as ${sysInfo().title}.`, 'gov');
  pushHist();
  showModal({ cer: 1, kick: `Oath of office · ${dstr(S.date)}`, title: `${sysInfo().title} ${name}`, sub, lines: [...lines, `Opposition leader: ${S.opp.n}.`], choices: [{ t: 'Begin', f: () => promisePicker() }] });
  render();
}
function continueAsSuccessor() {
  const n = S.over.succ; closeReign('Term ended; successor won');
  S.flags.torch = 1;
  handover(n, `You now play as ${n}, your chosen successor.`, ['The cabinet stays for now, but their loyalty to the new leader is untested.', 'Make your own promises in the inaugural address.']);
}
function wilderness() {
  const c = C(), yrs = c.term, before = legacy(), sn = surname(), rival = S.opp ? S.opp.n : personName();
  closeReign({ term: 'Term ended', impeach: 'Removed by impeachment', coup: 'Overthrown in a coup', people: 'Ousted by People Power', election: 'Lost the election', noconf: 'Lost a confidence vote', congress: 'Replaced by the party' }[S.over.kind] || 'Left office');
  S.wild = (S.wild || 0) + 1;
  const g = c.pot + rnd(-1.5, 1);
  S.gdp *= (1 + g / 100) ** yrs; S.pop *= 1.011 ** yrs; S.growth = g; S.infl = c.infl + rnd(-.5, 1.5); S.unemp = c.unemp + rnd(-.5, 1);
  S.debt = S.gdp * clamp(debtPct() * .5 + c.debt * .5 + rnd(-3, 6), 10, 200) / 100; S.cash = c.cash;
  Object.keys(S.idx).forEach(k => { if (c.idx[k] != null) S.idx[k] = clamp((S.idx[k] + c.idx[k]) / 2 + rnd(-3, 3), 1, 99); });
  S.corrBase = S.idx.corr;
  S.regions.forEach(r => { r.pov = Math.max(.5, r.pov * .97 ** yrs * rnd(.92, 1.08)); r.appr = 50 + r.lean + rnd(-5, 5); r.unrest = 15 + r.pov * .5; r.proj = []; r.dis = 0; r.ml = 0; r.boost = 0; });
  S.cities.forEach(x => { x.proj = []; });
  Object.keys(S.bills).forEach(k => { if (['house', 'senate'].includes(S.bills[k].st)) delete S.bills[k]; });
  S.taxBill = null; S.cha = null; S.talks = {}; S.impeach = null; S.arms = []; S.eos = {}; S.reenact = null; S.xs = null;
  S.alloc = { ...c.alloc }; S.spend = c.spend; S.tax = { ...c.tax };
  S.date.y += yrs; S.day += yrs * 365; S.follow = [];
  S.mil.loyalty = c.mil.loyalty; computeMods();
  const heir = `${pick(NAMES[S.cid].f)} ${sn}`;
  const ch = clamp(.38 + (before - 500) / 1500 + (S.trust - 50) / 150 + rnd(-.08, .08), .12, .85);
  const win = Math.random() < ch;
  const lines = [`${rival} governed for ${yrs} years. Growth averaged ${pct(g)}.`, `The ${sn} name still carries ${before > 600 ? 'real weight' : 'some weight'} with voters (your legacy score: ${before}).`, `Your heir ${heir} ran with ${Math.round(ch * 100)}% odds.`];
  tl(`Wilderness years: ${rival} governed until ${S.date.y}`, 'elec');
  if (win) {
    S.approval = 55; S.cb = 0; S.chambers.forEach(cc => seatSwing(cc.id, .8)); S.lead = null; leadSync(true); S.flags.heir = 1;
    handover(heir, `The ${sn} family is back in power, ${yrs} years later.`, [...lines, `${heir} won the ${S.date.y} election.`]);
  } else {
    tl(`Your heir ${heir} lost the ${S.date.y} election`, 'elec');
    S.dyn.push({ n: heir, y0: S.date.y, y1: S.date.y, how: `Lost the ${S.date.y} election`, score: '–' });
    S.noReign = 1; S.name = heir; S.start = { gdp: S.gdp, pov: natPov(S), pop: S.pop, y: S.date.y }; S.lstart = { y: S.date.y, m: S.date.m };
    S.over = { kind: 'dynend', text: `${lines.join(' ')} ${heir} lost the ${S.date.y} election. The ${sn} dynasty is out of power.` };
    pushHist(); modalQ = []; modalOpen = false; showEnding();
  }
}
showEnding = function () {
  modalQ = [];
  const o = S.over; const L = legacy();
  const titles = { term: 'Your term is over', impeach: 'Removed from office', coup: 'Overthrown', people: 'People Power', election: 'Defeated', noconf: 'No confidence', congress: 'Replaced by the Party', scenwin: 'Scenario complete!', scenlose: 'Scenario failed', dynend: 'The dynasty falls short' };
  const gpc = (S.gdp / S.pop) / (S.start.gdp / S.start.pop);
  const goals = SCENARIOS.filter(s => S.seen['goal_' + s.id]).map(s => s.n);
  const canHeir = o.kind !== 'scenwin' && o.kind !== 'scenlose' && !(o.kind === 'term' && o.win) && (S.wild || 0) < 3;
  modalOpen = false;
  const ch = [];
  if (o.kind === 'term' && o.win && o.succ) ch.push({ t: `Dynasty: continue as ${o.succ}`, h: 'Play on as your successor, with a fresh term', f: continueAsSuccessor });
  if (canHeir) ch.push({ t: `Dynasty: groom an heir`, h: `Skip ${C().term} years in opposition, then a family member runs`, f: wilderness });
  ch.push({ t: 'Keep playing in Sandbox mode', h: 'No term limits, no removal', f: () => { S.mode = 'sandbox'; S.over = null; S.limit = 0; S.termNo++; S.termStart = { y: S.date.y, m: S.date.m }; S.midDone = 0; setElection(); S.impeach = null; S.lowMonths = 0; S.mil.loyalty = Math.max(S.mil.loyalty, 45); S.tmp.appr += 10; } });
  ch.push({ t: 'Return to the main menu', f: () => { S.over.cont = 0; modalQ = []; modalOpen = false; $('#modal').hidden = true; startScreen(); } });
  showModal({ title: titles[o.kind] || 'The end', html: `<p>${esc(o.text)}</p><div style="display:flex;gap:16px;align-items:end;margin:10px 0"><div class="score">${L}</div><div class="mut">legacy score</div></div>
    <div class="kpis"><div class="kpi"><small>Income per person</small><b>${gpc >= 1 ? '+' : ''}${pct((gpc - 1) * 100)}</b></div><div class="kpi"><small>Poverty</small><b>${pct(S.start.pov)} → ${pct(natPov(S))}</b></div><div class="kpi"><small>Final approval</small><b>${pct(S.approval, 0)}</b></div>
    <div class="kpi"><small>Debt / GDP</small><b>${pct(debtPct(), 0)}</b></div><div class="kpi"><small>Promises kept</small><b>${S.stats.kept || 0} of ${(S.stats.kept || 0) + (S.stats.broken || 0)}</b></div><div class="kpi"><small>Years served</small><b>${S.date.y - (S.lstart || S.start).y}</b></div></div>
    ${dynHTML()}
    <p class="mut" style="margin-top:10px">${goals.length ? 'Goals reached: ' + goals.join(', ') + '.' : 'No national goals reached.'}</p>`, choices: ch });
};
function dynHTML() {
  if (!S.dyn || !S.dyn.length) return '';
  return `<h3>Your dynasty</h3><table class="t"><thead><tr><th>Leader</th><th>Years</th><th>How it ended</th><th class="n">Legacy</th></tr></thead><tbody>
   ${S.dyn.map(d => `<tr><td>${esc(d.n)}</td><td>${d.y0}–${d.y1}</td><td>${esc(d.how)}</td><td class="n">${d.score}</td></tr>`).join('')}
   ${S.over ? '' : `<tr><td><b>${esc(S.name)}</b></td><td>${(S.lstart || S.start).y}–</td><td>In office</td><td class="n">${legacy()}</td></tr>`}</tbody></table>`;
}
const _legacy = legacy;
legacy = function () { return Math.max(0, _legacy() + (S.stats.kept || 0) * 40 - (S.stats.broken || 0) * 25); };
ACH.push(
  ['promise', 'Promise keeper', 'Keep 3 promises.', s => (s.stats.kept || 0) >= 3],
  ['torch', 'Passing the torch', 'Play on as your elected successor.', s => s.flags.torch],
  ['dynasty', 'Political dynasty', 'Return to power through a family heir.', s => s.flags.heir],
  ['vp', 'Partners in power', 'Keep your vice president a close ally (relations 60+).', s => s.vpx && s.vpx.rel >= 60],
  ['chairs', 'Master of the chamber', 'Have allied leaders in every chamber.', s => s.lead && Object.keys(s.lead).length && Object.keys(s.lead).every(leadAlly)],
  ['happycab', 'Happy cabinet', 'Every secretary in a good mood (65+).', s => POSTS.every(p => (s.cabinet[p.id].mood || 0) >= 65)],
  ['crisis', 'Crisis manager', 'Win a crisis start.', s => s.flags.xwin]
);
TLK.prom = 'Promise';

// ---------- 10. history charts ----------
let HRANGE = 'all';
const HC = {};
const monthOfK = k => { const [m, y] = k.split(' '); return +y * 12 + MON.indexOf(m); };
pushHist = function () {
  S.hist.push({ k: `${MON[S.date.m - 1]} ${S.date.y}`, t: mi(), L: S.gen || 0, a: +S.approval.toFixed(1), g: +S.growth.toFixed(2), i: +S.infl.toFixed(2), d: +debtPct().toFixed(1), p: +natPov(S).toFixed(1), u: +S.unemp.toFixed(1) });
  if (S.hist.length > 720) S.hist.shift();
};
const HSER = [['a', 'Approval', '%'], ['g', 'Growth', '%'], ['i', 'Inflation', '%'], ['u', 'Unemployment', '%'], ['p', 'Poverty', '%'], ['d', 'Debt', '% of GDP']];
function niceStep(r) { const e = 10 ** Math.floor(Math.log10(r / 3)); return [1, 2, 2.5, 5, 10].map(x => x * e).find(x => r / x <= 4) || e * 10; }
function histRows() {
  let rows = S.hist.map(h => ({ ...h, t: h.t ?? monthOfK(h.k), L: h.L ?? 0 }));
  if (HRANGE === 'lead') rows = rows.filter(h => h.L === (S.gen || 0));
  if (HRANGE === '24') rows = rows.slice(-24);
  return rows;
}
function histChart(key, label, unit, rows) {
  const pts = rows.filter(r => r[key] != null);
  if (pts.length < 2) return `<div class="hc"><b>${label}</b><p class="mut">Not enough data yet.</p></div>`;
  const W = 320, H = 132, l = 34, r = 40, t = 10, b = 20;
  let mn = Math.min(...pts.map(p => p[key])), mx = Math.max(...pts.map(p => p[key]));
  if (key === 'a' || key === 'p' || key === 'd' || key === 'u') mn = Math.min(mn, 0) === mn && mn < 0 ? mn : Math.max(0, mn - (mx - mn) * .3);
  if (mx - mn < 1) { mx += .5; mn -= .5; }
  const st = niceStep(mx - mn); mn = Math.floor(mn / st) * st; mx = Math.ceil(mx / st) * st;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const X = tt => l + (tt - t0) / Math.max(1, t1 - t0) * (W - l - r), Y = v => t + (1 - (v - mn) / (mx - mn)) * (H - t - b);
  let grid = '';
  for (let v = mn; v <= mx + 1e-9; v += st) grid += `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${l - 5}" y="${Y(v) + 4}" text-anchor="end">${+v.toFixed(1)}</text>`;
  const years = [...new Set(pts.map(p => Math.floor(p.t / 12)))]; const every = Math.ceil(years.length / 5);
  years.forEach((y, i) => { if (i % every) return; const x = X(y * 12); if (x < l - 1 || x > W - r + 1) return; grid += `<line x1="${x}" x2="${x}" y1="${H - b}" y2="${H - b + 4}" class="gl"/><text x="${x}" y="${H - 5}" text-anchor="middle">${y}</text>`; });
  let marks = '';
  pts.forEach((p, i) => { if (i && p.L !== pts[i - 1].L) marks += `<line x1="${X(p.t)}" x2="${X(p.t)}" y1="${t}" y2="${H - b}" class="lead"><title>New leader</title></line>`; });
  let d = ''; pts.forEach((p, i) => { d += `${i && p.t - pts[i - 1].t <= 2 ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p[key]).toFixed(1)}`; });
  const last = pts[pts.length - 1];
  HC[key] = { pts, X, Y, label, unit };
  return `<div class="hc" data-hc="${key}"><b>${label} <small class="mut">${unit}</small></b>
   <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label} over time, now ${last[key]}${unit === '%' ? '%' : ' ' + unit}">${grid}${marks}<path d="${d}" class="ln"/>
   <circle cx="${X(last.t)}" cy="${Y(last[key])}" r="3.5" class="end"/><text x="${X(last.t) + 6}" y="${Y(last[key]) + 4}" class="lv">${(+last[key]).toFixed(1)}</text>
   <g class="xh" style="display:none"><line y1="${t}" y2="${H - b}"/><circle r="4"/></g><rect x="${l}" y="0" width="${W - l - r}" height="${H}" fill="transparent" class="hit"/></svg><div class="htip" hidden></div></div>`;
}
function historyHTML() {
  const rows = histRows();
  const yrs = rows.filter(r => r.k.startsWith('Jan'));
  return `<h3>History <small>monthly${S.dyn && S.dyn.length ? ' · dashed lines mark a new leader' : ''}</small></h3>
  <div class="seg hr">${[['all', 'All time'], ['lead', 'This leader'], ['24', 'Last 2 years']].map(([k, n]) => `<button data-hr="${k}" class="${HRANGE === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div class="hcs">${HSER.map(s => histChart(s[0], s[1], s[2], rows)).join('')}</div>
  <details class="htab"><summary>Show as a table</summary><table class="t"><thead><tr><th>Month</th>${HSER.map(s => `<th class="n">${s[1]}</th>`).join('')}</tr></thead><tbody>
   ${(yrs.length ? yrs : rows.slice(-1)).concat(yrs.length && rows[rows.length - 1] !== yrs[yrs.length - 1] ? [rows[rows.length - 1]] : []).map(r => `<tr><td>${r.k}</td>${HSER.map(s => `<td class="n">${r[s[0]] ?? '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-hr]'); if (b) { HRANGE = b.dataset.hr; renderPane(true); } });
const hcMove = e => {
  const box = e.target.closest && e.target.closest('[data-hc]'); if (!box) return;
  const H = HC[box.dataset.hc]; const svg = box.querySelector('svg'); const rc = svg.getBoundingClientRect();
  const vx = (e.clientX - rc.left) / rc.width * 320;
  let best = H.pts[0]; H.pts.forEach(p => { if (Math.abs(H.X(p.t) - vx) < Math.abs(H.X(best.t) - vx)) best = p; });
  const g = box.querySelector('.xh'); g.style.display = ''; const x = H.X(best.t);
  g.querySelector('line').setAttribute('x1', x); g.querySelector('line').setAttribute('x2', x);
  g.querySelector('circle').setAttribute('cx', x); g.querySelector('circle').setAttribute('cy', H.Y(best[box.dataset.hc]));
  const tip = box.querySelector('.htip'); tip.hidden = false;
  tip.innerHTML = `<b>${(+best[box.dataset.hc]).toFixed(1)}${H.unit === '%' ? '%' : ''}</b> ${H.unit !== '%' ? H.unit : ''}<br><small>${best.k}</small>`;
  const px = x / 320 * rc.width; tip.style.left = Math.min(Math.max(0, px - 40), rc.width - 90) + 'px';
};
document.addEventListener('pointermove', hcMove);
document.addEventListener('pointerout', e => { const box = e.target.closest && e.target.closest('[data-hc]'); if (box && !box.contains(e.relatedTarget)) { box.querySelector('.xh') && (box.querySelector('.xh').style.display = 'none'); const tp = box.querySelector('.htip'); if (tp) tp.hidden = true; } });

// ---------- hooks into the monthly cycle and the UI ----------
const _featMigrate = featMigrate;
featMigrate = function () {
  _featMigrate();
  if (S.trust == null) S.trust = 50;
  S.gen = S.gen || 0; S.dyn = S.dyn || []; S.lstart = S.lstart || { y: S.start ? S.start.y : S.date.y, m: S.date.m };
  if (S.cabinet) POSTS.forEach(p => S.cabinet[p.id] && giveTrait(S.cabinet[p.id]));
  if (S.parties && S.chambers) leadSync(true);
  if (hasVP() && !S.vpx && S.termStart) S.vpx = newVP(isPH() ? Math.random() < .55 : 1, S.vp);
};
const _featLocal = featLocalElections;
featLocalElections = function () { _featLocal(); if (S.lead) { S.lead = {}; leadSync(); } };
const _featMonthly = featMonthly;
featMonthly = function () {
  _featMonthly();
  try { cabinetMonthly(); vpMonthly(); leadMonthly(); crisisMonthly(); promMonthly(); } catch (e) { console.error(e); }
};
const _startCamp = startCampaign;
startCampaign = function () { _startCamp(); if (S.camp) S.camp.m += (S.trust - 50) / 8; };
const _makeBrief = makeBrief;
makeBrief = function () {
  _makeBrief(); if (!S.brief) return;
  const it = S.brief.items, add = (p, t, a, x, b) => it.push({ p, t, a, x, b });
  const sad = POSTS.filter(p => S.cabinet[p.id].mood < 30)[0]; if (sad) add(7, `${sad.n} Secretary ${S.cabinet[sad.id].n} is unhappy (mood ${S.cabinet[sad.id].mood.toFixed(0)}). Talk to them before they quit.`, 'tab', 'gv', 'Cabinet');
  if (S.lead) { const h = Object.keys(S.lead).find(ch => leadHostile(ch)); if (h) add(6, `${ltitle(h)} ${S.lead[h].n} is hostile and can stall your bills.`, 'tab', 'cg', 'Leaders'); }
  if (S.vpx && hasVP() && S.vpx.rel < -10) add(5, `Vice President ${S.vpx.n} is drifting into open opposition.`, 'tab', 'gv', 'The VP');
  if (S.prom) { const P = S.prom, risk = P.list.find(p => p.st === 'open' && !promDef(p.id).hold && P.dl - mi() <= 12); if (risk) add(8, `Your promise “${risk.n}” is due in ${P.dl - mi()} months. ${promDef(risk.id).pr(S, P.b)}.`, 'tab', 'ov', 'Promises'); }
  S.brief.items = it.sort((a, b) => b.p - a.p).slice(0, 4);
};
const _ov2 = paneOverview;
paneOverview = function () { const h = _ov2(); const i = h.indexOf('<div class="box"><b>Opposition leader'); const add = crisisHTML() + promHTML(); return i < 0 ? add + h : h.slice(0, i) + add + h.slice(i); };
const _gv2 = paneGov;
paneGov = function () {
  const h = _gv2(); const a = h.indexOf('<h3>Cabinet'), b = h.indexOf('<h3>Executive orders');
  return a < 0 || b < 0 ? h : h.slice(0, a) + vpHTML() + cabinetHTML() + h.slice(b);
};
const _cg2 = paneCongress;
paneCongress = function () { const h = _cg2(); const i = h.indexOf('</p>') + 4; return h.slice(0, i) + leadHTML() + h.slice(i); };
const _lg2 = paneLegacy;
paneLegacy = function () {
  const h = _lg2(); const i = h.indexOf('<h3>Achievements');
  const pk = `<div class="kpis"><div class="kpi"><small>Promises kept</small><b>${S.stats.kept || 0}</b></div><div class="kpi"><small>Promises broken</small><b>${S.stats.broken || 0}</b></div><div class="kpi"><small>Public trust</small><b>${(S.trust ?? 50).toFixed(0)}</b></div></div>`;
  return h.slice(0, i) + pk + dynHTML() + historyHTML() + h.slice(i);
};

// ---------- 12. phone layout: bottom sheet, pinch and pan, bigger targets ----------
const phone = () => matchMedia('(max-width: 900px)').matches;
const panel = $('.panel');
panel.insertAdjacentHTML('afterbegin', '<div class="grab" role="button" tabindex="0" aria-label="Expand or collapse the panel"><i></i></div>');
panel.dataset.sheet = 'half'; $('.main').dataset.sheet = 'half';
const SHEETS = ['peek', 'half', 'full'];
function setSheet(s) { panel.dataset.sheet = s; $('.main').dataset.sheet = s; panel.style.height = ''; }
const grab = panel.querySelector('.grab');
let gDrag = null;
grab.addEventListener('pointerdown', e => { if (!phone()) return; gDrag = { y: e.clientY, h: panel.getBoundingClientRect().height, moved: false }; grab.setPointerCapture(e.pointerId); panel.classList.add('drag'); });
grab.addEventListener('pointermove', e => { if (!gDrag) return; const dy = gDrag.y - e.clientY; if (Math.abs(dy) > 5) gDrag.moved = true; const max = $('.main').getBoundingClientRect().height; panel.style.height = clamp(gDrag.h + dy, 60, max) + 'px'; });
grab.addEventListener('pointerup', () => {
  if (!gDrag) return; panel.classList.remove('drag');
  if (!gDrag.moved) setSheet(SHEETS[(SHEETS.indexOf(panel.dataset.sheet) + 1) % 3]);
  else { const h = panel.getBoundingClientRect().height, max = $('.main').getBoundingClientRect().height; setSheet(h < max * .3 ? 'peek' : h < max * .75 ? 'half' : 'full'); }
  gDrag = null;
});
grab.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSheet(SHEETS[(SHEETS.indexOf(panel.dataset.sheet) + 1) % 3]); } });
$('#tabs').addEventListener('click', () => { if (phone() && panel.dataset.sheet === 'peek') setSheet('half'); });
// map pan and pinch
const mwrap = $('.mapwrap'), svgEl = $('#map');
mwrap.insertAdjacentHTML('beforeend', '<button class="vreset btn" hidden>Reset view</button>');
const vreset = mwrap.querySelector('.vreset');
vreset.onclick = () => { zoomSel = undefined; vreset.hidden = true; renderMap(); };
const ptrs = new Map(); let pz = null, dragged = false;
function vbGeom(vb) { const rc = svgEl.getBoundingClientRect(); const upp = Math.max(vb[2] / rc.width, vb[3] / rc.height); return { rc, upp, ox: (rc.width - vb[2] / upp) / 2, oy: (rc.height - vb[3] / upp) / 2 }; }
function setVB(vb) {
  const F = vbFull(); const asp = vb[3] / vb[2];
  const w = clamp(vb[2], F[2] * .05, F[2] * 1.3), h = w * asp;
  const x = clamp(vb[0], F[0] - w * .5, F[0] + F[2] - w * .5), y = clamp(vb[1], F[1] - h * .5, F[1] + F[3] - h * .5);
  cancelAnimationFrame(vbAnim); vbCur = [x, y, w, h]; svgEl.setAttribute('viewBox', vbCur.join(' ')); scaleMarks(); vreset.hidden = false;
}
function zoomAt(px, py, f, vb0, px1, py1) {
  const g = vbGeom(vb0); const sx = vb0[0] + (px - g.ox) * g.upp, sy = vb0[1] + (py - g.oy) * g.upp;
  const w = vb0[2] * f, h = vb0[3] * f, upp1 = g.upp * f;
  setVB([sx - ((px1 ?? px) - g.ox) * upp1, sy - ((py1 ?? py) - g.oy) * upp1, w, h]);
}
svgEl.style.touchAction = 'none';
svgEl.addEventListener('pointerdown', e => {
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); dragged = false;
  pz = { vb: (vbCur || vbFull()).slice(), p: [...ptrs.values()].map(p => ({ ...p })) };
});
svgEl.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId) || !pz) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const P = [...ptrs.values()], rc = svgEl.getBoundingClientRect();
  if (P.length === 1 && pz.p.length === 1) {
    const dx = P[0].x - pz.p[0].x, dy = P[0].y - pz.p[0].y;
    if (!dragged && Math.hypot(dx, dy) < 7) return;
    if (!dragged) svgEl.setPointerCapture(e.pointerId);
    dragged = true; $('#tip').hidden = true;
    const g = vbGeom(pz.vb); setVB([pz.vb[0] - dx * g.upp, pz.vb[1] - dy * g.upp, pz.vb[2], pz.vb[3]]);
  } else if (P.length >= 2) {
    if (pz.p.length < 2) pz = { vb: (vbCur || vbFull()).slice(), p: P.map(p => ({ ...p })) };
    const d0 = Math.hypot(pz.p[0].x - pz.p[1].x, pz.p[0].y - pz.p[1].y), d1 = Math.hypot(P[0].x - P[1].x, P[0].y - P[1].y);
    const m0 = [(pz.p[0].x + pz.p[1].x) / 2 - rc.left, (pz.p[0].y + pz.p[1].y) / 2 - rc.top], m1 = [(P[0].x + P[1].x) / 2 - rc.left, (P[0].y + P[1].y) / 2 - rc.top];
    dragged = true; zoomAt(m0[0], m0[1], d0 / Math.max(10, d1), pz.vb, m1[0], m1[1]);
  }
});
const ptrEnd = e => { ptrs.delete(e.pointerId); pz = ptrs.size ? { vb: (vbCur || vbFull()).slice(), p: [...ptrs.values()].map(p => ({ ...p })) } : null; };
svgEl.addEventListener('pointerup', ptrEnd); svgEl.addEventListener('pointercancel', ptrEnd);
mwrap.addEventListener('click', e => { if (dragged && svgEl.contains(e.target)) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
svgEl.addEventListener('wheel', e => { if (!S) return; e.preventDefault(); const rc = svgEl.getBoundingClientRect(); zoomAt(e.clientX - rc.left, e.clientY - rc.top, e.deltaY > 0 ? 1.15 : 1 / 1.15, (vbCur || vbFull()).slice()); }, { passive: false });
panel.scrollIntoView = () => { if (phone() && panel.dataset.sheet === 'peek') setSheet('half'); };
svgEl.addEventListener('click', () => { if (phone() && SEL && panel.dataset.sheet === 'peek') setSheet('half'); });
// bigger tap targets for small regions
const _buildMap2 = buildMap;
buildMap = function () {
  _buildMap2(); vreset.hidden = true;
  const F = vbFull(), m = MAPS[S.cid];
  const hits = [...document.querySelectorAll('#mreg path')].map(p => { const b = p.getBBox(); return { id: p.dataset.r, b }; }).filter(x => Math.max(x.b.width, x.b.height) < F[2] * .05);
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'mhit';
  g.innerHTML = hits.map(x => { const l = m.r[x.id].l || [x.b.x + x.b.width / 2, x.b.y + x.b.height / 2]; return `<circle data-r="${x.id}" cx="${l[0]}" cy="${l[1]}" r="${F[2] * .018}" fill="transparent"/>`; }).join('');
  $('#mreg').after(g);
};
// on load: refresh the start screen with the crisis list
if (!$('#start').hidden) startScreen();

document.head.insertAdjacentHTML('beforeend', `<style>
.cab .pill{font-size:12px}.cab .mood{margin-top:4px}
.pill.tr-ambit{border-color:var(--red)}.pill.tr-loyal{border-color:#1d4ed8}.pill.tr-reform{border-color:#15803d}.pill.tr-oper{border-color:#b45309}.pill.tr-show{border-color:#a21caf}
.box.prom{border-left:4px solid var(--navy2)}
.prom-o{cursor:pointer}.prom-o input{width:22px;height:22px;flex:none}
.hr{margin:4px 0 10px}
.hcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.hc{position:relative;background:var(--paper2);border-radius:10px;padding:8px 8px 4px}
.hc>b{font-size:14px}
.hc svg{width:100%;height:auto;display:block;font:11px "Source Sans 3",sans-serif;fill:var(--mut);touch-action:pan-y}
.hc .gl{stroke:var(--line);stroke-width:1}
.hc .ln{fill:none;stroke:light-dark(#123a8f,#8fb3ff);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.hc .end{fill:light-dark(#123a8f,#8fb3ff);stroke:var(--paper2);stroke-width:2}
.hc .lv{fill:var(--ink);font-weight:700;font-size:12px}
.hc .lead{stroke:var(--sunk);stroke-width:1.5;stroke-dasharray:4 3}
.hc .xh line{stroke:var(--mut);stroke-width:1}.hc .xh circle{fill:light-dark(#123a8f,#8fb3ff);stroke:var(--paper2);stroke-width:2}
.htip{position:absolute;top:26px;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:3px 8px;font-size:13px;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.12);white-space:nowrap}
.htab{margin-top:10px}.htab summary{cursor:pointer;font-weight:700;padding:6px 0}
.grab{display:none}
.vreset{position:absolute;right:10px;bottom:56px;z-index:3}
@media (max-width:900px){
  :root{--peek:calc(66px + env(safe-area-inset-bottom))}
  #game{height:100vh;height:100dvh;min-height:0;overflow:hidden}
  .top{position:static}
  .main{position:relative;display:block;flex:1;min-height:0}
  .mapwrap{position:absolute;left:0;right:0;top:0;bottom:var(--peek);height:auto;min-height:0}
  .panel{position:absolute;left:0;right:0;bottom:0;z-index:20;border-radius:16px 16px 0 0;box-shadow:0 -4px 18px rgba(0,0,0,.22);border-top:0;transition:height .25s ease;height:52%}
  .panel.drag{transition:none}
  .panel[data-sheet=peek]{height:var(--peek)}.panel[data-sheet=full]{height:100%;border-radius:0}
  .grab{display:flex;justify-content:center;align-items:center;height:22px;flex:none;cursor:grab;touch-action:none}
  .grab i{width:44px;height:5px;border-radius:3px;background:var(--line)}
  .pane{overflow-y:auto;overscroll-behavior:contain}
  .tabs{position:static}
  .btn{min-height:44px;padding:8px 14px}
  .tabs button{padding:10px 12px 8px}
  .legend{bottom:52px;font-size:12px;padding:6px 8px}
  #map{top:52px;height:calc(100% - 100px)}
  .vreset{bottom:52px}
  .main[data-sheet=half] .mapwrap{bottom:52%}
  .mapwrap{transition:bottom .25s ease}
}
@media (max-width:600px){
  .top{display:grid;grid-template-columns:1fr auto;gap:6px 8px;padding:max(6px,env(safe-area-inset-top)) 10px 6px}
  .top .who{display:none}
  .top .clock{gap:8px}
  .top .menu{align-self:center;padding:6px 12px;min-height:40px}
  .top .stats{grid-column:1/-1;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;gap:6px}
  .top .chip{flex:none}
  .main[data-sheet=half] .legend{display:none}
  .overlays{top:6px}
  #map{top:46px;height:calc(100% - 92px)}
}
@media (max-width:900px) and (prefers-reduced-motion:reduce){.panel{transition:none}}
</style>`);
