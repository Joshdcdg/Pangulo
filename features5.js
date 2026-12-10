// Round 2: media & public opinion, protest movements, courts, party factions, local strongmen,
// an intelligence agency, bargaining over bills and advisors who argue. Loaded after features4.js.

const seeds = () => (S.seeds = S.seeds || []);
const takeSeed = k => { const i = seeds().findIndex(s => s.k === k); return i < 0 ? null : seeds().splice(i, 1)[0]; };

// ---------- 1. media & public opinion ----------
const OUTLETS = {
  PHL: [['Bantay TV', 'tv', .45], ['The Daily Bayanihan', 'paper', .2]],
  IDN: [['Nusantara TV', 'tv', .45], ['Harian Merdeka Pos', 'paper', .2]],
  VNM: [['National Broadcaster', 'tv', .5], ['Lao Dong Daily', 'paper', .2]],
  MYS: [['Saluran Satu', 'tv', .4], ['The Straits Herald', 'paper', .25]],
  THA: [['Siam Broadcasting', 'tv', .45], ['Bangkok Morning Post', 'paper', .2]]
};
const MSGS = { econ: 'Jobs and the economy', prices: 'Fighting high prices', crime: 'Law and order', corr: 'Cleaning up government', care: 'Caring for the poor', nation: 'Standing up for the nation' };
function medMigrate() {
  if (S.med) return;
  S.med = { out: (OUTLETS[S.cid] || OUTLETS.PHL).map(([n, k, reach]) => ({ n, k, reach, st: ri(-10, 15), shut: 0 })).concat([{ n: 'Social media', k: 'social', reach: .35, st: 0 }]), msg: 'econ', trend: null, tone: 0, troll: 0 };
}
function concern() {
  const c = C(), cs = { prices: (S.infl - 3) * 8, econ: (S.unemp - c.unemp) * 10 + (4 - S.growth) * 6, crime: (c.idx.order - S.idx.order) * 1.5 + 8, corr: S.scandal * .6 + (S.idx.corr - 40) * .4, care: natPov(S) * .6, nation: S.sea ? (S.sea.t - 40) * .6 : 0 };
  return Object.entries(cs).sort((a, b) => b[1] - a[1])[0][0];
}
function medMonthly() {
  const M = S.med, top = concern();
  M.out.forEach(o => {
    if (o.shut) return;
    const t = (S.approval - 50) * .5 - S.scandal * .4 + (S.idx.press - 50) * (o.k === 'social' ? 0 : .2) + (o.k === 'social' ? M.troll * 8 : 0) + (o.fav || 0);
    o.st = clamp(o.st + (t - o.st) * .1 + rnd(-3, 3), -100, 100); o.fav = (o.fav || 0) * .9;
  });
  M.tone = sum(M.out.filter(o => !o.shut).map(o => o.st * o.reach));
  M.hit = M.msg === top;
  addT('appr', 'media', M.tone * .006 + (M.hit ? .35 : -.05));
  M.troll *= .9;
  if (!pendingEvent && !S.over && Math.random() < .12) mediaTrend();
}
function mediaTrend() {
  const M = S.med, good = Math.random() < .35 + (S.approval - 50) / 200;
  if (good) {
    const tag = pick(['#' + S.name.split(' ').pop() + 'Delivers', '#ProudToBe' + C().n.replace(/\s/g, ''), '#TatayNgBayan'.replace('Tatay', S.cid === 'PHL' ? 'Tatay' : 'Father').replace('NgBayan', S.cid === 'PHL' ? 'NgBayan' : 'OfTheNation')]);
    news(`${tag} is trending after a clip of you helping flood victims.`, 'good'); addT('appr', 'media', 1); M.out[M.out.length - 1].st += 10;
    return;
  }
  const fake = Math.random() < .5;
  showModal({ ev: 1, title: fake ? 'A wave of fake news' : 'A damaging hashtag trends', text: fake ? 'Doctored videos claim you are secretly ill and hiding billions abroad. Millions have shared them.' : `#${S.name.split(' ').pop()}Resign trends for two days after a clumsy remark at a press briefing.`,
    choices: [
      { t: 'Debunk it with facts', h: '−6 PC, slowly works', f: () => { if (needPC(6)) { M.out.forEach(o => o.st += 4); } } },
      { t: 'Ignore it', h: 'It fades, maybe', f: () => { addT('appr', 'media', -1); } },
      { t: 'Unleash paid online defenders', h: 'Works fast. Confidential funds, risky', f: () => { const c = g100(.003); if (S.cf.bal >= c) { S.cf.bal -= c; S.cf.used += c; S.cf.heat += 5; M.troll += 1; addT('appr', 'media', 1); } else toast('Not enough in the confidential funds.'); } },
      ...(fake ? [{ t: 'Push an anti-fake-news law', h: 'Press freedom ↓, courts may object', f: () => { S.idx.press -= 3; addCase('fakelaw', 'Anti-fake-news order', 'Free-speech groups challenge your crackdown on "fake news".', 'speech'); } }] : [])] });
}
ACT.msg = k => { S.med.msg = k; toast(`Message: ${MSGS[k]}`); };
ACT.media = v => {
  const [i, a] = v.split('|'); const o = S.med.out[+i];
  if (a === 'int') { if (!needPC(4)) return; o.fav = (o.fav || 0) + 15; S.cds['int' + i] = S.day + 60; toast(`Exclusive interview with ${o.n}.`); }
  if (a === 'ads') { spend(g100(.01)); o.fav = (o.fav || 0) + 10; toast(`Government ads placed with ${o.n}.`); }
  if (a === 'press') { o.fav = (o.fav || 0) + 25; S.idx.press -= 3; S.scandal += 3; grp('youth', -2); addCase('tax' + i, `Tax case against ${o.n}`, `${o.n} says your tax case is political harassment.`, 'speech'); news(`Tax authorities go after the owners of ${o.n}.`, 'bad'); }
  if (a === 'shut') confirmModal(`Shut down ${o.n}?`, 'Your allies refuse to renew its franchise. Thousands lose their jobs; press freedom groups and the young will be furious, and the courts may step in.', () => {
    o.shut = 1; S.idx.press -= 10; grp('youth', -8); S.scandal += 8; S.regions[0].unrest += 6; seeds().push({ k: 'shut', d: S.day, x: o.n });
    addCase('shut' + i, `${o.n} franchise case`, `${o.n} asks the Supreme Court to let it back on air.`, 'speech', () => { o.shut = 0; o.st = -40; });
    news(`${o.n} goes off the air after its franchise is denied.`, 'bad'); tl(`Shut down ${o.n}`, 'gov'); render();
  });
};
function mediaHTML() {
  const M = S.med, top = concern();
  return sec('media', 'Media & public opinion', `<p class="mut" style="font-size:14px">Coverage shapes approval month after month. Pick a message each month: matching what people worry about most works best. Right now they worry most about <b>${MSGS[top].toLowerCase()}</b>.</p>
    <div class="field"><span>Message of the month</span><div class="seg wrap">${Object.entries(MSGS).map(([k, n]) => `<button data-a="msg" data-x="${k}" class="${M.msg === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    ${M.out.map((o, i) => `<div class="row"><div class="l"><b>${esc(o.n)}</b> ${o.shut ? '<span class="pill rival">Off the air</span>' : `<span class="pill ${o.st > 15 ? 'ally' : o.st < -15 ? 'rival' : ''}">${o.st > 15 ? 'Friendly' : o.st < -15 ? 'Hostile' : 'Neutral'}</span>`}
      <small>${o.k === 'social' ? 'Feeds and group chats. Fast, wild and hard to control.' : `${Math.round(o.reach * 100)}% of the audience`}</small></div>
      ${o.shut || o.k === 'social' ? '' : `<div class="btns"><button class="btn" data-a="media" data-x="${i}|int" ${cd('int' + i) || S.pc < 4 ? 'disabled' : ''}>Interview · 4 PC</button><button class="btn" data-a="media" data-x="${i}|ads">Buy ads · ${fm(g100(.01))}</button><button class="btn" data-a="media" data-x="${i}|press">Pressure the owners</button><button class="btn" data-a="media" data-x="${i}|shut">Shut it down</button></div>`}</div>`).join('')}`,
    `coverage ${M.tone > 5 ? 'positive' : M.tone < -5 ? 'negative' : 'mixed'}${M.hit ? ' · message lands' : ''}`);
}

