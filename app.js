/* BriefReady interface. Text is inserted with textContent (never innerHTML),
   so pasted text cannot run as code. */
const $=s=>document.querySelector(s);
const h=(t,p={},...c)=>{const e=document.createElement(t);for(const k in p){if(k==='class')e.className=p[k];else if(k.startsWith('on'))e.addEventListener(k.slice(2),p[k]);else if(k in e)e[k]=p[k];else e.setAttribute(k,p[k]);}c.flat().filter(x=>x!=null&&x!==false).forEach(x=>e.append(x));return e;};
const LB={confirmed:'Confirmed',unclear:'Unclear',missing:'Missing'};
const SAMPLES=["Hi, we need a modern website for our bakery ASAP. It should show our menu. I will send the photos.","Need an app like Uber for dog walkers. Must have login and payments, no chat. Budget around $5000. Launch by 15 March 2027. Maybe a simple admin page.","Hey, build me a modern online store for my handmade candles. Should look clean and be fast. Need a product gallery and a contact form. I'll send product photos and write the descriptions. No checkout for now, just enquiries. Budget is flexible.","We need a simple website for our clinic. It must have online booking, login, payments and a blog, but no payments for now. Launch by 10 March 2027, and it has to be ready on 1 February 2027. Budget is $500, maybe $900."];
const LATER="Can you also add online payments and a loyalty program? Please include a photo gallery too. We now need it by 20 April 2027.";
const blank=()=>({text:'',items:[],qs:[],extra:[],unc:[],conflicts:[],type:null,act:null,n:0,dirtyB:false,touched:false,change:null});
let S=blank(),timer;
const say=m=>{const e=$('#msg');e.textContent=m;clearTimeout(timer);if(m)timer=setTimeout(()=>{e.textContent=''},6000)};
function add(key,label,point,m){S.items.push({id:++S.n,key,label,point,quote:m?m.q:'',start:m?m.s:-1,answer:'',prev:'',out:false});return S.items[S.items.length-1]}
const item=id=>S.items.find(i=>i.id===id);
function setLabel(it,v){S.touched=true;if(v==='confirmed'&&!it.quote&&!it.answer){say('“'+it.point+'” cannot be Confirmed: it has no quote from the request and no client answer. Type the client’s reply under its question instead.');build();return}
it.label=v;say('');build()}
function setAnswer(q,v){v=v.trim();if(!v&&!q.answer){say('Type the client’s reply first.');return}
S.touched=true;q.answer=v;q.draft=undefined;q.ids.forEach(id=>{const it=item(id);if(v){if(!it.answer)it.prev=it.label;it.answer=v;it.label='confirmed'}else if(it.answer){it.answer='';it.label=it.prev||'unclear'}});say(!v?'Answer cleared.':q.ids.length?'Saved. The point is now Confirmed as a client answer.':'Saved. The conflict is marked as settled.');build()}
function build(){renderType();renderConf();renderOrig();renderRev();renderQs();renderOut();if(!S.dirtyB)$('#brief').value=briefText();$('#hintB').hidden=!S.dirtyB}
const jump=()=>$('#orig').scrollIntoView({behavior:'smooth',block:'nearest'});
function renderType(){const T=BriefChecks.TYPES,sel=$('#type');sel.textContent='';if(!S.type)sel.append(h('option',{value:''},'Not detected: choose one'));
Object.keys(T).forEach(k=>sel.append(h('option',{value:k},T[k].name)));sel.value=S.type||'';
const n=S.items.filter(i=>i.key==='type').length;$('#typeNote').textContent=S.type?n+' checks added for this type. Change it if this is wrong.':'Choosing a type adds its checklist.'}
/* Swap the checklist. Points the client already answered are kept. */
function setType(v){if(!v)return;S.type=v;S.touched=true;
const drop=new Set(S.items.filter(i=>i.key==='type'&&!i.answer).map(i=>i.id));
S.items=S.items.filter(i=>!drop.has(i.id));S.qs=S.qs.filter(q=>!(q.ids.length&&q.ids.every(id=>drop.has(id))));
BriefChecks.typeGaps(S.text,v).forEach(g=>{const point=g.name+': not stated';if(S.items.some(i=>i.key==='type'&&i.point.startsWith(g.name+':')))return;const i=add('type','missing',point,null);S.qs.push({ids:[i.id],pri:'Medium',text:g.question,answer:''})});
say('Checklist changed.');build()}
const settled=n=>S.qs.find(q=>q.conflict===n&&q.answer);
function renderConf(){const c=$('#conf');c.textContent='';
if(!S.conflicts.length){c.append(h('p',{class:'q'},'No conflicts found by the rules. Still read the request yourself.'));return}
S.conflicts.forEach((x,n)=>c.append(h('div',{class:'it conf'},h('b',{},x.title),settled(n)?h('span',{class:'tag'},'Settled: '+settled(n).answer):null,
h('div',{class:'row'},x.quotes.map(q=>h('button',{class:'s',onclick:()=>{S.act=q;renderOrig();jump()}},'“'+q.q+'”'))),
h('div',{class:'q'},'Ask: '+x.question))))}
function renderOrig(){const o=$('#orig'),t=S.text,it=S.act&&{start:S.act.s,quote:S.act.q};o.textContent='';
if(it){const e=it.start+it.quote.length;o.append(t.slice(0,it.start));const mk=h('mark',{},t.slice(it.start,e));o.append(mk,t.slice(e));mk.scrollIntoView({block:'nearest'})}else o.append(t);
const u=$('#unc');u.textContent='';if(S.unc.length){u.append(h('p',{class:'q'},'Sentences no rule matched. Read these yourself:'));S.unc.forEach(s=>u.append(h('div',{class:'row'},h('span',{class:'q',style:'flex:1'},'“'+s.q.trim()+'”'),h('button',{class:'s',onclick:()=>{const i=add('other','unclear','Check: '+s.q.trim().slice(0,80),{q:s.q.trimEnd(),s:s.s});S.touched=true;S.qs.push({ids:[i.id],pri:'Medium',text:'Can you clarify: “'+s.q.trim()+'”?',answer:''});S.unc=S.unc.filter(z=>z!==s);build()}},'Add as point'))))}}
function renderRev(){const r=$('#rev');r.textContent='';let any=0;
['confirmed','unclear','missing'].forEach(l=>{S.items.filter(i=>i.label===l&&!i.out).sort((a,b)=>a.start-b.start).forEach(it=>{any=1;
r.append(h('div',{class:'it'},h('div',{class:'g'},
h('div',{},h('span',{class:'b '+it.label},LB[it.label]),h('select',{'aria-label':'Label for '+it.point,onchange:e=>setLabel(it,e.target.value)},Object.keys(LB).map(k=>h('option',{value:k,selected:it.label===k},LB[k])))),
h('input',{type:'text',value:it.point,maxLength:200,'aria-label':'Point text',onchange:e=>{const v=e.target.value.trim();if(v){it.point=v;S.touched=true}else say('A point cannot be empty.');build()}})),
h('div',{class:'q'},it.quote?['Quote: “'+it.quote+'” ',h('button',{class:'s',onclick:()=>{S.act={q:it.quote,s:it.start};renderOrig();jump()}},'Show in request')]:'Not stated in the request. To be confirmed.'),
it.answer?h('div',{class:'q'},h('span',{class:'tag'},'Client answer'),' '+it.answer):null,
h('button',{class:'s',onclick:()=>{it.out=true;S.touched=true;build()}},'Move to out of scope')))})});
if(!any)r.append(h('p',{class:'q'},'No points here.'))}
function renderQs(){const q=$('#qs');q.textContent='';if(!S.qs.length)q.append(h('p',{class:'q'},'No open questions.'));
S.qs.forEach((x,n)=>{const inp=h('input',{type:'text',value:x.draft??x.answer,id:'a'+n,maxLength:300,placeholder:'Client’s reply',oninput:e=>{x.draft=e.target.value},onkeydown:e=>{if(e.key==='Enter')setAnswer(x,e.target.value)}});
q.append(h('div',{class:'it'},h('label',{for:'a'+n},h('b',{},(n+1)+' ('+x.pri+'). '),x.text),h('div',{class:'row'},inp,h('button',{class:'s',onclick:()=>setAnswer(x,inp.value)},'Save answer'))))})}
function renderOut(){const o=$('#out');o.textContent='';const its=S.items.filter(i=>i.out);
if(!its.length&&!S.extra.length)o.append(h('p',{class:'q'},'Nothing here yet.'));
its.forEach(it=>o.append(h('div',{class:'row'},h('span',{style:'flex:1'},it.point),h('button',{class:'s',onclick:()=>{it.out=false;build()}},'Move back'))));
S.extra.forEach((e,n)=>o.append(h('div',{class:'row'},h('span',{style:'flex:1'},e),h('button',{class:'s',onclick:()=>{S.extra.splice(n,1);build()}},'Remove'))))}
function ans(it){return it.answer&&it.quote?' [client answer: '+it.answer+']':''}
/* A missing point that the client has now answered reads "Deadline: 5 May (client answer)". */
const pt=i=>i.answer&&!i.quote&&!/^(Later request|New )/.test(i.point)?i.point.split(':')[0]+': '+i.answer+' (client answer)':i.point;
function qText(){return S.qs.map((x,n)=>(n+1)+'. ('+x.pri+') '+x.text+(x.answer?'\n   Client answer: '+x.answer:'')).join('\n')||'None.'}
function briefText(){const L=l=>S.items.filter(i=>i.label===l&&!i.out),qt=i=>i.quote?' | quote: “'+i.quote+'”':'';
const sec=(t,a)=>t+'\n'+(a.length?a.join('\n'):'- None')+'\n\n';
return 'BRIEF (draft: review before sending)\n'+(S.type?'Project type: '+BriefChecks.TYPES[S.type].name+'\n':'')+'\nOriginal request:\n“'+S.text+'”\n\n'
+sec('CONFIRMED',L('confirmed').map(i=>'- '+pt(i)+qt(i)+ans(i)))
+sec('UNCLEAR',L('unclear').map(i=>'- '+pt(i)+qt(i)+' | To be confirmed'))
+sec('MISSING',L('missing').map(i=>'- '+pt(i)+' | To be confirmed'))
+sec('POSSIBLE CONFLICTS',S.conflicts.map((c,n)=>'- '+c.title+': '+c.quotes.map(q=>'“'+q.q+'”').join(' vs ')+(settled(n)?' | settled: '+settled(n).answer:' | To be confirmed')))
+sec('DELIVERABLES CHECKLIST',L('confirmed').map(i=>'[ ] '+pt(i)))
+'QUESTIONS FOR THE CLIENT\n'+qText()+'\n\n'
+sec('NOT YET AGREED / OUT OF SCOPE',[...S.items.filter(i=>i.out).map(i=>'- '+i.point),...S.extra.map(e=>'- '+e)])}
/* ---- change-request check ---- */
function checkLater(){const m=$('#later').value.trim();if(!m){say('Paste the client’s later message first.');return}
if(!/[a-z]{2}/i.test(m)){say('That does not look like an English message.');return}
S.change={msg:m,...BriefChecks.checkChange(S,m),done:{}};renderChange();say('Message checked.')}
/* Compare again after the brief changes, keeping the buttons already used. */
function refreshChange(){if(!S.change)return;S.change={...S.change,...BriefChecks.checkChange(S,S.change.msg)};renderChange()}
const tagFor={included:'confirmed',new:'missing',changed:'unclear',excluded:'missing'};
function renderChange(){const d=$('#chg');d.textContent='';const c=S.change;if(!c)return;const L=BriefChecks.LABELS;
if(!c.results.length)d.append(h('p',{class:'q'},'No requests, dates or amounts were recognised. Read the message yourself.'));
c.results.forEach(r=>{const key=r.subject,done=c.done[key];d.append(h('div',{class:'it'},h('span',{class:'b '+tagFor[r.label]},L[r.label]),h('b',{},'“'+r.q+'”'),h('div',{class:'q'},r.note),
done?h('div',{class:'q'},done):r.label==='included'?null:h('div',{class:'row'},
h('button',{class:'s',onclick:()=>r.removed?drop(r):accept(r)},r.removed?'Client agreed: remove from brief':'Client agreed: add to brief'),
r.label==='new'?h('button',{class:'s',onclick:()=>exclude(r)},'Keep out of scope'):null)))});
if(c.unread.length)d.append(h('p',{class:'q'},'Read these yourself (no rule matched):'),h('ul',{class:'q'},c.unread.map(u=>h('li',{},u))));
if(c.results.length)d.append(h('div',{class:'row'},h('button',{onclick:()=>copy(changeNote())},'Copy change note')))}
/* Delete points and the questions that only belonged to them. */
function remove(list){const ids=new Set(list.map(i=>i.id));S.items=S.items.filter(i=>!ids.has(i.id));S.qs=S.qs.filter(q=>!(q.ids.length&&q.ids.every(id=>ids.has(id))));S.act=null}
function accept(r){const kind=/^(deadline|budget) /.exec(r.subject)?.[1];
/* the new date or budget replaces the old one ("fast" stays: it may be about speed) */
let was='';if(kind){const old=S.items.filter(x=>x.key===kind&&!(kind==='deadline'&&x.label==='unclear'));was=old.map(x=>x.answer||(x.label==='confirmed'?x.quote:'')).filter(Boolean).join(', ');remove(old);if(kind==='deadline')S.qs=S.qs.filter(q=>q.text!=='By what exact date must it be live?')}
const i=add(kind||'later','confirmed',(kind?'New '+kind:'Later request')+': '+r.q+(was?' (was '+was+')':''),null);i.answer=r.q;i.prev='unclear';
const same=t=>t.toLowerCase().includes(r.q.toLowerCase());S.extra=S.extra.filter(e=>!same(e));
S.items.filter(x=>x!==i&&(x.out||x.key==='neg')&&same(x.quote||x.point)).forEach(x=>{x.out=false;x.answer=x.answer||'Now agreed (later message)';x.label='confirmed'});S.touched=true;S.change.done[r.subject]='Added to the brief as agreed.';build();renderChange();say('Added to the brief.')}
function drop(r){const has=t=>BriefChecks.featureHits(t).some(f=>f.key===r.subject);
remove(S.items.filter(i=>i.key!=='neg'&&i.key!=='deliverable'&&has(i.quote||i.point)));
if(!S.extra.includes('Removed by the client: '+r.subject))S.extra.push('Removed by the client: '+r.subject);
S.touched=true;S.change.done[r.subject]='Removed from the brief.';build();renderChange();say('Removed from the brief.')}
function exclude(r){if(!S.extra.some(e=>e.toLowerCase()===r.q.toLowerCase()))S.extra.push(r.q);S.touched=true;S.change.done[r.subject]='Listed as out of scope.';build();renderChange();say('Listed as out of scope.')}
function changeNote(){const c=S.change,L=BriefChecks.LABELS;let t='CHANGE NOTE (draft: review before sending)\n\nClient message:\n“'+c.msg+'”\n\n';
Object.keys(L).forEach(k=>{const a=c.results.filter(r=>r.label===k);if(a.length)t+=L[k].toUpperCase()+'\n'+a.map(r=>'- “'+r.q+'”: '+r.note+(c.done[r.subject]?' '+c.done[r.subject]:'')).join('\n')+'\n\n'});
if(c.unread.length)t+='TO READ BY HAND\n'+c.unread.map(u=>'- '+u).join('\n')+'\n\n';
if(c.results.some(r=>r.label!=='included'))t+='New or changed items may affect price and timeline. Please confirm before I start on them.\n';
return t}
async function copy(text){try{await navigator.clipboard.writeText(text);say('Copied.')}catch(e){const ta=h('textarea',{value:text,class:'manual','aria-label':'Text to copy'});document.body.append(ta);ta.focus();ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}
if(ok){ta.remove();say('Copied.')}else{ta.onblur=()=>ta.remove();say('Copy was blocked. The text is selected: press Ctrl+C (or long-press and Copy).')}}}
const count=()=>{const n=$('#inp').value.length;$('#cnt').textContent=n+' / 3000'+(n>=3000?' (limit reached: longer text is cut)':'')};
function reset(){S=blank();$('#res').hidden=true;$('#later').value='';$('#chg').textContent='';$('#brief').value='';$('#addt').value='';$('#outt').value='';document.querySelectorAll('#res input[type=checkbox]').forEach(c=>c.checked=false);$('.intro').classList.remove('done')}
function run(){const t=$('#inp').value.trim();
if(!t){say('Please paste a request first.');return}
if((t.match(/[a-z]{2,}/gi)||[]).length<3){say('Please paste at least a short sentence in English. BriefReady cannot read this.');return}
if(t===S.text){say('Already analysed. Your edits are kept below.');$('#res').scrollIntoView({behavior:'smooth'});return}
if(S.touched&&!confirm('Start a new brief? Your edits and answers on this one will be lost.'))return;
reset();const r=BriefAnalyzer.analyse(t);Object.assign(S,{text:t,items:r.items,qs:r.qs,unc:r.unc,type:r.type,conflicts:r.conflicts,n:r.items.length});
say('');$('#res').hidden=false;$('.intro').classList.add('done');build();$('#res').scrollIntoView({behavior:'smooth',block:'start'})}
const enter=(input,btn)=>{$(input).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$(btn).click()}}};
$('#go').onclick=run;
$('#clr').onclick=()=>{if(S.touched&&!confirm('Clear everything? Your edits and answers will be lost.'))return;reset();$('#inp').value='';count();say('Cleared.')};
$('#inp').oninput=count;
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{$('#inp').value=SAMPLES[b.dataset.s];count();run()});
$('#type').onchange=e=>setType(e.target.value);
$('#addb').onclick=()=>{const v=$('#addt').value.trim();if(!v){say('Type the point first.');return}
if(S.items.some(i=>i.point.toLowerCase()===v.toLowerCase())){say('That point is already in the list.');return}
const i=add('other','unclear',v,null);S.qs.push({ids:[i.id],pri:'Medium',text:'Can you clarify: '+v+'?',answer:''});$('#addt').value='';S.touched=true;build()};
$('#outb').onclick=()=>{const v=$('#outt').value.trim();if(!v){say('Type what is out of scope first.');return}
if(S.extra.some(e=>e.toLowerCase()===v.toLowerCase())){say('That is already listed.');return}
S.extra.push(v);$('#outt').value='';S.touched=true;build();refreshChange()};
enter('#addt','#addb');enter('#outt','#outb');
$('#chk').onclick=checkLater;
$('#smp').onclick=()=>{$('#later').value=LATER;checkLater()};
$('#brief').oninput=()=>{S.dirtyB=true;S.touched=true;$('#hintB').hidden=false};
$('#rbb').onclick=()=>{S.dirtyB=false;build();say('Brief rebuilt from the points.')};
$('#cpb').onclick=()=>copy($('#brief').value);
$('#cpq').onclick=()=>copy(qText());
/* Nothing is saved (privacy), so warn before a refresh throws away edits. */
window.addEventListener('beforeunload',e=>{if(S.touched){e.preventDefault();e.returnValue=''}});
