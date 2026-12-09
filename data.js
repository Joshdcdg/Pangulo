// Static game data. Money is stored in US$ billions and shown in local currency.
const NAMES = {
  PHL: {
    f: 'Jose Maria Antonio Ricardo Elena Rosario Manuel Carmela Ramon Teresita Eduardo Lourdes Fernando Cristina Rodolfo Angelica Benjamin Patricia Rogelio Marites Danilo Jocelyn Ernesto Liza Reynaldo Charito Victor Bea Paolo Miguel Andrea Carlo Katrina Joaquin Isabel Rafael Nina Arnel Rowena Dindo'.split(' '),
    l: ['Dela Cruz','Santos','Bautista','Mendoza','Villanueva','Castillo','Navarro','Gonzales','Ocampo','Salazar','Domingo','Aguilar','Pascual','Mercado','Soriano','Rivera','Flores','Torres','Manalo','Dizon','Panganiban','Macaraeg','Buenaventura','Alcantara','Evangelista','Fajardo','Galang','Ilagan','Javier','Labrador','Magbanua','Natividad','Quiambao','Sarmiento','Umali','Yap','Lim','Uy','Velasco','Concepcion'],
    mf: 'Abdul Ismael Norhaya Jamal Samira Faisal Amina Yusuf Rashid Farida'.split(' '),
    ml: 'Abubakar Hassan Usman Malik Rahman Tago Ali Sultan Ibrahim Salih'.split(' ')
  },
  IDN: { f: 'Agus Budi Dewi Sri Rina Adi Eko Wahyu Siti Putri Hendra Fajar Ratna Yudi Indra Lestari'.split(' '), l: 'Santoso Wijaya Pratama Hidayat Saputra Kusuma Nugroho Setiawan Halim Siregar Lubis Rahardjo Purnomo Harahap'.split(' ') },
  VNM: { f: 'Minh Lan Hung Thu Duc Mai Quang Hoa Tuan Linh Khanh Thanh'.split(' '), l: 'Nguyen Tran Le Pham Hoang Vu Dang Bui Do Ho Ngo Duong'.split(' ') },
  MYS: { f: 'Ahmad Siti Farid Nurul Hafiz Aisyah Wei Ling Kumar Priya Azman Zainab'.split(' '), l: 'Rahman Ismail Hamid Yusof Tan Lim Wong Raj Osman Bakar Aziz Chong'.split(' ') },
  THA: { f: 'Somchai Suda Anan Malee Prasert Nok Kittisak Siriporn Chaiya Pim Wichai Ratana'.split(' '), l: 'Srisuk Chaiyaporn Wongsawat Boonmee Thongdee Kaewkla Rattanakorn Saelim Phromma Inthasorn'.split(' ') }
};

const PARTNERS = {
  USA: { n: 'United States', inv: 1, ofw: .25, pact: 1 },
  CHN: { n: 'China', inv: 1, ofw: .05, pact: 0 },
  JPN: { n: 'Japan', inv: 1, ofw: .1, pact: 1 },
  KOR: { n: 'South Korea', inv: .6, ofw: .05, pact: 1 },
  AUS: { n: 'Australia', inv: .4, ofw: .05, pact: 1 },
  EU: { n: 'European Union', inv: .7, ofw: .1, pact: 0 },
  GULF: { n: 'Gulf States', inv: .3, ofw: .5, pact: 0 },
  RUS: { n: 'Russia', inv: .1, ofw: 0, pact: 0 },
  IND: { n: 'India', inv: .3, ofw: 0, pact: 1 },
  PHL: { n: 'Philippines', inv: .2, ofw: 0, pact: 1 },
  IDN: { n: 'Indonesia', inv: .3, ofw: 0, pact: 1 },
  VNM: { n: 'Vietnam', inv: .3, ofw: 0, pact: 1 },
  MYS: { n: 'Malaysia', inv: .3, ofw: .05, pact: 1 },
  THA: { n: 'Thailand', inv: .3, ofw: 0, pact: 1 },
  SGP: { n: 'Singapore', inv: .8, ofw: .1, pact: 1 }
};

const DEPTS = [
  ['edu', 'Education'], ['health', 'Health'], ['infra', 'Public works'], ['def', 'Defense'],
  ['police', 'Police & interior'], ['welfare', 'Social welfare'], ['agri', 'Agriculture'],
  ['env', 'Environment & disaster'], ['local', 'Local government share']
];

