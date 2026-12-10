// Round 4: graft watchdog, grooming an heir, life after office, and the monthly front page.
// Loaded after features6.js.

const SUR = n => String(n || '').trim().split(/\s+/).pop();

// ---------- 1. graft watchdog (Ombudsman) ----------
const OMBT = [['Independent', 'Investigates anyone, including your allies'], ['Friendly', 'Sits on cases. Critics, courts and lenders notice']];
function ombMigrate() { if (!S.omb) S.omb = { n: personName(), t: 0, cases: [], cover: 0, heat: 0, done: 0 }; }
function ombTargets() {
  const busy = new Set(S.omb.cases.filter(c => !c.end).map(c => c.key));
  const L = POSTS.filter(p => S.cabinet[p.id] && S.cabinet[p.id].integ <= 5 && !busy.has('min:' + p.id)).map(p => ({ key: 'min:' + p.id, w: 6 - S.cabinet[p.id].integ, who: S.cabinet[p.id].n, role: p.id === 'es' ? p.n : `Secretary of ${p.n}`, post: p.id }));
  (S.soe || []).filter(x => x.own && x.crony && !busy.has('soe:' + x.id)).forEach(x => L.push({ key: 'soe:' + x.id, w: 2, who: x.ceo, role: `head of ${x.n}`, soe: x.id }));
  return L;
}
function ombMonthly() {
  const O = S.omb;
  O.heat = Math.max(0, O.heat * .97 - .1);
  if (O.t === 1) S.tmp.appr -= .05; // quiet drag: people sense nothing gets punished
  O.cases.filter(c => !c.end).forEach(c => {
    if (c.prot || O.t === 1) { // buried cases leak sometimes
      if (Math.random() < .02 + O.heat / 400) {
        c.prot = 0; O.heat *= .5; S.scandal += 10; addAppr(-2);
        news(`Leaked memo: the probe into ${c.who} (${c.role}) was quietly buried on orders from the palace.`, 'bad');
        tl(`Buried probe into ${c.who} leaked`, 'gov');
        if (O.t === 1) { O.t = 0; O.n = personName(); news(`Under pressure, the Ombudsman resigns. ${O.n} takes over and reopens the case.`, 'gov'); }
      }
      return;
    }
    c.ev = clamp(c.ev + rnd(4, 9) * (c.w / 3), 0, 100);
    if (mo() - c.m0 >= c.len) ombVerdict(c);
  });
  const act = O.cases.filter(c => !c.end).length;
  if (act >= 2 || pendingEvent || S.over) return;
  const T = ombTargets(); if (!T.length) return;
  const base = O.t === 1 ? .012 : .045;
  if (Math.random() > base * Math.min(3, sum(T.map(t => t.w)) / 4)) return;
  let x = Math.random() * sum(T.map(t => t.w)), t = T[0];
  for (const c of T) { x -= c.w; if (x <= 0) { t = c; break; } }
  ombOpen(t);
}
function ombOpen(t) {
  const O = S.omb;
  const c = { id: Date.now().toString(36) + ri(0, 999), key: t.key, who: t.who, role: t.role, post: t.post, soe: t.soe, w: t.w, ev: ri(10, 30), m0: mo(), len: ri(4, 8), prot: 0 };
  O.cases.push(c); O.cases = O.cases.slice(-12);
  news(`The Ombudsman opens a graft probe into ${c.who}, ${c.role}.`, 'gov');
  const m = c.post && S.cabinet[c.post];
  showModal({ ev: 1, title: `Graft probe: ${c.who}`, text: `Ombudsman ${O.n} has opened an investigation into ${c.who}, ${c.role}, over ${pick(['overpriced contracts', 'ghost projects', 'kickbacks from suppliers', 'unexplained wealth', 'a relative\'s company winning bids'])}. ${m && m.loy >= 7 ? 'They have been fiercely loyal to you.' : ''}`,
    choices: [
      { t: 'Let the investigation run', h: 'It takes months. If the evidence holds, they go and corruption falls', f: () => { addAppr(.5); } },
      { t: 'Quietly protect them', h: '−8 PC. The case stalls, their loyalty ↑, but a leak would hurt', f: () => { if (!needPC(8)) return; c.prot = 1; O.cover++; O.heat += 10; if (m) { m.loy = Math.min(10, m.loy + 1); m.mood = (m.mood || 50) + 12; } } },
      { t: 'Fire them now', h: 'Approval ↑, corruption ↓; their allies are upset', f: () => ombRemove(c, 'fired') }
    ] });
}
function ombRemove(c, how) {
  c.end = how;
  if (c.post) {
    const old = S.cabinet[c.post];
    if (old.p && old.p !== 'you' && party(old.p)) party(old.p).rel -= 8;
    S.cabinet[c.post] = minister(null, true); S.cabinet[c.post].mood = 55;
    POSTS.forEach(p => { const o = S.cabinet[p.id]; if (o && o.loy >= 7) o.mood = (o.mood || 50) - 3; });
  }
  if (c.soe) { const x = S.soe.find(s => s.id === c.soe); if (x) { x.crony = 0; x.ceo = personName(); } }
  S.corrBase = Math.max(5, S.corrBase - 1.2); addAppr(how === 'fired' ? 1.5 : 1);
  news(how === 'fired' ? `${c.who} is out as ${c.role} after the graft probe.` : `${c.who} is charged with graft and leaves the post of ${c.role}.`, 'good');
  tl(`${c.who} ${how === 'fired' ? 'fired' : 'charged'} after graft probe`, 'gov');
}
function ombVerdict(c) {
  const O = S.omb; O.done++;
  if (c.ev >= 55) {
    ombRemove(c, 'charged');
    showModal({ ev: 1, title: `${c.who} charged with graft`, text: `After ${mo() - c.m0} months, the Ombudsman filed charges against ${c.who}. The press is calling it proof that no one is above the law.`, choices: [{ t: 'Good. Let the courts decide', f: () => addAppr(.5) }] });
  } else {
    c.end = 'cleared';
    if (c.post && S.cabinet[c.post]) S.cabinet[c.post].mood = (S.cabinet[c.post].mood || 50) + 8;
    news(`The Ombudsman clears ${c.who} for lack of evidence.`, 'gov');
  }
}
ACT.ombcase = x => {
  const [id, a] = x.split('|'), c = S.omb.cases.find(k => k.id === id); if (!c || c.end) return;
  if (a === 'prot') { if (!needPC(8)) return; c.prot = 1; S.omb.cover++; S.omb.heat += 10; toast('The case quietly stalls.'); }
  if (a === 'free') { c.prot = 0; toast('The investigation resumes.'); }
  if (a === 'fire') ombRemove(c, 'fired');
};
ACT.ombappoint = t => {
  t = +t; const O = S.omb, cost = t === 1 ? 12 : 6;
  if (!needPC(cost)) return;
  O.n = personName(); O.t = t;
  if (t === 1) {
    S.corrBase += 2; O.heat += 15; grp('business', -2); (S.med?.out || []).forEach(o => { if (o.k !== 'social') o.st -= 3; });
    news(`${O.n}, a longtime ally of the ${sysInfo().title.toLowerCase()}, is named Ombudsman. Watchdogs cry foul.`, 'bad');
  } else {
    S.corrBase = Math.max(5, S.corrBase - 1.5); grp('business', 2);
    news(`${O.n}, a respected anti-graft prosecutor, is named Ombudsman.`, 'good');
  }
  tl(`New Ombudsman: ${O.n} (${OMBT[t][0].toLowerCase()})`, 'gov');
};
function ombHTML() {
  const O = S.omb, act = O.cases.filter(c => !c.end), past = O.cases.filter(c => c.end).slice(-3).reverse();
  return sec('omb', 'Graft watchdog', `<p class="mut" style="font-size:14px">Ombudsman <b>${esc(O.n)}</b> · ${OMBT[O.t][0].toLowerCase()}: ${OMBT[O.t][1].toLowerCase()}. Secretaries with low integrity and political appointees running state companies are most at risk.</p>
    ${act.length ? act.map(c => `<div class="row"><div class="l"><b>${esc(c.who)}</b><small>${esc(c.role)} · ${c.prot || O.t === 1 ? 'stalled' : `evidence ${c.ev.toFixed(0)}/100 · verdict in about ${Math.max(0, c.len - (mo() - c.m0))} months`}</small></div>
      <div class="btns">${c.prot ? `<button class="btn" data-a="ombcase" data-x="${c.id}|free">Let it run</button>` : O.t === 1 ? '' : `<button class="btn" data-a="ombcase" data-x="${c.id}|prot" ${S.pc < 8 ? 'disabled' : ''}>Protect · 8 PC</button>`}<button class="btn" data-a="ombcase" data-x="${c.id}|fire">Fire them</button></div></div>`).join('') : '<p class="mut" style="font-size:14px">No open investigations.</p>'}
    ${past.length ? `<small class="mut">Recent: ${past.map(c => `${esc(c.who)} (${c.end})`).join(', ')}</small>` : ''}
    ${O.heat > 8 ? `<p class="bad" style="font-size:14px">Buried cases could leak (${O.heat.toFixed(0)}).</p>` : ''}
    <div class="btns">${O.t === 1 ? `<button class="btn" data-a="ombappoint" data-x="0" ${S.pc < 6 ? 'disabled' : ''}>Appoint an independent Ombudsman · 6 PC</button>` : `<button class="btn" data-a="ombappoint" data-x="1" ${S.pc < 12 ? 'disabled' : ''}>Appoint a friendly Ombudsman · 12 PC</button>`}</div>`,
    act.length ? `${act.length} open case${act.length > 1 ? 's' : ''}` : '');
}

