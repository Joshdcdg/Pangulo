// Provinces, campaigns, advisor briefings, achievements & timeline, budget hearings, settings.
// Loaded after ui.js; extends the existing functions by wrapping them.

// ---------- settings ----------
const SKEY2 = 'pangulo.settings';
let SET = { spd: [1.3, .55, .18], review: 1, brief: 1 };
try { Object.assign(SET, JSON.parse(localStorage.getItem(SKEY2)) || {}); } catch (e) { }
const saveSet = () => { try { localStorage.setItem(SKEY2, JSON.stringify(SET)); } catch (e) { } };
function spdMs(sp) { return (SET.spd[sp - 1] || 1) * 1000; }
function settingsModal() {
  const names = ['Normal ▶', 'Fast ▶▶', 'Fastest ▶▶▶'], rng = [[.4, 4], [.15, 2], [.05, 1]];
  showModal({ title: 'Settings', html: `<p class="mut">Seconds per game day at each speed. Saved in this browser.</p>
    ${names.map((n, i) => `<div class="slider"><span>${n}</span><input type="range" min="${rng[i][0]}" max="${rng[i][1]}" step=".05" value="${SET.spd[i]}" data-set="${i}" aria-label="${n} seconds per day"><output>${SET.spd[i].toFixed(2)}s</output><small>1 month ≈ ${Math.round(SET.spd[i] * 30)} seconds</small></div>`).join('')}
    <label class="row" style="cursor:pointer"><span class="l"><b>Year-in-review each January</b></span><input type="checkbox" data-opt="review" ${SET.review ? 'checked' : ''} style="width:22px;height:22px"></label>
    <label class="row" style="cursor:pointer"><span class="l"><b>Monthly advisor briefing</b></span><input type="checkbox" data-opt="brief" ${SET.brief ? 'checked' : ''} style="width:22px;height:22px"></label>
    <div class="btns"><button class="btn" data-setreset="1">Reset speeds</button></div>`, choices: [{ t: 'Done' }] });
}
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.set != null) { const i = +t.dataset.set; SET.spd[i] = +t.value; t.nextElementSibling.textContent = SET.spd[i].toFixed(2) + 's'; t.parentElement.querySelector('small').textContent = `1 month ≈ ${Math.round(SET.spd[i] * 30)} seconds`; saveSet(); }
  if (t.dataset.opt) { SET[t.dataset.opt] = t.checked ? 1 : 0; saveSet(); }
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-setreset]')) { SET.spd = [1.3, .55, .18]; saveSet(); document.querySelectorAll('[data-set]').forEach((t, i) => { t.value = SET.spd[i]; t.nextElementSibling.textContent = SET.spd[i].toFixed(2) + 's'; }); }
});
menuModal = function () {
  const sv = readSaves();
  showModal({ title: 'Menu', html: `<p class="mut">Saves are kept in this browser. The game also autosaves every month.</p>`,
    choices: [
      ...['1', '2', '3'].map(k => ({ t: `Save to slot ${k}`, h: sv[k] ? `Overwrites: ${sv[k].label}` : 'Empty', f: () => toast(writeSave(k) ? `Saved to slot ${k}` : 'Could not save in this browser.') })),
      { t: 'Settings', h: 'Game speed, briefings, year-in-review', f: () => settingsModal() },
      { t: 'How to play', f: () => showModal({ title: 'How to play', html: HELP, choices: [{ t: 'Got it' }] }) },
      { t: 'Quit to main menu', h: 'Unsaved progress since the last autosave is lost', f: () => { setSpeed(0); modalQ = []; modalOpen = false; $('#modal').hidden = true; startScreen(); } },
      { t: 'Back to the game' }
    ] });
};
$('#menu-btn').onclick = () => menuModal();
const _yearReview = yearReview;
yearReview = function () { if (SET.review) _yearReview(); else S.yr = { y: S.date.y, appr: S.approval, gdp: S.gdp, pov: natPov(S), laws: S.laws.length, proj: 0, debt: debtPct() }; };