const POSTS = [
  { id: 'es', n: 'Executive Secretary', fx: 'More political capital each month' },
  { id: 'fin', n: 'Finance', fx: 'Better tax collection' },
  { id: 'edu', n: 'Education', d: 'edu' },
  { id: 'health', n: 'Health', d: 'health' },
  { id: 'infra', n: 'Public Works & Highways', d: 'infra', fx: 'Project speed and honesty' },
  { id: 'def', n: 'National Defense', d: 'def', fx: 'Military loyalty' },
  { id: 'int', n: 'Interior & Local Government', d: 'police' },
  { id: 'dswd', n: 'Social Welfare', d: 'welfare' },
  { id: 'agri', n: 'Agriculture', d: 'agri' },
  { id: 'env', n: 'Environment & Disaster Response', d: 'env' },
  { id: 'dfa', n: 'Foreign Affairs', fx: 'Bigger diplomatic gains' },
  { id: 'trade', n: 'Trade & Industry', fx: 'Investment and growth' },
  { id: 'jus', n: 'Justice', fx: 'Fights corruption' }
];

const GROUPS = {
  business: 'Business', labor: 'Labor unions', farmers: 'Farmers & fisherfolk', church: 'Church',
  military: 'Military', youth: 'Youth & students', ofw: 'OFW families'
};

const SYSTEMS = {
  presidential: { n: 'Presidential republic (unitary)', title: 'President' },
  fedpres: { n: 'Federal presidential republic', title: 'President', fed: 1 },
  parl: { n: 'Parliamentary republic (unitary)', title: 'Prime Minister', parl: 1 },
  fedparl: { n: 'Federal parliamentary republic', title: 'Prime Minister', parl: 1, fed: 1 },
  oneparty: { n: 'One-party socialist republic', title: 'General Secretary', one: 1 },
  monarchy: { n: 'Constitutional monarchy (parliamentary)', title: 'Prime Minister', parl: 1, mon: 1 }
};

// ide: -2 left ... +2 right. fx is applied once on enactment; mods are permanent.
const BILLS = [
  { id: 'tuition', n: 'Free College Tuition Expansion', ide: -1, d: 'Free tuition at all state universities and colleges.', mods: { spend: .25, idx: { edu: 6 } }, g: { youth: 12, business: -2 } },
  { id: 'uhc', n: 'Universal Health Care Funding Act', ide: -1, d: 'Fully funds health insurance for every citizen.', mods: { spend: .35, idx: { health: 8 } }, g: { labor: 6, youth: 3 } },
  { id: 'wage', n: 'Minimum Wage Hike', ide: -1.5, d: 'Raises the daily minimum wage nationwide.', mods: { infl: .4, pov: -1.2, growth: -.1 }, g: { labor: 18, business: -15 } },
  { id: 'foi', n: 'Freedom of Information Act', ide: -.5, d: 'Opens government records to the public.', fx: { corr: -6, press: 8 }, g: { youth: 6 } },
  { id: 'antidyn', n: 'Anti-Political Dynasty Act', ide: -.5, d: 'Bans relatives from holding office in the same area at the same time.', fx: { corr: -8, govRel: -25 }, g: { youth: 10 }, opp: { ull: -40 } },
  { id: 'divorce', n: 'Absolute Divorce Act', ide: -1, d: 'Legalizes divorce.', only: ['PHL'], g: { church: -22, youth: 8 } },
  { id: 'sogie', n: 'SOGIE Equality Act', ide: -1, d: 'Bans discrimination based on sexual orientation and gender identity.', g: { church: -14, youth: 10 }, rel: { EU: 5 } },
  { id: 'deathpen', n: 'Death Penalty Restoration', ide: 1.5, d: 'Restores capital punishment for heinous crimes.', fx: { press: -3 }, mods: { idx: { order: 4 } }, g: { church: -20 }, rel: { EU: -15 }, temp: 4 },
  { id: 'rotc', n: 'Mandatory ROTC', ide: 1, d: 'Military training for all senior high school students.', fx: { loyalty: 8 }, mods: { mil: 2 }, g: { youth: -12, military: 12 } },
  { id: 'antiterror', n: 'Anti-Terrorism Act', ide: 1.2, d: 'Wider powers to arrest and detain terror suspects.', fx: { press: -8 }, mods: { ins: -.6 }, g: { youth: -8, military: 8 } },
  { id: 'mining', n: 'Mining Moratorium', ide: -.8, d: 'Halts new large-scale mining permits.', mods: { growth: -.15, idx: { drr: 6 } }, g: { business: -10, farmers: 6, church: 6 } },
  { id: 'rice', n: 'Rice Import Liberalization', ide: 1, d: 'Removes import quotas on rice.', mods: { infl: -.5, idx: { food: 4 } }, g: { farmers: -18, labor: 6 }, only: ['PHL', 'IDN', 'MYS'] },
  { id: 'corptax', n: 'Corporate Recovery & Tax Incentives', ide: 1, d: 'Rationalizes incentives and attracts foreign investors.', mods: { growth: .25, rev: -.3 }, g: { business: 14, labor: -3 } },
  { id: 'transport', n: 'Public Transport Modernization', ide: .3, d: 'Replaces old jeepneys and buses with modern units.', mods: { growth: .05, idx: { infra: 3 } }, fx: { unrest: 6 }, g: { labor: -8, youth: 4 } },
  { id: 'ruralelec', n: 'Total Rural Electrification', ide: -.3, d: 'Brings power to every remote village.', fx: { cost: 1.2, dev: 4 }, g: { farmers: 10 } },
  { id: 'natid', n: 'National Digital ID System', ide: .3, d: 'One digital ID for all government services.', fx: { cost: .3, corr: -3 }, mods: { rev: .2 }, g: { youth: 2 } },
  { id: 'ofwdept', n: 'Department of Migrant Workers Act', ide: 0, d: 'A full department to protect overseas workers.', only: ['PHL'], mods: { spend: .03 }, g: { ofw: 20 } },
  { id: 'gambling', n: 'Offshore Gaming Ban', ide: -.2, d: 'Bans offshore online gambling operators.', mods: { rev: -.1, idx: { order: 3 } }, fx: { corr: -4 }, g: { church: 8, business: -4 }, only: ['PHL'] },
  { id: 'bangsamoro', n: 'Bangsamoro Autonomy Expansion', ide: -.3, d: 'Gives the Bangsamoro region more powers and funds.', only: ['PHL'], fx: { regIns: ['barmm', -25], cost: .6 }, g: { military: -4 } },
  { id: 'agrarian', n: 'Agrarian Reform Completion', ide: -1.2, d: 'Distributes remaining large estates to farmers.', mods: { pov: -1, idx: { food: 3 } }, g: { farmers: 20, business: -10 }, opp: { ull: -15 } },
  { id: 'climate', n: 'Climate Resilience Act', ide: -.5, d: 'Climate-proofs infrastructure and plans for disasters.', mods: { spend: .1, idx: { drr: 10 } }, g: { youth: 6 } },
  { id: 'ombud', n: 'Independent Anti-Graft Commission', ide: 0, d: 'A new commission with power to prosecute officials.', fx: { corr: -10, govRel: -10 }, g: { youth: 8, business: 6 }, opp: { ull: -25 } }
];