// ---------- 2. grooming an heir ----------
const HEIRK = { vp: 'Vice President', fact: 'Faction leader', fam: 'Family member', tech: 'Cabinet star' };
function lastTerm() { return S.mode !== 'sandbox' && !sysInfo().parl && S.limit && S.termNo >= S.limit; }
function heirOptions() {
  const L = [], V = S.vpx;
  if (V && hasVP() && V.rel > 0) L.push({ n: V.n, k: 'vp', pop: Math.round(V.pop), comp: ri(4, 8), loy: clamp(40 + V.rel * .5, 10, 90), p: V.p });
  (S.fact || []).slice().sort((a, b) => b.str - a.str).slice(0, 2).forEach((f, i) => L.push({ n: f.lead, k: 'fact', fi: S.fact.indexOf(f), pop: Math.round(25 + f.str * .3), comp: ri(4, 8), loy: clamp(f.mood - f.amb * 3, 10, 85), p: 'you' }));
  const F = S.fam, kid = F && F.kids && F.kids.slice().sort((a, b) => b.age - a.age)[0];
  if (kid && kid.age >= 30) L.push({ n: kid.n, k: 'fam', pop: ri(18, 30), comp: ri(3, 7), loy: 90, p: 'you' });
  else if (F && F.sp) L.push({ n: F.sp, k: 'fam', pop: ri(22, 34), comp: ri(3, 7), loy: 88, p: 'you' });
  const star = POSTS.map(p => S.cabinet[p.id]).filter(Boolean).sort((a, b) => b.comp - a.comp)[0];
  if (star) L.push({ n: star.n, k: 'tech', pop: ri(15, 28), comp: star.comp, loy: clamp(30 + star.loy * 6, 10, 90), p: star.p || 'you' });
  return L;
}
ACT.heirpick = () => {
  const opts = heirOptions();
  showModal({ title: 'Groom an heir', html: `<p>Pick someone to build up before the next election. They become your party's candidate. Their popularity decides whether they win; their loyalty decides whether they protect you after you leave office.</p>`,
    choices: opts.map(o => ({ t: `${o.n} · ${HEIRK[o.k]}`, h: `Popularity ${o.pop} · competence ${o.comp} · loyalty to you ${o.loy >= 70 ? 'high' : o.loy >= 45 ? 'fair' : 'shaky'}${o.k === 'fam' ? ' · critics will cry dynasty' : ''}`, f: () => {
      if (S.heir) { addAppr(-.5); news(`${S.heir.n} is dropped as the heir apparent.`, 'gov'); if (S.heir.k === 'fact' && S.fact[S.heir.fi]) S.fact[S.heir.fi].mood -= 15; }
      S.heir = { ...o, m0: mo() };
      if (o.k === 'fam') { addAppr(-1); S.trust = (S.trust || 50) - 3; }
      if (o.k === 'fact') S.fact.forEach((f, i) => f.mood += i === o.fi ? 15 : -6);
      if (o.k === 'vp' && S.vpx) S.vpx.rel += 10;
      news(`${o.n} emerges as the ${sysInfo().title.toLowerCase()}'s chosen heir.`, 'gov'); tl(`Chose ${o.n} as heir apparent`, 'elec');
    } })).concat([{ t: 'Not yet' }]) });
};
ACT.heir = a => {
  const H = S.heir; if (!H) return;
  if (a === 'spot') { if (!needPC(5)) return; H.pop = Math.min(80, H.pop + rnd(3, 6)); addAppr(-.3); S.cds.hspot = S.day + 45; toast(`${H.n} fronts a big announcement.`); }
  if (a === 'tour') { if (!needPC(4)) return; H.pop = Math.min(80, H.pop + Math.max(0, (S.approval - 45) / 4)); H.loy = Math.min(100, H.loy + 3); S.cds.htour = S.day + 60; toast(S.approval >= 45 ? `Crowds cheer you and ${H.n} together.` : `The joint tour falls flat: your ratings drag ${H.n} down.`); }
  if (a === 'bond') { if (!needPC(3)) return; H.loy = Math.min(100, H.loy + rnd(5, 10)); S.cds.hbond = S.day + 60; toast(`A long private dinner with ${H.n}.`); }
};
function heirMonthly() {
  const H = S.heir; if (!H || !lastTerm()) return;
  H.pop = clamp(H.pop + (S.approval - 50) * .02 + rnd(-.4, .4), 5, 85);
  if (S.approval < 38 && H.pop > 30) { H.loy -= 1.5; if (Math.random() < .04) news(`${H.n} distances themselves from the ${sysInfo().title.toLowerCase()}'s unpopular policies.`, 'gov'); }
  if (H.k === 'fact' && S.fact[H.fi] && S.fact[H.fi].mood < 35) H.loy -= 1;
  H.loy = clamp(H.loy, 0, 100);
}
function heirHTML() {
  if (!lastTerm() || S.over) return '';
  const H = S.heir;
  if (!H) return sec('heir', 'Your heir', `<p class="mut" style="font-size:14px">This is your final term. Groom someone now and they will be your party's candidate, with time to build their popularity. Whoever follows you decides whether your projects are finished, and whether you face charges.</p><div class="btns"><button class="btn p" data-a="heirpick">Groom an heir</button></div>`, 'not chosen');
  return sec('heir', 'Your heir', `<p style="font-size:14px"><b>${esc(H.n)}</b> · ${HEIRK[H.k].toLowerCase()} · competence ${H.comp}</p>
    <div class="bar2"><span>Popularity</span>${meter(H.pop, 'g')}<span>${H.pop.toFixed(0)}</span></div>
    <div class="bar2"><span>Loyalty to you</span>${meter(H.loy, H.loy < 40 ? 'r' : '')}<span>${H.loy.toFixed(0)}</span></div>
    <p class="mut" style="font-size:13px;margin:6px 0">${S.opp ? `Opposition leader ${esc(S.opp.n)}: popularity ${S.opp.pop.toFixed(0)}. ` : ''}Popularity wins elections; loyalty decides what they do about you afterwards. Your own unpopularity makes heirs drift away.</p>
    <div class="btns"><button class="btn" data-a="heir" data-x="spot" ${cd('hspot') || S.pc < 5 ? 'disabled' : ''}>Give them the spotlight · 5 PC</button><button class="btn" data-a="heir" data-x="tour" ${cd('htour') || S.pc < 4 ? 'disabled' : ''}>Tour the country together · 4 PC</button><button class="btn" data-a="heir" data-x="bond" ${cd('hbond') || S.pc < 3 ? 'disabled' : ''}>Private dinner · 3 PC</button><button class="btn" data-a="heirpick">Pick someone else</button></div>`,
    `${esc(H.n)} · popularity ${H.pop.toFixed(0)}`);
}
const _succCands7 = succCands;
succCands = function () {
  const c = _succCands7(); const H = S.heir;
  if (H) { const i = c.findIndex(x => x.n === H.n); const e = { n: H.n, pop: Math.round(H.pop), comp: H.comp, p: H.p || 'you', heir: 1, loy: H.loy, k: H.k }; if (i >= 0) c[i] = e; else c.unshift(e); }
  return c;
};
const _resolveSucc7 = resolveSucc;
resolveSucc = function (c) { S.succPick = { n: c.n, loy: c.loy ?? ri(35, 70), k: c.k || 'party', heir: !!c.heir }; if (c.heir && c.k === 'fam') S.flags.famHeir = 1; return _resolveSucc7(c); };