// ---------- provinces (Philippines) ----------
const ISSUES = ['Farm-to-market roads', 'Flooding', 'Jobs', 'Illegal logging', 'Water supply', 'Peace and order', 'Health facilities', 'Tourism slump', 'Fishing decline', 'Power outages', 'Traffic', 'Landslides', 'School classrooms', 'Rice prices'];
let SELP = null;
function featMigrate() {
  if (S.cid === 'PHL' && !S.prov && typeof PROV !== 'undefined') {
    S.prov = {};
    S.regions.forEach(r => {
      S.prov[r.id] = (PROV[r.id] || []).map(p => ({ n: p.n, k: rnd(.6, 1.45), lean: ri(-6, 6), gov: official(r.mus && p.n !== 'Cotabato'), issue: pick(ISSUES), boost: 0 }));
    });
  }
  S.camp = S.camp || null;
}
const provs = r => (S.prov && S.prov[r.id]) || [];
const provAppr = (r, p) => clamp(r.appr + p.lean + p.gov.rel * .05 + p.boost, 2, 98);
const provPov = (r, p) => clamp(r.pov * p.k, .5, 80);
const unitWord = r => (r.id === 'ncr' ? 'city' : 'province');
const chiefWord = r => (r.id === 'ncr' ? 'Mayor' : 'Governor');
function featMonthly() {
  if (S.prov) S.regions.forEach(r => {
    const ps = provs(r); if (!ps.length) return;
    ps.forEach(p => {
      const g = p.gov, gp = party(g.p);
      const t = 5 + (fund('local') - 1) * 40 + (r.appr - 50) * .3 + (g.p === 'you' ? 40 : gp && gp.coal ? 20 : -5) + (S.govRelB || 0);
      g.rel = clamp(g.rel + (t - g.rel) * .05, -100, 100); p.boost *= .8;
    });
    r.provT = sum(ps.map(p => p.gov.rel)) / ps.length * .04;
  });
  if (S.date.d === 1) { makeBrief(); checkAch(); }
}
function featLocalElections() {
  if (!S.prov) return;
  S.regions.forEach(r => provs(r).forEach(p => {
    if (Math.random() < .4 + (p.gov.dyn ? .3 : 0)) return;
    const ally = Math.random() < .15 + provAppr(r, p) / 100 * .7;
    p.gov = { n: personName(r.mus), p: ally ? (Math.random() < .6 ? 'you' : (S.parties.find(x => x.coal && x.id !== 'you') || S.parties[0]).id) : pick(S.parties.filter(x => !x.coal)).id || 'you', rel: ally ? ri(30, 60) : ri(-50, 0), corr: ri(10, 80), dyn: Math.random() < .5 };
  }));
}