// ---------- 2. protest movements ----------
const DEMANDS = {
  imf: ['Workers Against Austerity', 'labor', 'End the IMF austerity', () => { if (S.imf) { S.imf = null; S.cds.imf = S.day + 720; S.cbk.fx *= .95; news('You walk away from the IMF program.', 'econ'); } else S.spend += .5; }],
  priv: ['Save Our Companies', 'labor', 'Reverse the privatization', s => { const x = S.soe.find(o => o.n === s.x); if (x && !x.own) { spend(g100(x.val) * 1.1); x.own = 1; x.eff = 50; } }],
  mega: ['Stop the Project Alliance', 'youth', 'Cancel the project', s => { const m = (S.mega || []).find(m => MEGA[m.id][0] === s.x && !m.done); if (m) { m.pause = 1; m.cancel = 1; } }],
  demol: ['Homes Not Demolitions', 'labor', 'Rehouse evicted families', () => spend(g100(.08))],
  cf: ['Transparency Now', 'youth', 'Abolish the confidential funds', () => { S.cf.lvl = 0; S.cf.bal = 0; }],
  shut: ['Free Press Coalition', 'youth', 'Restore the shuttered network', s => { const o = S.med.out.find(o => o.n === s.x); if (o) { o.shut = 0; S.idx.press += 5; } }],
  wages: ['Living Wage Movement', 'labor', 'Raise the minimum wage', () => { grp('labor', 8); grp('business', -6); addT('infl', 'wage', .3); }],
  farm: ['Farmers\' Caravan', 'farmers', 'Fair prices and subsidies', () => { spend(g100(.1)); grp('farmers', 8); }],
  prices: ['Lower Prices Now', 'labor', 'Freeze prices of basic goods', () => { S.eos.pricefreeze = 1; computeMods(); }],
  students: ['Student Strike', 'youth', 'Free tuition and jobs for graduates', () => { spend(g100(.06)); grp('youth', 8); }]
};
function movMonthly() {
  const L = (S.mov = S.mov || []);
  const spawn = (k, s) => { if (L.length < 3 && !L.some(m => m.k === k)) { const D = DEMANDS[k]; L.push({ k, n: D[0], size: ri(12, 25), m0: S.day, s: s || {}, lead: personName(), back: Math.random() < .35 ? 'opp' : null, known: 0 }); news(`A new movement, ${D[0]}, takes to the streets: "${D[2]}!"`, 'bad'); } };
  ['imf', 'priv', 'mega', 'demol', 'cf', 'shut'].forEach(k => { const s = seeds().find(x => x.k === k); if (s && Math.random() < .5) { takeSeed(k); spawn(k, s); } });
  if (S.groups.labor < 32 && Math.random() < .08) spawn('wages');
  if ((S.groups.farmers ?? 50) < 32 && Math.random() < .08) spawn('farm');
  if (S.infl > 6 && Math.random() < .1) spawn('prices');
  if (S.groups.youth < 30 && Math.random() < .07) spawn('students');
  L.forEach(m => {
    const D = DEMANDS[m.k], mood = S.groups[D[1]] ?? 50;
    m.size = clamp(m.size + (55 - mood) * .06 + (50 - S.approval) * .05 + (m.back ? 1 : 0) + (S.med.tone < -10 ? 1 : 0) + rnd(-2, 2) - (m.known && m.disc ? 3 : 0), 0, 100);
    if (m.size > 40) S.regions[0].unrest += (m.size - 40) * .03;
    if (m.size > 30) addT('appr', 'protest', -(m.size - 30) * .02);
  });
  S.mov = L.filter(m => m.size > 3 || (news(`${m.n} has fizzled out.`, 'gov'), false));
}
ACT.mov = v => {
  const [i, a] = v.split('|'); const m = S.mov[+i]; if (!m) return; const D = DEMANDS[m.k];
  if (a === 'talk') { if (!needPC(10)) return; m.size *= .6; grp(D[1], 3); news(`You meet ${m.lead} of ${m.n}. Tempers cool.`, 'gov'); }
  if (a === 'give') { D[3](m.s); m.size = 0; grp(D[1], 6); S.pc = Math.max(0, S.pc - 5); news(`You give in to ${m.n}: ${D[2].toLowerCase()}.`, 'gov'); tl(`Conceded to ${m.n}`, 'gov'); }
  if (a === 'police') {
    const bad = Math.random() < .25 + m.size / 300;
    m.size *= bad ? 1.3 : .4; S.regions[0].unrest += bad ? 10 : 2; S.idx.press -= 1;
    if (bad) { S.scandal += 10; addAppr(-3); seeds().push({ k: 'violent', d: S.day, x: m.n }); addCase('disp' + m.m0, `Dispersal of ${m.n}`, 'Rights lawyers sue over the violent dispersal of protesters.', 'rights'); news(`Police violently disperse ${m.n}; protesters are hurt. Outrage spreads.`, 'bad'); }
    else news(`Police clear the ${m.n} camp.`, 'sec');
  }
  if (a === 'disc') { m.disc = 1; m.size *= .7; S.med.out.forEach(o => o.st += 2); news(`Intelligence reveals ${m.n} is funded by the opposition. Its support drains.`, 'gov'); }
  S.mov = S.mov.filter(x => x.size > 3);
};
function movHTML() {
  const L = S.mov || []; if (!L.length) return '';
  return `<div class="box"><b>Protest movements</b>${L.map((m, i) => { const D = DEMANDS[m.k]; return `<div class="row"><div class="l"><b>${esc(m.n)}</b> <small class="mut">led by ${esc(m.lead)}</small><small>Demand: "${D[2]}"${m.known ? (m.back ? ' · secretly funded by the opposition' : ' · grassroots, no hidden backers') : ''}</small><div class="bar2"><span>Size</span>${meter(m.size, m.size > 50 ? 'r' : '')}<span>${m.size.toFixed(0)}</span></div>
    <div class="btns"><button class="btn" data-a="mov" data-x="${i}|talk" ${S.pc < 10 ? 'disabled' : ''}>Negotiate · 10 PC</button><button class="btn" data-a="mov" data-x="${i}|give">Give in</button><button class="btn" data-a="mov" data-x="${i}|police">Disperse</button>${m.known && m.back && !m.disc ? `<button class="btn" data-a="mov" data-x="${i}|disc">Expose the backers</button>` : ''}</div></div></div>`; }).join('')}</div>`;
}