// ---------- 3. life after office ----------
const CURN = { PHL: 'peso', IDN: 'rupiah', VNM: 'dong', MYS: 'ringgit', THA: 'baht' };
function dirt() {
  const f = S.cf || {}, I = S.intel || {}, O = S.omb || {};
  let d = (f.exposed || 0) * 20 + (f.used || 0) / g100(.1) * 4 + (I.heat || 0) * 1.2 + (O.cover || 0) * 12 + (O.t === 1 ? 10 : 0)
    + Math.max(0, S.idx.corr - C().idx.corr) * 2 + (S.soe || []).filter(x => x.own && x.crony).length * 3 + S.scandal * .3;
  return Math.round(d);
}
function epilogue() {
  const o = S.over, k = o.kind, L = [], sur = SUR(S.name);
  let adj = 0, succ = null, hostile = 1;
  if (k === 'term' && o.win && S.succPick) { succ = S.succPick.n; hostile = clamp((100 - S.succPick.loy) / 100, 0, 1) * .8; }
  else if (k === 'term' || k === 'election' || k === 'people' || k === 'noconf') { succ = S.opp ? S.opp.n : personName(); hostile = 1; }
  else if (k === 'impeach') { succ = S.vpx ? S.vpx.n : personName(); hostile = S.vpx && S.vpx.rel > 20 ? .5 : 1; }
  else if (k === 'coup') { succ = `General ${personName()}`; hostile = .85; }
  else if (k === 'congress' || k === 'party') { succ = pick(S.fact || [{ lead: personName() }]).lead; hostile = .6; }
  else if (k === 'health') { succ = S.vpx && hasVP() ? S.vpx.n : personName(); hostile = .25; }
  const friendly = hostile < .45;
  // exile
  if (k === 'coup' || k === 'people') {
    const host = Object.keys(S.rel).sort((a, b) => S.rel[b] - S.rel[a])[0];
    L.push(`You fled into exile in ${PARTNERS[host]?.n || 'a friendly country'} as ${succ} took power.`); adj -= 40;
  }
  // the reckoning
  const D = dirt(), risk = D * hostile;
  if (risk > 28 + rnd(-6, 6)) {
    const lean = S.court ? courtLean() : 0, pc = clamp(.45 - lean * .3 + D / 250, .1, .9), conv = Math.random() < pc;
    const what = (S.cf?.exposed ? 'misuse of confidential funds' : (S.omb?.cover ? 'covering up graft' : (S.intel?.heat > 5 ? 'illegal wiretapping' : 'plunder')));
    if (S.succPick && succ === S.succPick.n && hostile > .2) L.push(`${succ}, the successor you picked, turned on you.`);
    if (conv) { L.push(`Charged with ${what}, you were convicted${S.fam && S.fam.age >= 70 ? ' and placed under house arrest because of your age' : ''}.`); adj -= 200; }
    else { L.push(`Charged with ${what}, you spent years in court before being acquitted${lean > .2 ? ' by justices you had appointed' : ''}.`); adj -= 60; }
  } else if (D > 25 && friendly) L.push(`${succ} quietly shelved the complaints against you.`);
  else if (D <= 10) { L.push('No serious charges were ever filed against you.'); adj += 25; }
  // unfinished and finished megaprojects
  (S.mega || []).forEach(m => {
    const n = MEGA[m.id][0];
    if (m.done) { L.push(`The ${n} still carries your name.`); adj += 15; }
    else if (friendly) { L.push(`${succ} opened the ${n} ${ri(2, 5)} years later, with your name on the plaque.`); adj += 35; }
    else if (Math.random() < .5) { L.push(`${succ} finished the ${n} and named it after themselves.`); adj += 5; }
    else { L.push(`${succ} cancelled the ${n}. Its rusting frame became a symbol of waste.`); adj -= 30; }
  });
  // foreign leaders
  const ld = Object.entries(S.ldr || {}).filter(([kk]) => PARTNERS[kk]).sort((a, b) => b[1].mem - a[1].mem);
  if (ld.length && ld[0][1].mem > 8) { const [kk, l] = ld[0]; L.push(`${LNAMES[kk]?.[0] || 'Leader'} ${l.n} of ${PARTNERS[kk].n} still calls you a friend and invited you to ${pick(['lecture', 'advise the government', 'a state dinner'])}.`); adj += 15; }
  const worst = ld[ld.length - 1]; if (worst && worst[1].mem < -8) { L.push(`${LNAMES[worst[0]]?.[0] || 'Leader'} ${worst[1].n} of ${PARTNERS[worst[0]].n} still mocks you in speeches.`); adj -= 5; }
  // promises
  const kept = S.stats.kept || 0, broke = S.stats.broken || 0;
  if (kept >= 3 && kept > broke) { L.push('Voters remember you as someone who kept your word.'); adj += 20; }
  else if (broke >= 3) { L.push('"Promises, promises" became a meme with your face on it.'); adj -= 15; }
  // the heir and the family name
  if (S.succPick?.heir && S.succPick.k === 'fam' && k === 'term' && o.win) L.push(`The ${sur} name rules on: critics call it a dynasty, supporters call it continuity.`);
  if (k === 'health') L.push('You spent your last years at home, surrounded by family.');
  else L.push(`You wrote a memoir, “${pick(L.length && adj >= 0 ? ['Against All Odds', 'The Long Road', 'Serving the People', 'Unfinished Business'] : ['Misunderstood', 'The Truth About My Presidency', 'Betrayed', 'History Will Judge'])}”, which ${adj >= 0 ? 'became a bestseller' : 'sold poorly'}.`);
  return { lines: L, adj: Math.round(clamp(adj, -300, 150)), succ, D };
}
const _leg7 = legacy;
legacy = function () { return Math.max(0, _leg7() + (S.over && S.over.epi ? S.over.epi.adj : 0)); };
const _se7 = showEnding;
showEnding = function () {
  const o = S.over;
  if (o && !o.epi && !['scenwin', 'scenlose', 'dynend'].includes(o.kind)) {
    o.epi = epilogue(); try { checkAch(); } catch (e) { }
    modalQ = []; modalOpen = false;
    return showModal({ cer: 1, kick: `${S.date.y} and after`, title: 'Life after office', sub: o.epi.succ ? `What became of ${S.name} under ${o.epi.succ}` : '', lines: o.epi.lines, choices: [{ t: 'See your legacy', f: () => showEnding() }] });
  }
  _se7();
  if (o && o.epi && o.epi.adj) {
    const sc = document.querySelector('#modal-card .score');
    if (sc && !document.querySelector('.epi7')) sc.parentElement.insertAdjacentHTML('afterend', `<p class="mut epi7" style="margin:-4px 0 8px;font-size:14px">Life after office: ${o.epi.adj > 0 ? '+' : ''}${o.epi.adj} legacy</p>`);
  }
};

