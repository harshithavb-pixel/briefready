/* BriefReady checks (Round 3). Rule-based: no AI model, no network.
   1. Project-type checklists  -> detectType(), TYPES
   2. Conflict detector        -> findConflicts()
   3. Change-request check     -> checkChange()
   Also holds the date, money and "no ..." rules shared with analyzer.js. */
(function (root) {
'use strict';

/* ---------- shared rules ---------- */
const MON = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const DAY = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday';
const DATE = [
  '\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:' + MON + ')\\b(?:,?\\s+\\d{4})?',
  '\\b(?:' + MON + ')\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?',
  '\\b(?:0?[1-9]|[12]\\d|3[01])[/.-](?:0?[1-9]|1[0-2])[/.-](?:\\d{4}|\\d{2})\\b',
  '(?<=\\b(?:by|on|before|till|until)\\s)(?:0?[1-9]|[12]\\d|3[01])/(?:0?[1-9]|1[0-2])\\b',
  '\\b(?:next|this)\\s+(?:week|month|' + DAY + ')\\b',
  '(?<=\\b(?:by|before)\\s)(?:' + DAY + ')\\b',
  '\\b(?:in|within)\\s+\\d+\\s+(?:days?|weeks?|months?)\\b',
  '\\btomorrow\\b',
  '\\bend of (?:the )?(?:week|month|year)\\b'
].join('|');
const MONEY = [
  '(?:[$€£₹]|\\brs\\.?|\\binr|\\busd|\\beur)\\s?\\d[\\d,]*(?:\\.\\d+)?(?:\\s?(?:k|lakhs?|lacs?)\\b)?',
  '\\b\\d[\\d,]*(?:\\.\\d+)?\\s?(?:(?:k|lakhs?|lacs?)\\s)?(?:dollars|rupees|usd|inr|euros?|bucks|rs)\\b',
  '(?<=\\bbudget\\b[^.\\n\\d]{0,20})\\d[\\d,]*(?:\\.\\d+)?\\s?(?:k|lakhs?|lacs?)\\b'
].join('|');

const all = (src, t) => {
  const re = new RegExp(src, 'gi'); const out = []; let m;
  while ((m = re.exec(t))) out.push({ q: m[0], s: m.index });
  return out;
};

/* Start of the clause that contains position i (used to read "no ..." correctly). */
function clauseStart(t, i) {
  const before = t.slice(0, i);
  const re = /[.!?;\n]|\bbut\b|\bhowever\b|,(?=\s*(?:we|i|it|must|should|need|needs|include|add|with|have)\b)/gi;
  let start = 0, m;
  while ((m = re.exec(before))) start = m.index + m[0].length;
  return start;
}
const NEG = /\b(?:no|not|without|never|except|exclude|excluding|skip|remove|drop|cancel|don['’]?t|won['’]?t)\b/i;
function negated(t, s, e) {
  const before = t.slice(clauseStart(t, s), s).replace(/\b(?:don['’]?t forget|not only|no problem|not sure)\b/gi, ' ');
  if (NEG.test(before)) return true;
  return /^\s*(?:(?:is|are)\s+)?(?:not\s+(?:needed|required|necessary|wanted)|isn['’]?t\s+needed|aren['’]?t\s+needed)/i.test(t.slice(e));
}

/* Words that mean the same feature share one name. */
const LEXICON = [
  ['menu', 'menu'],
  ['login', 'log[- ]?in|sign[- ]?in|sign[- ]?up|user accounts?'],
  ['payments', 'checkout|payments?|pay online|buy online|online payments?|add to cart|(?:shopping )?cart'],
  ['booking', 'bookings?|appointments?|reservations?'],
  ['contact form', 'contact form|enquiry form|inquiry form'],
  ['gallery', 'gallery'],
  ['blog', 'blog'],
  ['search', 'search(?: bar)?'],
  ['newsletter', 'newsletter'],
  ['chat', 'live chat|chatbot|chat'],
  ['admin panel', 'admin(?: page| panel)?'],
  ['dashboard', 'dashboard'],
  ['notifications', 'notifications?|sms alerts?|email alerts?'],
  ['reviews', 'reviews?|testimonials?|ratings?'],
  ['map', '(?:google )?maps?'],
  ['languages', 'multilingual|multiple languages|translation|hindi|kannada'],
  ['analytics', 'analytics'],
  ['comments', 'comments'],
  ['forum', 'forum'],
  ['upload', 'uploads?'],
  ['reports', 'reports?'],
  ['invoices', 'invoices?'],
  ['subscriptions', 'subscriptions?'],
  ['dark mode', 'dark mode'],
  ['phone support', 'mobile (?:support|version|friendly|view)|(?:work|works|working) (?:well )?on (?:phones?|mobiles?)'],
  ['SEO', 'seo'],
  ['social media', 'social media|instagram|facebook'],
  ['tracking', '(?:order |delivery )?tracking']
];
function featureHits(t) {
  const out = [];
  LEXICON.forEach(([key, src]) => all('\\b(?:' + src + ')\\b', t).forEach(h => {
    out.push({ key, q: h.q, s: h.s, neg: negated(t, h.s, h.s + h.q.length) });
  }));
  return out.sort((a, b) => a.s - b.s);
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function dateKey(q) {
  const s = q.toLowerCase();
  let m = s.match(new RegExp('(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(' + MON + ')'));
  if (m) return Number(m[1]) + '/' + (MONTHS.indexOf(m[2].slice(0, 3)) + 1);
  m = s.match(new RegExp('(' + MON + ')\\s+(\\d{1,2})'));
  if (m) return Number(m[2]) + '/' + (MONTHS.indexOf(m[1].slice(0, 3)) + 1);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})/);
  if (m) return Number(m[1]) + '/' + Number(m[2]);
  return s.replace(/\s+/g, ' ');
}
function moneyValue(q) {
  const m = q.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s?(k|lakhs?|lacs?)?/i);
  if (!m) return q.toLowerCase();
  const unit = (m[2] || '').toLowerCase();
  return Number(m[1]) * (unit === 'k' ? 1000 : unit ? 100000 : 1);
}
const sentenceAt = (t, h) => {
  const s = clauseStart(t, h.s);
  const rest = t.slice(h.s + h.q.length).search(/[;\n!?]|\.(?!\d)/);
  return t.slice(s, rest < 0 ? t.length : h.s + h.q.length + rest);
};
/* Dates the client uses for their own promises are not the project deadline. */
const isPromise = (t, h) => /\b(?:I|we)(?:['’]ll| will| can)\s+(?:send|provide|share|give)\b/i.test(sentenceAt(t, h));
const deadlines = t => all(DATE, t).filter(h => !isPromise(t, h));
/* Prices of the client's own products are not the project budget. */
const budgets = t => all(MONEY, t).filter(h => {
  const after = t.slice(h.s + h.q.length, h.s + h.q.length + 14);
  return !/^\s*(?:each|per\b|a piece|\/)/i.test(after) && !/\b(?:sell|selling|priced?|costs? of each)\b/i.test(sentenceAt(t, h));
});

/* ---------- 1. project-type checklists ---------- */
// Each check: [name of the decision, question, words that show it is already answered]
const TYPES = {
  website: { name: 'Website', checks: [
    ['Domain and hosting', 'Do you already have a domain name and hosting, or should I arrange them?', /\b(?:domain|hosting|hosted)\b/i],
    ['Phone and tablet layout', 'Must the site work on phones and tablets as well as computers?', /\b(?:mobile|phones?|tablets?|responsive)\b/i],
    ['Updates after launch', 'Who will update the site after launch, and how often?', /\b(?:maintain|maintenance|update it|updates?|cms)\b/i],
    ['Where enquiries go', 'How should visitors contact you, and which email or number should receive enquiries?', /\b(?:contact form|enquir\w+|inquir\w+|whatsapp)\b/i],
    ['Being found on search', 'Should people be able to find the site through Google search, and for which words?', /\b(?:seo|google search|search engine)\b/i],
    ['Existing brand material', 'Do you have a logo, brand colours or photos I must use?', /\b(?:logo|brand|colou?rs|photos?)\b/i]
  ] },
  app: { name: 'App', checks: [
    ['Platforms', 'Which platforms are needed: Android, iOS, a web app, or more than one?', /\b(?:android|ios|iphone|web app|play store)\b/i],
    ['Login and accounts', 'Do users need accounts, and how should they sign in?', /\b(?:log[- ]?in|sign[- ]?in|sign[- ]?up|accounts?)\b/i],
    ['Data and admin control', 'Who manages users and content, and do you need an admin panel?', /\b(?:admin|back[- ]?end|database)\b/i],
    ['Offline use', 'Must any part of the app work without internet?', /\boffline\b/i],
    ['App store publishing', 'Should I publish to the app stores, and whose developer account will be used?', /\b(?:play store|app store|publish\w*)\b/i],
    ['Notifications', 'Should the app send notifications, and for which events?', /\b(?:notifications?|alerts?|reminders?)\b/i]
  ] },
  logo: { name: 'Logo', checks: [
    ['File formats', 'Which file formats do you need (for example SVG, PNG, PDF)?', /\b(?:svg|png|jpe?g|pdf|eps|vector|file formats?)\b/i],
    ['Number of concepts', 'How many different logo concepts should I show you first?', /\b(?:concepts?|options|variations)\b/i],
    ['Revision rounds', 'How many rounds of changes are included?', /\b(?:revisions?|rounds?)\b/i],
    ['Where the logo is used', 'Where will the logo be used (signboard, app icon, print, social media)?', /\b(?:signboard|app icon|packaging|print|social media|merchandise)\b/i],
    ['Colours and style references', 'Are there colours or existing styles I should follow or avoid?', /\bcolou?rs?\b/i],
    ['Ownership and source files', 'Do you need the editable source file and full ownership of the logo?', /\b(?:source files?|ownership|copyright|rights)\b/i]
  ] },
  store: { name: 'Online store', checks: [
    ['Number of products', 'About how many products will the store have at launch?', /\b\d+\s+(?:\w+\s+)?(?:products?|items?)\b/i],
    ['Payment method', 'How will customers pay (UPI, card, cash on delivery), or are orders enquiry only?', /\b(?:upi|card|cash on delivery|cod|razorpay|stripe|paypal|enquir\w+ only|just enquir\w+)\b/i],
    ['Shipping and delivery', 'Where do you deliver, and how are delivery charges worked out?', /\b(?:shipping|delivery|courier|pickup)\b/i],
    ['Returns and refunds', 'What is your return and refund policy?', /\b(?:returns?|refunds?)\b/i],
    ['Stock tracking', 'Should the store track stock and show when something is sold out?', /\b(?:stock|inventory|sold out)\b/i],
    ['Adding products', 'Who will add products and change prices after launch?', /\b(?:add products|change prices|admin)\b/i]
  ] },
  print: { name: 'Poster or brochure', checks: [
    ['Size', 'What size or format is needed (for example A4, A3, tri-fold)?', /\b(?:a[3-6]|tri[- ]?fold|bi[- ]?fold|\d+\s?x\s?\d+|size)\b/i],
    ['Print or digital', 'Is this for printing, for screens, or both, and who handles printing?', /\b(?:print\w*|digital|online)\b/i],
    ['Quantity', 'How many copies will be printed?', /\b\d+\s+(?:copies|posters|brochures|flyers)\b/i],
    ['Images and logo', 'Who provides the photos, logo and other images?', /\b(?:photos?|images?|logo|pictures?)\b/i],
    ['Final file format', 'Which final files do you need, and does the printer need bleed or CMYK?', /\b(?:pdf|cmyk|bleed|png|jpe?g)\b/i],
    ['Revision rounds', 'How many rounds of changes are included?', /\b(?:revisions?|rounds?)\b/i]
  ] }
};
function detectType(t) {
  if (/\b(?:online (?:store|shop)|e-?commerce|sell(?:ing)?\b[^.!?\n]{0,30}\bonline)\b/i.test(t)) return 'store';
  const found = [
    ['logo', /\blogo\b/i],
    ['print', /\b(?:poster|brochure|flyer|leaflet|pamphlet)\b/i],
    ['app', /\b(?:mobile app|android app|ios app|web app|app)\b/i],
    ['website', /\b(?:website|web site|landing page|site|portal|blog)\b/i]
  ].map(([k, re]) => [k, t.search(re)]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]);
  return found.length ? found[0][0] : null;
}
function typeGaps(t, type) {
  if (!TYPES[type]) return [];
  return TYPES[type].checks.filter(c => !c[2].test(t)).map(c => ({ name: c[0], question: c[1] }));
}

/* ---------- 2. conflict detector ---------- */
function findConflicts(t) {
  const out = [];
  const add = (title, a, b, question) => out.push({ title, quotes: [a, b], question });
  const first = src => all(src, t).find(h => !negated(t, h.s, h.s + h.q.length));
  const feats = featureHits(t);
  const wanted = feats.filter(f => !f.neg);
  const distinct = [...new Set(wanted.map(f => f.key))];

  // two deadlines
  const ds = deadlines(t);
  const d2 = ds.find(d => dateKey(d.q) !== dateKey(ds[0].q));
  if (d2) add('Two different deadlines', ds[0], d2, 'You gave both “' + ds[0].q + '” and “' + d2.q + '”. Which is the final deadline?');

  // two budgets (a range such as "$500 to $800" is not a conflict)
  const bs = budgets(t);
  const b2 = bs.find(b => moneyValue(b.q) !== moneyValue(bs[0].q) &&
    !/^\s*(?:-|–|to|and)\s*$/i.test(t.slice(bs[0].s + bs[0].q.length, b.s)));
  if (b2) add('Two different budgets', bs[0], b2, 'You gave both “' + bs[0].q + '” and “' + b2.q + '”. Which budget should I work within?');

  // asked for and ruled out
  [...new Set(feats.map(f => f.key))].forEach(key => {
    const yes = wanted.find(f => f.key === key);
    const no = feats.find(f => f.key === key && f.neg);
    if (yes && no) add('Asked for and ruled out: ' + key, yes, no, 'You mention “' + yes.q + '” but also rule out “' + no.q + '”. Is ' + key + ' included or not?');
  });

  // urgent but also relaxed, or urgent with a very large scope
  const urgent = first('\\b(?:asap|urgent(?:ly)?|immediately|right away|rush)\\b');
  const relaxed = all('\\b(?:no rush|no hurry|not urgent|take your time|whenever you can|no deadline|timeline is flexible)\\b', t)[0];
  const likeBig = first('\\b(?:like|clone of|similar to)\\s+(?:uber|amazon|flipkart|swiggy|zomato|instagram|facebook|netflix|airbnb|youtube|whatsapp)\\b');
  if (urgent && relaxed) add('Urgent and not urgent', urgent, relaxed, 'Is this urgent (“' + urgent.q + '”) or flexible (“' + relaxed.q + '”)?');
  const big = likeBig || (distinct.length >= 5 ? wanted[wanted.length - 1] : null);
  if (urgent && big) add('Very urgent but a large scope', urgent, big, 'You want it “' + urgent.q + '” and the scope is large. Which parts are needed first?');

  // "simple" or "cheap" describing the whole job, next to a large scope
  const simple = first('\\b(?:simple|basic|small|minimal)\\s+(?:online\\s+)?(?:website|web ?site|site|web app|app|store|shop|project|landing page|portal)\\b|\\b(?:keep it|should be|must be|just something|something|very)\\s+(?:simple|basic)\\b');
  if (simple && (likeBig || distinct.length >= 4)) {
    const other = likeBig || wanted[wanted.length - 1];
    add('“Simple” but many features', simple, other, 'You wrote “' + simple.q + '” but also ask for ' + (likeBig ? '“' + likeBig.q + '”' : distinct.join(', ')) + '. Which of these are essential?');
  }
  const cheap = first('\\b(?:cheap|low[- ]cost|low budget|tight budget|small budget)\\b');
  if (cheap && (likeBig || distinct.length >= 4)) add('Low budget but a large scope', cheap, likeBig || wanted[wanted.length - 1], 'With a “' + cheap.q + '” budget, which features matter most?');
  const premium = first('\\b(?:premium|luxury|high[- ]end)\\b');
  if (cheap && premium) add('Cheap and premium', cheap, premium, 'You wrote both “' + cheap.q + '” and “' + premium.q + '”. Which matters more: cost or finish?');

  // page counts
  const counts = all('\\b(?:\\d+|one|single|two|three|four|five|six|seven|eight|nine|ten)[- ]pages?\\b', t);
  const word = q => ({ one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }[q.split(/[- ]/)[0].toLowerCase()] || parseInt(q, 10));
  const c2 = counts.find(c => word(c.q) !== word(counts[0].q));
  if (c2) add('Two different page counts', counts[0], c2, 'Is it “' + counts[0].q + '” or “' + c2.q + '”?');
  const named = all('\\b(?:home|about|contact|pricing|services?|portfolio|gallery|faq|blog|menu|shop|booking)\\s+pages?\\b', t);
  if (counts.length && word(counts[0].q) === 1 && named.length >= 2) add('One page but several pages named', counts[0], named[1], 'You wrote “' + counts[0].q + '” but name several pages. Should these be sections of one page?');

  // both sides supplying the same thing
  ['text', 'content', 'photos', 'images', 'logo', 'descriptions'].forEach(thing => {
    const client = first('\\b(?:I|we)(?:[\'’]ll| will| can)\\s+(?:send|provide|share|supply|write|give)\\b[^.!?\\n,]{0,30}?\\b' + thing + '\\b');
    const you = first('\\byou(?:[\'’]ll| will| should| can| need to| have to)\\s+(?:write|create|design|make|take|arrange|provide)\\b[^.!?\\n,]{0,30}?\\b' + thing + '\\b');
    if (client && you) add('Who provides the ' + thing + '?', client, you, 'Who provides the ' + thing + ': you or me?');
  });
  return out;
}

/* ---------- 3. change-request check ---------- */
const LABELS = {
  included: 'Already in the brief',
  new: 'New request (not in the brief)',
  changed: 'Changed',
  excluded: 'Previously out of scope'
};
const REMOVED = 'The client now wants this removed.';
const THINGS = [['logo', 'logo'], ['app', 'mobile app|android app|ios app|app'], ['website', 'website|web site|landing page|site'],
  ['poster', 'poster|flyer'], ['brochure', 'brochure|leaflet'], ['online store', 'online store|online shop|e-?commerce'], ['video', 'video']];
const STOP = new Set(('the a an and or also but plus too can could would will you we i us our my your please add include make build need needs want wants like have has ' +
  'with for on in to of it its is are be this that these those some one new just now well more page pages section feature option button hi hello hey thanks thank ' +
  'so then if possible as at by from before after get do does done put let lets site website app project work').split(' '));
const words = s => (s.toLowerCase().match(/[a-z][a-z'’-]+/g) || []).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/s$/, ''));

/* brief = {text, items, extra}: the original request plus everything edited or answered since. */
function checkChange(brief, msg) {
  const live = brief.items.filter(i => !i.out);
  const textOf = i => [i.quote, i.answer, i.quote || i.answer ? '' : i.point].join(' . ');
  const confirmed = live.filter(i => i.label === 'confirmed');
  const inScope = live.filter(i => i.key !== 'neg' && i.label !== 'missing');
  // client answers like "no, not needed" must not count as agreed
  const outText = [
    ...brief.items.filter(i => i.out).map(i => i.quote || i.point),
    ...brief.extra,
    ...live.filter(i => i.key === 'neg' && !i.answer).map(i => i.quote)
  ];
  const agreedText = inScope.map(textOf).join(' . ');
  const originalHits = featureHits(brief.text);
  const has = (list, key) => list.some(x => featureHits(x).some(f => f.key === key));
  const outKeys = key => has(outText, key) || (originalHits.some(f => f.key === key && f.neg) && !originalHits.some(f => f.key === key && !f.neg) && !has(confirmed.map(textOf), key));
  const agreed = key => has(inScope.map(textOf), key) || originalHits.some(f => f.key === key && !f.neg);

  const results = [];
  const push = (label, h, subject, note) => {
    if (results.some(r => r.subject === subject && r.label === label)) return;
    results.push({ label, q: h.q, s: h.s, subject, note, removed: note === REMOVED });
  };
  const used = [];

  featureHits(msg).forEach(h => {
    used.push(h);
    if (outKeys(h.key)) {
      if (!h.neg) push('excluded', h, h.key, 'This was ruled out earlier. Agree it as extra work first.');
      else push('included', h, h.key, 'Matches the brief: it stays out of scope.');
    } else if (agreed(h.key)) {
      if (h.neg) push('changed', h, h.key, REMOVED);
      else if (originalHits.some(f => f.key === h.key && f.neg)) push('included', h, h.key, 'Careful: the original request both asks for this and rules it out. Settle that first.');
      else push('included', h, h.key, has(confirmed.map(textOf), h.key) ? 'Matches a Confirmed point.' : 'Mentioned before, but not confirmed yet.');
    } else if (!h.neg) push('new', h, h.key, 'Not in the brief.');
  });

  THINGS.forEach(([name, src]) => all('\\b(?:' + src + ')\\b', msg).forEach(h => {
    used.push(h);
    const re = new RegExp('\\b(?:' + src + ')\\b', 'i');
    const inBrief = re.test(agreedText) || re.test(brief.text) || (name === 'website' && /\bonline (?:store|shop)\b/i.test(brief.text));
    const neg = negated(msg, h.s, h.s + h.q.length);
    if (outText.some(x => re.test(x))) { if (!neg) push('excluded', h, name, 'This was ruled out earlier.'); }
    else if (!inBrief && !neg) push('new', h, name, 'A new deliverable that is not in the brief.');
  }));

  // dates and budget: compare the value, not the words
  const valuesIn = (fn, key, toKey) => {
    const answered = live.filter(i => i.key === key && i.answer);
    const list = answered.length ? answered.flatMap(i => all(fn === deadlines ? DATE : MONEY, i.answer)) : fn(brief.text);
    return { keys: list.map(x => toKey(x.q)), shown: list.map(x => x.q).join(', '), raw: answered.map(i => i.answer).join(', ') };
  };
  [[deadlines, 'deadline', dateKey, 'deadline'], [budgets, 'budget', moneyValue, 'budget']].forEach(([fn, key, toKey, name]) => {
    const old = valuesIn(fn, key, toKey);
    fn(msg).forEach(h => {
      used.push(h);
      const before = old.shown || old.raw;
      if (old.keys.includes(toKey(h.q))) push('included', h, name + ' ' + h.q, 'Same ' + name + ' as the brief.');
      else if (before) push('changed', h, name + ' ' + h.q, 'The ' + name + ' was “' + before + '”.');
      else push('new', h, name + ' ' + h.q, 'The brief had no ' + name + ' yet.');
    });
  });

  // page counts
  const countRe = '\\b(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]pages?\\b';
  const oldCount = all(countRe, brief.text + ' . ' + agreedText)[0];
  all(countRe, msg).forEach(h => {
    used.push(h);
    const same = oldCount && oldCount.q.split(/[- ]/)[0].toLowerCase() === h.q.split(/[- ]/)[0].toLowerCase();
    push(same ? 'included' : oldCount ? 'changed' : 'new', h, 'pages ' + h.q, same ? 'Same page count.' : oldCount ? 'The brief said “' + oldCount.q + '”.' : 'The brief had no page count.');
  });

  // any other request: "can you also add a loyalty program and gift cards"
  const agreedWords = new Set(words(brief.text + ' . ' + agreedText));
  const outWords = new Set(words(outText.join(' . ')));
  const ask = /\b(?:add|include|need|needs|want|wants|can you|could you|we['’]?d like|i['’]?d like|how about|what about)\b\s*/gi;
  let m;
  while ((m = ask.exec(msg))) {
    const from = m.index + m[0].length;
    const rest = msg.slice(from).split(/[.!?;\n]/)[0];
    let at = from;
    rest.split(/(,|\band\b|\bplus\b)/i).forEach(part => {
      const start = at; at += part.length;
      const phrase = part.replace(/^[\s,]*(?:(?:also|add|include|to|a|an|the|some|make|have)\b\s*)+/i, '').trim();
      const s = start + part.indexOf(phrase);
      const w = words(phrase);
      if (!phrase || !w.length || /^(?:and|plus|,)$/i.test(part)) return;
      if (used.some(u => u.s < start + part.length && u.s + u.q.length > start)) return;
      if (negated(msg, s, s + phrase.length)) return;
      const h = { q: phrase, s };
      used.push(h);
      if (w.every(x => outWords.has(x))) push('excluded', h, phrase.toLowerCase(), 'This was ruled out earlier.');
      else if (w.every(x => agreedWords.has(x))) push('included', h, phrase.toLowerCase(), 'These words are already in the brief.');
      else push('new', h, phrase.toLowerCase(), 'Not found in the brief.');
    });
    ask.lastIndex = from + rest.length;
  }

  // sentences no rule matched: show them so nothing is silently dropped
  const unread = [];
  const sre = /(?:[^.!?\n]|\.(?=\d))+[.!?]*/g;
  while ((m = sre.exec(msg))) {
    const s = m.index, e = s + m[0].length;
    if (words(m[0]).length && !results.some(r => r.s >= s && r.s < e)) unread.push(m[0].trim());
  }
  results.sort((a, b) => a.s - b.s);
  return { results, unread };
}

const api = { DATE, MONEY, TYPES, LABELS, negated, featureHits, clauseStart, detectType, typeGaps, findConflicts, checkChange, deadlines };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.BriefChecks = api;
})(typeof window !== 'undefined' ? window : globalThis);