// ---------- 3. courts ----------
const CSIZE = { PHL: 15, IDN: 9, VNM: 7, MYS: 9, THA: 9 };
function courtMigrate() {
  if (S.court) return;
  S.court = { j: Array.from({ length: CSIZE[S.cid] || 9 }, () => ({ n: personName(), l: Math.random() < .2 ? 1 : Math.random() < .6 ? 0 : -1, yrs: ri(1, 14) })), cases: [] };
}
const courtLean = () => sum(S.court.j.map(j => j.l)) / S.court.j.length; // -1 hostile .. +1 friendly
function addCase(id, n, d, kind, undo) {
  if (!S.court || S.court.cases.some(c => c.id === id)) return;
  S.court.cases.push({ id, n, d, kind, days: ri(90, 240), push: 0 });
  if (undo) (S.caseUndo = S.caseUndo || {})[id] = 1;
  CASEFX[id] = undo || CASEFX[id];
  news(`Supreme Court case filed: ${n}.`, 'gov');
}
const CASEFX = {};
function caseUndo(c) {
  if (CASEFX[c.id]) return CASEFX[c.id]();
  if (c.id.startsWith('law_')) { const id = c.id.slice(4); if (S.laws.includes(id)) { S.laws = S.laws.filter(x => x !== id); S.bills[id] = { st: 'struck' }; computeMods(); } }
  if (c.id.startsWith('eo_')) { delete S.eos[c.id.slice(3)]; computeMods(); }
  if (c.id === 'fakelaw') S.idx.press += 3;
  if (c.id.startsWith('tax')) S.idx.press += 2;
  if (c.id === 'cha') { S.tmp.appr -= 3; }
  if (c.id === 'wiretap') { S.scandal += 10; }
}
function courtMonthly() {
  const K = S.court;
  K.j.forEach(j => { j.yrs -= 1 / 12; });
  const ret = K.j.findIndex(j => j.yrs <= 0);
  if (ret >= 0 && !pendingEvent && !S.over) appointJustice(ret);
  K.cases.forEach(c => { c.days -= 30; });
  K.cases.filter(c => c.days <= 0).forEach(c => {
    const p = clamp(.5 + courtLean() * .35 + c.push * .01 - (c.kind === 'rights' ? .1 : 0) + (S.approval - 50) * .004, .08, .92);
    const win = Math.random() < p;
    if (win) { news(`The Supreme Court sides with your government in: ${c.n}.`, 'good'); tl(`Court win: ${c.n}`, 'gov'); }
    else { caseUndo(c); addAppr(-1); S.pc = Math.max(0, S.pc - 5); news(`The Supreme Court rules against you in: ${c.n}.`, 'bad'); tl(`Court loss: ${c.n}`, 'gov'); }
  });
  K.cases = K.cases.filter(c => c.days > 0);
}
function appointJustice(i) {
  const old = S.court.j[i];
  showModal({ ev: 1, title: 'A Supreme Court seat opens', text: `Justice ${old.n} retires. Your appointment will sit on the court for years and decide cases against your government.`, choices: [
    { t: 'Appoint a loyal ally', h: 'Friendlier court; youth and lawyers ↓', f: () => { S.court.j[i] = { n: personName(), l: 1, yrs: ri(8, 16), mine: 1 }; grp('youth', -2); S.idx.press -= .5; } },
    { t: 'Appoint a respected jurist', h: 'Independent; trust ↑', f: () => { S.court.j[i] = { n: personName(), l: 0, yrs: ri(8, 16), mine: 1 }; S.trust = clamp((S.trust || 50) + 3, 0, 100); } },
    { t: 'Let the Judicial Council choose', h: 'Could be anyone', f: () => { S.court.j[i] = { n: personName(), l: pick([-1, 0, 0, 1]), yrs: ri(8, 16) }; } }] });
}
ACT.casepush = id => { const c = S.court.cases.find(c => c.id === id); if (c && needPC(8)) { c.push += 15; toast('The Solicitor General argues hard.'); } };
function courtHTML() {
  const K = S.court, al = K.j.filter(j => j.l > 0).length, ho = K.j.filter(j => j.l < 0).length;
  return sec('court', 'Supreme Court', `<p class="mut" style="font-size:14px">${K.j.length} justices: <b>${al}</b> friendly, <b>${K.j.length - al - ho}</b> independent, <b>${ho}</b> hostile. You appoint a replacement whenever one retires.</p>
    ${K.cases.length ? K.cases.map(c => `<div class="row"><div class="l"><b>${esc(c.n)}</b><small>${esc(c.d)} Ruling in about ${Math.max(1, Math.round(c.days / 30))} months.</small></div><button class="btn" data-a="casepush" data-x="${c.id}" ${S.pc < 8 ? 'disabled' : ''}>Argue hard · 8 PC</button></div>`).join('') : '<p class="mut">No cases against the government right now.</p>'}`,
    K.cases.length ? `${K.cases.length} case${K.cases.length > 1 ? 's' : ''} pending` : `${al} friendly of ${K.j.length}`);
}