// ---------- 4. monthly front page ----------
const FPKEY = 'pangulo.fp.v1';
const fpOn = () => { try { return localStorage.getItem(FPKEY) !== 'off'; } catch (e) { return true; } };
function fpSnap() { return { a: S.approval, g: S.growth, i: S.infl, fx: S.cbk ? S.cbk.fx : 0, nk: S.news[0] ? S.news[0].d + '|' + S.news[0].t : '' }; }
function fpPaper() {
  const outs = (S.med?.out || []).filter(o => o.k !== 'social' && !o.shut);
  if (!outs.length) return { n: 'The Daily Herald', st: 0 };
  return outs.slice().sort((a, b) => a.st - b.st)[0];
}
const FPK = {
  bad: [['Another blow for the palace', 'Still no answers'], [''], ['Government acts fast', 'Help is on the way']],
  good: [['Critics: too little, too late', 'Credit where it\'s due?'], [''], ['A win for the nation', 'Good news at last']],
  econ: [['Who pays?', 'The bill comes due'], [''], ['Steady hands', 'Building the economy']],
  gov: [['What is the palace hiding?', 'Power play'], [''], ['Getting things done', 'Leadership']],
  elec: [['The race tightens', 'Voters restless'], [''], ['Momentum builds', 'On the trail']],
  misc: [['Meanwhile...'], [''], ['Around the nation']]
};
function fpBuild() {
  const P = S.fp.last, sur = SUR(S.name).toUpperCase(), cur = CURN[S.cid] || 'currency';
  const paper = fpPaper(), sl = paper.st < -3 ? 0 : paper.st > 10 ? 2 : 1;
  const C3 = (h, n, f) => [h, n, f][sl];
  const da = S.approval - P.a, dfx = P.fx ? (P.fx - (S.cbk?.fx || P.fx)) / P.fx * 100 : 0;
  const cand = [];
  if (da <= -3) cand.push([Math.abs(da) * 3, C3(`Public turns on ${sur}`, `${sur} ratings dip to ${S.approval.toFixed(0)}%`, `${sur} steady despite a rough month`), 'gov']);
  if (da >= 3) cand.push([da * 3, C3(`${sur} ratings up, but for how long?`, `${sur} ratings climb to ${S.approval.toFixed(0)}%`, `Nation rallies behind ${sur}`), 'gov']);
  if (S.infl >= 6 && S.infl > P.i) cand.push([S.infl * 1.5, C3('Prices soar, palace shrugs', `Inflation hits ${S.infl.toFixed(1)}%`, 'Government moves to tame prices'), 'econ']);
  if (S.growth < 0) cand.push([12, C3(`Recession: ${sur} economy shrinks`, `Economy contracts ${Math.abs(S.growth).toFixed(1)}%`, 'Tough times, but recovery in sight'), 'econ']);
  else if (S.growth >= 7) cand.push([7, C3('Boom for the rich, crumbs for the rest', `Economy grows ${S.growth.toFixed(1)}%`, `${sur} boom: economy soars ${S.growth.toFixed(1)}%`), 'econ']);
  if (dfx > 4) cand.push([dfx * 2, C3(`${cur} in freefall`, `${cur} slides ${dfx.toFixed(1)}%`, `Exporters cheer a weaker ${cur}`), 'econ']);
  const items = [];
  for (const n of S.news) { if (n.d + '|' + n.t === P.nk || items.length >= 14) break; items.push(n); }
  const W = { bad: 6, good: 5, elec: 6, econ: 4, gov: 3, misc: 2 };
  const who = SUR(S.name);
  const third = t => t.replace(/\.$/, '').replace(/\bYour\b/g, `${who}'s`).replace(/\byour\b/g, `${who}'s`).replace(/\bYou\b/g, who).replace(/\byou\b/g, who);
  items.forEach(n => { const s = (W[n.k] || 2) + (/typhoon|coup|scandal|impeach|protest|IMF|strike|leak|crash|war|virus|charged/i.test(n.t) ? 3 : 0) - (/^(Your|You|Annual|Achievement)/.test(n.t) ? 3 : 0); cand.push([s, third(n.t), FPK[n.k] ? n.k : 'misc', n]); });
  const prevH = S.fp.cur ? S.fp.cur.head.slice(0, 14) : '';
  cand.forEach(c => { if (c[1].slice(0, 14) === prevH) c[0] /= 3; });
  cand.sort((a, b) => b[0] - a[0]);
  const quiet = [0, C3(pick([`Quiet month, but ${sur} still has questions to answer`, `${sur} at ${S.approval.toFixed(0)}%: is that the best we can do?`, 'Where are the reforms?']),
    pick(['A quiet month in the capital', `${sur} at ${S.approval.toFixed(0)}%: what comes next?`, `Economy holds steady at ${S.growth.toFixed(1)}% growth`]),
    pick([`${sur} keeps the country on course`, `Steady at ${S.approval.toFixed(0)}%: the public trusts ${sur}`, `Calm and growing: ${S.growth.toFixed(1)}% and counting`])), 'gov'];
  const top = cand[0] && cand[0][0] >= 4 ? cand[0] : quiet;
  const kick = pick(FPK[top[2]][sl]);
  const side = cand.filter(c => c[3] && c !== top).slice(0, 3).map(c => c[1]);
  const ed = sl === 0 ? pick([`Our view: the ${sysInfo().title.toLowerCase()} has run out of excuses.`, 'Our view: the nation deserves better than this.', `Our view: ${SUR(S.name)} talks, but who is listening?`])
    : sl === 2 ? pick(['Our view: steady leadership in uncertain times.', `Our view: give ${SUR(S.name)} the time to finish the job.`, 'Our view: the critics have nothing better to offer.'])
      : pick(['Our view: the coming months will be telling.', 'Our view: results, not speeches, will decide this presidency.']);
  return { paper: paper.n, sl, head: top[1], kick, side, ed, date: `${MON[S.date.m - 1]} 1, ${S.date.y}`, no: S.fp.no,
    mk: [['Approval', `${S.approval.toFixed(0)}%`, da], ['Growth', `${S.growth.toFixed(1)}%`, S.growth - P.g], ['Inflation', `${S.infl.toFixed(1)}%`, -(S.infl - P.i)], [cur[0].toUpperCase() + cur.slice(1), S.cbk ? S.cbk.fx.toFixed(0) : '–', -dfx]] };
}
function fpHTML(p) {
  const ar = v => v > .05 ? '<span class="good">▲</span>' : v < -.05 ? '<span class="bad">▼</span>' : '•';
  return `<div class="np"><div class="np-mast">${esc(p.paper)}</div><div class="np-meta"><span>${p.date}</span><span>No. ${p.no}</span><span>${['Opposition daily', 'Independent', 'Friendly to the palace'][p.sl]}</span></div>
    ${p.kick ? `<div class="np-kick">${esc(p.kick)}</div>` : ''}<h2 class="np-head">${esc(p.head)}</h2>
    <div class="np-cols"><div><p class="np-ed">${esc(p.ed)}</p>${p.side.length ? `<b class="np-sub">Also inside</b><ul>${p.side.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</div>
    <div class="np-mk"><b class="np-sub">Market watch</b>${p.mk.map(([a, b, d]) => `<div><span>${a}</span><b>${b} ${ar(d)}</b></div>`).join('')}</div></div></div>`;
}
function fpMonthly() {
  if (!S.fp) { S.fp = { last: fpSnap(), no: 1, cur: null }; return; }
  S.fp.no++; S.fp.cur = fpBuild(); S.fp.last = fpSnap();
  if (fpOn() && !S.over && S.day > 40) fpShow(true);
}
function fpShow(auto) {
  const p = S.fp && S.fp.cur; if (!p) return toast('The first front page comes out next month.');
  showModal({ title: 'This month\'s front page', html: fpHTML(p), choices: [{ t: 'Back to work' }, { t: 'Share this front page', f: () => fpShare(p) },
    auto ? { t: 'Stop showing this every month', h: 'You can still read it from the Nation tab', f: () => { try { localStorage.setItem(FPKEY, 'off'); } catch (e) { } toast('Front page turned off. Read it any time from the Nation tab.'); } }
      : { t: fpOn() ? 'Stop showing this every month' : 'Show this every month', f: () => { try { localStorage.setItem(FPKEY, fpOn() ? 'off' : 'on'); } catch (e) { } } }] });
}
ACT.fp = () => fpShow(false);
function fpShare(p) {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  x.fillStyle = '#f4efe2'; x.fillRect(0, 0, W, H); x.fillStyle = '#15130f'; x.textAlign = 'center';
  x.font = '900 92px Archivo, serif'; x.fillText(p.paper, W / 2, 140);
  x.fillRect(60, 170, W - 120, 4); x.fillRect(60, 232, W - 120, 2);
  x.font = '600 28px "Source Sans 3", sans-serif'; x.fillText(`${p.date}  ·  No. ${p.no}  ·  ${['Opposition daily', 'Independent', 'Friendly to the palace'][p.sl]}`, W / 2, 214);
  const wrap = (t, y, size, weight, lh, max) => { x.font = `${weight} ${size}px Archivo, serif`; const w = t.split(' '); let line = '', n = 0; for (const s of w) { const tt = line ? line + ' ' + s : s; if (x.measureText(tt).width > max && line) { x.fillText(line, W / 2, y + n * lh); n++; line = s; } else line = tt; } x.fillText(line, W / 2, y + n * lh); return y + (n + 1) * lh; };
  let y = 310;
  if (p.kick) { x.fillStyle = '#b3261e'; x.font = '700 34px "Source Sans 3", sans-serif'; x.fillText(p.kick.toUpperCase(), W / 2, y); y += 70; x.fillStyle = '#15130f'; }
  y = wrap(p.head.toUpperCase(), y + 30, 84, 900, 92, W - 140);
  x.fillRect(60, y + 4, W - 120, 2); y += 70;
  x.font = 'italic 400 36px "Source Sans 3", serif'; y = (() => { const w = p.ed.split(' '); let line = '', n = 0; for (const s of w) { const tt = line ? line + ' ' + s : s; if (x.measureText(tt).width > W - 200 && line) { x.fillText(line, W / 2, y + n * 46); n++; line = s; } else line = tt; } x.fillText(line, W / 2, y + n * 46); return y + (n + 1) * 46; })();
  y += 30; x.textAlign = 'left';
  p.mk.forEach(([a, b], i) => { const cx = 90 + (i % 2) * 470, cy = y + Math.floor(i / 2) * 110; x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(cx, cy, 430, 90); x.fillStyle = '#15130f'; x.font = '400 28px "Source Sans 3", sans-serif'; x.fillText(a, cx + 20, cy + 36); x.font = '800 40px Archivo, sans-serif'; x.fillText(b, cx + 20, cy + 78); });
  y += 250; x.font = '400 30px "Source Sans 3", sans-serif';
  p.side.slice(0, 3).forEach((s, i) => { const t = s.length > 62 ? s.slice(0, 60) + '…' : s; x.fillText('• ' + t, 90, y + i * 44); });
  if (p.side.length) { x.font = '700 26px "Source Sans 3", sans-serif'; x.fillText('ALSO INSIDE', 90, y - 50); }
  x.textAlign = 'center'; x.fillStyle = '#6b6352'; x.font = '400 26px "Source Sans 3", sans-serif'; x.fillText(`${S.name} · ${C().n} · Pangulo: Nation Builder`, W / 2, H - 50);
  cv.toBlob(b => {
    const f = new File([b], `pangulo-frontpage-${p.no}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: p.head }).catch(() => { });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Front page saved as an image.'); }
  }, 'image/png');
}
function fpCard() {
  const p = S.fp && S.fp.cur; if (!p) return '';
  return `<div class="box np-mini" data-a="fp"><small class="mut">${esc(p.paper)} · ${p.date}</small><b>${esc(p.head)}</b><small class="mut">Tap to read the front page</small></div>`;
}