// map drill-down
let zoomSel = undefined, vbCur = null, vbAnim = null;
const vbFull = () => MAPS[S.cid].vb.split(' ').map(Number);
function zoomTo(target) {
  const from = vbCur || vbFull(); const t0 = performance.now(); const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 450;
  cancelAnimationFrame(vbAnim);
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
    vbCur = from.map((v, i) => v + (target[i] - v) * e);
    $('#map').setAttribute('viewBox', vbCur.join(' ')); scaleMarks();
    if (k < 1) vbAnim = requestAnimationFrame(step);
  };
  vbAnim = requestAnimationFrame(step);
}
function scaleMarks() {
  const z = (vbCur || vbFull())[2] / vbFull()[2]; const k = vbFull()[2] / 740 * z;
  document.querySelectorAll('#map .city').forEach(c => c.setAttribute('r', 6 * k));
  document.querySelectorAll('#map .cityl').forEach(t => { const c = t.previousElementSibling; t.style.fontSize = 15 * k + 'px'; const la = t.getAttribute('text-anchor') === 'end'; t.setAttribute('x', +c.getAttribute('cx') + (la ? -9 : 9) * k); t.setAttribute('y', +c.getAttribute('cy') + 5 * k); });
  document.querySelectorAll('#map .lbl').forEach(t => t.style.fontSize = 14 * k + 'px');
  document.querySelectorAll('#map .plbl').forEach(t => t.style.fontSize = 12 * k + 'px');
  document.querySelectorAll('#map .dis').forEach(c => c.setAttribute('r', 6 * k));
}
function provColor(r, p) {
  const o = OVLS[OVL];
  const v = OVL === 'appr' ? provAppr(r, p) : OVL === 'pov' ? provPov(r, p) : OVL === 'gov' ? p.gov.rel : o.v(r);
  return colorAt(o.st, (v - o.lo) / (o.hi - o.lo));
}
const _renderMap = renderMap;
renderMap = function () {
  _renderMap();
  let g = $('#mprov');
  if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'mprov'; $('#mdis').before(g); }
  const r = SEL && reg(SEL); const ps = r ? provs(r) : [];
  if (ps.length) {
    const P = PROV[r.id];
    g.innerHTML = ps.map((p, i) => `<path data-pv="${r.id}|${i}" d="${P[i].d}" class="pv ${SELP === i ? 'psel' : ''}" style="fill:${provColor(r, p)}"/>`).join('') +
      ps.map((p, i) => `<text class="plbl" text-anchor="middle" x="${P[i].l[0]}" y="${P[i].l[1]}">${esc(p.n)}</text>`).join('');
    document.querySelectorAll('#map .lbl').forEach(t => t.style.display = t.textContent === r.s ? 'none' : '');
  } else { g.innerHTML = ''; document.querySelectorAll('#map .lbl').forEach(t => t.style.display = ''); }
  if (zoomSel !== SEL) {
    zoomSel = SEL;
    const path = r && document.querySelector(`#mreg path[data-r="${r.id}"]`);
    if (path) { const b = path.getBBox(); const pad = Math.max(b.width, b.height) * .18 + 10; const F = vbFull(); const w = Math.max(b.width + pad * 2, F[2] * .22), h = Math.max(b.height + pad * 2, F[3] * .22); zoomTo([b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w, h]); }
    else zoomTo(vbFull());
  } else scaleMarks();
};
const _buildMap = buildMap;
buildMap = function () { _buildMap(); vbCur = null; zoomSel = undefined; SELP = null; };
$('#map').addEventListener('click', e => {
  const pv = e.target.closest('[data-pv]');
  if (pv) { e.stopImmediatePropagation(); const [rid, i] = pv.dataset.pv.split('|'); SEL = rid; SELP = +i; TAB = 'rg'; buildTabs(); render(); if (innerWidth <= 900) $('.panel').scrollIntoView({ behavior: 'smooth' }); return; }
  if (e.target.id === 'map' && SEL) { SEL = null; SELP = null; render(); }
}, true);
$('#map').addEventListener('mousemove', e => {
  const pv = e.target.closest('[data-pv]'); if (!pv) return;
  const [rid, i] = pv.dataset.pv.split('|'); const r = reg(rid), p = provs(r)[+i]; const tip = $('#tip');
  tip.innerHTML = `<b>${esc(p.n)}</b><br>Approval ${pct(provAppr(r, p), 0)} · Poverty ${pct(provPov(r, p))}<br><span class="mut">${chiefWord(r)} ${esc(p.gov.n)} · ${relLabel(p.gov.rel)}</span>`;
  const box = $('.mapwrap').getBoundingClientRect(); tip.hidden = false;
  tip.style.left = Math.min(e.clientX - box.left + 14, box.width - 250) + 'px'; tip.style.top = Math.min(e.clientY - box.top + 14, box.height - 90) + 'px';
});
const _sel = ACT.sel;
ACT.sel = x => { SELP = null; _sel(x); };
ACT.selp = i => { SELP = i === '' ? null : +i; renderMap(); renderPane(true); };
ACT.pmeet = i => { if (!needPC(2)) return; provs(reg(SEL))[+i].gov.rel += 12; toast('Productive meeting.'); };
ACT.pfund = i => { const p = provs(reg(SEL))[+i]; spend(.02); p.gov.rel += 18; p.boost += 3; S.corrBase += .1; toast(`Funds released to ${p.n}.`); };
ACT.pprobe = i => {
  if (!needPC(8)) return; const r = reg(SEL), p = provs(r)[+i];
  if (Math.random() < p.gov.corr / 100) { news(`${chiefWord(r)} ${p.gov.n} of ${p.n} suspended after an anti-graft probe.`, 'good'); tl(`Had ${chiefWord(r).toLowerCase()} ${p.gov.n} of ${p.n} suspended for graft`, 'gov'); p.gov = official(r.mus, 0); S.corrBase -= .5; toast('Evidence found. Official suspended.'); }
  else { p.gov.rel -= 30; toast('Nothing found. They are furious.'); }
};
ACT.pvisit = i => { if (!needPC(3)) return; const r = reg(SEL), p = provs(r)[+i]; p.boost += 8; r.boost += 2; S.cds['pv' + SEL + i] = S.day + 45; news(`You visited ${p.n}.`, 'gov'); toast(`Visited ${p.n}`); };
function provHTML(r) {
  const ps = provs(r); if (!ps.length) return '';
  const sel = SELP != null ? ps[SELP] : null;
  let card = '';
  if (sel) {
    const i = SELP, g = sel.gov, gp = party(g.p);
    card = `<div class="box" style="border:2px solid var(--sun)"><div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><div><b style="font-size:18px;font-family:Archivo">${esc(sel.n)}</b><br><small class="mut">Top issue: ${esc(sel.issue)}</small></div><button class="btn" data-a="selp" data-x="">Close</button></div>
      <div class="kpis" style="margin-top:8px"><div class="kpi"><small>Approval</small><b>${pct(provAppr(r, sel), 0)}</b></div><div class="kpi"><small>Poverty</small><b>${pct(provPov(r, sel))}</b></div><div class="kpi"><small>${chiefWord(r)}</small><b style="font-size:15px">${relLabel(g.rel)}</b></div></div>
      <p style="margin:8px 0 0"><b>${chiefWord(r)} ${esc(g.n)}</b> <span class="pill" style="border-color:${gp?.c}">${esc(gp?.n || 'Independent')}</span>${g.dyn ? ' <span class="pill">Dynasty</span>' : ''}</p>
      <div class="bar2"><span>Relationship</span>${meter((g.rel + 100) / 2, g.rel < -20 ? 'r' : '')}<span>${g.rel.toFixed(0)}</span></div>
      <div class="btns"><button class="btn p" data-a="pvisit" data-x="${i}" ${cd('pv' + r.id + i) || S.pc < 3 ? 'disabled' : ''}>Visit · 3 PC</button><button class="btn" data-a="pmeet" data-x="${i}" ${S.pc < 2 ? 'disabled' : ''}>Meet · 2 PC</button><button class="btn" data-a="pfund" data-x="${i}">Local fund · ${fm(.02)}</button><button class="btn" data-a="pprobe" data-x="${i}" ${S.pc < 8 ? 'disabled' : ''}>Investigate · 8 PC</button></div></div>`;
  }
  return `<h3>${r.id === 'ncr' ? 'Cities' : 'Provinces'} <small>tap one on the map or below</small></h3>${card}
  <table class="t"><thead><tr><th>${r.id === 'ncr' ? 'City' : 'Province'}</th><th class="n">Approval</th><th class="n">Poverty</th><th>${chiefWord(r)}</th></tr></thead><tbody>
  ${ps.map((p, i) => `<tr class="click" data-a="selp" data-x="${i}" ${SELP === i ? 'style="background:var(--paper2)"' : ''}><td>${esc(p.n)}</td><td class="n">${pct(provAppr(r, p), 0)}</td><td class="n">${pct(provPov(r, p))}</td><td><span class="pill ${relCls(p.gov.rel)}">${relLabel(p.gov.rel)}</span></td></tr>`).join('')}</tbody></table>`;
}