const EOS = [
  { id: 'crackdown', n: 'Anti-crime crackdown', d: 'Aggressive police operations against crime and drugs. Popular at first, but human-rights groups and Western partners object.', pc: 15, on: { order: 8, press: -1, appr: 3 }, g: { church: -6, military: 4 }, rel: { EU: -2, USA: -1 } },
  { id: 'pricefreeze', n: 'Price freeze on basic goods', d: 'Caps prices of rice, sugar and fuel. Lowers inflation but hurts suppliers.', pc: 10, on: { infl: -.8, growth: -.15 }, g: { business: -4, labor: 3, farmers: -3 } },
  { id: 'austerity', n: 'Hiring freeze & austerity', d: 'Cuts government spending by 6%.', pc: 8, on: { spendCut: .06 }, g: { labor: -3 } },
  { id: 'opendata', n: 'Open data & e-procurement', d: 'Puts all contracts online. Slowly cuts corruption; local bosses dislike it.', pc: 10, on: { corr: -.4 }, g: { business: 2 } },
  { id: 'visafree', n: 'Visa-free tourism push', d: 'Opens the country to more tourists.', pc: 6, on: { growth: .08 }, g: { business: 2 } },
  { id: 'fuelexcise', n: 'Suspend fuel excise tax', d: 'Cheaper fuel and transport, but less revenue.', pc: 8, on: { infl: -.5, rev: -.4 }, g: { labor: 3 } }
];