// ---------- 4. factions in your party ----------
const FACT = [['Reformists', -.3, 'reform'], ['Old guard', .6, 'patron'], ['Populists', -1, 'pop']];
function factMigrate() {
  if (S.fact) return;
  const w = [ri(20, 40), ri(25, 45), ri(20, 40)], t = sum(w);
  S.fact = FACT.map(([n, ide, k], i) => ({ n, ide, k, str: w[i] / t * 100, mood: ri(50, 70), lead: personName(), amb: ri(2, 9), post: 0 }));
  S.conv = mo() + 30;
}
function factMonthly() {
  S.fact.forEach(f => {
    let t = 55 + (S.approval - 50) * .4 - Math.abs(f.ide - S.parties[0].ide) * 8 + (f.post ? 10 : 0);
    if (f.k === 'reform') t -= (S.idx.corr - C().idx.corr) * .6 + (S.cf.heat > 10 ? 6 : 0);
    if (f.k === 'patron') t += S.soe.filter(x => x.crony && x.own).length * 3 + (S.cf.lvl ? 4 : 0) - (S.laws.includes('antidyn') ? 15 : 0);
    if (f.k === 'pop') t += (S.groups.labor - 50) * .3 - (S.imf ? 15 : 0);
    f.mood = clamp(f.mood + (t - f.mood) * .08 + rnd(-1, 1), 0, 100);
    f.str = clamp(f.str + rnd(-.5, .5) + (f.mood < 45 ? f.amb * .05 : 0) - (f.mood > 70 ? .1 : 0), 8, 70);
  });
  const tot = sum(S.fact.map(f => f.str)); S.fact.forEach(f => f.str = f.str / tot * 100);
  if (mo() >= S.conv && !pendingEvent && !S.over) convention();
}
function convention() {
  S.conv = mo() + 36;
  const sup = sum(S.fact.map(f => f.str * f.mood / 100));
  const rival = S.fact.slice().sort((a, b) => (b.str * b.amb * (100 - b.mood)) - (a.str * a.amb * (100 - a.mood)))[0];
  const challenge = sup < 55 && rival.amb >= 5;
  if (!challenge) { news(`Your party's national convention re-elects you as party leader. Support ${sup.toFixed(0)}%.`, 'gov'); S.pc += 5; return; }
  showModal({ ev: 1, title: 'Leadership challenge at the party convention', text: `${rival.lead}, leader of the ${rival.n.toLowerCase()} (${rival.str.toFixed(0)}% of delegates), challenges you for the party leadership. Your estimated support among delegates is ${sup.toFixed(0)}%.`, choices: [
    { t: 'Work the delegates', h: '−20 PC, support ↑', f: () => { if (needPC(20)) S.fact.forEach(f => f.mood += 10); convVote(rival); } },
    { t: 'Offer them a top cabinet post', h: 'Their faction is satisfied', f: () => { rival.post = 1; rival.mood += 25; convVote(rival); } },
    { t: 'Let the delegates decide', h: `About ${sup.toFixed(0)}% support`, f: () => convVote(rival) }] });
}
function convVote(rival) {
  const sup = sum(S.fact.map(f => f.str * f.mood / 100)) + rnd(-5, 5);
  if (sup >= 48) { news(`You beat back ${rival.lead}'s challenge with ${clamp(sup + 5, 50, 80).toFixed(0)}% of delegates.`, 'good'); tl(`Survived a party leadership challenge from ${rival.lead}`, 'gov'); rival.amb -= 2; return; }
  tl(`Lost the party leadership to ${rival.lead}`, 'gov');
  if (sysInfo().parl) return endGame('party', `${rival.lead} won your party's leadership contest, and with it the post of ${sysInfo().title}.`);
  const P = S.parties[0], loss = Math.round((P.seats.house || 0) * rival.str / 250);
  const op = party(oppParty()); P.seats.house -= loss; if (op) op.seats.house += loss;
  S.pc = Math.max(0, S.pc - 25); addAppr(-2);
  news(`${rival.lead} takes over your party. ${loss} lawmakers follow the new leader into opposition.`, 'bad');
  rival.mood = 40; S.fact.forEach(f => f.mood = Math.max(f.mood, 45));
}
ACT.fact = v => {
  const [i, a] = v.split('|'); const f = S.fact[+i];
  if (a === 'meet') { if (!needPC(6)) return; f.mood += 10; S.cds['fm' + i] = S.day + 60; }
  if (a === 'post') { f.post = 1; f.mood += 20; S.fact.forEach((g, j) => { if (j !== +i) g.mood -= 6; }); news(`${f.lead} of the ${f.n.toLowerCase()} joins the cabinet.`, 'gov'); }
  if (a === 'purge') confirmModal(`Purge the ${f.n.toLowerCase()}?`, 'You strip their leaders of party posts. If it works, they lose influence; if not, they may walk out and take lawmakers with them.', () => {
    if (Math.random() < .5) { f.str *= .5; f.mood = 20; news(`You purge the ${f.n.toLowerCase()} from party leadership.`, 'gov'); }
    else { const P = S.parties[0], loss = Math.round((P.seats.house || 0) * f.str / 200); P.seats.house -= loss; const op = party(oppParty()); if (op) op.seats.house += loss; f.str *= .4; news(`The ${f.n.toLowerCase()} walk out; ${loss} lawmakers defect.`, 'bad'); }
    render();
  });
};
function factHTML() {
  return sec('fact', 'Factions in your party', `<p class="mut" style="font-size:14px">Reformists hate graft, the old guard wants patronage, populists want spending for workers. Unhappy, ambitious factions challenge you at the party convention (next: ${MON[(S.conv - 1) % 12]} ${Math.floor((S.conv - 1) / 12)}).</p>
    ${S.fact.map((f, i) => `<div class="row"><div class="l"><b>${f.n}</b> <small class="mut">${f.str.toFixed(0)}% of delegates · led by ${esc(f.lead)}${f.amb >= 7 ? ' (ambitious)' : ''}${f.post ? ' · in cabinet' : ''}</small><div class="bar2"><span>Mood</span>${meter(f.mood, f.mood < 35 ? 'r' : f.mood > 65 ? 'g' : '')}<span>${f.mood.toFixed(0)}</span></div>
      <div class="btns"><button class="btn" data-a="fact" data-x="${i}|meet" ${cd('fm' + i) || S.pc < 6 ? 'disabled' : ''}>Meet them · 6 PC</button>${f.post ? '' : `<button class="btn" data-a="fact" data-x="${i}|post">Give their leader a post</button>`}<button class="btn" data-a="fact" data-x="${i}|purge">Purge</button></div></div></div>`).join('')}`,
    `support ${sum(S.fact.map(f => f.str * f.mood / 100)).toFixed(0)}%`);
}