// ---------- campaign season ----------
function campaignOn() { return !!S.camp; }
function startCampaign() {
  const e = S.elec; const si = sysInfo();
  S.camp = { type: e.type, m: 0, om: rnd(2, 6), rallies: {}, ads: 0, debate: 0, endorse: {}, mate: null, succ: null };
  const name = e.type === 'mid' ? 'Midterm campaign' : e.type === 'congress' ? 'Party Congress season' : si.parl ? 'General election campaign' : 'Presidential campaign';
  news(`${name} begins. Election day: ${MON[e.m - 1]} 1, ${e.y}.`, 'gov'); tl(`${name} began`, 'elec');
  const pres = e.type === 'general' && !si.parl && !si.one;
  const succ = pres && S.limit && S.termNo >= S.limit && S.mode !== 'sandbox';
  showModal({ cer: 1, kick: `${MON[e.m - 1]} ${e.y} election`, title: name, sub: succ ? `You cannot run again. Your party's candidate faces ${S.opp.n}.` : e.type === 'congress' ? 'Factions are lining up for the Party Congress.' : `Your coalition faces ${S.opp.n}'s ${party(S.opp.p)?.n || 'opposition'}.`,
    lines: ['Hold rallies in populous regions, run ads, win the debate and seek endorsements.', 'Campaign momentum adds to your approval on election day.', 'Watch the opposition: they campaign too.'], choices: [{ t: 'Hit the campaign trail', f: () => {
      if (succ) chooseSuccessor();
      if (pres && isPH()) chooseMate();
    } }] });
}
function chooseSuccessor() {
  const cands = succCands();
  showModal({ title: 'Choose your successor', text: `Pick your party's presidential candidate. They will face ${S.opp.n} (popularity ${S.opp.pop.toFixed(0)}).`,
    choices: cands.map(c => ({ t: `${c.n} · ${party(c.p).n}`, h: `Popularity ${c.pop} · competence ${c.comp}`, f: () => { S.camp.succ = c; S.camp.m += (c.pop - 45) / 10; tl(`Chose ${c.n} as successor candidate`, 'elec'); } })) });
}
function chooseMate() {
  const opts = [0, 1, 2].map(() => { const r = pick(S.regions); return { n: personName(r.mus), r: r.id, pop: ri(20, 65) }; });
  showModal({ title: 'Choose a running mate', text: 'Pick a vice-presidential running mate. A popular mate from a big region helps on election day.',
    choices: opts.map(o => ({ t: `${o.n} · from ${reg(o.r).n}`, h: `Popularity ${o.pop}`, f: () => { S.camp.mate = o; S.camp.m += o.pop / 15; reg(o.r).boost += 6; tl(`Picked ${o.n} as running mate`, 'elec'); } })) });
}
function campaignDays() { const e = S.elec; return Math.max(0, Math.round((new Date(e.y, e.m - 1, 1) - new Date(S.date.y, S.date.m - 1, S.date.d)) / 864e5)); }
function featDaily() {
  if (S.over) return;
  if (!S.camp && S.elec && S.date.d === 1) { const mo = (S.elec.y - S.date.y) * 12 + S.elec.m - S.date.m; if (mo <= 3 && mo > 0) startCampaign(); }
  if (S.camp) { S.camp.om += rnd(-.05, .14) * DIFF[S.diff].sev; S.camp.m *= .999; }
}
function winOdds() {
  const c = S.camp; const a = S.approval + clamp((c.m - c.om) * .5, -12, 12);
  const si = sysInfo();
  if (c.type === 'general' && !si.parl && !si.one) {
    if (c.succ) return clamp(.45 + (a - 45) / 60 + (c.succ.pop - S.opp.pop) / 80, .05, .95);
    return clamp(.5 + (a - S.opp.pop) / 40, .03, .97);
  }
  return clamp(.5 + (a - 48) / 25, .03, .97);
}
function campaignHTML() {
  const c = S.camp; if (!c) return '';
  const tot = Math.max(1, c.m + c.om + 10);
  const big = S.regions.slice().sort((a, b) => b.pop - a.pop).filter(r => !c.rallies[r.id]).slice(0, 4);
  const goodG = Object.entries(S.groups).filter(([k, v]) => v >= 55 && !c.endorse[k]).slice(0, 3);
  const debate = c.type !== 'congress' && !c.debate;
  return `<div class="box camp"><b style="font-family:Archivo;font-size:18px">Campaign season</b> <span class="pill">${campaignDays()} days to go</span>
   ${c.succ ? `<br><small>Candidate: ${esc(c.succ.n)}</small>` : ''}${c.mate ? `<br><small>Running mate: ${esc(c.mate.n)}</small>` : ''}
   <div class="bar2"><span>Your momentum</span>${meter((c.m + 5) / tot * 100, 'g')}<span>${c.m.toFixed(1)}</span></div>
   <div class="bar2"><span>Opposition</span>${meter((c.om + 5) / tot * 100, 'r')}<span>${c.om.toFixed(1)}</span></div>
   <p style="margin:6px 0">Estimated chance of winning: <b>${pct(winOdds() * 100, 0)}</b></p>
   <div class="btns">${big.map(r => `<button class="btn" data-a="rally" data-x="${r.id}" ${S.pc < 4 ? 'disabled' : ''}>Rally: ${esc(r.s)} · 4 PC</button>`).join('')}
   <button class="btn" data-a="ads" ${c.ads >= 3 ? 'disabled' : ''}>TV & online ads · ${fm(.12)}</button>
   ${debate ? `<button class="btn p" data-a="debate">Debate</button>` : ''}
   ${goodG.map(([k]) => `<button class="btn" data-a="endorse" data-x="${k}" ${S.pc < 5 ? 'disabled' : ''}>Endorsement: ${k === 'church' && S.cid !== 'PHL' ? 'Religious leaders' : GROUPS[k]} · 5 PC</button>`).join('')}</div></div>`;
}
ACT.rally = id => { if (!needPC(4)) return; const r = reg(id); spend(.01); S.camp.rallies[id] = 1; S.camp.m += r.pop / S.pop * 30 + 1; r.boost += 6; toast(`Huge crowd in ${r.n}!`); };
ACT.ads = () => { spend(.12); S.camp.ads++; S.camp.m += 4 - S.camp.ads * .5; toast('Ads are airing nationwide.'); };
ACT.endorse = k => { if (!needPC(5)) return; S.camp.endorse[k] = 1; S.camp.m += S.groups[k] / 20; toast('Endorsement secured.'); };
ACT.debate = () => {
  S.camp.debate = 1;
  const go = (bonus, risk, label) => () => {
    const win = Math.random() < .45 + (S.approval - 50) / 100 + bonus;
    if (win) { S.camp.m += 6 + risk; S.camp.om -= 2; news(`Debate: viewers say you won. (${label})`, 'good'); tl('Won the televised debate', 'elec'); }
    else { S.camp.m -= 2 + risk; S.camp.om += 3; news(`Debate: ${S.opp.n} got the better of you. (${label})`, 'bad'); tl('Lost the televised debate', 'elec'); }
  };
  showModal({ title: 'The televised debate', text: `Millions are watching. ${S.opp.n} is sharp and ready. How do you play it?`,
    choices: [{ t: 'Defend your record with facts', h: 'Safe', f: go(.08, 0, 'record') }, { t: 'Attack the opponent\'s record', h: 'Risky, high reward', f: go(-.05, 4, 'attack') }, { t: 'Promise bold new programs', h: 'Popular, costly later', f: () => { go(.05, 2, 'promises')(); S.tmp.infl += .2; } }] });
};

