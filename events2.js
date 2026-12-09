// More events: follow-up chains, festivals, the yearly address, the opposition leader, and new crises.
const isPH = () => S.cid === 'PHL';
const oppName = () => S.opp ? S.opp.n : 'the opposition leader';
function follow(id, days, a) { (S.follow = S.follow || []).push({ id, at: S.day + days, a }); }
const regOf = a => reg(a.r) || S.regions[0];
const FEST = {
  PHL: [[1, 'Sinulog', 'r7', 'Cebu City'], [1, 'Ati-Atihan', 'r6', 'Kalibo'], [2, 'Panagbenga', 'car', 'Baguio'], [5, 'Pahiyas', 'r4a', 'Lucban'], [8, 'Kadayawan', 'r11', 'Davao City'], [10, 'MassKara', 'r6', 'Bacolod'], [12, 'Giant Lantern Festival', 'r3', 'San Fernando']],
  IDN: [[3, 'Nyepi', 'nus', 'Bali'], [8, 'Independence Day', 'jav', 'Jakarta'], [6, 'Lake Toba Festival', 'sum', 'Medan']],
  VNM: [[2, 'Tết', 'vn', 'Hanoi'], [9, 'Mid-Autumn Festival', 'vc', 'Hoi An'], [4, 'Reunification Day', 'vs', 'Ho Chi Minh City']],
  MYS: [[4, 'Hari Raya', 'ps', 'Kuala Lumpur'], [6, 'Gawai', 'srw', 'Kuching'], [5, 'Kaamatan', 'sbh', 'Kota Kinabalu']],
  THA: [[4, 'Songkran', 'cen', 'Bangkok'], [11, 'Loy Krathong', 'nor', 'Chiang Mai'], [6, 'Phi Ta Khon', 'ne', 'Loei']]
};