// ---------- 5. local strongmen ----------
function clanMigrate() {
  if (S.clans) return;
  S.clans = {};
  S.regions.forEach(r => { if (Math.random() < .45) S.clans[r.id] = { n: personName(r.mus).split(' ').pop(), pow: ri(30, 80), army: Math.random() < .4, seen: 0, rel: ri(-30, 40) }; });
}
function clanMonthly() {
  Object.entries(S.clans).forEach(([rid, c]) => {
    const r = reg(rid); if (!r) return;
    c.rel = clamp(c.rel + (((r.gov.p === 'you' || party(r.gov.p)?.coal) ? 15 : -10) + (S.laws.includes('antidyn') ? -30 : 0) - c.rel) * .03, -100, 100);
    r.boost += c.rel * c.pow / 4000;
    if (c.army) { r.unrest += c.pow / 400; if (c.rel < -30 && Math.random() < .02) { r.unrest += 6; news(`Gunmen linked to the ${c.n} clan kill a rival's supporters in ${r.n}.`, 'bad'); } }
    r.gov.dyn = r.gov.dyn || c.pow > 60;
    if (c.pow < 8) { delete S.clans[rid]; news(`The ${c.n} clan's grip on ${r.n} is broken.`, 'good'); }
  });
}
ACT.clan = v => {
  const [rid, a] = v.split('|'); const c = S.clans[rid], r = reg(rid); if (!c) return;
  if (a === 'deal') { if (!needPC(8)) return; c.rel += 30; S.corrBase += .3; c.pow += 3; news(`You reach an understanding with the ${c.n} clan of ${r.n}.`, 'gov'); }
  if (a === 'disarm') {
    if (!c.army) return;
    const ok = Math.random() < .45 + S.mil.army / 200;
    if (ok) { c.army = false; c.pow -= 20; c.rel -= 25; addAppr(1.5); r.unrest -= 5; news(`Soldiers disarm the ${c.n} clan's private army in ${r.n}.`, 'sec'); tl(`Disarmed the ${c.n} private army`, 'sec'); }
    else { r.unrest += 12; S.scandal += 4; c.rel -= 40; news(`A raid on the ${c.n} clan in ${r.n} turns into a firefight. Civilians are hurt.`, 'bad'); }
  }
  if (a === 'charge') { if (!needPC(12)) return; c.rel -= 50; addCase('clan' + rid, `People v. the ${c.n} clan`, `Prosecutors charge the ${c.n} family with murder and plunder.`, 'crime', () => { c.pow += 10; }); c.pow -= 15; S.idx.corr -= .5; }
};
function clanHTML(rid) {
  const c = S.clans[rid]; if (!c) return '';
  return `<div class="box"><b>The ${esc(c.n)} clan</b> <span class="pill ${c.rel > 20 ? 'ally' : c.rel < -20 ? 'rival' : ''}">${c.rel > 20 ? 'Allied' : c.rel < -20 ? 'Hostile' : 'Wary'}</span>
    <p class="mut" style="font-size:14px;margin:4px 0">They control local jobs, votes and police. Power ${c.pow.toFixed(0)}/100.${c.army ? c.seen ? ' Keeps a <b>private army</b>.' : '' : ''} Allied clans deliver votes; hostile ones block you and stir trouble.</p>
    <div class="btns"><button class="btn" data-a="clan" data-x="${rid}|deal" ${S.pc < 8 ? 'disabled' : ''}>Make a deal · 8 PC</button>${c.army && c.seen ? `<button class="btn" data-a="clan" data-x="${rid}|disarm">Disarm their army</button>` : ''}<button class="btn" data-a="clan" data-x="${rid}|charge" ${S.pc < 12 ? 'disabled' : ''}>Prosecute · 12 PC</button></div></div>`;
}

