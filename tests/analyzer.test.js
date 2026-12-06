// Run: node tests/analyzer.test.js
const assert = require('assert');
const { analyse } = require('../analyzer.js');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
const has = (r, label, quote) => r.items.some(i => i.label === label && i.quote.toLowerCase() === quote.toLowerCase());
const bakery = 'Hi, we need a modern website for our bakery ASAP. It should show our menu. I will send the photos.';

test('bakery: confirmed points quote the request', () => {
  const r = analyse(bakery);
  assert(r.items.some(i => i.label === 'confirmed' && /website for our bakery/i.test(i.quote)));
  assert(r.items.some(i => i.label === 'confirmed' && /menu/i.test(i.quote)));
  assert(has(r, 'confirmed', 'I will send the photos'));
});
test('bakery: vague words are Unclear', () => { const r = analyse(bakery); assert(has(r, 'unclear', 'modern') && has(r, 'unclear', 'ASAP')); });
test('bakery: key decisions are Missing', () => {
  const t = analyse(bakery).items.filter(i => i.label === 'missing').map(i => i.point).join('|');
  assert(/Pages/.test(t) && /Budget/.test(t) && /done/i.test(t) && /Text content/.test(t));
});
test('quotes match the original text exactly', () => {
  const r = analyse(bakery); r.items.filter(i => i.start >= 0).forEach(i => assert.strictEqual(bakery.substr(i.start, i.quote.length), i.quote));
});
test('negation is flagged, not confirmed', () => {
  const r = analyse('Need a dog walking app. Must have login and payments, no chat.');
  assert(r.items.some(i => i.label === 'unclear' && /no chat/i.test(i.quote)));
  assert(!r.items.some(i => i.label === 'confirmed' && /chat/i.test(i.quote)));
});
test('date and budget are Confirmed', () => {
  const r = analyse('Need an app. Budget around $5000. Launch by 15 March 2027.');
  assert(has(r, 'confirmed', '$5000') && has(r, 'confirmed', '15 March 2027'));
  assert(!r.items.some(i => i.key === 'deadline' && i.label === 'missing'));
  assert(!r.items.some(i => i.key === 'budget' && i.label === 'missing'));
});
test('every Confirmed item has a quote', () => {
  analyse(bakery + ' Budget $500. Must work on phones.').items.filter(i => i.label === 'confirmed').forEach(i => assert(i.quote.length > 0));
});
test('questions are ordered High before Medium', () => {
  const r = analyse(bakery); const first = r.qs.findIndex(q => q.pri === 'Medium'); const lastHigh = r.qs.map(q => q.pri).lastIndexOf('High');
  assert(first === -1 || lastHigh < first);
});
test('empty input invents nothing', () => { assert(analyse('').items.every(i => i.label !== 'confirmed')); });
test('"surprise us" is left to the builder (Unclear)', () => { assert(has(analyse('Make us a logo, surprise us.'), 'unclear', 'surprise us')); });
console.log(passed + ' tests passed');