// ---------- hooks ----------
const _fmig7 = featMigrate;
featMigrate = function () { _fmig7(); ombMigrate(); };
const _fmo7 = featMonthly;
featMonthly = function () {
  _fmo7();
  try { ombMigrate(); ombMonthly(); heirMonthly(); fpMonthly(); } catch (e) { console.error(e); }
};
const _pg7 = paneGov;
paneGov = function () { return _pg7() + heirHTML() + ombHTML(); };
const _po7 = paneOverview;
paneOverview = function () { const h = _po7(), i = h.indexOf('<h3>Situation</h3>'), x = fpCard(); return i < 0 ? h + x : h.slice(0, i) + x + h.slice(i); };
ACH.push(
  ['graft3', 'No one is above the law', 'Let the Ombudsman charge 3 officials.', s => s.omb && s.omb.cases.filter(c => c.end === 'charged').length >= 3],
  ['kingmaker', 'Kingmaker', 'Get your groomed heir elected.', s => s.over && s.over.kind === 'term' && s.over.win && s.succPick && s.succPick.heir],
  ['retire', 'A quiet retirement', 'Leave office with no charges ever filed.', s => s.over && s.over.epi && s.over.epi.D <= 10]
);
document.head.insertAdjacentHTML('beforeend', `<style>
.np{background:#f4efe2;color:#15130f;border-radius:6px;padding:14px 16px;font-family:Georgia,"Times New Roman",serif;box-shadow:inset 0 0 0 1px #d8cfb8}
.np-mast{font:900 30px/1.1 Archivo,Georgia,serif;text-align:center;letter-spacing:-.5px}
.np-meta{display:flex;justify-content:space-between;gap:6px;border-top:3px solid #15130f;border-bottom:1px solid #15130f;margin:6px 0 10px;padding:3px 0;font:600 12px "Source Sans 3",sans-serif;text-transform:uppercase}
.np-kick{color:#b3261e;font:700 13px "Source Sans 3",sans-serif;text-transform:uppercase;letter-spacing:.5px}
.np-head{font:900 26px/1.1 Archivo,Georgia,serif;text-transform:uppercase;margin:2px 0 10px;color:#15130f}
.np-cols{display:grid;grid-template-columns:1.5fr 1fr;gap:14px;border-top:1px solid #15130f;padding-top:8px}
.np-ed{font-style:italic;margin:0 0 8px}.np-sub{font:700 12px "Source Sans 3",sans-serif;text-transform:uppercase}
.np ul{margin:4px 0 0;padding-left:18px;font-size:14px}.np-mk div{display:flex;justify-content:space-between;font-size:14px;border-bottom:1px dotted #b9ae94;padding:3px 0}
.np .good{color:#1b7a3a}.np .bad{color:#b3261e}
.np-mini{cursor:pointer;display:grid;gap:2px;background:#f4efe2;color:#15130f;border:1px solid #d8cfb8}.np-mini b{font:800 16px/1.2 Archivo,Georgia,serif;text-transform:uppercase}
@media (max-width:520px){.np-cols{grid-template-columns:1fr}.np-head{font-size:22px}}
</style>`);