// ---------- 6. intelligence agency ----------
function intelMigrate() { if (!S.intel) S.intel = { n: personName(), comp: ri(4, 8), pts: 20, lvl: 1, heat: 0, rep: [] }; }
function intelMonthly() {
  const I = S.intel;
  I.pts = clamp(I.pts + [1, 3, 6][I.lvl] * (.6 + I.comp * .08), 0, 100);
  if (I.lvl) spend(g100([0, .01, .03][I.lvl]) / 12);
  I.heat = Math.max(0, I.heat * .98 - .05);
  if (I.heat > 10 && Math.random() < I.heat / 300 && !pendingEvent && !S.over) {
    I.heat *= .3; S.scandal += 15; addAppr(-2); seeds().push({ k: 'spy', d: S.day });
    addCase('wiretap', 'Illegal surveillance case', 'A whistleblower reveals your agency spied on opposition politicians and journalists.', 'rights');
    showModal({ ev: 1, title: 'Spying scandal', text: 'A whistleblower leaks files showing the intelligence agency wiretapped opposition leaders and journalists.', choices: [
      { t: `Fire the director, ${I.n}`, h: 'Scandal eases; agency weaker for a while', f: () => { I.n = personName(); I.t = 0; I.comp = ri(3, 7); I.pts = 0; S.scandal -= 6; } },
      { t: 'Deny everything', h: 'Risky', f: () => { S.scandal += Math.random() < .5 ? 8 : -4; } }] });
  }
}
const REPORTS = {
  coup: ['Is the military plotting?', 15, () => {
    const risk = S.mil.loyalty < 35 ? 'high' : S.mil.loyalty < 50 ? 'moderate' : 'low';
    return [`Coup risk is <b>${risk}</b>. ${risk !== 'low' ? `A group of colonels around General ${personName()} is sounding out commanders.` : 'The officer corps is grumbling but loyal.'}`, risk !== 'low' ? [['Reshuffle the commanders', () => { S.loyB += 10; grp('military', -2); }], ['Raise military pay', () => { spend(g100(.05)); S.loyB += 6; grp('military', 6); }]] : []];
  }],
  clans: ['Which clans keep private armies?', 10, () => {
    const L = Object.entries(S.clans).filter(([, c]) => c.army); L.forEach(([, c]) => c.seen = 1);
    return [L.length ? `Private armies found: ${L.map(([rid, c]) => `the ${esc(c.n)} clan in ${esc(reg(rid).n)}`).join('; ')}. You can now move against them from the Region tab.` : 'No private armies of note.', []];
  }],
  protest: ['Who is behind the protests?', 8, () => {
    (S.mov || []).forEach(m => m.known = 1);
    return [(S.mov || []).length ? (S.mov || []).map(m => `${esc(m.n)}: ${m.back ? '<b>secretly funded by the opposition</b>' : 'genuine grassroots anger'}`).join('<br>') : 'No major movements to investigate.', []];
  }],
  party: ['Is anyone plotting against me in the party?', 8, () => {
    const r = S.fact.slice().sort((a, b) => (b.amb * (100 - b.mood)) - (a.amb * (100 - a.mood)))[0];
    return [`${esc(r.lead)} of the ${r.n.toLowerCase()} is ${r.amb >= 6 && r.mood < 50 ? '<b>counting delegates for a challenge</b>' : 'loyal for now'}.`, r.amb >= 6 && r.mood < 50 ? [[`Offer ${r.lead} a cabinet post`, () => { r.post = 1; r.mood += 25; }]] : []];
  }],
  opp: ['What is the opposition planning?', 12, () => {
    return [`${esc(S.opp ? S.opp.n : 'The opposition')} is preparing an attack on ${pick(['your confidential funds', 'rising prices', 'your family', 'a stalled megaproject', 'your foreign policy'])}. Forewarned, your team prepares answers.`, [['Pre-empt with a speech', () => { if (S.opp) S.opp.pop -= 3; addAppr(.5); }]]];
  }]
};
ACT.intel = k => {
  const I = S.intel, R = REPORTS[k]; if (I.pts < R[1]) return toast('Not enough intelligence capacity yet.');
  I.pts -= R[1]; const [txt, acts] = R[2]();
  showModal({ title: `Intelligence report: ${R[0].toLowerCase()}`, html: `<p>${txt}</p><p class="mut" style="font-size:13px">From Director ${esc(I.n)}. Reliability ${I.comp >= 7 ? 'high' : I.comp >= 5 ? 'fair' : 'shaky'}.</p>`, choices: acts.map(([t, f]) => ({ t, f })).concat([{ t: 'Noted' }]) });
};
ACT.covert = k => {
  const I = S.intel;
  if (k === 'tap') { if (I.pts < 15) return toast('Not enough capacity.'); I.pts -= 15; I.heat += 8 * SPYTYPES[I.t || 0][2]; if (S.opp) S.opp.pop -= 4; news('Embarrassing details about the opposition leak to the press.', 'gov'); }
  if (k === 'plant') { if (I.pts < 10) return toast('Not enough capacity.'); I.pts -= 10; I.heat += 4 * SPYTYPES[I.t || 0][2]; S.med.out.forEach(o => o.st += 4); }
};
ACT.intlvl = x => { S.intel.lvl = +x; };
// director types: [label, competence range, leak multiplier, description]
const SPYTYPES = [
  ['Career intelligence officer', [7, 9], 1, 'Most reliable reports; by the book'],
  ['Political loyalist', [3, 6], .6, 'Covers up leaks, but reports are shaky and critics cry foul'],
  ['Retired general', [5, 7], 1, 'Calms the barracks; good on coup plots']];