// ---------- advisor briefing ----------
function makeBrief() {
  if (!SET.brief) { S.brief = null; return; }
  const it = [], add = (p, t, a, x, b) => it.push({ p, t, a, x, b });
  const es = S.cabinet.es?.n || 'your Executive Secretary';
  if (S.impeach) add(10, 'The impeachment vote is coming. Lock in allies in Congress now.', 'tab', 'cg', 'Congress');
  if (S.camp) { const r = S.regions.slice().sort((a, b) => b.pop - a.pop).find(r => !S.camp.rallies[r.id]); if (r) add(9, `Campaign: ${r.n} is the biggest region you haven't rallied in.`, 'tab', 'ov', 'Campaign'); }
  if (S.cash < 1 && balancePct() < -4) add(8, `The treasury is empty and we run a ${pct(-balancePct())} deficit. Trim spending or raise revenue.`, 'tab', 'ec', 'Budget');
  if (S.mil.loyalty < 45) add(8, `Military loyalty is ${S.mil.loyalty.toFixed(0)}. The generals want more funding or attention.`, 'tab', 'sc', 'Security');
  const lowR = S.regions.slice().sort((a, b) => a.appr - b.appr)[0];
  if (lowR.appr < 45) add(7, `Approval in ${lowR.n} is only ${pct(lowR.appr, 0)}. A visit or a project would help.`, 'sel', lowR.id, 'Go there');
  const hostile = S.regions.find(r => r.gov.rel < -30); if (hostile) add(6, `The regional chief in ${hostile.n} is hostile. Meet them or fund a local project.`, 'sel', hostile.id, 'Go there');
  const ch0 = S.chambers[0].id;
  const ready = BILLS.filter(b => (!b.only || b.only.includes(S.cid)) && !S.laws.includes(b.id) && !S.bills[b.id] && forecast(ch0, b.ide, b.opp, 0) > .6).sort((a, b) => forecast(ch0, b.ide, b.opp, 0) - forecast(ch0, a.ide, a.opp, 0))[0];
  if (ready && S.pc >= 5) add(6, `The ${ready.n} would pass the ${S.chambers[0].n} today (${pct(forecast(ch0, ready.ide, ready.opp, 0) * 100, 0)} support).`, 'tab', 'cg', 'File it');
  const shady = POSTS.find(p => S.cabinet[p.id]?.integ <= 3); if (shady) add(5, `Secretary ${S.cabinet[shady.id].n} (${shady.n}) has a shady record. A scandal may be coming.`, 'tab', 'gv', 'Cabinet');
  const rest = S.parties.find(p => p.coal && p.id !== 'you' && p.rel < 30); if (rest) add(5, `${rest.n} is restless in the coalition (relations ${rest.rel.toFixed(0)}).`, 'tab', 'cg', 'Congress');
  if (S.sea && S.sea.t > 70) add(5, `Tension in the ${S.sea.n} is ${S.sea.t.toFixed(0)}. Consider talks before an incident.`, 'tab', 'sc', 'Security');
  const under = DEPTS.find(([k]) => fund(k) < .85); if (under) add(4, `${under[1]} is funded at only ${Math.round(fund(under[0]) * 100)}% of baseline. Its indicators will fall.`, 'tab', 'ec', 'Budget');
  const insK = Object.keys(C().ins).find(k => !S.talks[k] && sum(S.regions.map(r => r.ins[k] || 0)) > 40); if (insK) add(4, `${C().ins[insK]} are still strong. Peace talks or operations?`, 'tab', 'sc', 'Security');
  if (S.date.m === 9) add(4, `Budget hearings start in October. Keep ${legisName()} friendly.`, 'tab', 'cg', 'Congress');
  if (S.pc > 120) add(3, `You have ${Math.floor(S.pc)} political capital banked. Use it on reforms.`, 'tab', 'cg', 'Bills');
  if (!it.length) add(1, 'All quiet. A good month to push a big reform or start a project.', 'tab', 'rg', 'Regions');
  S.brief = { d: `${MON[S.date.m - 1]} ${S.date.y}`, by: es, items: it.sort((a, b) => b.p - a.p).slice(0, 4) };
  S.briefNew = 1;
}
function briefHTML() {
  if (!S.brief || !SET.brief) return '';
  return `<div class="box brief"><b>Briefing · ${S.brief.d}</b><small class="mut"> from ${esc(S.brief.by)}, Executive Secretary</small>
   ${S.brief.items.map(i => `<div class="row"><div class="l">${esc(i.t)}</div><button class="btn" data-a="${i.a}" data-x="${i.x}">${esc(i.b)}</button></div>`).join('')}</div>`;
}

