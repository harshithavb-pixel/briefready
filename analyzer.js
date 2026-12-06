/* BriefReady analyzer: rule-based, no AI model, no network.
   analyse(text) -> {items, qs, unc}. A Confirmed item always carries the
   exact phrase (quote) it came from. */
(function(root){
'use strict';
let S;
const sStart=(t,i)=>Math.max(t.lastIndexOf('.',i-1),t.lastIndexOf('!',i-1),t.lastIndexOf('?',i-1),t.lastIndexOf('\n',i-1))+1;
const NEG=/\b(?:no|not|without|never|except|exclude|excluding|skip|don.?t|do not|won.?t)\b/i;
const FILL=/^(?:and|or|also|but|plus|it|should|must|have|has|need|needs|to|a|an|the|with)\s+/i;
function add(key,label,point,m){S.items.push({id:++S.n,key,label,point,quote:m?m.q:'',start:m?m.s:-1,answer:'',prev:'',out:false});return S.items[S.items.length-1]}
function mt(re,t){const m=re.exec(t);return m?{q:m[0],s:m.index}:null}
function analyse(t){
S={text:t,items:[],qs:[],unc:[],n:0};
const has=k=>S.items.some(i=>i.key===k);
// deliverable
let m=mt(/\b(?:website|web site|web app|mobile app|app|landing page|online store|e-?commerce|store|portal|dashboard|logo|poster|brochure|video|blog|platform|software|site|chatbot)\b(?:\s+(?:for|of|about)\s+(?:(?!asap|urgent|now|soon)[\w'’-]+\s+){0,2}(?!asap|urgent|now|soon)[\w'’-]+)?/i,t);
m?add('deliverable','confirmed','Deliverable: '+m.q,m):add('deliverable','missing','Deliverable: what is to be built',null);
// vague terms
const seen={};
[['deadline','Deadline','asap|urgent(?:ly)?|quick(?:ly)?|fast|soon|right away|immediately|yesterday|rush'],['style','Visual style or quality','modern|clean|simple|nice|beautiful|attractive|professional|minimal(?:ist)?|premium|creative|catchy|sleek|user-friendly|easy|stylish|fresh|eye-catching'],['budget','Budget','cheap|affordable|low[- ]cost|reasonable'],['builder','Left to the builder','surprise us|whatever you think|do whatever|up to you|your choice|you decide|anything you like']].forEach(([k,n,src])=>{
const re=new RegExp('\\b(?:'+src+')\\b','gi');let x;while((x=re.exec(t))){const w=x[0].toLowerCase();if(seen[w])continue;seen[w]=1;add(k,'unclear',n+': “'+x[0]+'” is vague',{q:x[0],s:x.index})}});
// deadline date
const MON='jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
m=mt(new RegExp('\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:'+MON+')\\b(?:,?\\s+\\d{4})?|\\b(?:'+MON+')\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?|\\b\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?\\b|\\b(?:next|this)\\s+(?:week|month|monday|tuesday|wednesday|thursday|friday)\\b|\\bin\\s+\\d+\\s+(?:days?|weeks?|months?)\\b|\\btomorrow\\b|\\bend of (?:the )?(?:week|month|year)\\b|\\bwithin\\s+\\d+\\s+(?:days?|weeks?|months?)\\b','i'),t);
if(m)add('deadline','confirmed','Deadline: '+m.q,m);else if(!has('deadline'))add('deadline','missing','Deadline: no date given',null);
// pages
m=mt(/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]pages?\b|\b(?:home|about|contact|pricing|services?|portfolio|gallery|faq|blog|menu|shop|booking)\s+pages?\b/i,t);
m?add('pages','confirmed','Pages: '+m.q,m):add('pages','missing','Pages: how many, and which',null);
// features
const kre=/(?:[\w'’-]+\s+){0,2}\b(menu|login|log in|sign ?up|checkout|payments?|booking|appointments?|contact form|gallery|blog|search|cart|newsletter|live chat|chat|admin(?: page| panel)?|dashboard|notifications?|reviews?|testimonials?|map|multilingual|analytics|comments|forum|upload|reports?|invoices?|subscriptions?)\b/gi;
let x,fk={};
while((x=kre.exec(t))){let q=x[0],s=x.index,f;while((f=q.match(FILL))&&q.length>f[0].length){q=q.slice(f[0].length);s+=f[0].length}
const kw=x[1].toLowerCase();if(fk[kw])continue;fk[kw]=1;
if(NEG.test(t.slice(sStart(t,s),s+q.length-kw.length)))add('neg','unclear','Possible exclusion: “'+q+'”',{q,s});else add('feature','confirmed','Feature: '+kw,{q,s})}
// requirement clauses
const rre=/\b(?:should|must|needs? to|has to|have to|want(?:s)? (?:it|to))\b[^.!?\n]{3,80}/gi;
while((x=rre.exec(t))){const s=x.index,e=s+x[0].length;if(S.items.some(i=>i.start>=0&&i.start<e&&i.start+i.quote.length>s))continue;
NEG.test(x[0])?add('neg','unclear','Possible exclusion: “'+x[0]+'”',{q:x[0],s}):add('feature','confirmed','Requirement: '+x[0],{q:x[0],s})}
if(!S.items.some(i=>i.key==='feature'))add('features','missing','Features: what users must be able to do',null);
// responsibilities
let resp=0;const pre=/\b(?:I|we)(?:'ll|’ll| will| can| shall)\s+(?:send|provide|share|supply|write|give|prepare|handle|deliver|upload)\b[^.!?\n]*/gi;
while((x=pre.exec(t))){resp++;add('resp','confirmed','Client provides: '+x[0],{q:x[0],s:x.index})}
const bre=/\byou(?:'ll|’ll| will| should| can)\s+(?:write|create|design|handle|take care)\b[^.!?\n]*/gi;
while((x=bre.exec(t)))add('resp','confirmed','Builder is asked to: '+x[0],{q:x[0],s:x.index});
// content
m=mt(/\b(?:text|copy|content|wording|descriptions?|articles?)\b/i,t);
if(m&&!resp)add('content','unclear','Content: “'+m.q+'” mentioned, who supplies it?',m);else if(!m)add('content','missing','Text content: who writes it',null);
// budget
m=mt(/(?:[$€£₹]|\brs\.?|\binr|\busd|\beur)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakhs?|lacs?)\b)?|\b\d[\d,]*(?:\.\d+)?\s?(?:k\s)?(?:dollars|rupees|usd|inr|euros?|bucks)\b/i,t);
if(m)add('budget','confirmed','Budget: '+m.q,m);else{const b=mt(/\bbudget\b/i,t);if(b)add('budget','unclear','Budget mentioned but no amount',b);else if(!has('budget'))add('budget','missing','Budget: not stated',null)}
// done
m=mt(/\b(?:approv\w*|sign[- ]?off|acceptance|done when|complete when|definition of done|success criteria)\b/i,t);
m?add('done','confirmed','Definition of done: '+m.q,m):add('done','missing','Definition of done: what the client will approve',null);
// uncovered sentences
S.unc=[];const sre=/[^.!?\n]+[.!?]*/g;
while((x=sre.exec(t))){const s=x.index,e=s+x[0].length,tr=x[0].trim();if(tr.length>5&&!S.items.some(i=>i.start>=s&&i.start<e))S.unc.push({q:x[0].replace(/^\s+/,''),s:s+(x[0].length-x[0].replace(/^\s+/,'').length)})}
genQs();
return {items:S.items,qs:S.qs,unc:S.unc};
}
function genQs(){
const T={deadline:['High','By what exact date must it be live?'],pages:['High','How many pages do you need, and which ones?'],done:['High','What must be true for you to approve the finished work?'],features:['High','What must visitors or users be able to do?'],deliverable:['High','What exactly should be delivered (for example a website, app or logo)?'],content:['Medium','Who writes the text, and when will it arrive?'],budget:['Medium','What budget range should I work within?']};
const terms=its=>its.map(i=>'“'+i.quote+'”').join(', ');
const g=(k,fn)=>{const its=S.items.filter(i=>i.key===k&&i.label!=='confirmed');if(its.length)fn(its)};
S.qs=[];
['deadline','pages','done','features','deliverable'].forEach(k=>g(k,its=>S.qs.push({ids:its.map(i=>i.id),pri:T[k][0],text:T[k][1],answer:''})));
['content','budget'].forEach(k=>g(k,its=>S.qs.push({ids:its.map(i=>i.id),pri:'Medium',text:T[k][1],answer:''})));
g('style',its=>S.qs.push({ids:its.map(i=>i.id),pri:'Medium',text:'You wrote '+terms(its)+'. Can you share two websites or examples you like, and say what you like about them?',answer:''}));
g('builder',its=>S.qs.push({ids:its.map(i=>i.id),pri:'Medium',text:'You wrote '+terms(its)+'. Which direction, mood or examples should I start from?',answer:''}));
S.items.filter(i=>i.key==='neg').forEach(i=>S.qs.push({ids:[i.id],pri:'Medium',text:'You wrote “'+i.quote+'”. Should this be listed as not included?',answer:''}));
const o={High:0,Medium:1};S.qs.sort((a,b)=>o[a.pri]-o[b.pri]);
}
const api={analyse:analyse};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.BriefAnalyzer=api;
})(typeof window!=='undefined'?window:globalThis);