const PROJECTS = [
  { id: 'road', n: 'Expressway', c: 1.2, mo: 24, dev: 6, gr: .04, ap: 3 },
  { id: 'bridge', n: 'Inter-island bridge', c: 2.4, mo: 36, dev: 8, gr: .06, ap: 4 },
  { id: 'airport', n: 'Airport upgrade', c: 1.4, mo: 30, dev: 6, gr: .05, ap: 3 },
  { id: 'port', n: 'Seaport expansion', c: .8, mo: 20, dev: 5, gr: .04, ap: 2 },
  { id: 'rail', n: 'Commuter railway', c: 3, mo: 48, dev: 10, gr: .08, ap: 6 },
  { id: 'irrig', n: 'Irrigation network', c: .4, mo: 14, dev: 3, pov: -1.5, ap: 3, g: { farmers: 3 } },
  { id: 'power', n: 'Renewable power plant', c: 1, mo: 24, dev: 5, gr: .04, ap: 2 },
  { id: 'hosp', n: 'Regional hospital', c: .25, mo: 14, dev: 2, ap: 4, idx: { health: .6 } },
  { id: 'univ', n: 'State university campus', c: .2, mo: 16, dev: 2, ap: 3, idx: { edu: .6 }, g: { youth: 2 } },
  { id: 'flood', n: 'Flood control system', c: .6, mo: 18, dev: 3, res: 25, ap: 3 },
  { id: 'ecozone', n: 'Special economic zone', c: .5, mo: 18, dev: 5, gr: .06, ap: 2, g: { business: 2 } },
  { id: 'housing', n: 'Mass housing program', c: .5, mo: 20, dev: 2, pov: -1, ap: 4 }
];

const ARMS = [
  { id: 'jets', n: 'Multirole fighter jets (12)', c: 1.6, mo: 30, b: { air: 18 } },
  { id: 'frig', n: 'Missile frigates (2)', c: 1.1, mo: 36, b: { navy: 14 }, sea: 6 },
  { id: 'cutter', n: 'Coast guard cutters (10)', c: .45, mo: 18, b: { navy: 7 }, sea: 10 },
  { id: 'heli', n: 'Attack helicopters (8)', c: .5, mo: 20, b: { air: 7, army: 4 } },
  { id: 'drone', n: 'Drones & coastal radar', c: .35, mo: 12, b: { air: 5, navy: 4 }, sea: 4 },
  { id: 'inf', n: 'Infantry modernization', c: .4, mo: 12, b: { army: 10 } },
  { id: 'sub', n: 'Diesel submarines (2)', c: 1.8, mo: 48, b: { navy: 18 }, sea: 8 }
];