// ---------- achievements & timeline ----------
const ACH = [
  ['firstlaw', 'First law', 'Sign your first law.', s => s.laws.length >= 1],
  ['lawmaker', 'Lawmaker', 'Sign 8 laws.', s => s.laws.length >= 8],
  ['builder', 'Builder', 'Complete 5 projects.', s => s.stats.proj >= 5],
  ['megabuilder', 'Build, build, build', 'Complete 15 projects.', s => s.stats.proj >= 15],
  ['peace', 'Peacemaker', 'Sign a peace agreement.', s => Object.keys(s.seen).some(k => k.startsWith('peace_'))],
  ['popular', 'Beloved', 'Reach 75% approval.', s => s.approval >= 75],
  ['survivor', 'Survivor', 'Be acquitted in an impeachment trial.', s => s.flags.survivor],
  ['coup', 'Loyal troops', 'Defeat a coup attempt.', s => s.flags.coup],
  ['charter', 'Founding father', 'Ratify a new constitution.', s => s.seen.cha],
  ['federal', 'Federalist', 'Lead a federal republic.', s => SYSTEMS[s.sys].fed],
  ['tiger', 'Tiger economy', 'Reach 7% growth.', s => s.growth >= 7],
  ['stable', 'Steady hands', 'Inflation under 2.5% with growth over 5%.', s => s.infl < 2.5 && s.growth > 5],
  ['clean', 'Clean hands', 'Bring corruption below 35.', s => s.idx.corr < 35],
  ['frugal', 'Fiscal hawk', 'Bring debt below 45% of GDP.', s => s.debt / s.gdp * 100 < 45],
  ['trader', 'Deal maker', 'Sign 3 trade deals.', s => Object.values(s.deals).filter(d => d.trade).length >= 3],
  ['ally', 'Alliance builder', 'Sign a defense pact.', s => Object.values(s.deals).some(d => d.pact)],
  ['seas', 'Guardian of the seas', 'Reach maritime presence of 80.', s => s.sea && s.sea.p >= 80],
  ['poverty', 'War on poverty', 'Bring national poverty below 10%.', s => natPov(s) < 10],
  ['reelect', 'Four more years', 'Win re-election.', s => s.flags.reelect],
  ['midterm', 'Midterm majority', 'Keep a majority in midterm elections.', s => s.flags.midterm],
  ['super', 'Supermajority', 'Hold two-thirds of the lower house.', s => coalSeats('house') >= chamberSize('house') * 2 / 3],
  ['fiesta', 'Fiesta president', 'Attend 5 festivals.', s => s.stats.fest >= 5],
  ['governors', 'Friends everywhere', 'Every regional chief is friendly.', s => s.regions.every(r => r.gov.rel > 10)]
];
const GKEY = 'pangulo.achievements';
const globalAch = () => { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch (e) { return {}; } };
function checkAch() {
  ACH.forEach(([id, n, d, f]) => {
    if (S.ach[id]) return;
    let ok = false; try { ok = !!f(S); } catch (e) { }
    if (!ok) return;
    S.ach[id] = dstr(S.date); tl(`Achievement: ${n}`, 'ach'); toast(`🏅 Achievement unlocked: ${n}`); news(`Achievement unlocked: ${n}.`, 'good');
    try { const g = globalAch(); if (!g[id]) { g[id] = new Date().toLocaleDateString(); localStorage.setItem(GKEY, JSON.stringify(g)); } } catch (e) { }
  });
}
const TLK = { law: 'Law', elec: 'Election', ev: 'Decision', peace: 'Peace', cha: 'Constitution', build: 'Project', ach: 'Achievement', gov: 'Government', budget: 'Budget' };
function paneLegacy() {
  const g = globalAch(); const got = ACH.filter(a => S.ach[a[0]]).length;
  return `<h2>Legacy</h2><p class="mut">How history will remember you. Legacy score so far: <b>${legacy()}</b>.</p>
  <h3>Achievements <small>${got} of ${ACH.length} this game · ${Object.keys(g).length} ever</small></h3>
  <div class="achs">${ACH.map(([id, n, d]) => `<div class="ach ${S.ach[id] ? 'on' : ''}"><b>${S.ach[id] ? '🏅' : '🔒'} ${n}</b><small>${d}${S.ach[id] ? `<br>${S.ach[id]}` : g[id] ? '<br>Unlocked in another game' : ''}</small></div>`).join('')}</div>
  <h3>Timeline <small>your big decisions</small></h3>
  ${(S.tl || []).length ? `<ol class="tl">${S.tl.map(t => `<li class="${t.k}"><time>${t.d}</time><span class="pill">${TLK[t.k] || 'Note'}</span> ${esc(t.t)}</li>`).join('')}</ol>` : '<p class="mut">Nothing yet. Your choices will be recorded here.</p>'}`;
}

