// Run: node tests/checks.test.js   (the three Round 3 improvements)
const assert = require('assert');
const { analyse } = require('../analyzer.js');
const C = require('../checks.js');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

/* ----- 1. project-type checklists ----- */
const TYPE_REQUESTS = {
  website: 'We need a website for our school.',
  app: 'We need a mobile app for our gym.',
  logo: 'We need a logo for our cafe.',
  store: 'We need an online store for our sarees.',
  print: 'We need a brochure for our college fest.'
};
Object.entries(TYPE_REQUESTS).forEach(([type, text]) => test(type + ': detected, 4 or more specific questions, no duplicates', () => {
  const r = analyse(text);
  assert.strictEqual(r.type, type);
  assert(r.items.filter(i => i.key === 'type').length >= 4);
  assert.strictEqual(new Set(r.qs.map(q => q.text)).size, r.qs.length);
}));
test('a logo is not asked about pages or user features', () => {
  const keys = analyse(TYPE_REQUESTS.logo).items.map(i => i.key);
  assert(!keys.includes('pages') && !keys.includes('features'));
});
test('a decision the client already gave is not asked again', () => {
  assert(!analyse('We need a logo in SVG and PNG.').items.some(i => i.point.startsWith('File formats')));
});

/* ----- 2. conflict detector: 10 planted conflicts, 5 consistent requests ----- */
const PLANTED = [
  'Launch by 10 March 2027. It must be ready on 1 February 2027.',
  'Budget is $500. We can pay $900.',
  'Online store needed. No checkout please. Customers should make payments on the site.',
  'We want a simple website with login, booking, payments and a blog.',
  'This is urgent, but no rush really.',
  'Build an app like Uber ASAP.',
  'A one page site. Add an about page and a contact page.',
  'I will send the photos. You should take the photos of the shop.',
  'We want something cheap but premium.',
  'Make it a 3 page website. The 8 pages must load quickly.'
];
test('at least 8 of 10 planted conflicts are flagged', () => {
  const found = PLANTED.filter(t => C.findConflicts(t).length).length;
  console.log('   flagged ' + found + ' of ' + PLANTED.length);
  assert(found >= 8);
});
const CONSISTENT = [
  'Hi, we need a modern website for our bakery ASAP. It should show our menu. I will send the photos.',
  'Need an app like Uber for dog walkers. Must have login and payments, no chat. Budget around $5000. Launch by 15 March 2027. Maybe a simple admin page.',
  'Hey, build me a modern online store for my handmade candles. Should look clean and be fast. Need a product gallery and a contact form. I\'ll send product photos and write the descriptions. No checkout for now, just enquiries. Budget is flexible.',
  'We need a logo for our cafe by 5 May 2027. Budget $100 to $150. I will send the colours.',
  'A five page website for our NGO with a gallery and a contact form. I will send photos by 1 March. Launch on 20 March.'
];
test('no conflict on 5 consistent requests', () => CONSISTENT.forEach(t => assert.deepStrictEqual(C.findConflicts(t).map(c => c.title), [], t)));
test('every conflict quotes the request exactly', () => PLANTED.forEach(t => C.findConflicts(t).forEach(c =>
  c.quotes.forEach(q => assert.strictEqual(t.substr(q.s, q.q.length), q.q)))));

/* ----- 3. change-request check: 6 follow-up messages ----- */
const BASE = 'We need a website for our bakery with a menu and a gallery. No online payments for now. Launch by 15 March 2027. Budget is $500.';
const brief = () => { const r = analyse(BASE); return { text: BASE, items: r.items, extra: ['Logo design'] }; };
// each message: [text, {subject: expected label}]
const FOLLOW_UPS = [
  ['Can you also add a blog?', { blog: 'new' }],
  ['Please make sure the menu and the gallery are there.', { menu: 'included', gallery: 'included' }],
  ['We now need it by 1 April 2027 and can pay $700.', { 'deadline 1 April 2027': 'changed', 'budget $700': 'changed' }],
  ['Could you add online payments and a logo?', { payments: 'excluded', logo: 'excluded' }],
  ['Add a loyalty program and live chat. Keep the menu.', { 'loyalty program': 'new', chat: 'new', menu: 'included' }],
  ['Drop the gallery. The date is still 15 March 2027.', { gallery: 'changed', 'deadline 15 March 2027': 'included' }]
];
let right = 0, total = 0;
FOLLOW_UPS.forEach(([msg, want]) => {
  const got = C.checkChange(brief(), msg).results;
  Object.entries(want).forEach(([subject, label]) => {
    total++;
    const hit = got.find(r => r.subject === subject);
    if (hit && hit.label === label) right++; else console.log('   missed:', msg, subject, label, hit && hit.label);
  });
});
test('at least 80% of follow-up items get the right label (' + right + '/' + total + ')', () => assert(right / total >= 0.8));
test('every flag quotes the new message', () => FOLLOW_UPS.forEach(([msg]) =>
  C.checkChange(brief(), msg).results.forEach(r => assert.strictEqual(msg.substr(r.s, r.q.length), r.q))));
test('nothing that matches a Confirmed point is called new', () => {
  const r = C.checkChange(brief(), 'We need the menu, the gallery, 15 March 2027 and $500.').results;
  assert(r.length >= 4 && r.every(x => x.label !== 'new'), JSON.stringify(r));
});
console.log(passed + ' tests passed');