ACT.intappoint = () => {
  const I = S.intel;
  showModal({ title: 'Appoint an intelligence director', html: `<p>Replacing ${esc(I.n)} costs 10 political capital and resets the agency's capacity by half while the new director settles in.</p>`,
    choices: SPYTYPES.map(([t, c, , d], i) => { const nm = personName(); return { t: `${nm} · ${t}`, h: d, f: () => {
      if (!needPC(10)) return; I.n = nm; I.t = i; I.comp = ri(c[0], c[1]); I.pts *= .5;
      if (i === 1) { S.scandal += 2; grp('youth', -2); }
      if (i === 2) { S.loyB = (S.loyB || 0) + 5; grp('military', 3); }
      news(`${I.n} named intelligence director (${t.toLowerCase()}).`, 'gov'); tl(`New intelligence director: ${I.n}`, 'gov');
    } }; }).concat([{ t: 'Keep the current director' }]) });
};
function intelHTML() {
  const I = S.intel;
  return sec('intel', 'Intelligence agency', `<p class="mut" style="font-size:14px">Director <b>${esc(I.n)}</b> · ${SPYTYPES[I.t || 0][0].toLowerCase()} · competence ${I.comp}. Reports cost capacity, which rebuilds each month. Covert operations work, but if they leak you face a scandal and a court case.</p>
    <div class="field"><span>Budget</span><div class="seg">${['Minimal', 'Normal', 'Expanded'].map((n, i) => `<button data-a="intlvl" data-x="${i}" class="${I.lvl === i ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="bar2"><span>Capacity</span>${meter(I.pts, 'g')}<span>${I.pts.toFixed(0)}</span></div>
    <h3>Ask for a report</h3><div class="btns">${Object.entries(REPORTS).map(([k, R]) => `<button class="btn" data-a="intel" data-x="${k}" ${I.pts < R[1] ? 'disabled' : ''}>${R[0]} · ${R[1]}</button>`).join('')}</div>
    <h3>Covert operations</h3><div class="btns"><button class="btn" data-a="covert" data-x="tap" ${I.pts < 15 ? 'disabled' : ''}>Wiretap the opposition · 15</button><button class="btn" data-a="covert" data-x="plant" ${I.pts < 10 ? 'disabled' : ''}>Plant friendly stories · 10</button></div>
    <div class="btns"><button class="btn" data-a="intappoint" ${S.pc < 10 ? 'disabled' : ''}>Replace the director · 10 PC</button></div>
    ${I.heat > 6 ? `<p class="bad" style="font-size:14px">Leak risk is rising (${I.heat.toFixed(0)}).</p>` : ''}`, `capacity ${I.pts.toFixed(0)}`);
}

// ---------- 7. bargaining over bills ----------
const _billOpp5 = billOpp;
billOpp = function (id) { const o = _billOpp5(id), B = (S.barg || {})[id]; if (B) Object.entries(B.o).forEach(([k, v]) => o[k] = (o[k] || 0) + v); return o; };
const _cm5 = computeMods;
computeMods = function () {
  _cm5();
  Object.entries(S.lawK || {}).forEach(([id, k]) => {
    if (!S.laws.includes(id)) return; const b = BILLS.find(x => x.id === id); if (!b) return; const md = b.mods || {};
    ['growth', 'infl', 'pov', 'rev', 'spend', 'ins', 'mil'].forEach(x => S.mods[x] -= (md[x] || 0) * (1 - k));
    Object.entries(md.idx || {}).forEach(([x, v]) => S.mods.idx[x] -= v * (1 - k));
  });
};
function bargModal(id) {
  const B = BILLS.find(b => b.id === id), st = S.bills[id]; if (!B || !st) return;
  const bg = (S.barg = S.barg || {})[id] = S.barg[id] || { o: {}, n: 0 };
  const ch = st.st, yes = forecast(ch, billIde(id), billOpp(id), st.lobby || 0);
  const ps = S.parties.filter(p => p.id !== 'you' && (p.seats[ch] || 0) > 0).sort((a, b) => (b.seats[ch] || 0) - (a.seats[ch] || 0)).slice(0, 4);
  if (bg.n >= 3) return toast('You have already cut three deals on this bill.');
  showModal({ title: `Bargain for the ${B.n}`, html: `<p>Forecast in the ${esc(S.chambers.find(c => c.id === ch).n)}: <b>${pct(yes * 100, 0)}</b>. You can strike up to three deals (${3 - bg.n} left).</p>`,
    choices: [
      ...ps.slice(0, 2).map(p => ({ t: `Pork projects for ${p.n}'s districts`, h: `−${fm(g100(.03))}, ${p.n} support ↑`, f: () => { spend(g100(.03)); bg.o[p.id] = (bg.o[p.id] || 0) + 16; S.corrBase += .15; bg.n++; } })),
      { t: 'Water the bill down', h: 'Everyone softens; the law does 30% less', f: () => { S.parties.forEach(p => bg.o[p.id] = (bg.o[p.id] || 0) + 7); (S.lawK = S.lawK || {})[id] = ((S.lawK || {})[id] || 1) * .7; bg.n++; } },
      ...ps.filter(p => !p.coal).slice(0, 1).map(p => ({ t: `Give ${p.n} a cabinet post`, h: 'They back the bill; a minister is replaced', f: () => {
        const post = pick(POSTS.filter(x => !['fin', 'def'].includes(x.id))); S.cabinet[post.id] = minister(p.id); p.rel += 10; bg.o[p.id] = (bg.o[p.id] || 0) + 22; bg.n++; news(`A ${p.n} lawmaker becomes ${post.n} in a deal over the ${B.n}.`, 'gov');
      } })),
      { t: 'Accept an opposition rider', h: 'Opposition support ↑, an unrelated amendment rides along', f: () => { const o = party(oppParty()); if (o) bg.o[o.id] = (bg.o[o.id] || 0) + 15; pick([() => S.spend += .05, () => S.corrBase += .5, () => S.idx.press += 1])(); bg.n++; } },
      { t: 'No deals' }] });
}
ACT.barg = id => bargModal(id);
const _billRow5 = billRow;
billRow = function (B) {
  let h = _billRow5(B); const st = S.bills[B.id];
  if (st && ['house', 'senate'].includes(st.st)) {
    const y = forecast(st.st, billIde(B.id), billOpp(B.id), st.lobby || 0), n = ((S.barg || {})[B.id] || {}).n || 0;
    h = h.replace(/<\/small><\/div><\/div>$/, ` · forecast ${pct(y * 100, 0)}${n ? ` · ${n} deal${n > 1 ? 's' : ''} struck` : ''}</small></div><button class="btn" data-a="barg" data-x="${B.id}" ${n >= 3 ? 'disabled' : ''}>Bargain</button></div>`);
  }
  return h;
};