// ---------- budget hearings ----------
function budgetHearing() {
  if (S.over) return;
  const y = S.date.y + 1, ch = S.chambers[0].id;
  const sup = forecast(ch, 0, {}, 0, -2);
  const pork = S.parties.some(p => p.pork && (p.seats[ch] || 0) > chamberSize(ch) * .08);
  const top = DEPTS.map(([k]) => k).filter(k => k !== 'local').sort((a, b) => fund(b) - fund(a))[0];
  const amend = []; if (pork) amend.push(['local', 2]); if (sup < .62) amend.push([top, -3]);
  const dn = k => DEPTS.find(d => d[0] === k)[1];
  const desc = amend.length ? amend.map(([k, v]) => `${v > 0 ? 'add' : 'cut'} ${Math.abs(v)} points ${v > 0 ? 'to' : 'from'} ${dn(k)}`).join(' and ') : 'no major changes';
  const apply = f => amend.forEach(([k, v]) => { S.alloc[k] = Math.max(0, S.alloc[k] + v * f); });
  const pass = t => { news(`${legisName()} passes the ${y} budget${t ? ' ' + t : ''}.`, 'gov'); tl(`${y} budget passed${t ? ' ' + t : ''}`, 'budget'); };
  const fail = () => { S.reenact = y; S.tmp.growth -= .3; addAppr(-2); news(`${legisName()} failed to pass the ${y} budget. The old budget is reenacted for the whole year.`, 'bad'); tl(`${y} budget failed: reenacted budget`, 'budget'); };
  showModal({ title: `Budget hearings: the ${y} national budget`, ev: 1, text: `${legisName()} is reviewing your spending plan. Lawmakers want to ${desc}. Support for your version: ${pct(sup * 100, 0)}. If no budget passes, this year's budget is reenacted and you cannot change spending in ${y}.`,
    choices: amend.length ? [
      { t: 'Accept the amendments', h: 'Budget passes', f: () => { apply(1); pass('with amendments'); S.parties.forEach(p => p.pork && (p.rel += 6)); } },
      { t: 'Negotiate a compromise', h: '−10 PC, likely half the changes', f: () => { if (!needPC(10)) { apply(1); pass('with amendments'); return; } if (Math.random() < sup + .2) { apply(.5); pass('after a compromise'); } else { apply(1); pass('with amendments'); } } },
      { t: 'Line-item veto the insertions', h: '−15 PC, pork parties angry', f: () => { if (!needPC(15)) return fail(); amend.filter(a => a[1] < 0).forEach(([k, v]) => S.alloc[k] = Math.max(0, S.alloc[k] + v)); S.parties.forEach(p => p.pork && (p.rel -= 12)); sup + rnd(-.1, .1) > .45 ? pass('with your vetoes') : fail(); } },
      { t: 'Refuse all changes', h: 'Risky: may fail', f: () => (sup + rnd(-.12, .12) > .55 ? pass('unchanged') : fail()) }
    ] : [{ t: 'Sign the budget', h: 'It passes as proposed', f: () => pass('as proposed') }] });
}