EVENTS.push(
  // ----- follow-ups -----
  { id: 'minscandal2', w: () => 0, prep: a => ({ ...a, m: S.cabinet[a.post], P: POSTS.find(p => p.id === a.post) }), title: c => `New evidence against Secretary ${c.n}`, text: c => `Bank records show millions moved into accounts of Secretary ${c.n}'s relatives. The anti-graft court has issued a hold order. You defended this official before.`,
    ch: c => [{ t: 'Fire them now and apologize', h: 'Scandal ↓, you look weak', f: () => { if (S.cabinet[c.post]?.n === c.n) S.cabinet[c.post] = minister(null, true); S.scandal = Math.max(0, S.scandal - 10); addAppr(-2); } },
      { t: 'Keep defending them', h: 'Scandal ↑↑↑', f: () => { S.scandal += 25; addAppr(-6); grp('youth', -8); } }] },
  { id: 'loan2', w: () => 0, prep: a => a, title: c => `Railway loan from ${PARTNERS[c.who].n} runs into trouble`, text: c => `The railway is behind schedule and costs have ballooned. ${c.who === 'CHN' ? 'Critics say the loan terms let the lender seize assets if you default.' : 'The contractor wants more money to finish on time.'}`,
    ch: c => [{ t: 'Pay the extra cost', h: `−${fm(.6)}`, f: () => { spend(.6); S.projGr += .04; } },
      { t: 'Renegotiate the terms', h: '−10 PC, relations ↓', f: () => { S.pc -= 10; relc(c.who, -6); S.debt -= .5; } },
      { t: 'Cancel the project', h: 'Growth ↓, relations ↓↓', f: () => { S.projGr -= .1; relc(c.who, -15); addAppr(c.who === 'CHN' ? 2 : -1); } }] },
  { id: 'spoiler', w: () => 0, prep: a => (S.talks[a.k] ? a : null), title: c => `Hardliners attack during peace talks`, text: c => `A breakaway faction of ${C().ins[c.k]} ambushed soldiers in ${regOf(c).n}, killing several. The military wants talks suspended.`,
    ch: c => [{ t: 'Continue the talks', h: 'Military ↓, talks survive', f: () => { grp('military', -8); S.loyB -= 4; S.talks[c.k].p += 5; } },
      { t: 'Suspend the talks for now', h: 'Talks lose progress', f: () => { S.talks[c.k].p = Math.max(0, S.talks[c.k].p - 30); grp('military', 4); } },
      { t: 'Hunt the attackers, keep talking', h: '−5 PC', f: () => { S.pc -= 5; regOf(c).ins[c.k] = Math.max(0, (regOf(c).ins[c.k] || 0) - 5); } }] },
  { id: 'evacvideo', w: () => 0, prep: a => a, title: c => `Viral video: evacuees in ${regOf(c).n} still without food`, text: c => `A video of families sleeping on a muddy school floor, two weeks after the disaster, has millions of views. People are asking where national aid went.`,
    ch: c => [{ t: 'Go there yourself with aid', h: `−${fm(.08)}, −5 PC`, f: () => { spend(.08); S.pc -= 5; regOf(c).boost += 10; } }, { t: 'Blame the local government', h: 'Governor relations ↓↓', f: () => { regOf(c).gov.rel -= 25; regOf(c).boost -= 4; } }] },
  { id: 'activist', w: () => 0, prep: a => a, title: () => 'Student activist hurt in police dispersal', text: () => 'A 19-year-old student was badly injured when police broke up the protest. Campuses across the country are walking out.',
    ch: () => [{ t: 'Suspend the officers involved', h: 'Youth ↑, police morale ↓', f: () => { grp('youth', 8); S.idx.order -= 1; } }, { t: 'Defend the police', h: 'Youth ↓↓', f: () => { grp('youth', -12); S.regions[0].unrest += 8; } }] },
  { id: 'bpo2', w: () => 0, prep: a => a, title: c => `Tech hub opens in ${regOf(c).n}`, text: c => `The new service hub in ${regOf(c).n} opened with thousands of young hires. Local leaders invite you to the ribbon cutting.`,
    ch: c => [{ t: 'Attend the opening', h: '−3 PC, region ↑', f: () => { S.pc -= 3; regOf(c).boost += 6; grp('youth', 3); } }, { t: 'Send the Trade Secretary', h: '', f: () => { regOf(c).boost += 2; } }] },
  { id: 'strike2', w: () => 0, prep: a => a, title: () => 'Second strike wave paralyzes commuting', text: () => 'Drivers are back on strike, now joined by delivery riders. Schools have suspended classes.',
    ch: () => [{ t: 'Finally negotiate', h: `−${fm(.1)}`, f: () => { spend(.1); grp('labor', 6); } }, { t: 'Deploy military trucks as free rides', h: 'Approval ↑, labor ↓', f: () => { spend(.03); addAppr(1); grp('labor', -6); } }] },
  { id: 'ransom', w: () => 0, prep: a => a, title: () => 'Leak: the government paid ransom', text: c => `Documents show officials quietly paid kidnappers in ${regOf(c).n}. Militants are using the money to recruit.`,
    ch: c => [{ t: 'Deny everything', h: 'Scandal ↑', f: () => { S.scandal += 10; } }, { t: 'Admit it and promise a no-ransom policy', h: 'Approval ↓ now, trust ↑', f: () => { addAppr(-2); S.corrBase -= 1; } }] },

  // ----- new random events -----
  { id: 'ferry', w: () => (isPH() || S.cid === 'IDN' ? .4 : 0), prep: () => { const r = wpick(S.regions, x => (x.risk.t || .3)); return r ? { r } : null; }, title: c => `Ferry sinks off ${c.r.n}`, text: c => `An overloaded passenger ferry capsized in rough seas off ${c.r.n}. Dozens are missing. The coast guard had cleared it to sail.`,
    ch: c => [{ t: 'Ground old ferries, enforce new rules', h: 'Business ↓, safety ↑', f: () => { grp('business', -4); S.idx.drr += 2; addAppr(2); } }, { t: 'Charge the shipping company', h: '−5 PC', f: () => { S.pc -= 5; addAppr(1); } }, { t: 'Declare a day of mourning', h: '', f: () => { c.r.boost += 2; } }] },
  { id: 'bridge', w: () => (S.idx.infra < 50 || S.idx.corr > 55 ? .4 : .1), prep: () => ({ r: pick(S.regions) }), title: c => `Bridge collapses in ${c.r.n}`, text: c => `A 30-year-old bridge in ${c.r.n} collapsed with trucks on it. Engineers warn hundreds of bridges need urgent repair.`,
    ch: c => [{ t: 'Nationwide bridge inspection program', h: `−${fm(.3)}, infrastructure ↑`, f: () => { spend(.3); S.idx.infra += 2; } }, { t: 'Rebuild this bridge only', h: `−${fm(.05)}`, f: () => { spend(.05); c.r.boost += 2; } }, { t: 'Blame the contractor', h: 'Scandal ↑', f: () => { S.scandal += 4; } }] },
  { id: 'celebrity', w: () => .35, prep: () => ({ n: personName() }), title: c => `Celebrity ${c.n} wants to run under your party`, text: c => `${c.n}, a hugely popular TV star with no political experience, wants your endorsement for the next elections.`,
    ch: c => [{ t: 'Welcome them aboard', h: 'Approval ↑, critics sneer', f: () => { addAppr(3); grp('youth', -3); news(`${c.n} joins ${S.parties[0].n}.`, 'gov'); } }, { t: 'Politely decline', h: '', f: () => { grp('youth', 2); } }] },
  { id: 'sports', w: () => .4, prep: () => ({ what: pick(isPH() ? ['the national basketball team won the Asian Games gold', 'a Filipino boxer won a world title', 'a Filipina won the international beauty crown', 'the national team swept the SEA Games'] : ['the national team won the regional football championship', 'an athlete won Olympic gold', 'the national team topped the SEA Games medal table']) }),
    title: () => 'The nation celebrates a victory', text: c => `The whole country is cheering after ${c.what}.`,
    ch: () => [{ t: 'Welcome them at the palace', h: 'Approval ↑', f: () => { addAppr(3); } }, { t: 'Announce a sports development fund', h: `−${fm(.05)}, youth ↑`, f: () => { spend(.05); addAppr(2); grp('youth', 5); } }] },
  { id: 'trolls', w: () => .4, prep: () => ({}), title: () => 'Your aides propose a social media army', text: () => 'A consultant offers paid influencers and fake accounts to boost your image online.',
    ch: () => [{ t: 'Hire them', h: 'Approval ↑, big risk if exposed', f: () => { addAppr(4); if (Math.random() < .4) follow('trollleak', ri(60, 150), {}); } }, { t: 'Refuse and fund media literacy instead', h: `−${fm(.03)}`, f: () => { spend(.03); S.idx.press += 2; grp('youth', 3); } }] },
  { id: 'trollleak', w: () => 0, prep: a => a, title: () => 'Exposed: your administration paid troll farms', text: () => 'Investigative reporters traced hundreds of fake accounts to a consultant paid by your office.',
    ch: () => [{ t: 'Fire the consultant', h: 'Scandal ↑', f: () => { S.scandal += 12; addAppr(-4); } }, { t: 'Call it fake news', h: 'Scandal ↑↑', f: () => { S.scandal += 18; S.idx.press -= 2; } }] },
  { id: 'teachers', w: () => (fund('edu') < 1.05 ? .5 : .15), prep: () => ({}), title: () => 'Teachers demand a salary increase', text: () => 'Public school teachers wore black to class and threaten a mass leave. Many are leaving for jobs abroad.',
    ch: () => [{ t: 'Raise teachers\' pay', h: 'Education budget +2 points', f: () => { S.alloc.edu += 2; grp('youth', 4); grp('labor', 4); } }, { t: 'Give a one-time allowance', h: `−${fm(.12)}`, f: () => { spend(.12); } }, { t: 'Say there is no money', h: 'Education ↓', f: () => { S.idx.edu -= 2; grp('labor', -5); } }] },
  { id: 'nurses', w: () => (S.idx.health < 55 ? .4 : .1), prep: () => ({}), title: () => 'Nurses are leaving the country', text: () => 'One in five public hospital nurses resigned this year to work abroad. Wards are closing.',
    ch: () => [{ t: 'Raise nurses\' pay', h: 'Health budget +1.5 points', f: () => { S.alloc.health += 1.5; } }, { t: 'Cap nurse deployment abroad', h: 'OFW families ↓', f: () => { grp('ofw', -8); S.idx.health += 1; } }, { t: 'Do nothing', h: 'Health ↓', f: () => { S.idx.health -= 2; } }] },
  { id: 'narco', w: () => .35, prep: () => ({ r: pick(S.regions), n: personName() }), title: c => `Mayor linked to drug syndicate in ${c.r.n}`, text: c => `Police intelligence names Mayor ${c.n} in ${c.r.n} as protector of a drug ring. The mayor is a political ally of the governor.`,
    ch: c => [{ t: 'Publicly name and charge the mayor', h: 'Approval ↑, governor ↓', f: () => { addAppr(2); c.r.gov.rel -= 15; S.idx.order += 1; } }, { t: 'Investigate quietly', h: '−5 PC', f: () => { S.pc -= 5; S.idx.order += .5; } }, { t: 'Leave it, you need the votes', h: 'Corruption ↑', f: () => { S.corrBase += 1; c.r.gov.rel += 5; } }] },
  { id: 'landslide', w: () => (S.date.m >= 8 && S.date.m <= 12 ? .35 : .05), prep: () => { const r = wpick(S.regions, x => (x.risk.t || 0) + (x.ins.comm ? .3 : 0) + .05); return r ? { r } : null; }, title: c => `Landslide buries mining village in ${c.r.n}`, text: c => `Heavy rain triggered a landslide over a small-scale mining camp in ${c.r.n}. Rescuers are digging by hand.`,
    ch: c => [{ t: 'Ban mining in danger zones', h: 'Business ↓, safety ↑', f: () => { grp('business', -3); S.idx.drr += 2; } }, { t: 'Send rescue teams and aid', h: `−${fm(.04)}`, f: () => { spend(.04); c.r.boost += 3; } }] },
  { id: 'swinefever', w: () => .3, prep: () => ({}), title: () => 'Animal disease outbreak hits hog farms', text: () => 'A deadly swine fever is spreading. Pork prices are up 30% and backyard farmers are losing everything.',
    ch: () => [{ t: 'Cull and compensate farmers', h: `−${fm(.15)}, farmers ↑`, f: () => { spend(.15); grp('farmers', 6); S.tmp.infl += .3; } }, { t: 'Import pork to cut prices', h: 'Farmers ↓', f: () => { grp('farmers', -8); S.tmp.infl -= .2; } }] },
  { id: 'cyber', w: () => .3, prep: () => ({}), title: () => 'Hackers breach a government database', text: () => 'The personal data of millions of citizens, from health insurance records, is being sold online.',
    ch: () => [{ t: 'Create a cybersecurity command', h: `−${fm(.1)}`, f: () => { spend(.1); S.idx.order += 1; } }, { t: 'Downplay the breach', h: 'Scandal ↑', f: () => { S.scandal += 6; grp('youth', -4); } }] },
  { id: 'dumping', w: () => .25, prep: () => ({ who: pick(['CHN', 'KOR', 'IND']) }), title: c => `Cheap imports from ${PARTNERS[c.who].n} flood the market`, text: c => `Local steel and cement makers say dumped imports from ${PARTNERS[c.who].n} will force layoffs.`,
    ch: c => [{ t: 'Impose safeguard tariffs', h: 'Business ↑, relations ↓', f: () => { grp('business', 5); relc(c.who, -6); S.tmp.infl += .2; } }, { t: 'Let consumers enjoy low prices', h: 'Labor ↓', f: () => { grp('labor', -5); S.tmp.infl -= .2; } }] },
  { id: 'vpfeud', w: () => (isPH() && !sysInfo().parl ? .3 : 0), prep: () => ({ n: S.vp || (S.vp = personName()) }), title: c => `Vice President ${c.n} breaks with you`, text: c => `Elected separately and from a rival camp, Vice President ${c.n} resigned from your cabinet and now attacks your policies every week.`,
    ch: c => [{ t: 'Ignore them', h: '', f: () => { addAppr(-1); } }, { t: 'Cut the VP\'s office budget', h: 'Looks petty', f: () => { addAppr(-2); spend(-.01); } }, { t: 'Reach out for unity', h: '−5 PC, approval ↑', f: () => { S.pc -= 5; addAppr(2); } }] },
  { id: 'summit', w: () => .3, prep: () => ({ who: pick(['USA', 'JPN', 'KOR', 'EU', 'SGP', 'AUS'].filter(k => k in S.rel)) }), title: c => `Investors from ${PARTNERS[c.who].n} want a roadshow`, text: c => `Business groups in ${PARTNERS[c.who].n} invite you to pitch your country to investors.`,
    ch: c => [{ t: 'Lead the roadshow yourself', h: '−5 PC, growth ↑', f: () => { S.pc -= 5; relc(c.who, 5); S.tmp.growth += .4; grp('business', 4); } }, { t: 'Send the Trade Secretary', h: 'Smaller gain', f: () => { S.tmp.growth += .15 * minEff('trade'); } }, { t: 'Stay home', h: 'Critics call trips junkets', f: () => { addAppr(.5); } }] },
  { id: 'water', w: () => (S.date.m >= 3 && S.date.m <= 5 ? .5 : 0), prep: () => ({ ct: S.cities[0] }), title: c => `Water shortage in ${c.ct.n}`, text: c => `Dam levels are at record lows. Taps in ${c.ct.n} run dry for 12 hours a day.`,
    ch: c => [{ t: 'Fast-track a new dam', h: `−${fm(.4)}, long-term fix`, f: () => { spend(.4); S.regions[0].devB += 1; } }, { t: 'Order water rationing', h: 'Capital ↓', f: () => { S.regions[0].boost -= 4; } }, { t: 'Blame the private concessionaires', h: 'Business ↓', f: () => { grp('business', -4); addAppr(1); } }] },
  { id: 'heat', w: () => (S.date.m >= 4 && S.date.m <= 5 ? .45 : 0), prep: () => ({}), title: () => 'Extreme heat closes schools', text: () => `The heat index hit ${ri(46, 52)}°C. Students are fainting in classrooms without fans.`,
    ch: () => [{ t: 'Shift the school calendar', h: 'Youth ↑, some parents ↓', f: () => { grp('youth', 3); } }, { t: 'Buy fans and build shade for schools', h: `−${fm(.06)}`, f: () => { spend(.06); grp('youth', 4); } }] },
  { id: 'statevisit', w: () => .2, prep: () => ({ who: pick(Object.keys(S.rel).filter(k => S.rel[k] > 30)) || 'JPN' }), title: c => `The leader of ${PARTNERS[c.who].n} will visit`, text: c => `A state visit from ${PARTNERS[c.who].n} is planned. How big should the welcome be?`,
    ch: c => [{ t: 'Full state honors and a gala', h: `−${fm(.02)}, relations ↑↑`, f: () => { spend(.02); relc(c.who, 12); } }, { t: 'A working visit', h: 'Relations ↑', f: () => { relc(c.who, 5); } }] },
  { id: 'fishers', w: () => (S.sea && S.sea.t > 45 ? .45 : 0), prep: () => ({}), title: () => 'Fishermen driven off their fishing grounds', text: () => `Local fishermen say foreign vessels chased them away from waters they have fished for generations in the ${S.sea.n}.`,
    ch: () => [{ t: 'Escort them with the coast guard', h: 'Presence ↑, tension ↑', f: () => { S.sea.b += 2; S.sea.t += 4; grp('farmers', 4); } }, { t: 'Give fuel subsidies to fish elsewhere', h: `−${fm(.03)}`, f: () => { spend(.03); grp('farmers', 2); addAppr(-1); } }] },
  { id: 'oppattack', w: () => (S.opp && S.opp.pop > 45 ? .5 : .2), prep: () => ({}), title: () => `${oppName()} leads a massive rally`, text: () => `Opposition leader ${oppName()} drew a huge crowd, accusing your government of failing ordinary families. Popularity: ${S.opp.pop.toFixed(0)}.`,
    ch: () => [{ t: 'Answer with facts in a press briefing', h: '', f: () => { S.opp.pop -= 2; } }, { t: 'Launch a counter-rally', h: '−6 PC', f: () => { S.pc -= 6; S.opp.pop -= 4; addAppr(1); } }, { t: 'Stay above the fray', h: '', f: () => { S.opp.pop += 2; } }] },
  { id: 'oppdirt', w: () => (S.opp ? .3 : 0), prep: () => ({}), title: () => `Intelligence on ${oppName()}`, text: () => `Your allies obtained documents suggesting ${oppName()} hid properties from tax authorities.`,
    ch: () => [{ t: 'Leak it to the press', h: 'Opposition ↓↓, may backfire', f: () => { S.opp.pop -= 10; if (Math.random() < .35) { S.scandal += 10; news('The leak was traced to your allies. Critics call it political persecution.', 'bad'); } } }, { t: 'Refer it to the tax bureau properly', h: 'Slower, cleaner', f: () => { S.opp.pop -= 4; } }, { t: 'Ignore it', h: '', f: () => { } }] },
  { id: 'space', w: () => .12, prep: () => ({}), title: () => 'First homegrown satellite ready to launch', text: () => 'Young engineers at a state university built a small Earth-observation satellite to track floods and crops.',
    ch: () => [{ t: 'Fund the launch and a space agency', h: `−${fm(.05)}, youth ↑`, f: () => { spend(.05); grp('youth', 6); addAppr(2); } }, { t: 'Congratulate them', h: '', f: () => { grp('youth', 1); } }] },
  { id: 'festival', w: () => 0, prep: a => a, title: c => `${c.f} in ${c.city}`, text: c => pick([`Millions are expected at the ${c.f} in ${c.city}. Organizers would love for you to attend.`, `Tourism is booming for the ${c.f}. Local leaders invite you to join the celebrations in ${c.city}.`]),
    ch: c => [{ t: 'Join the celebration', h: '−3 PC, region ↑', f: () => { S.pc -= 3; regOf(c).boost += 6; S.tmp.growth += .05; S.stats.fest++; } }, { t: 'Send a video message', h: '', f: () => { regOf(c).boost += 1; } }] },
  { id: 'sona', w: () => 0, prep: () => ({}), title: () => (isPH() ? 'State of the Nation Address' : 'Annual address to the nation'), text: () => `Every year you report to ${legisName()} and the nation. Your speech sets the agenda for the year. Approval ${pct(S.approval, 0)}, growth ${pct(S.growth)}, inflation ${pct(S.infl)}.`,
    ch: () => [{ t: 'Jobs and the economy', h: 'Business ↑, +10 PC', f: () => { S.agenda = 'econ'; grp('business', 5); S.pc += 10; S.tmp.growth += .3; } },
      { t: 'Fighting poverty and hunger', h: 'Poor regions ↑, +10 PC', f: () => { S.agenda = 'pov'; S.regions.forEach(r => r.pov > 15 && (r.boost += 4)); S.pc += 10; } },
      { t: 'War on corruption', h: 'Corruption ↓, local bosses ↓', f: () => { S.agenda = 'corr'; S.corrBase -= 2; S.regions.forEach(r => r.gov.rel -= 5); addAppr(2); } },
      { t: 'Peace, order and sovereignty', h: 'Military ↑, order ↑', f: () => { S.agenda = 'sec'; grp('military', 6); S.idx.order += 1; } }] }
);