const COUNTRIES = {
  PHL: {
    n: 'Philippines', title: 'President', cur: { s: '₱', r: 58 }, start: [2028, 7, 1],
    pop: 116, gdp: 560, pot: 5.9, infl: 3.2, unemp: 4.3, debt: 60, cash: 20,
    tax: { inc: 25, corp: 25, vat: 12, tar: 5 }, spend: 19.5,
    alloc: { edu: 17, health: 9, infra: 21, def: 6, police: 7, welfare: 12, agri: 6, env: 4, local: 18 },
    idx: { edu: 48, health: 46, infra: 42, order: 50, corr: 58, drr: 45, food: 50, press: 55 },
    mil: { army: 45, navy: 25, air: 20, loyalty: 62 },
    sys: 'presidential', term: 6, limit: 1, midterm: 3, elecMonth: 5,
    chambers: [['house', 'House of Representatives', 316], ['senate', 'Senate', 24]],
    legis: 'Congress', cha: 1,
    sea: { n: 'West Philippine Sea', rival: 'CHN', t: 55, p: 35 },
    ins: { comm: 'Communist insurgents', sep: 'Separatist fighters', ext: 'Extremist cells' },
    parties: [
      { id: 'kal', n: 'Partido Kalayaan', ide: -.5, c: '#e8a33d', h: .2, s: .25 },
      { id: 'ap', n: 'Alyansang Progresibo', ide: -1.6, c: '#c2185b', h: .06, s: .08 },
      { id: 'pp', n: 'Pederalistang Pilipino', ide: 1.1, c: '#2e7d32', h: .2, s: .21 },
      { id: 'ull', n: 'Unyon ng mga Lalawigan', ide: .5, c: '#6d4c41', h: .2, s: .12, pork: 1 }
    ],
    groups: ['business', 'labor', 'farmers', 'church', 'military', 'youth', 'ofw'],
    rel: { USA: 58, CHN: -8, JPN: 65, KOR: 45, AUS: 50, EU: 35, GULF: 45, RUS: 5, IND: 35, IDN: 45, VNM: 40, MYS: 28, THA: 40, SGP: 50 },
    remit: 1,
    regions: [
      { id: 'ncr', n: 'National Capital Region', s: 'NCR', pop: 14.0, gdp: 31, pov: 4, ins: {}, risk: { t: .5, q: .7, f: 1 } },
      { id: 'car', n: 'Cordillera (CAR)', s: 'CAR', pop: 1.9, gdp: 1.6, pov: 8, ins: { comm: 14 }, risk: { t: .6, q: .6 } },
      { id: 'r1', n: 'Ilocos Region', s: 'I', pop: 5.4, gdp: 3.2, pov: 9, ins: {}, risk: { t: .7, q: .4 } },
      { id: 'r2', n: 'Cagayan Valley', s: 'II', pop: 3.8, gdp: 2, pov: 13, ins: { comm: 10 }, risk: { t: .9, q: .3, f: .5 } },
      { id: 'r3', n: 'Central Luzon', s: 'III', pop: 12.7, gdp: 11, pov: 7, ins: {}, risk: { t: .6, q: .4, v: .3, f: .8 } },
      { id: 'r4a', n: 'CALABARZON', s: 'IV-A', pop: 16.8, gdp: 14.5, pov: 7, ins: {}, risk: { t: .5, q: .5, v: .5 } },
      { id: 'r4b', n: 'MIMAROPA', s: 'IV-B', pop: 3.3, gdp: 1.8, pov: 15, ins: { comm: 14 }, risk: { t: .6 } },
      { id: 'r5', n: 'Bicol Region', s: 'V', pop: 6.3, gdp: 2.3, pov: 25, ins: { comm: 28 }, risk: { t: 1.3, v: .8 } },
      { id: 'r6', n: 'Western Visayas', s: 'VI', pop: 8.0, gdp: 4.6, pov: 15, ins: { comm: 16 }, risk: { t: .7, v: .2 } },
      { id: 'r7', n: 'Central Visayas', s: 'VII', pop: 8.3, gdp: 6.6, pov: 18, ins: {}, risk: { t: .8, q: .6 } },
      { id: 'r8', n: 'Eastern Visayas', s: 'VIII', pop: 4.6, gdp: 2, pov: 26, ins: { comm: 28 }, risk: { t: 1.4, q: .4 } },
      { id: 'r9', n: 'Zamboanga Peninsula', s: 'IX', pop: 4.0, gdp: 2, pov: 26, ins: { ext: 18 }, risk: { t: .2, q: .4 } },
      { id: 'r10', n: 'Northern Mindanao', s: 'X', pop: 5.2, gdp: 4, pov: 22, ins: { comm: 14 }, risk: { t: .3, f: .6 } },
      { id: 'r11', n: 'Davao Region', s: 'XI', pop: 5.4, gdp: 4.6, pov: 11, ins: { comm: 14 }, risk: { t: .2, q: .7 } },
      { id: 'r12', n: 'SOCCSKSARGEN', s: 'XII', pop: 5.0, gdp: 2.8, pov: 25, ins: { comm: 8, sep: 10 }, risk: { t: .1, q: .6 } },
      { id: 'r13', n: 'Caraga', s: 'XIII', pop: 2.9, gdp: 1.5, pov: 26, ins: { comm: 30 }, risk: { t: .5, q: .5 } },
      { id: 'barmm', n: 'Bangsamoro (BARMM)', s: 'BARMM', pop: 4.9, gdp: 1.2, pov: 35, ins: { sep: 40, ext: 32 }, risk: { t: .1, f: .6 }, mus: 1 }
    ],
    cities: [
      { id: 'mnl', n: 'Manila', r: 'ncr', pop: 1.9, issue: 'Traffic and flooding' },
      { id: 'cebu', n: 'Cebu City', r: 'r7', pop: 1, issue: 'Traffic' },
      { id: 'davao', n: 'Davao City', r: 'r11', pop: 1.8, issue: 'Water supply' },
      { id: 'zam', n: 'Zamboanga City', r: 'r9', pop: 1, issue: 'Security' },
      { id: 'cdo', n: 'Cagayan de Oro', r: 'r10', pop: .75, issue: 'Flooding' },
      { id: 'ilo', n: 'Iloilo City', r: 'r6', pop: .46, issue: 'Power costs', la: 1 },
      { id: 'bac', n: 'Bacolod', r: 'r6', pop: .6, issue: 'Sugar industry slump' },
      { id: 'bag', n: 'Baguio', r: 'car', pop: .37, issue: 'Overcrowding' },
      { id: 'gen', n: 'General Santos', r: 'r12', pop: .7, issue: 'Fishing port decline' },
      { id: 'ang', n: 'Angeles–Clark', r: 'r3', pop: .5, issue: 'Airport capacity' }
    ]
  },
  IDN: {
    n: 'Indonesia', title: 'President', cur: { s: 'Rp', r: 16000 }, start: [2029, 10, 20],
    pop: 285, gdp: 1500, pot: 5.1, infl: 2.8, unemp: 4.8, debt: 40, cash: 35,
    tax: { inc: 22, corp: 22, vat: 12, tar: 6 }, spend: 16,
    alloc: { edu: 20, health: 6, infra: 18, def: 8, police: 7, welfare: 12, agri: 6, env: 4, local: 19 },
    idx: { edu: 50, health: 45, infra: 45, order: 55, corr: 60, drr: 45, food: 55, press: 50 },
    mil: { army: 55, navy: 40, air: 35, loyalty: 60 },
    sys: 'presidential', term: 5, limit: 2, elecMonth: 2,
    chambers: [['house', 'People\'s Representative Council', 580]], legis: 'Parliament',
    sea: { n: 'North Natuna Sea', rival: 'CHN', t: 35, p: 50 },
    ins: { sep: 'Papuan separatists', ext: 'Extremist cells' },
    parties: [
      { id: 'pnb', n: 'Partai Nusantara Baru', ide: .3, c: '#c62828', h: .22 },
      { id: 'prk', n: 'Partai Rakyat Karya', ide: .6, c: '#f9a825', h: .2 },
      { id: 'pum', n: 'Partai Umat Madani', ide: 1.2, c: '#2e7d32', h: .15 },
      { id: 'pdb', n: 'Partai Daerah Bersatu', ide: .2, c: '#6d4c41', h: .13, pork: 1 }
    ],
    groups: ['business', 'labor', 'farmers', 'church', 'military', 'youth', 'ofw'],
    rel: { USA: 40, CHN: 35, JPN: 55, KOR: 45, AUS: 30, EU: 35, GULF: 50, RUS: 15, IND: 40, PHL: 45, VNM: 35, MYS: 40, THA: 40, SGP: 50 },
    remit: .3,
    regions: [
      { id: 'jav', n: 'Java', s: 'Java', pop: 157, gdp: 57, pov: 8, ins: { ext: 10 }, risk: { q: .8, v: 1, f: .8 } },
      { id: 'sum', n: 'Sumatra', s: 'Sumatra', pop: 60, gdp: 22, pov: 9, ins: {}, risk: { q: 1, v: .5, f: .6 } },
      { id: 'kal', n: 'Kalimantan', s: 'Kalimantan', pop: 17, gdp: 8, pov: 6, ins: {}, risk: { f: .7 } },
      { id: 'sul', n: 'Sulawesi', s: 'Sulawesi', pop: 20, gdp: 7, pov: 10, ins: { ext: 10 }, risk: { q: .9 } },
      { id: 'nus', n: 'Bali & Nusa Tenggara', s: 'Nusa', pop: 15, gdp: 3, pov: 15, ins: {}, risk: { q: .7, v: .6 } },
      { id: 'pap', n: 'Maluku & Papua', s: 'Papua', pop: 9, gdp: 3, pov: 22, ins: { sep: 30 }, risk: { q: .7 } }
    ],
    cities: [
      { id: 'jkt', n: 'Jakarta', r: 'jav', pop: 11, issue: 'Sinking coastline' },
      { id: 'sby', n: 'Surabaya', r: 'jav', pop: 3, issue: 'Port congestion' },
      { id: 'mdn', n: 'Medan', r: 'sum', pop: 2.5, issue: 'Crime' }
    ]
  },
  VNM: {
    n: 'Vietnam', title: 'General Secretary', cur: { s: '₫', r: 25000 }, start: [2026, 2, 1],
    pop: 102, gdp: 500, pot: 6.6, infl: 3.5, unemp: 2.2, debt: 37, cash: 30,
    tax: { inc: 20, corp: 20, vat: 10, tar: 5 }, spend: 15.5,
    alloc: { edu: 18, health: 8, infra: 24, def: 9, police: 8, welfare: 9, agri: 8, env: 4, local: 12 },
    idx: { edu: 58, health: 52, infra: 50, order: 65, corr: 55, drr: 50, food: 62, press: 20 },
    mil: { army: 60, navy: 45, air: 40, loyalty: 75 },
    sys: 'oneparty', term: 5, limit: 2, elecMonth: 1,
    chambers: [['house', 'National Assembly', 500]], legis: 'National Assembly',
    sea: { n: 'East Sea', rival: 'CHN', t: 50, p: 50 },
    ins: {},
    parties: [
      { id: 'ref', n: 'Reformist faction', ide: .4, c: '#1e88e5', h: .25 },
      { id: 'cons', n: 'Conservative faction', ide: -1, c: '#b71c1c', h: .3 },
      { id: 'sec', n: 'Security bloc', ide: .8, c: '#33691e', h: .15 },
      { id: 'prov', n: 'Provincial bloc', ide: 0, c: '#6d4c41', h: .1, pork: 1 }
    ],
    groups: ['business', 'labor', 'farmers', 'church', 'military', 'youth'],
    rel: { USA: 35, CHN: 25, JPN: 55, KOR: 60, AUS: 35, EU: 40, GULF: 20, RUS: 45, IND: 45, PHL: 40, IDN: 35, MYS: 35, THA: 35, SGP: 50 },
    remit: .5,
    regions: [
      { id: 'vn', n: 'Northern Vietnam', s: 'North', pop: 38, gdp: 38, pov: 6, ins: {}, risk: { t: .6, f: .8 } },
      { id: 'vc', n: 'Central Vietnam', s: 'Central', pop: 26, gdp: 18, pov: 9, ins: {}, risk: { t: 1.3, f: .9 } },
      { id: 'vs', n: 'Southern Vietnam', s: 'South', pop: 38, gdp: 44, pov: 4, ins: {}, risk: { t: .3, f: 1 } }
    ],
    cities: [
      { id: 'hn', n: 'Hanoi', r: 'vn', pop: 8.5, issue: 'Air pollution' },
      { id: 'hcm', n: 'Ho Chi Minh City', r: 'vs', pop: 9.5, issue: 'Flooding' },
      { id: 'dn', n: 'Da Nang', r: 'vc', pop: 1.2, issue: 'Typhoon exposure' }
    ]
  },
  MYS: {
    n: 'Malaysia', title: 'Prime Minister', cur: { s: 'RM', r: 4.4 }, start: [2028, 1, 1],
    pop: 35, gdp: 460, pot: 4.5, infl: 2.4, unemp: 3.3, debt: 64, cash: 25,
    tax: { inc: 24, corp: 24, vat: 8, tar: 5 }, spend: 15,
    alloc: { edu: 20, health: 10, infra: 16, def: 6, police: 8, welfare: 12, agri: 5, env: 4, local: 19 },
    idx: { edu: 60, health: 62, infra: 62, order: 62, corr: 48, drr: 52, food: 55, press: 50 },
    mil: { army: 45, navy: 35, air: 35, loyalty: 65 },
    sys: 'monarchy', term: 5, limit: 0, elecMonth: 11,
    chambers: [['house', 'Dewan Rakyat', 222]], legis: 'Parliament',
    sea: { n: 'South China Sea', rival: 'CHN', t: 30, p: 45 },
    ins: { ext: 'Cross-border militants' },
    parties: [
      { id: 'pbm', n: 'Pakatan Bersatu Malaysia', ide: -.3, c: '#d32f2f', h: .2 },
      { id: 'bnr', n: 'Barisan Nasional Raya', ide: .6, c: '#1565c0', h: .2 },
      { id: 'pim', n: 'Parti Islam Murni', ide: 1.4, c: '#2e7d32', h: .2 },
      { id: 'gbr', n: 'Gabungan Borneo', ide: .2, c: '#6d4c41', h: .13, pork: 1 }
    ],
    groups: ['business', 'labor', 'farmers', 'church', 'military', 'youth'],
    rel: { USA: 40, CHN: 40, JPN: 55, KOR: 45, AUS: 45, EU: 35, GULF: 55, RUS: 15, IND: 40, PHL: 30, IDN: 45, VNM: 35, THA: 40, SGP: 55 },
    remit: .1,
    regions: [
      { id: 'ps', n: 'Central & Southern Peninsula', s: 'Central', pop: 15, gdp: 55, pov: 3, ins: {}, risk: { f: .6 } },
      { id: 'pn', n: 'Northern & East Coast', s: 'North', pop: 12, gdp: 25, pov: 7, ins: {}, risk: { f: .9 } },
      { id: 'sbh', n: 'Sabah & Labuan', s: 'Sabah', pop: 3.6, gdp: 9, pov: 19, ins: { ext: 15 }, risk: { q: .3, f: .5 } },
      { id: 'srw', n: 'Sarawak', s: 'Sarawak', pop: 2.9, gdp: 11, pov: 9, ins: {}, risk: { f: .6 } }
    ],
    cities: [
      { id: 'kl', n: 'Kuala Lumpur', r: 'ps', pop: 2, issue: 'Housing costs' },
      { id: 'jb', n: 'Johor Bahru', r: 'ps', pop: 1, issue: 'Border congestion' },
      { id: 'pen', n: 'George Town', r: 'pn', pop: .8, issue: 'Traffic' }
    ]
  },
  THA: {
    n: 'Thailand', title: 'Prime Minister', cur: { s: '฿', r: 34 }, start: [2027, 7, 1],
    pop: 71, gdp: 560, pot: 3, infl: 1.2, unemp: 1, debt: 64, cash: 30,
    tax: { inc: 22, corp: 20, vat: 7, tar: 6 }, spend: 14,
    alloc: { edu: 19, health: 11, infra: 17, def: 9, police: 9, welfare: 12, agri: 7, env: 3, local: 13 },
    idx: { edu: 52, health: 64, infra: 58, order: 58, corr: 58, drr: 50, food: 70, press: 40 },
    mil: { army: 60, navy: 40, air: 50, loyalty: 45 },
    sys: 'monarchy', term: 4, limit: 0, elecMonth: 5,
    chambers: [['house', 'House of Representatives', 500], ['senate', 'Senate', 200]], legis: 'National Assembly',
    ins: { sep: 'Southern insurgents' },
    parties: [
      { id: 'pkp', n: 'Prachachon Kao Na', ide: -.8, c: '#ef6c00', h: .3, s: .1 },
      { id: 'ptr', n: 'Phak Thai Ruamjai', ide: -.2, c: '#c62828', h: .22, s: .1 },
      { id: 'prc', n: 'Phak Rak Chat', ide: 1.4, c: '#1565c0', h: .12, s: .55 },
      { id: 'phm', n: 'Phak Phumjai Thongthin', ide: .4, c: '#6d4c41', h: .14, s: .1, pork: 1 }
    ],
    groups: ['business', 'labor', 'farmers', 'church', 'military', 'youth'],
    rel: { USA: 45, CHN: 45, JPN: 60, KOR: 45, AUS: 45, EU: 35, GULF: 30, RUS: 20, IND: 40, PHL: 40, IDN: 40, VNM: 35, MYS: 40, SGP: 50 },
    remit: .1,
    regions: [
      { id: 'cen', n: 'Central & Bangkok', s: 'Central', pop: 22, gdp: 52, pov: 3, ins: {}, risk: { f: 1 } },
      { id: 'nor', n: 'Northern Thailand', s: 'North', pop: 11, gdp: 8, pov: 9, ins: {}, risk: { f: .6, q: .3 } },
      { id: 'ne', n: 'Isan (Northeast)', s: 'Isan', pop: 21, gdp: 10, pov: 10, ins: {}, risk: { f: .7 } },
      { id: 'eas', n: 'Eastern Seaboard', s: 'East', pop: 5, gdp: 16, pov: 2, ins: {}, risk: { f: .4 } },
      { id: 'wes', n: 'Western Thailand', s: 'West', pop: 3.5, gdp: 3, pov: 7, ins: {}, risk: { f: .4 } },
      { id: 'sou', n: 'Southern Thailand', s: 'South', pop: 9.5, gdp: 11, pov: 9, ins: { sep: 28 }, risk: { t: .3, f: .7 } }
    ],
    cities: [
      { id: 'bkk', n: 'Bangkok', r: 'cen', pop: 11, issue: 'Flooding and traffic' },
      { id: 'cm', n: 'Chiang Mai', r: 'nor', pop: 1.2, issue: 'Haze season' },
      { id: 'hy', n: 'Hat Yai', r: 'sou', pop: .4, issue: 'Security' }
    ]
  }
};

const SCENARIOS = [
  { id: 'umic', n: 'Economic miracle', d: 'Income per person rises 40% above its starting level.', test: s => (s.gdp / s.pop) / (s.start.gdp / s.start.pop) >= 1.4 },
  { id: 'poverty', n: 'Halve poverty', d: 'National poverty falls to half its starting level.', test: s => natPov(s) <= s.start.pov / 2 },
  { id: 'peace', n: 'Lasting peace', d: 'Every armed group falls below 8 in every region.', test: s => s.regions.every(r => Object.values(r.ins).every(v => v < 8)), need: c => Object.keys(c.ins).length },
  { id: 'clean', n: 'Clean government', d: 'Corruption at 30 or lower with approval of 55% or more.', test: s => s.idx.corr <= 30 && s.approval >= 55 },
  { id: 'seas', n: 'Secure the seas', d: 'Navy strength 65+ and maritime presence 75+.', test: s => s.sea && s.mil.navy >= 65 && s.sea.p >= 75, need: c => c.sea }
];