// ---------- 8. advisors who argue ----------
const AKEY = { reform: /investigat|probe|reform|transparen|independent|audit|resign|apolog|court/i, oper: /deal|quiet|ignore|deny|lobby|pay|buy|negotiat/i, loyal: /defend|deny|stand|back|support/i, show: /speech|address|visit|announce|tv|nation|fly|tour/i, ambit: /hard|force|tough|crack|order|army|police/i, tech: /study|wait|plan|budget|aid|fund|spend/i };
const _sm5 = showModal;
showModal = function (m) {
  if (S && m && m.ev && !m.cer && !m.html && m.text && (m.choices || []).length >= 2 && !m.adv && Math.random() < .55) {
    const mins = POSTS.map(p => ({ p, m: S.cabinet[p.id] })).filter(x => x.m && x.m.tr).sort(() => Math.random() - .5);
    const score = (mm, c) => (AKEY[mm.tr] || /x^/).test(c.t + ' ' + (c.h || '')) ? 2 + Math.random() : Math.random();
    if (mins.length >= 2) {
      const A = mins[0], ia = m.choices.map((c, i) => [i, score(A.m, c)]).sort((a, b) => b[1] - a[1])[0][0];
      const Bm = mins.find(x => x !== A && x.m.tr !== A.m.tr) || mins[1];
      const ib = m.choices.map((c, i) => [i, i === ia ? -1 : score(Bm.m, c)]).sort((a, b) => b[1] - a[1])[0][0];
      const say = (x, i) => `<div class="adv"><b>${esc(x.m.n)}</b> <small class="mut">${x.p.n} · ${TRAITS[x.m.tr][0].toLowerCase()}</small><br>“${pick(['I urge you', 'My advice', 'We must', 'The right call'])}: ${esc(m.choices[i].t.toLowerCase())}.”</div>`;
      m.html = `<p>${esc(m.text)}</p><div class="advs">${say(A, ia)}${say(Bm, ib)}</div>`; m.adv = 1;
      m.choices = m.choices.map((c, i) => ({ ...c, t: c.t + (i === ia ? ` (${A.m.n.split(' ').pop()})` : i === ib ? ` (${Bm.m.n.split(' ').pop()})` : ''), f: () => {
        if (i === ia || i === ib) { const win = i === ia ? A.m : Bm.m, lose = i === ia ? Bm.m : A.m; win.mood = clamp((win.mood || 50) + 6, 0, 100); lose.mood = clamp((lose.mood || 50) - 5, 0, 100); }
        c.f && c.f();
      } }));
    }
  }
  return _sm5(m);
};

// ---------- hooks ----------
const _fmig5 = featMigrate;
featMigrate = function () { _fmig5(); medMigrate(); courtMigrate(); factMigrate(); clanMigrate(); intelMigrate(); S.mov = S.mov || []; };
const _fmo5 = featMonthly;
featMonthly = function () {
  _fmo5();
  try { medMonthly(); movMonthly(); courtMonthly(); factMonthly(); clanMonthly(); intelMonthly(); } catch (e) { console.error(e); }
};
// controversial laws and orders end up in court
const _enact5 = enact;
enact = function (id) {
  _enact5(id);
  const B = BILLS.find(b => b.id === id);
  if (B && S.laws.includes(id) && Math.abs(B.ide) >= 1.2 && Math.random() < .35) addCase('law_' + id, `Challenge to the ${B.n}`, `Petitioners say the ${B.n} is unconstitutional.`, 'law');
};
const _eo5 = ACT.eo;
ACT.eo = id => { const was = S.eos[id]; _eo5(id); if (!was && S.eos[id] && ['crackdown', 'pricefreeze'].includes(id) && Math.random() < .4) addCase('eo_' + id, `Challenge to the ${EOS.find(e => e.id === id).n} order`, 'Lawyers argue the order exceeds your powers.', 'rights'); };
// plunder cases follow you out of office
const _leg5 = legacy;
legacy = function () { const f = S.cf || {}; return Math.max(0, _leg5() - Math.min(400, (f.exposed || 0) * 60 + f.heat * 4 + (S.intel?.heat || 0) * 2)); };
const _pg5 = paneGov;
paneGov = function () { return _pg5() + factHTML() + courtHTML() + intelHTML() + mediaHTML(); };
const _pr5 = paneRegion;
paneRegion = function () { const h = _pr5(); return SEL && S.clans && S.clans[SEL] ? h + clanHTML(SEL) : h; };
const _po5 = paneOverview;
paneOverview = function () { const h = _po5(), i = h.indexOf('<h3>Situation</h3>'), m = movHTML(); return i < 0 ? h + m : h.slice(0, i) + m + h.slice(i); };
const _mb5 = makeBrief;
makeBrief = function () {
  _mb5(); if (!S.brief) return;
  const it = S.brief.items, big = (S.mov || []).sort((a, b) => b.size - a.size)[0];
  if (big && big.size > 40) it.push({ p: 6, t: `${big.n} is growing (${big.size.toFixed(0)}). Their demand: "${DEMANDS[big.k][2]}".`, a: 'tab', x: 'ov', b: 'Nation' });
  if (S.court.cases.length) it.push({ p: 3, t: `${S.court.cases.length} case${S.court.cases.length > 1 ? 's' : ''} against the government before the Supreme Court.`, a: 'tab', x: 'gv', b: 'Courts' });
  const f = S.fact.find(f => f.mood < 35 && f.amb >= 6); if (f) it.push({ p: 5, t: `The ${f.n.toLowerCase()} in your party are restless; ${f.lead} may challenge you.`, a: 'tab', x: 'gv', b: 'Party' });
  if (S.med.msg !== concern()) it.push({ p: 2, t: `People worry most about ${MSGS[concern()].toLowerCase()}. Change your message of the month.`, a: 'tab', x: 'gv', b: 'Media' });
  S.brief.items = it.sort((a, b) => b.p - a.p).slice(0, 4);
};
ACH.push(
  ['messenger', 'On message', 'Have your message match the public mood for 12 months.', s => (s.stats.hit || 0) >= 12],
  ['survivor2', 'Party boss', 'Beat a leadership challenge at a party convention.', s => s.tl.some(t => /Survived a party leadership/.test(t.t))],
  ['disarm', 'No more private armies', 'Disarm a clan\'s private army.', s => s.tl.some(t => /Disarmed the/.test(t.t))]
);
const _medM = medMonthly;
medMonthly = function () { _medM(); if (S.med.hit) S.stats.hit = (S.stats.hit || 0) + 1; };
document.head.insertAdjacentHTML('beforeend', `<style>
.seg.wrap{flex-wrap:wrap}.seg.wrap button{flex:1 1 30%}
.advs{display:grid;gap:8px;margin:8px 0 12px}.adv{background:var(--paper2);border-left:4px solid var(--navy2);padding:8px 10px;border-radius:6px;font-size:14px}
</style>`);