function maybeEvent() {
  const cnt = S.evc || (S.evc = {});
  const pool = EVENTS.map(e => ({ e, w: e.w() / (1 + (cnt[e.id] || 0) * .6) })).filter(x => x.w > 0 && !(S.seen['ev_' + x.e.id] > S.day - 200));
  const p = wpick(pool, x => x.w); if (!p) return;
  fireEvent(p.e);
}
function fireEvent(e, a) {
  if (!e) return;
  let ctx; try { ctx = e.prep(a); if (ctx) e.title(ctx); } catch (err) { console.warn('event skipped', e.id, err); return; }
  if (!ctx) return;
  S.seen['ev_' + e.id] = S.day;
  (S.evc = S.evc || {})[e.id] = (S.evc[e.id] || 0) + 1;
  pendingEvent = e.id;
  const title = e.title(ctx);
  news(title, 'event');
  showModal({ title, text: e.text(ctx), choices: e.ch(ctx), ev: 1 });
}
function calendarEvents() {
  const d = S.date;
  // follow-ups
  if (S.follow && S.follow.length) {
    const due = S.follow.filter(f => f.at <= S.day); S.follow = S.follow.filter(f => f.at > S.day);
    due.forEach(f => fireEvent(EVENTS.find(e => e.id === f.id), f.a));
  }
  const ev = id => fireEvent(EVENTS.find(e => e.id === id));
  if (d.m === 5 && d.d === 1 && (S.groups.labor < 50 || Math.random() < .35)) ev('wage');
  if (d.m === 6 && d.d === 12 && isPH() && Math.random() < .5) ev('indep');
  if (d.m === 12 && d.d === 1 && Math.random() < .5) ev('xmas');
  if (d.m === 10 && d.d === 1 && typeof budgetHearing === 'function') budgetHearing();
  if (d.d === 22 && d.m === (isPH() ? 7 : 8)) ev('sona');
  if (d.d === 10) {
    const list = (FEST[S.cid] || []).filter(f => f[0] === d.m);
    const fresh = list.filter(f => !(S.seen['fest_' + f[1]] >= S.date.y - 1));
    if (fresh.length && Math.random() < .45) { const f = pick(fresh); S.seen['fest_' + f[1]] = S.date.y; fireEvent(EVENTS.find(e => e.id === 'festival'), { f: f[1], r: f[2], city: f[3] }); }
  }
}
