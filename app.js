/* BriefReady interface. Text is inserted with textContent (never innerHTML),
   so pasted text cannot run as code. */
const $=s=>document.querySelector(s);
const h=(t,p={},...c)=>{const e=document.createElement(t);for(const k in p){if(k==='class')e.className=p[k];else if(k.startsWith('on'))e.addEventListener(k.slice(2),p[k]);else if(k in e)e[k]=p[k];else e.setAttribute(k,p[k]);}c.flat().filter(x=>x!=null&&x!==false).forEach(x=>e.append(x));return e;};
const LB={confirmed:'Confirmed',unclear:'Unclear',missing:'Missing'};
const SAMPLES=["Hi, we need a modern website for our bakery ASAP. It should show our menu. I will send the photos.","Need an app like Uber for dog walkers. Must have login and payments, no chat. Budget around $5000. Launch by 15 March 2027. Maybe a simple admin page.","Hey, build me a modern online store for my handmade candles. Should look clean and be fast. Need a product gallery and a contact form. I'll send product photos and write the descriptions. No checkout for now, just enquiries. Budget is flexible."];
let S={text:'',items:[],qs:[],extra:[],unc:[],act:null,n:0,dirtyB:false};
const say=m=>{$('#msg').textContent=m};
function add(key,label,point,m){S.items.push({id:++S.n,key,label,point,quote:m?m.q:'',start:m?m.s:-1,answer:'',prev:'',out:false});return S.items[S.items.length-1]}
const item=id=>S.items.find(i=>i.id===id);
function setLabel(it,v){if(v==='confirmed'&&!it.quote&&!it.answer){say('“'+it.point+'” cannot be Confirmed: it has no quote from the request and no client answer. Type the client’s reply under its question instead.');build();return}
it.label=v;say('');build()}
function setAnswer(q,v){v=v.trim();q.answer=v;q.ids.forEach(id=>{const it=item(id);if(v){if(!it.answer)it.prev=it.label;it.answer=v;it.label='confirmed'}else if(it.answer){it.answer='';it.label=it.prev||'unclear'}});say(v?'Saved. The point is now Confirmed as a client answer.':'Answer cleared.');build()}
function build(){renderOrig();renderRev();renderQs();renderOut();if(!S.dirtyB)$('#brief').value=briefText();$('#hintB').hidden=!S.dirtyB}
function renderOrig(){const o=$('#orig'),t=S.text,it=item(S.act);o.textContent='';
if(it&&it.start>=0){const e=it.start+it.quote.length;o.append(t.slice(0,it.start));const mk=h('mark',{},t.slice(it.start,e));o.append(mk,t.slice(e));mk.scrollIntoView({block:'nearest'})}else o.append(t);
const u=$('#unc');u.textContent='';if(S.unc.length){u.append(h('p',{class:'q'},'Sentences no rule matched. Read these yourself:'));S.unc.forEach(s=>u.append(h('div',{class:'row'},h('span',{class:'q',style:'flex:1'},'“'+s.q.trim()+'”'),h('button',{class:'s',onclick:()=>{const i=add('other','unclear','Check: '+s.q.trim().slice(0,80),{q:s.q.trimEnd(),s:s.s});S.qs.push({ids:[i.id],pri:'Medium',text:'Can you clarify: “'+s.q.trim()+'”?',answer:''});S.unc=S.unc.filter(z=>z!==s);build()}},'Add as point'))))}}
function renderRev(){const r=$('#rev');r.textContent='';let any=0;
['confirmed','unclear','missing'].forEach(l=>{S.items.filter(i=>i.label===l&&!i.out).sort((a,b)=>a.start-b.start).forEach(it=>{any=1;
r.append(h('div',{class:'it'},h('div',{class:'g'},
h('div',{},h('span',{class:'b '+it.label},LB[it.label]),h('select',{'aria-label':'Label for '+it.point,onchange:e=>setLabel(it,e.target.value)},Object.keys(LB).map(k=>h('option',{value:k,selected:it.label===k},LB[k])))),
h('input',{type:'text',value:it.point,'aria-label':'Point text',onchange:e=>{it.point=e.target.value;build()}})),
h('div',{class:'q'},it.quote?['Quote: “'+it.quote+'” ',h('button',{class:'s',onclick:()=>{S.act=it.id;renderOrig()}},'Show in request')]:'Not stated in the request. To be confirmed.'),
it.answer?h('div',{class:'q'},h('span',{class:'tag'},'Client answer'),' '+it.answer):null,
h('button',{class:'s',onclick:()=>{it.out=true;build()}},'Move to out of scope')))})});
if(!any)r.append(h('p',{class:'q'},'No points here.'))}
function renderQs(){const q=$('#qs');q.textContent='';if(!S.qs.length)q.append(h('p',{class:'q'},'No open questions.'));
S.qs.forEach((x,n)=>{const inp=h('input',{type:'text',value:x.answer,id:'a'+n,placeholder:'Client’s reply'});
q.append(h('div',{class:'it'},h('label',{for:'a'+n},h('b',{},(n+1)+' ('+x.pri+'). '),x.text),h('div',{class:'row'},inp,h('button',{class:'s',onclick:()=>setAnswer(x,inp.value)},'Save answer'))))})}
function renderOut(){const o=$('#out');o.textContent='';const its=S.items.filter(i=>i.out);
if(!its.length&&!S.extra.length)o.append(h('p',{class:'q'},'Nothing here yet.'));
its.forEach(it=>o.append(h('div',{class:'row'},h('span',{style:'flex:1'},it.point),h('button',{class:'s',onclick:()=>{it.out=false;build()}},'Move back'))));
S.extra.forEach((e,n)=>o.append(h('div',{class:'row'},h('span',{style:'flex:1'},e),h('button',{class:'s',onclick:()=>{S.extra.splice(n,1);build()}},'Remove'))))}
function ans(it){return it.answer?' [client answer: '+it.answer+']':''}
function qText(){return S.qs.map((x,n)=>(n+1)+'. ('+x.pri+') '+x.text+(x.answer?'\n   Client answer: '+x.answer:'')).join('\n')||'None.'}
function briefText(){const L=l=>S.items.filter(i=>i.label===l&&!i.out),qt=i=>i.quote?' | quote: “'+i.quote+'”':'';
const sec=(t,a)=>t+'\n'+(a.length?a.join('\n'):'- None')+'\n\n';
return 'BRIEF (draft: review before sending)\n\nOriginal request:\n“'+S.text+'”\n\n'
+sec('CONFIRMED',L('confirmed').map(i=>'- '+i.point+qt(i)+ans(i)))
+sec('UNCLEAR',L('unclear').map(i=>'- '+i.point+qt(i)+ans(i)+' | To be confirmed'))
+sec('MISSING',L('missing').map(i=>'- '+i.point+' | To be confirmed'))
+sec('DELIVERABLES CHECKLIST',L('confirmed').map(i=>'[ ] '+i.point+(i.answer?' ('+i.answer+')':'')))
+'QUESTIONS FOR THE CLIENT\n'+qText()+'\n\n'
+sec('NOT YET AGREED / OUT OF SCOPE',[...S.items.filter(i=>i.out).map(i=>'- '+i.point),...S.extra.map(e=>'- '+e)])}
async function copy(text,ta){try{await navigator.clipboard.writeText(text);say('Copied.')}catch(e){const t=ta||$('#brief');t.focus();t.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}say(ok?'Copied.':'Copy was blocked. The text is selected: press Ctrl+C (or long-press and Copy).')}}
function run(){const t=$('#inp').value.trim();if(!t){say('Please paste a request first.');$('#res').hidden=true;return}
say('');const r=BriefAnalyzer.analyse(t);S={text:t,items:r.items,qs:r.qs,unc:r.unc,extra:[],act:null,n:r.items.length,dirtyB:false};$('#res').hidden=false;$('.intro').classList.add('done');build();$('#res').scrollIntoView({behavior:'smooth',block:'start'})}
$('#go').onclick=run;
$('#clr').onclick=()=>{S.dirtyB=false;$('#inp').value='';$('#cnt').textContent='0 / 3000';$('#res').hidden=true;S.text='';$('.intro').classList.remove('done');say('Cleared.')};
$('#inp').oninput=e=>{$('#cnt').textContent=e.target.value.length+' / 3000'};
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{$('#inp').value=SAMPLES[b.dataset.s];$('#cnt').textContent=SAMPLES[b.dataset.s].length+' / 3000';run()});
$('#addb').onclick=()=>{const v=$('#addt').value.trim();if(!v)return;const i=add('other','unclear',v,null);S.qs.push({ids:[i.id],pri:'Medium',text:'Can you clarify: '+v+'?',answer:''});$('#addt').value='';build()};
$('#outb').onclick=()=>{const v=$('#outt').value.trim();if(!v)return;S.extra.push(v);$('#outt').value='';build()};
$('#brief').oninput=()=>{S.dirtyB=true;$('#hintB').hidden=false};
$('#rbb').onclick=()=>{S.dirtyB=false;build();say('Brief rebuilt from the points.')};
$('#cpb').onclick=()=>copy($('#brief').value);
$('#cpq').onclick=()=>{const t=qText();const ta=h('textarea',{value:t,style:'position:fixed;opacity:0;left:0;top:0'});document.body.append(ta);copy(t,ta).then(()=>ta.remove())};