// ---------- UI wiring ----------
TABS.splice(TABS.findIndex(t => t[0] === 'nw'), 0, ['lg', 'Legacy']);
const _buildTabs = buildTabs;
buildTabs = function () { _buildTabs(); if (S && S.briefNew && TAB !== 'ov') { const b = document.querySelector('#tabs [data-x="ov"]'); if (b) b.innerHTML += ' <span class="dot"></span>'; } };
const _tab = ACT.tab;
ACT.tab = x => { if (x === 'ov' && S) S.briefNew = 0; _tab(x); };
const _renderPane = renderPane;
renderPane = function (force) {
  if (TAB === 'lg') { const y = $('#pane').scrollTop; $('#pane').innerHTML = paneLegacy(); $('#pane').scrollTop = y; return; }
  if (TAB === 'ov' && S) S.briefNew = 0;
  _renderPane(force);
};
const _ov = paneOverview;
paneOverview = function () { const h = _ov(); const i = h.indexOf('<div class="box"><b>Opposition leader'); return i < 0 ? campaignHTML() + briefHTML() + h : h.slice(0, i) + campaignHTML() + briefHTML() + h.slice(i); };
const _rg = paneRegion;
paneRegion = function () {
  let h = _rg(); if (!SEL) return h;
  const r = reg(SEL);
  if (S.camp && !S.camp.rallies[r.id]) h = h.replace('<h3>Governor</h3>', `<div class="btns"><button class="btn w" data-a="rally" data-x="${r.id}" ${S.pc < 4 ? 'disabled' : ''}>Campaign rally here · 4 PC</button></div><h3>Governor</h3>`);
  if (provs(r).length) {
    h = h.replace('<h3>Governor</h3>', '<h3>Regional development council chair <small>the most powerful local boss</small></h3>');
    h = h.replace('<h3>Regional projects', provHTML(r) + '<h3>Regional projects');
  }
  return h;
};
const _gv = paneGov;
paneGov = function () { const h = _gv(); return S.camp ? h.replace('<h3>Cabinet', campaignHTML() + '<h3>Cabinet') : h; };
const _ec = paneEconomy;
paneEconomy = function () {
  let h = _ec();
  if (S.reenact === S.date.y) h = h.replace('<h3>National budget', `<div class="alert">${legisName()} failed to pass this year's budget. Last year's budget is reenacted: you cannot change spending until January.</div><h3>National budget`).replace(/data-spend="1"/g, 'data-spend="1" disabled').replace(/data-alloc=/g, 'disabled data-alloc=');
  return h;
};
document.head.insertAdjacentHTML('beforeend', `<style>
#map path{vector-effect:non-scaling-stroke}
#map .pv{stroke:light-dark(#fffdf8,#0c1d38);stroke-width:.8;cursor:pointer}
#map .pv.psel{stroke:var(--sun);stroke-width:3}
#map .plbl{font:600 12px "Source Sans 3",sans-serif;fill:light-dark(#15203a,#f1f4fb);paint-order:stroke;stroke:light-dark(#fffdf8cc,#0c1d38cc);stroke-width:3px;pointer-events:none}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--red);vertical-align:middle}
.box.brief{border-left:4px solid var(--sun)}
.box.camp{border:2px solid var(--red)}
.achs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.ach{background:var(--paper2);border-radius:10px;padding:8px 10px;opacity:.55}
.ach.on{opacity:1;border:1.5px solid var(--sun)}
.ach b{display:block;font-size:14px}.ach small{color:var(--mut);font-size:12.5px;line-height:1.3;display:block}
.tl{list-style:none;padding:0;margin:0;border-left:2px solid var(--line)}
.tl li{position:relative;padding:6px 0 8px 14px;font-size:14px}
.tl li::before{content:"";position:absolute;left:-6px;top:11px;width:10px;height:10px;border-radius:50%;background:var(--navy2)}
.tl li.ach::before{background:var(--sun)}.tl li.elec::before{background:var(--red)}
.tl time{display:block;color:var(--mut);font-size:12.5px}
</style>`);
