'use strict';
const $=i=>document.getElementById(i);
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(e){return v===undefined?null:false}};
const js=(t,d)=>{try{return JSON.parse(t)||d}catch(e){return d}};
const nid=k=>k+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const secret=()=>[...crypto.getRandomValues(new Uint8Array(22))].map(b=>'abcdefghijkmnpqrstuvwxyz23456789'[b&31]).join('');
const clone=o=>JSON.parse(JSON.stringify(o));
let RO=false,META={},ME='',SEL='',ROOT='',Z=1,pos={},open={},view='tree',FAM=null,store=null,loaded=false,dirty=false,cur=null,A='',B='',shown=new Set;

/* ---------- माहिती साठवणे ---------- */
const put=(o,path,v,merge)=>{const k=path.split('/').filter(Boolean);if(!k.length)return v||{};const r={...o};let x=r;k.slice(0,-1).forEach(i=>x=x[i]={...(x[i]||{})});const l=k[k.length-1];if(v===null)delete x[l];else x[l]=merge?{...(x[l]||{}),...v}:v;return r};
/* फोनमध्ये (local) किंवा फक्त आठवणीत (demo) */
function deviceStore(key,data){
  let d=data||js(ls('fam:'+key),null);if(!d)return null;let fn;
  if(key)addEventListener('storage',e=>{if(e.key==='fam:'+key&&fn){d=js(e.newValue,d);fn(d)}});
  return {start(f){fn=f;f(d)},stop(){fn=null},async log(){return d.log||{}},async photos(v){const o={};v.forEach(i=>{if(d.photos?.[i])o[i]=d.photos[i]});return o},
    async write(ops){let n=d;for(const o of ops)n=put(n,o.path,o.data,o.op==='update');if(key&&ls('fam:'+key,JSON.stringify(n))===false)throw 'full';d=n;fn?.(d)}};
}
/* Google Sheet, Apps Script web app मार्फत. text/plain मुळे CORS ची अडचण येत नाही. */
async function sheetCall(q){const r=await fetch(SHEET_URL,{method:'POST',body:JSON.stringify(q)});if(!r.ok)throw 'net';const d=await r.json().catch(()=>{throw 'net'});if(d.err)throw d.err;return d}
function cloudStore(c){
  let d=null,rev=0,fn,timer,busy=0;
  const pull=async()=>{const x=await sheetCall({a:'get',c,rev});if(x.same||busy||x.rev<rev)return;rev=x.rev;d={meta:x.meta,people:x.people,ro:x.edit===false};keep();fn?.(d)};
  const keep=()=>ls('last:'+c,JSON.stringify({rev,d}));
  const wake=()=>{if(!document.hidden&&fn&&d)pull().catch(()=>{})};
  return {start(f,bad){fn=f;const o=js(ls('last:'+c),null);if(o?.d?.people){d=o.d;rev=o.rev;f(d)}
      pull().catch(e=>{if(e==='none'||e==='key'){ls('last:'+c,null);throw e}if(!d)throw e;toast('इंटरनेट नाही. शेवटची जतन केलेली माहिती दिसत आहे.')}).then(()=>{timer=setInterval(wake,20000);document.addEventListener('visibilitychange',wake)},e=>bad(e==='none'||e==='key'?e:'net'))},
    stop(){fn=null;clearInterval(timer);document.removeEventListener('visibilitychange',wake)},log:async()=>(await sheetCall({a:'log',c})).log,photos:async v=>(await sheetCall({a:'photos',c,v})).photos,
    async name(slug,open){const x=await sheetCall({a:'name',c,slug,open});rev=x.rev;d={...d,meta:x.meta};return x.meta},
    async write(ops){busy++;let x;try{x=await sheetCall({a:'write',c,ops})}finally{busy--}
      if(x.rev===rev+1){for(const o of ops)if(!/^(log|photos)\//.test(o.path))d=put(d,o.path,o.data,o.op==='update');rev=x.rev;keep();fn?.(d)}else await pull().catch(()=>{})}};
}
const famList=()=>js(ls('fams'),[]);
const remember=(c,name)=>{const l=famList().filter(f=>f.c!==c);l.unshift({c,name});ls('fams',JSON.stringify(l.slice(0,30)))};
async function createFam(name,people,me,photos={}){
  const d={meta:{name,at:Date.now()},people};let c;
  if(SHEET_URL){c=secret();await sheetCall({a:'create',c,...d});
    const l=Object.entries(photos);for(let i=0;i<l.length;i+=20)await sheetCall({a:'write',c,ops:l.slice(i,i+20).map(([v,data])=>({op:'set',path:'photos/'+v,data}))}).catch(()=>{})}
  else{c='l-'+nid('');if(ls('fam:'+c,JSON.stringify({...d,photos}))===false)throw 'full'}
  if(me)ls('me:'+c,me);remember(c,name);location.hash=c;
}

/* ---------- वंशावळ ---------- */
const W=100,GP=22,H=186,CARD=114;
function roots(){const c=i=>{const s=new Set,q=[i];while(q.length){const x=q.pop();if(!s.has(x)){s.add(x);kids(x).forEach(k=>q.push(k.id))}}return s.size};
  return Object.values(P).filter(p=>!p.f&&!p.m&&!(p.s&&(P[p.s].f||P[p.s].m||(P[p.s].g==='m'&&p.g==='f')||(P[p.s].g===p.g&&P[p.s].id<p.id)))).map(p=>[p,c(p.id)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
/* सगळा परिवार एकाच वंशावळीत. प्रत्येक व्यक्ती एकदाच दिसते. जोडपे म्हणजे एक घर; माहेर आणि सासर दोन्हीकडच्या रेषा त्याच घराला येतात. */
const top0=i=>{const s=new Set;while(P[i]&&!s.has(i)){s.add(i);const n=P[i].f||P[i].m;if(!P[n])break;i=n}return i};
function units(){const U={},L=[];for(const p of Object.values(P)){if(U[p.id])continue;const s=P[p.s]&&!U[p.s]?P[p.s]:null,m=s?(p.g==='f'&&s.g==='m'?[s.id,p.id]:[p.id,s.id]):[p.id],u={i:m[0],m,e:[],q:[],w:m.length*W};m.forEach(x=>U[x]=u);L.push(u)}
  for(const u of L)for(const k of new Set(u.m.flatMap(x=>kids(x).map(y=>y.id)))){const c=P[k];if(U[(P[c.f]||P[c.m]).id]!==u||U[k]===u)continue;const e={a:u,b:U[k],c:k};u.e.push(e);U[k].q.push(e)}
  return {U,L}}
const group=(u,cut)=>{const s=new Set([u]),q=[u];while(q.length){const x=q.pop();for(const y of [...x.e.filter(()=>x!==cut).map(e=>e.b),...x.q.map(e=>e.a).filter(a=>a!==cut||x===cut)])if(!s.has(y)){s.add(y);q.push(y)}}return s};
function place(set,first){
  const L=[...set],g=new Map,up=u=>u.q.filter(e=>set.has(e.a)),dn=u=>u.e.filter(e=>set.has(e.b)),off=(u,c)=>(u.m.indexOf(c)-(u.m.length-1)/2)*W;
  /* पिढी */
  g.set(first,0);const q=[first];while(q.length){const u=q.shift();for(const e of dn(u))if(!g.has(e.b)){g.set(e.b,g.get(u)+1);q.push(e.b)}for(const e of up(u))if(!g.has(e.a)){g.set(e.a,g.get(u)-1);q.push(e.a)}}
  for(let n=0,ch=true;ch&&n<L.length;n++){ch=false;for(const u of L)for(const e of dn(u))if(g.get(e.b)<=g.get(u)){g.set(e.b,g.get(u)+1);ch=true}}
  for(const u of L)if(!up(u).length&&dn(u).length)g.set(u,Math.min(...dn(u).map(e=>g.get(e.b)))-1);
  const lo=Math.min(...g.values()),R=[];for(const u of L)u.g=g.get(u)-lo;
  /* डावीकडून उजवीकडे क्रम */
  const seen=new Set,down=u=>{if(seen.has(u))return;seen.add(u);(R[u.g]??=[]).push(u);for(const e of dn(u)){down(e.b);for(const f of up(e.b))climb(f.a)}},climb=u=>{if(seen.has(u))return;for(const e of up(u))if(!seen.has(e.a))climb(e.a);down(u)};
  climb(first);L.forEach(climb);for(let i=0;i<R.length;i++)R[i]??=[];
  const ix=new Map,num=()=>R.forEach(r=>r.forEach((u,i)=>ix.set(u,i)));num();
  const pair=(u,v)=>{let n=0;for(const [f,k] of [[up,'a'],[dn,'b']])for(const x of f(u))for(const y of f(v)){const d=ix.get(x[k])-ix.get(y[k]);if(x[k].g===y[k].g)n+=d>0?1:0}
    for(const x of up(u))for(const y of up(v))if(x.a===y.a&&x.a.e.indexOf(x)>x.a.e.indexOf(y))n+=.6;return n};
  for(let n=0,ch=true;ch&&n<12;n++){ch=false;for(const r of R)for(let i=0;i+1<r.length;i++)if(pair(r[i+1],r[i])<pair(r[i],r[i+1])-.01){[r[i],r[i+1]]=[r[i+1],r[i]];ix.set(r[i],i);ix.set(r[i+1],i+1);ch=true}}
  /* जागा: प्रत्येक घर आई-वडील आणि मुलांच्या शक्य तितके मध्यावर, पण एकमेकांवर न चढता */
  for(const r of R){let x=0;for(const u of r){u.x=x+u.w/2;x+=u.w+GP}}
  const mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
  const row=r=>{const B=[];let c=0;r.forEach((u,i)=>{if(i)c+=(r[i-1].w+u.w)/2+GP;u.k=c;const t=[],p=up(u),d=dn(u);if(p.length)t.push(...p.map(e=>e.a.x-off(u,e.c)));if(d.length)t.push(mean(d.map(e=>e.b.x+off(e.b,e.c))));
      let b={s:(t.length?mean(t):u.x)-c,w:1,l:[u]};if(!t.length)b.w=.05,b.s*=.05;while(B.length&&B.at(-1).s/B.at(-1).w>b.s/b.w){const o=B.pop();b={s:o.s+b.s,w:o.w+b.w,l:o.l.concat(b.l)}}B.push(b)});
    for(const b of B)for(const u of b.l)u.x=b.s/b.w+u.k};
  const settle=n=>{while(n--){R.forEach(row);[...R].reverse().forEach(row)}};settle(24);
  for(const u of L)if(u.m.length===2){const x=u.m.map(m=>up(u).find(e=>e.c===m)?.a.x);if(x[0]!==undefined&&x[1]!==undefined&&x[1]<x[0])u.m.reverse()}
  settle(24);const x0=Math.min(...L.map(u=>u.x-u.w/2));for(const u of L)u.x-=x0;
  /* दोन पिढ्यांमधल्या आडव्या रेषा वेगवेगळ्या उंचीवर, म्हणजे एकमेकींत मिसळत नाहीत */
  let y=0;R.forEach(r=>{for(const u of r)u.y=y;const G=r.filter(u=>dn(u).length).map(u=>{const x=[u.x,...dn(u).map(e=>e.b.x+off(e.b,e.c))];return {u,a:Math.min(...x),b:Math.max(...x)}}).sort((p,q)=>p.a-q.a),lane=[];
    for(const t of G){let k=lane.findIndex(e=>e<t.a-14);if(k<0)k=lane.length;lane[k]=t.b;t.u.lane=y+CARD+26+k*13}y+=CARD+26+Math.max(1,lane.length)*13+20});
  return {w:Math.max(...L.map(u=>u.x+u.w/2)),h:y,L,dn,off}}
let memo={};
function layout(){
  const key=JSON.stringify([ME,open,Object.values(P).map(p=>[p.id,p.f,p.m,p.s,p.o,p.at])]);if(memo.key===key){pos=memo.pos;return {...memo.S}}
  pos={};const {U,L}=units(),N=[],T=[],C=[],left=new Set(L),main=P[ME]?U[ME]:U[roots()[0]?.id]||L[0];ROOT=top0(P[ME]?ME:main.i);
  const parts=[];for(const u of [main,...L]){if(!left.has(u))continue;let s=group(u);s.forEach(x=>left.delete(x));for(const x of [...s])if(open[x.i]===0&&s.has(x)){const k=group(x,x);s=new Set([...s].filter(y=>k.has(y)))}parts.push([s,u])}
  const [m0,...rest]=parts;let x=0,h=0;
  for(const [s,u] of [m0,...rest.sort((a,b)=>b[0].size-a[0].size)]){let f=s.has(U[ROOT])?U[ROOT]:s.has(u)?u:[...s][0];f=U[top0(f.i)]&&s.has(U[top0(f.i)])?U[top0(f.i)]:f;const o=place(s,f);if(x)C.push({x,w:Math.max(o.w,200)});
    for(const u of o.L){u.m.forEach((i,k)=>{const n={id:i,x:x+u.x+o.off(u,i),y:u.y,via:''};N.push(n);pos[i]=n});const d=o.dn(u),all=u.e.length,fold=open[u.i]===0,can=fold?all-d.length:all&&u.e.some(e=>!group(u,u).has(e.b))?all:0;
      T.push({i:u.i,m:u.m,x:x+u.x,y:u.y,w:u.w,n:can,op:!fold,lane:u.lane,c:d.map(e=>({i:e.c,u:P[e.c].u,x:x+e.b.x+o.off(e.b,e.c),y:e.b.y}))})}
    x+=Math.max(o.w,200)+110;h=Math.max(h,o.h)}
  const S={N,T,C,w:x-110,h:h+20};memo={key,pos,S};return {...S}}
let S={w:1,h:1};
const UP=54;
/* जवळचे: एका व्यक्तीभोवतीचे कुटुंब. फोनच्या रुंदीत पूर्ण मावते, बाजूला सरकवावे लागत नाही. */
let near=(ls('mode')||(matchMedia('(max-width:899px)').matches?'near':'full'))==='near',FOC='';
const node=(i,x='')=>{const p=P[i],k=rels(ME,i).length;return `<button type="button" class="p ${i===ME?'me':''} ${x}" data-i="${esc(i)}">${face(p)}${k>1?`<u aria-label="${k} नाती">${k}</u>`:''}<b>${p.late?'कै. ':''}${esc(p.n)}</b><i>${esc(rel(ME,i)||p.sn||'')}</i></button>`};
function drawNear(){
  if(!P[FOC])FOC=P[ME]?ME:roots()[0].id;const p=P[FOC],slot=(i,n,of)=>P[i]?node(i):RO||!P[of]?'<span></span>':`<button type="button" class="p add" data-n="${n}" data-of="${esc(of)}"><span class="a ${n==='mom'||n==='dau'?'f':'m'}">+</span><b>${RT[n]}</b></button>`;
  const f=P[p.f],m=P[p.m],gp=(f&&(f.f||f.m))||(m&&(m.f||m.m)),up2=f||m,ks=[...new Set([...kids(FOC),...(p.s?kids(p.s):[])])],sb=sibs(p),rs=rels(ME,FOC);
  const pair=(q,c)=>q?`<div class="gp ${P[q.f]&&P[q.m]||!RO&&(P[q.f]||P[q.m])?'both':''} ${P[q.f]||P[q.m]?'any':''}">${slot(q.f,'dad',q.id)}${slot(q.m,'mom',q.id)}</div>`:'<div class="gp"></div>';
  $('near').innerHTML=`${gp?`<div class="g2">${pair(f)}${pair(m)}</div>`:''}
  ${up2||!RO?`<div class="g1 ${f&&m||!RO&&up2?'both':''} ${up2?'any':''}">${slot(p.f,'dad',FOC)}${slot(p.m,'mom',FOC)}</div>`:''}
  <div class="foc"><button type="button" class="me2" data-info="1">${face(p)}<b>${esc(full(p))}</b><i>${esc(FOC===ME?'मी':rs.map(x=>x.t).join(', '))}</i></button>${P[p.s]?node(p.s,'sp'):RO?'':`<button type="button" class="p add sp" data-n="sp" data-of="${esc(FOC)}"><span class="a ${p.g==='m'?'f':'m'}">+</span><b>${p.g==='m'?'पत्नी':'पती'}</b></button>`}</div>
  <div class="two fa"><button type="button" data-info="1">पूर्ण माहिती</button>${RO?'':'<button type="button" class="go" data-plus="1">नातेवाईक जोडा</button>'}</div>
  ${ks.length||!RO?`<h3>मुले</h3><div class="row4">${ks.map(k=>node(k.id)).join('')}${RO?'':slot('','son',FOC)+slot('','dau',FOC)}</div>`:''}
  ${sb.length?`<h3>भावंडे</h3><div class="row4">${sb.map(k=>node(k.id)).join('')}</div>`:''}`}
$('near').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.info)return person(FOC);if(b.dataset.plus)return add(FOC);if(b.dataset.n)return form({k:'n',i:b.dataset.of,n:b.dataset.n});focusOn(b.dataset.i)};
function focusOn(i){trail.push(FOC);FOC=SEL=i;drawTree();$('near').scrollTop=0;$('near').classList.remove('in');void $('near').offsetWidth;$('near').classList.add('in')}
let trail=[];
$('mode').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.m;
  if(k==='back'){FOC=trail.pop()||ME;drawTree();$('near').scrollTop=0;return}
  if((k==='near')===near)return;near=k==='near';ls('mode',k);if(near){FOC=P[SEL]?SEL:ME;trail=[];drawTree()}else{shown=new Set;goTo(FOC||ME||ROOT)}};
function drawTree(){
  $('near').hidden=!near;$('wrap').hidden=near;$('dock').classList.toggle('n',near);
  $('mode').innerHTML=`<button type="button" data-m="near" aria-pressed="${near}">जवळचे</button><button type="button" data-m="full" aria-pressed="${!near}">पूर्ण वंशावळ</button>`+(near&&trail.length?`<button type="button" class="bk" data-m="back"><svg viewBox="0 0 24 24"><path d="M10 6l-5 5 5 5M5 11h9q5 0 5 5v2"/></svg>आधीचे</button>`:'');
  if(near){$('hint').hidden=$('cap').hidden=true;if(Object.keys(P).length)drawNear();return}
  if(!Object.keys(P).length)return;
    S=layout();S.h+=UP;let l='',hl='';const now=new Set,on=new Set(P[ME]&&P[SEL]&&SEL!==ME?rels(ME,SEL).flatMap(x=>x.w):[]);
  const elbow=(x,y,X,Y,m)=>{const d=Math.sign(X-x),q=Math.min(10,Math.abs(X-x)/2);return q<4?`M${X} ${y}V${Y}`:`M${x} ${y}V${m-q}Q${x} ${m} ${x+d*q} ${m}H${X-d*q}Q${X} ${m} ${X} ${m+q}V${Y}`};
  for(const t of S.T)for(const c of t.c){const d=`<path style="--l:var(--l${hue(P[t.m.find(i=>P[i].g==='m')||t.i])})" d="${elbow(t.x,t.y+CARD,c.x,c.y,t.lane)}" ${c.u?'stroke-dasharray="2 7"':''} `;if(on.has(c.i)&&t.m.some(i=>on.has(i)))hl+=d+'class="on"/>';else l+=d+'/>'}
  const nw=k=>{now.add(k);return shown.has(k)?'':'pop'};
  if(!pos[ROOT])ROOT=S.N[0].id;$('tree').innerHTML=`<svg width="${S.w}" height="${S.h}" style="top:${UP}px" aria-hidden="true">${l}${hl}</svg><button type="button" class="up" ${RO?'hidden':''} data-up="1" style="left:${pos[ROOT]?.x-64}px;top:${pos[ROOT]?.y+2}px">+ आई-वडील</button>`+
    S.C.map(c=>`<p class="apart" style="left:${c.x}px;width:${c.w}px">यांचे नाते अजून जोडलेले नाही</p>`).join('')+
    S.T.map(t=>`<div class="bg ${t.w>W?'two':''} ${nw('b'+t.i)}" style="left:${t.x-t.w/2-4}px;top:${t.y+UP}px;width:${t.w+8}px"></div>`).join('')+
    S.N.map(n=>{const p=P[n.id],k=rels(ME,p.id).length;return `<button type="button" class="p ${nw(p.id)} ${p.id===ME?'me':p.id===SEL?'sel':on.has(p.id)?'via':''}" data-i="${esc(p.id)}" style="left:${n.x-W/2}px;top:${n.y+UP}px">${face(p)}${k>1?`<u aria-label="${k} नाती">${k}</u>`:''}<b>${p.late?'कै. ':''}${esc(p.n)}</b><i>${esc(rel(ME,p.id)||p.sn||'')}</i></button>`}).join('')+
    S.T.filter(t=>t.n).map(t=>`<button type="button" class="t" data-t="${esc(t.i)}" aria-expanded="${!!t.op}" aria-label="${esc(P[t.i].n)} यांची ${t.n} मुले ${t.op?'लपवा':'दाखवा'}" style="left:${t.x-20}px;top:${t.y+UP+CARD-13}px">${t.op?'−':'+'+t.n}</button>`).join('');
  shown=now;zoom(Z);hint();cap();
}
/* निवडलेल्या व्यक्तीचे नाते खाली पट्टीत; वंशावळीत तो मार्ग रंगीत दिसतो */
function cap(){const p=P[SEL],c=$('cap');if(!p||!P[ME]||SEL===ME||document.body.classList.contains('pane')){c.hidden=true;return}
  c.hidden=false;c.innerHTML=`<button type="button" data-c="1">${face(p)}<span><b>${esc(full(p))}</b><small>तुमचे ${esc(rels(ME,SEL).map(x=>x.t).join(', '))}</small></span></button><button type="button" class="ic" data-c="0" aria-label="निवड काढा"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`}
$('cap').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c==='1')person(SEL);else{SEL='';drawTree()}};
function hint(){const m=P[ME],n=Object.keys(P).length,h=$('hint');if(RO||!m||n>7||FAM?.kind==='demo'){h.hidden=true;return}
  const o=[['dad','वडील',!m.f],['mom','आई',!m.m],['bro','भाऊ',m.f||m.m],['sis','बहीण',m.f||m.m],['sp',m.g==='m'?'पत्नी':'पती',!m.s],['son','मुलगा',m.s],['dau','मुलगी',m.s]].filter(x=>x[2]).slice(0,4);
  h.hidden=false;h.innerHTML=`<b>आता तुमच्या जवळचे कोण जोडायचे?</b><div>${o.map(([k,t])=>`<button type="button" data-n="${k}">+ ${t}</button>`).join('')}</div>`}
$('hint').onclick=e=>{const b=e.target.closest('button');if(b)form({k:'n',i:ME,n:b.dataset.n})};
function zoom(z,fx,fy){const w=$('wrap'),o=Z,s=$('size');fx??=w.clientWidth/2;fy??=w.clientHeight/2;
  const x=(w.scrollLeft+fx-s.offsetLeft-20)/o,y=(w.scrollTop+fy-20)/o;Z=Math.min(1.8,Math.max(.05,z));
  s.style.width=S.w*Z+40+'px';s.style.height=S.h*Z+130+'px';$('tree').style.transform=`translate(20px,20px) scale(${Z})`;
  if(o!==Z){w.scrollLeft=x*Z+20+s.offsetLeft-fx;w.scrollTop=y*Z+20-fy}}
function centre(i){const w=$('wrap'),c=pos[i];if(!c)return;w.scrollLeft=(c.x+(P[i].s?W/2*(pos[P[i].s]?.x>c.x?1:-1):0))*Z+20+$('size').offsetLeft-w.clientWidth/2;w.scrollTop=(c.y+UP+60)*Z+20-w.clientHeight/2}
function goTo(i){if(!P[i])return;if(near){if(FOC&&FOC!==i)trail.push(FOC);FOC=SEL=i;show('tree');drawTree();$('near').scrollTop=0;return}
  if(!pos[i])open={};SEL=i;if(Z<.6)Z=1;show('tree');drawTree();centre(i)}
$('tree').addEventListener('click',e=>{const t=e.target.closest('.t'),p=e.target.closest('.p');
  if(e.target.closest('.up')){const r=P[ROOT];form({k:'n',i:ROOT,n:!r.f?'dad':'mom'})}
  else if(t){const i=t.dataset.t,w=$('wrap'),a=pos[i],x=a.x*Z-w.scrollLeft,y=a.y*Z-w.scrollTop;open[i]=open[i]===0?1:0;drawTree();w.scrollLeft=pos[i].x*Z-x;w.scrollTop=pos[i].y*Z-y;$('tree').querySelector(`[data-t="${CSS.escape(i)}"]`)?.focus({preventScroll:true})}
  else if(p){SEL=p.dataset.i;person(SEL)}});
$('zoom').onclick=e=>{const z=e.target.closest('button')?.dataset.z,w=$('wrap');if(!z)return;
  if(z==='fit'){open={};drawTree();const all=Math.min((w.clientWidth-40)/S.w,(w.clientHeight-130)/S.h,1);zoom(Math.max(all,w.clientWidth<700?.24:.2));if(all<Z)centre(P[ME]?ME:ROOT);else w.scrollLeft=w.scrollTop=0}
  else if(z==='me')P[ME]?goTo(ME):who();else zoom(Z*z)};
{const w=$('wrap');let d=0;const m=t=>[Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2];
  w.addEventListener('touchstart',e=>{d=e.touches.length===2?m(e.touches)[0]:0},{passive:true});
  w.addEventListener('touchmove',e=>{if(e.touches.length!==2||!d)return;e.preventDefault();const [n,x,y]=m(e.touches),r=w.getBoundingClientRect();zoom(Z*n/d,x-r.left,y-r.top);d=n},{passive:false});
  w.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();const r=w.getBoundingClientRect();zoom(Z*Math.exp(-e.deltaY/200),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  let g=null;w.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.target.closest('button'))g=[e.clientX+w.scrollLeft,e.clientY+w.scrollTop]});
  addEventListener('pointermove',e=>{if(g){w.scrollLeft=g[0]-e.clientX;w.scrollTop=g[1]-e.clientY}});addEventListener('pointerup',()=>g=null)}

/* ---------- नाते, यादी, बदल ---------- */
function drawKin(){if(!P[A])A=P[ME]?ME:Object.keys(P)[0]||'';if(!P[B]||B===A)B=P[SEL]&&SEL!==A?SEL:(Object.values(P).filter(p=>p.id!==A).sort((x,y)=>way(A,y.id).length-way(A,x.id).length)[0]?.id||'');
  if(!B){$('pair').innerHTML='';$('ans').textContent='नाते पाहण्यासाठी आणखी एक नाव जोडा.';$('chain').innerHTML='';return}
  const c=(i,t,k)=>`<button type="button" data-k="${k}">${face(P[i])}<b>${esc(P[i].n)}</b><small>${t}</small></button>`,l=rels(A,B).filter(r=>r.w.length);
  $('pair').innerHTML=c(A,yan(P[B].g,rel(A,B)),0)+'<button type="button" data-k="2" aria-label="अदलाबदल करा"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg></button>'+c(B,'कोण?',1);
  const head=t=>`${YM.test(t)?'हा':YF.test(t)?'ही':P[B].g==='f'?'या':'हे'} ${esc(P[A].n+' '+yan(P[B].g,t))}<b>${esc(t)}</b>`,steps=w=>w.length>2?`<ol class="chain">${w.map((i,n)=>`<li>${face(P[i])}<div><b>${esc(full(P[i]))}</b>${n?`<small>${esc(of(P[w[n-1]],P[i].g,step(w[n-1],i)))}</small>`:''}</div></li>`).join('')}</ol>`:'';
  $('ans').innerHTML=!l.length?'<div class="ans">या दोघांमधला दुवा अजून वंशावळीत नाही.</div>':(l.length>1?`<p class="many"><b>${l.length} नाती आहेत.</b> प्रत्येक नाते कोणामुळे आहे ते खाली पहा.</p>`:'')+l.map(r=>`<div class="ans">${esc(P[B].n)} ${head(r.t)}</div>${steps(r.w)}`).join('');$('chain').innerHTML=''}
$('pair').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(k==='2'){[A,B]=[B,A];drawKin()}else if(k)choose('कोण निवडायचे?',i=>{k==='0'?A=i:B=i;if(A===B)k==='0'?B='':A='';drawKin()})};
const row=p=>`<li><button type="button" class="r" data-i="${esc(p.id)}">${face(p)}<span class="x"><b>${esc(full(p))}</b><small>${esc([p.alt,p.now||p.vil].filter(Boolean).join(', '))}</small></span><em>${esc(rels(ME,p.id).slice(0,2).map(x=>x.t).join(', '))}</em></button></li>`;
const find=q=>{q=q.trim().toLowerCase();return Object.values(P).filter(p=>!q||q.split(/\s+/).every(w=>[p.n,p.sn,p.alt,p.mh,p.vil,p.now,P[p.f]?.n].some(t=>hits(t,w)))).map(p=>[p,q&&hits(p.n,q.split(/\s+/)[0])?0:1]).sort((a,b)=>a[1]-b[1]||a[0].n.localeCompare(b[0].n,'mr')).map(x=>x[0])};
/* काय माहिती बाकी आहे. na मध्ये "माहीत नाही" असे ठरवलेल्या गोष्टी असतात. */
let gaps=false;
function missing(p){const na=(p.na||'').split(','),k=kids(p.id).length,o=[];
  if(!p.f)o.push(['f','वडील']);if(!p.m)o.push(['m','आई']);
  if(!p.s&&(k||sibs(p).some(q=>q.s)))o.push(['s',p.g==='m'?'पत्नी':'पती']);
  if(!p.vil&&!p.now)o.push(['v','गाव']);if(p.g==='f'&&p.s&&!p.mh)o.push(['h','माहेरचे आडनाव']);if(p.u)o.push(['u','नात्याची खात्री']);
  return o.filter(x=>!na.includes(x[0]))}
function drawList(){const all=Object.values(P),r=find($('q').value),v=new Set(all.flatMap(p=>[p.vil,p.now]).filter(Boolean).map(x=>x.split(',')[0].trim())),dp=(i,s=0)=>s>40?s:Math.max(s,...kids(i).map(k=>dp(k.id,s+1)));
  $('stats').innerHTML=`<b>${all.length}</b> माणसे, <b>${Math.max(0,...roots().map(x=>dp(x.id)))+1}</b> पिढ्या, <b>${v.size}</b> गावे`;
  const left=all.filter(p=>missing(p).length).length,done=all.length-left;if(RO)gaps=false;
  $('tabs').innerHTML=RO?'':`<button type="button" data-g="" aria-pressed="${!gaps}">सगळे</button><button type="button" data-g="1" aria-pressed="${gaps}">माहिती बाकी (${left})</button>`;
  $('prog').hidden=!gaps;$('prog').innerHTML=`<p><b>${all.length} पैकी ${done} जणांची</b> माहिती पूर्ण आहे. जे माहीत आहे त्यावर टॅप करून भरा.</p><div><span style="width:${all.length?done/all.length*100:0}%"></span></div>`;
  const l=gaps?r.map(p=>[p,missing(p)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length):r;
  $('cnt').textContent=l.length?($('q').value.trim()?l.length+' सापडले':''):gaps&&!$('q').value.trim()?'सगळी माहिती पूर्ण आहे.':'या नावाचे कोणी सापडले नाही. वंशावळीत जवळच्या नातेवाईकावर टॅप करून नाव जोडा.';
  $('list').innerHTML=gaps?l.map(([p,m])=>row(p).replace('</li>',`<div class="gap" data-p="${esc(p.id)}">${m.map(x=>`<button type="button" data-k="${x[0]}">+ ${x[1]}</button>`).join('')}<button type="button" class="na" data-k="na">माहीत नाही</button></div></li>`)).join(''):l.map((p,i)=>{const c=p.n.charAt(0);return ($('q').value.trim()||i&&l[i-1].n.charAt(0)===c?'':`<li class="let" aria-hidden="true">${esc(c)}</li>`)+row(p)}).join('')}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){gaps=!!b.dataset.g;drawList()}};
$('q').oninput=drawList;$('list').onclick=async e=>{const b=e.target.closest('.r');if(b)return person(b.dataset.i);
  const g=e.target.closest('.gap button');if(!g)return;const i=g.parentNode.dataset.p,k=g.dataset.k,p=P[i];
  if(k==='na'){if(!g.dataset.c){g.dataset.c=1;g.textContent='यादीतून काढायचे?';return}g.disabled=true;await save([{id:i,up:{na:[...new Set([...(p.na||'').split(',').filter(Boolean),...missing(p).map(x=>x[0])])].join(',')}}],p.n+' यांची राहिलेली माहिती कोणाला माहीत नाही');return drawList()}
  if(k==='f'||k==='m'||k==='s')return form({k:'n',i,n:{f:'dad',m:'mom',s:'sp'}[k]});
  form({k:'e',i});if(k==='u')$('fix').open=true;const f=$({v:'fvil',h:'fmh',u:'fu'}[k]);f.scrollIntoView({block:'center'});f.focus()};
let LOG=[];
async function drawLog(){const f=FAM;try{const l=await store.log();if(f!==FAM)return;LOG=Object.entries(l).map(([id,x])=>({...x,id}))}catch(e){$('logs').innerHTML='<li class="log">बदलांची यादी उघडली नाही. इंटरनेट तपासा.</li>';return}
  const seen=new Set,day=t=>{const d=new Date(t),n=new Date,k=x=>x.toDateString();return k(d)===k(n)?'आज':k(d)===k(new Date(n-864e5))?'काल':d.toLocaleDateString('mr-IN',{day:'numeric',month:'long',year:'numeric'})};let last='';$('logs').innerHTML=LOG.sort((a,b)=>b.at-a.at).slice(0,100).map(l=>{const dd=day(+l.at||0),hd=dd===last?'':`<li class="let">${dd}</li>`;last=dd;const ids=(l.b||[]).map(x=>x.id),ok=ids.length&&!ids.some(i=>seen.has(i));ids.forEach(i=>seen.add(i));
  return hd+`<li class="log"><div><b>${esc(l.t)}</b><small>${esc(l.w||'नाव न सांगता')}, ${esc(new Date(+l.at||0).toLocaleTimeString('mr-IN',{hour:'numeric',minute:'2-digit'}))}</small></div>${ok?`<button type="button" data-u="${esc(l.id)}">परत करा</button>`:''}</li>`}).join('')||'<li class="log">अजून कोणी बदल केलेला नाही.</li>'}
$('logs').onclick=async e=>{const b=e.target.closest('[data-u]');if(!b)return;if(!b.dataset.c){b.dataset.c=1;b.textContent='नक्की?';return}
  const l=LOG.find(x=>x.id===b.dataset.u);b.disabled=true;await save(l.b.map(x=>({id:x.id,set:x.d||{...RAW[x.id],del:true}})),'परत केले: '+l.t);drawLog()};
const toast=t=>{const o=$('toast');o.textContent=t;o.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>o.hidden=true,2600)};
async function save(c,text,extra=[]){
  const b=c.map(x=>({id:x.id,d:RAW[x.id]?clone(RAW[x.id]):null}));
  try{await store.write([...extra,...c.map(x=>({op:x.set?'set':'update',path:'people/'+x.id,data:x.set||x.up})),{op:'set',path:'log/'+nid('l'),data:{at:Date.now(),w:P[ME]?full(P[ME]):'',t:text.slice(0,300),b}}]);toast(FAM.kind==='demo'?'नमुन्यात जोडले. हे जतन होत नाही.':'जतन झाले');return true}
  catch(e){toast(e==='view'?'ही लिंक फक्त पाहण्यासाठी आहे.':extra.length&&e==='bad'?'फोटोसाठी Google Sheet चा कोड नवीन करावा लागेल.':e==='full'?'या फोनमध्ये जागा शिल्लक नाही.':'जतन झाले नाही. इंटरनेट तपासून पुन्हा करा.');return false}
}
const backup=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({name:META.name,people:RAW,photos:Object.fromEntries(Object.values(P).filter(p=>PH[p.ph]).map(p=>[p.ph,PH[p.ph]]))})],{type:'application/json'}));a.download='vanshaval-'+new Date().toLocaleDateString('en-CA')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
$('dl').onclick=backup;
$('ren').onclick=()=>{sheet(`<h2>परिवाराचे नाव</h2><form id="rf"><input id="rn" maxlength="60" value="${esc(META.name)}" aria-label="परिवाराचे नाव" required><button class="go">जतन करा</button></form>`,{k:'r'});$('rf').onsubmit=async e=>{e.preventDefault();const n=$('rn').value.trim();if(!n)return;try{await store.write([{op:'set',path:'meta',data:{...META,name:n}}]);dirty=false;dlg.close();draw()}catch(x){toast('जतन झाले नाही.')}}};

/* ---------- खिडक्या ---------- */
const dlg=$('dlg'),bd=$('body');
const wide=matchMedia('(min-width:900px)');
const sheet=(h,c)=>{keepEn.clear();const side=wide.matches&&c.k==='p'&&view==='tree'&&!near,was=document.body.classList.contains('pane');if(dlg.open&&(side!==was))dlg.close();cur=c;bd.innerHTML=h;
  document.body.classList.toggle('pane',side);if(!dlg.open){if(side)dlg.show();else{dlg.showModal();if(!history.state?.s)history.pushState({s:1},'')}dlg.focus({preventScroll:true})}dlg.scrollTop=0;if(side){drawTree();if(!was&&!near)centre(c.i)}};
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('pane'))dlg.close()});
$('x').onclick=()=>dlg.close();let own=false;addEventListener('popstate',()=>{if(own){own=false;return}if(dlg.open)dlg.close()});
{let y0=null;dlg.addEventListener('touchstart',e=>{y0=dlg.scrollTop<=0&&!e.target.closest('input,select,textarea,canvas')?e.touches[0].clientY:null},{passive:true});
 dlg.addEventListener('touchmove',e=>{if(y0===null)return;const d=e.touches[0].clientY-y0;if(d<0||dlg.scrollTop>0){y0=null;dlg.style.transform='';return}dlg.style.transform=`translateY(${d}px)`},{passive:true});
 dlg.addEventListener('touchend',()=>{const d=+(dlg.style.transform.match(/[\d.]+/)||[0])[0];dlg.style.transform='';if(y0!==null&&d>110&&(cur?.k==='p'||cur?.k==='s'||cur?.k==='a'))dlg.close();y0=null})}
dlg.addEventListener('close',()=>{if(dlg.open)return;setTimeout(()=>{if(!dlg.open&&history.state?.s){own=true;history.back()}},0);cur=null;document.body.classList.remove('pane');if(FAM&&loaded){if(dirty){dirty=false;draw()}else if(view==='tree')drawTree()}});
dlg.addEventListener('click',e=>{if(e.target===dlg&&(cur?.k==='p'||cur?.k==='s'))dlg.close()});
const chips=(t,l)=>l.length?`<h3>${t}</h3><div class="ch">${l.map(p=>`<button type="button" data-i="${esc(p.id)}">${esc(full(p))}</button>`).join('')}</div>`:'';
function person(i){const p=P[i];if(!p)return dlg.close();SEL=i;const f=(k,v)=>v?`<dt>${k}</dt><dd>${esc(v)}</dd>`:'',r=rel(ME,i),rs=rels(ME,i);
  sheet(`<div class="hd">${face(p)}<div><h2>${esc(full(p))}</h2>${r?`<p>${i===ME?'हे तुम्ही आहात':rs.length>1?'तुमची '+rs.length+' नाती: '+esc(rs.map(x=>x.t).join(', ')):'तुमचे नाते: '+esc(r)}</p>`:''}</div></div>
  <dl>${f('दुसरे नाव',p.alt)}${f('माहेरचे आडनाव',p.mh)}${f('मूळ गाव',p.vil)}${f('सध्या',p.now)}${f('टीप',p.note)}</dl>${p.u?'<p>या व्यक्तीच्या आई-वडिलांच्या नात्याची खात्री बाकी आहे.</p>':''}
  ${RO?'':`<div class="act"><button type="button" class="go" data-a="add">नातेवाईक जोडा</button><button type="button" data-a="edit">माहिती बदला</button></div>`}
  ${rs.length>1?`<div class="dbl">${rs.map(x=>`<p><b>${esc(x.t)}</b> ${x.w.length>2?esc(x.w.slice(1,-1).map(j=>P[j].n).join(', ')+' यांच्याकडून'):''}</p>`).join('')}<button type="button" data-a="kin">${rs.length===2?'दोन्ही':'सगळी'} नाती सविस्तर पहा</button></div>`:''}
  ${chips('आई-वडील',[P[p.f],P[p.m]].filter(Boolean))}${chips(p.g==='m'?'पत्नी':'पती',[P[p.s]].filter(Boolean))}${chips('मुले',kids(i))}${chips('भावंडे',sibs(p))}
  <div class="act"><button type="button" data-a="see">वंशावळीत दाखवा</button>${RO?'':`<button type="button" data-a="ph">${p.ph?'फोटो बदला':'फोटो लावा'}</button>`}${i===ME?'':`<button type="button" data-a="me">${p.g==='f'?'ही':'हा'} मी आहे</button>`}</div>`,{k:'p',i})}
function setMe(i){ME=i;FOC='';trail=[];A='';if(FAM.kind!=='demo')ls('me:'+FAM.c,i||null);draw();if(i)goTo(i)}
function choose(t,cb,extra=''){sheet(`<h2>${t}</h2><input id="wq" type="search" placeholder="नाव शोधा, जसे राहुल किंवा Rahul" aria-label="नाव शोधा" autocomplete="off"><ul id="wl" class="rows"></ul>${extra}`,{k:'w',cb});const d=()=>$('wl').innerHTML=find($('wq').value).map(row).join('');$('wq').oninput=d;d()}
const who=()=>choose('तुम्ही कोण आहात?',setMe,'<button type="button" class="plain" data-a="skip">माझे नाव वंशावळीत नाही</button>');
$('me').onclick=who;$('find').onclick=()=>choose('वंशावळीत शोधा',i=>{goTo(i)});
const RT={son:'मुलगा',dau:'मुलगी',sp:'',bro:'भाऊ',sis:'बहीण',dad:'वडील',mom:'आई'};
function add(i){const p=P[i],o=[['dad',!p.f],['mom',!p.m],['sp',!p.s],['son',1],['dau',1],['bro',p.f||p.m],['sis',p.f||p.m]].filter(x=>x[1]);
  sheet(`<h2>${esc(p.n)} यांचे कोण जोडायचे?</h2><div class="act">${o.map(([k])=>`<button type="button" data-n="${k}">${k==='sp'?(p.g==='m'?'पत्नी':'पती'):RT[k]}</button>`).join('')}</div>${p.f||p.m?'':'<p class="note">भाऊ किंवा बहीण जोडण्यासाठी आधी वडील किंवा आईचे नाव जोडा.</p>'}`,{k:'a',i})}
const I=(id,l,v,x='')=>`<label>${l}<input id="${id}" value="${esc(v)}" maxlength="80" autocomplete="off" ${x}></label>`;
const pick=(id,l,v,g,no)=>`<label>${l}<select id="${id}"><option value="">माहीत नाही किंवा नाही</option>${Object.values(P).filter(p=>p.g===g&&p.id!==no).sort((a,b)=>a.n.localeCompare(b.n,'mr')).map(p=>`<option value="${esc(p.id)}" ${p.id===v?'selected':''}>${esc(full(p)+(P[p.f]?' ('+P[p.f].n+')':''))}</option>`).join('')}</select></label>`;
function form(c){const e=c.k==='e',o=P[c.i],p=e?o:{},g=e?p.g:c.n==='sp'?(o.g==='m'?'f':'m'):/son|bro|dad/.test(c.n)?'m':'f';
  const sn=e?p.sn:c.n==='mom'||c.n==='dad'?(o.g==='f'&&o.s?o.mh:o.sn):/bro|sis/.test(c.n)?(o.g==='f'&&o.s?o.mh:o.sn):c.n==='sp'?(o.g==='m'?o.sn:''):o.g==='m'?o.sn:P[o.s]?.sn||o.sn;
  sheet(`<h2>${esc(e?p.n+' यांची माहिती':of(o,g,c.n==='sp'?(g==='m'?'पती':'पत्नी'):RT[c.n]))}</h2><form id="form">${I('fn','नाव',p.n||'','required')}<div class="two">${I('fsn','आडनाव',sn||'')}${I('falt','घरचे किंवा दुसरे नाव',p.alt||'')}</div>
  ${e?`<label>स्त्री की पुरुष<select id="fg"><option value="m">पुरुष</option><option value="f" ${g==='f'?'selected':''}>स्त्री</option></select></label>`:''}
  <label class="c"><input type="checkbox" id="flate" ${p.late?'checked':''}>आता हयात नाहीत (कै.)</label>
  <details ${e?'open':''}><summary>गाव आणि इतर माहिती</summary>${g==='f'?I('fmh','माहेरचे आडनाव',p.mh||''):''}
  <div class="two">${I('fvil','मूळ गाव, तालुका',p.vil||'')}${I('fnow','सध्या कुठे',p.now||'')}</div>
  ${I('fo','भावंडांमध्ये कितवे? (1 म्हणजे सर्वात मोठे)',p.o||'','inputmode="numeric" type="number" min="1" max="30"')}
  <label>टीप<textarea id="fnote" rows="2" maxlength="400">${esc(p.note||'')}</textarea></label></details>
  ${e?`<details id="fix"><summary>नाते दुरुस्त करा</summary>${pick('ff','वडील',p.f,'m',p.id)}${pick('fm','आई',p.m,'f',p.id)}${pick('fs',g==='m'?'पत्नी':'पती',p.s,g==='m'?'f':'m',p.id)}<label class="c"><input type="checkbox" id="fu" ${p.u?'checked':''}>आई-वडिलांच्या नात्याची खात्री बाकी आहे</label></details>`:''}
  <p id="err" class="err" role="alert"></p><button class="go" id="ok">${e?'जतन करा':'वंशावळीत जोडा'}</button>${e?'<button type="button" class="plain" data-a="del">वंशावळीतून काढा</button>':''}</form>`,c);
  $('form').onsubmit=submit;if(!e)$('fn').focus()}
async function submit(ev){ev.preventDefault();const c=cur,v=k=>$(k)?.value.trim()||'',err=t=>$('err').textContent=t,o=P[c.i];
  if(!v('fn'))return err('नाव लिहा.');if(!o)return err('हे नाव कोणीतरी काढले आहे.');
  const d={n:v('fn'),sn:v('fsn'),alt:v('falt'),vil:v('fvil'),now:v('fnow'),o:+v('fo')||0,late:$('flate').checked,note:v('fnote')};if($('fmh'))d.mh=v('fmh');
  const ch=[];let t,id;
  if(c.k==='e'){
    d.g=v('fg');d.f=v('ff');d.m=v('fm');d.u=$('fu').checked;const s=v('fs');
    if(d.g!==o.g&&(kids(o.id).length||o.s))return err('पती, पत्नी किंवा मुले जोडलेली असल्यामुळे स्त्री-पुरुष बदलता येत नाही.');
    for(const k of ['f','m'])if(d[k]&&up(d[k])[o.id])return err(P[d[k]].n+' हे '+o.n+' यांचेच वंशज आहेत. नाते तपासा.');
    if(s!==o.s){if(s&&P[s].s)return err(P[s].n+' यांचा जोडीदार आधीच जोडलेला आहे.');d.s=s;if(o.s)ch.push({id:o.s,up:{s:''}});if(s)ch.push({id:s,up:{s:o.id}})}
    const w=RAW[o.id],u={};for(const k in d)if((w[k]||'')!==(d[k]||''))u[k]=d[k];
    if(!Object.keys(u).length&&!ch.length)return dlg.close();
    if(Object.keys(u).length)ch.unshift({id:o.id,up:u});t=o.n+' यांची माहिती बदलली';
  }else{
    id=c.nid||(c.nid=nid('p'));const n=c.n;Object.assign(d,{f:'',m:'',s:'',at:Date.now(),g:n==='sp'?(o.g==='m'?'f':'m'):/son|bro|dad/.test(n)?'m':'f'});
    if(n==='son'||n==='dau'){d[o.g==='m'?'f':'m']=o.id;if(o.s)d[o.g==='m'?'m':'f']=o.s}
    if(n==='bro'||n==='sis'){d.f=o.f;d.m=o.m}
    if(n==='sp'){if(o.s)return err('जोडीदार आधीच जोडलेला आहे.');d.s=o.id;ch.push({id:o.id,up:{s:id}});const k=o.g==='m'?'m':'f';for(const x of kids(o.id))if(!x[k])ch.push({id:x.id,up:{[k]:id}})}
    if(n==='dad'||n==='mom'){const k=n==='dad'?'f':'m',q=P[o[k==='f'?'m':'f']];if(o[k])return err('हे नाव आधीच जोडलेले आहे.');ch.push({id:o.id,up:{[k]:id}});
      if(q&&!q.s){d.s=q.id;ch.push({id:q.id,up:{s:id}});for(const x of kids(q.id))if(x.id!==o.id&&!x[k])ch.push({id:x.id,up:{[k]:id}})}}
    t=d.n+' यांचे नाव जोडले ('+of(o,d.g,n==='sp'?(d.g==='m'?'पती':'पत्नी'):RT[n])+')';
    ch.unshift({id,set:d});
  }
  const label=$('ok').textContent;$('ok').disabled=true;$('ok').textContent='जतन होत आहे…';err('');
  if(await save(ch,t)){const i=id||c.i;dirty=false;dlg.close();draw();const v0=view;if(P[i]&&v0==='tree')goTo(near&&c.k==='n'?FOC:i)}else if($('ok')){$('ok').disabled=false;$('ok').textContent=label;err('जतन झाले नाही. पुन्हा प्रयत्न करा.')}
}
bd.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!cur)return;const {a,i,n}=b.dataset,c=cur;
  if(i){if(c.k==='w'){dlg.close();c.cb(i)}else person(i);return}
  if(n)return form({k:'n',i:c.i,n});
  if(a==='ph')photo(c.i);if(a==='add')add(c.i);if(a==='edit')form({k:'e',i:c.i});
  if(a==='kin'){dlg.close();A=ME;B=c.i;show('kin');draw()}
  if(a==='see'){dlg.close();goTo(c.i)}if(a==='me'){dlg.close();setMe(c.i)}
  if(a==='skip'){ls('skip:'+FAM.c,'1');dlg.close();setMe('')}
  if(a==='bk')backup();
  if(a==='cp'){const l=$(b.dataset.f);try{await navigator.clipboard.writeText(l.value);toast('लिंक कॉपी झाली')}catch(x){l.select()}}if(a==='nm')naming();
  if(a==='upc'){b.disabled=true;try{await createFam(META.name,RAW,ME,PH);dlg.close()}catch(x){b.disabled=false;toast('इंटरनेट तपासून पुन्हा करा.')}}
  if(a==='del'){const p=P[c.i];if(kids(p.id).length){$('err').textContent='यांची मुले वंशावळीत आहेत. आधी त्यांची नावे काढा किंवा नाते दुरुस्त करा.';return}
    if(!b.dataset.c){b.dataset.c=1;b.textContent='नक्की काढायचे?';return}
    b.disabled=true;const ch=[{id:p.id,up:{del:true,s:''}}];if(p.s)ch.push({id:p.s,up:{s:''}});if(await save(ch,p.n+' यांचे नाव काढले')){if(ME===p.id){ME='';ls('me:'+FAM.c,null)}dirty=false;dlg.close();draw()}else b.disabled=false}
});
const shareText=()=>META.name+' यांची वंशावळ. तुमचे नाव शोधा आणि घरातील नावे जोडा:';
const home_=()=>location.origin+location.pathname,waBtn=(t,u)=>`<a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t+' '+u)}">WhatsApp</a>`;
const linkBox=(id,h,n,u,t)=>`<section class="lk"><h3>${h}</h3><p class="note">${n}</p><input id="${id}" readonly value="${esc(u)}" aria-label="${h}"><div class="act"><button type="button" class="go" data-a="cp" data-f="${id}">लिंक कॉपी करा</button>${waBtn(t,u)}</div></section>`;
const viewUrl=()=>home_()+'#'+META.slug+(META.open?'':'-'+META.vk);
function share(){
  if(FAM.kind==='demo')return start();
  if(FAM.kind==='cloud'&&RO)return sheet(`<h2>परिवाराला पाठवा</h2>${linkBox('lk1','पाहण्याची लिंक','ही लिंक उघडणारे वंशावळ पाहू शकतात, बदलू शकत नाहीत.',viewUrl(),viewText())}`,{k:'s'});
  if(FAM.kind==='cloud'&&META.slug)return sheet(`<h2>परिवाराला पाठवा</h2>${linkBox('lk1','१. फक्त पाहण्याची लिंक','मोठ्या WhatsApp गटात ही पाठवा. कोणी काही बदलू शकत नाही.',viewUrl(),viewText())}${linkBox('lk2','२. बदलण्याची लिंक','नावे जोडणाऱ्या विश्वासू लोकांनाच पाठवा. ही गटात टाकू नका.',home_()+'#'+META.slug+'-'+META.ek,shareText())}<button type="button" class="plain" data-a="nm">लिंकचे नाव किंवा परवानगी बदला</button>`,{k:'s'});
  if(FAM.kind==='cloud')return naming();
  sheet(SHEET_URL?`<h2>परिवाराला पाठवा</h2><p>ही वंशावळ सध्या फक्त या फोनमध्ये आहे. लिंक बनवली की सगळे मिळून बदल करू शकतील.</p><button type="button" class="go" data-a="upc">शेअर करण्याची लिंक बनवा</button>`
  :`<h2>ही वंशावळ या फोनमध्ये आहे</h2><p>लिंकने शेअर करण्याची सोय अजून सुरू झालेली नाही. तोपर्यंत प्रतीची फाइल पाठवा. समोरची व्यक्ती मुख्य पानावर ती उघडू शकते.</p><button type="button" class="go" data-a="bk">प्रत डाउनलोड करा</button>`,{k:'s'})}
$('share').onclick=share;
const viewText=()=>META.name+' यांची वंशावळ. तुमचे नाव निवडा आणि कोण तुमचे कोण लागते ते पहा:';
function naming(){const w=String(META.name||'').split(/\s+/)[0],l=(isDev(w)?toLat(w).replace(/a$/,''):w).replace(/[^a-z0-9]/gi,'').slice(0,20),sg=META.slug||l.charAt(0).toUpperCase()+l.slice(1);
  sheet(`<h2>लिंकचे नाव ठरवा</h2><form id="nmf"><label>नाव (English अक्षरे आणि अंक)<input id="nmi" value="${esc(sg)}" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" required></label><p class="note" id="nmp"></p>
  <label class="c"><input type="checkbox" id="nmo" ${META.open?'checked':''}>फक्त नावानेच उघडू द्या</label><p class="note" id="nmw"></p><p id="nme" class="err" role="alert"></p><button class="go" id="nmk">जतन करा</button></form>`,{k:'r'});
  const d=()=>{const v=$('nmi').value.trim(),o=$('nmo').checked;$('nmp').textContent='पाहण्याची लिंक: '+home_().replace('https://','')+'#'+(v||'…')+(o?'':'-'+(META.vk||'xxxxxx'));
    $('nmw').textContent=o?'लक्षात ठेवा: हे नाव ओळखणारा कोणीही सगळ्यांची नावे, गावे आणि फोटो पाहू शकेल.':'लिंकमध्ये छोटा कोड राहील, त्यामुळे अनोळखी लोकांना वंशावळ दिसणार नाही.'};
  $('nmi').oninput=$('nmo').onchange=d;d();
  $('nmf').onsubmit=async e=>{e.preventDefault();const v=$('nmi').value.trim(),err=t=>$('nme').textContent=t;if(!/^[A-Za-z0-9]{3,20}$/.test(v))return err('3 ते 20 English अक्षरे किंवा अंक वापरा. मध्ये जागा नको.');
    $('nmk').disabled=true;$('nmk').textContent='जतन होत आहे…';
    try{META=await store.name(v,$('nmo').checked);adopt();share()}catch(x){$('nmk').disabled=false;$('nmk').textContent='जतन करा';err(x==='taken'?'हे नाव दुसऱ्या परिवाराने घेतले आहे. दुसरे निवडा, जसे '+v+'Kinhi.':x==='slug'?'हे नाव चालत नाही. दुसरे निवडा.':x==='bad'?'यासाठी Google Sheet चा कोड नवीन करावा लागेल.':'इंटरनेट तपासून पुन्हा करा.')}}}
/* पत्त्याच्या पट्टीत कोड न ठेवता फक्त नाव दाखवणे; कोड याच फोनमध्ये राहतो */
function adopt(){if(FAM.kind!=='cloud'||!META.slug)return;const s=META.slug,low=s.toLowerCase(),k=META.ek||(RO&&!META.open?META.vk:'');
  if(k&&ls('key:'+low,k)!==true)return;
  if(FAM.c!==s){const old=FAM.c;if(ME)ls('me:'+s,ME);if(ls('skip:'+old))ls('skip:'+s,'1');ls('fams',JSON.stringify(famList().filter(f=>f.c!==old&&f.c!==s)));FAM.c=s;remember(s,META.name)}
  if(location.hash!=='#'+s)history.replaceState(null,'','#'+s)}

/* ---------- फोटो ---------- */
const JPG=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,48000}$/;let asking=new Set;
async function loadPhotos(){const f=FAM,st=store;let want=Object.values(RAW).map(p=>p&&!p.del&&p.ph).filter(v=>v&&!PH[v]&&!asking.has(v));if(!want.length)return;want.forEach(v=>asking.add(v));
  const C=await self.caches?.open('photos').catch(()=>null),url=v=>location.origin+location.pathname+'photo/'+v,rest=[];let any=false;
  for(const v of want){const h=await C?.match(url(v)).catch(()=>null),t=h&&await h.text();if(t&&JPG.test(t)){PH[v]=t;any=true}else rest.push(v)}
  const show=()=>{if(any&&f===FAM){any=false;if(!dlg.open)draw();else if(cur?.k==='p')person(cur.i);else dirty=true}};show();
  for(let i=0;i<rest.length;i+=30){const part=rest.slice(i,i+30);let o={};try{o=await st.photos(part)}catch(e){part.forEach(v=>asking.delete(v));continue}
    for(const v in o)if(JPG.test(o[v])){PH[v]=o[v];any=true;C?.put(url(v),new Response(o[v])).catch(()=>{})}show()}}
function photo(i){const p=P[i];sheet(`<h2>${esc(p.n)} यांचा फोटो</h2><label class="pick">फोटो निवडा<input id="pf" type="file" accept="image/*"></label><div id="pc" hidden><canvas id="cv" width="256" height="256" aria-label="फोटोची निवडलेली जागा"></canvas><p class="note">चेहरा गोलात येईल असा फोटो बोटाने सरकवा.</p><label>मोठे किंवा लहान<input id="pz" type="range" min="1" max="4" step="0.01" value="1"></label></div><p class="note">${META.open?'ही वंशावळ नावाने उघडते, त्यामुळे नाव ओळखणारा कोणीही फोटो पाहू शकेल.':'फोटो या वंशावळीची लिंक असलेल्यांनाच दिसेल.'} लहान मुलांचे फोटो त्यांच्या आई-वडिलांना विचारून लावा.</p><p id="perr" class="err" role="alert"></p><button type="button" class="go" id="pk" disabled>फोटो लावा</button>${p.ph?'<button type="button" class="plain" id="pd">फोटो काढून टाका</button>':''}`,{k:'ph',i});
  const cv=$('cv'),x=cv.getContext('2d');let im,b,X=0,Y=0,g=null;
  const paint=()=>{const z=b*$('pz').value,w=im.naturalWidth*z,h=im.naturalHeight*z;X=Math.min(0,Math.max(256-w,X));Y=Math.min(0,Math.max(256-h,Y));x.fillStyle='#fff';x.fillRect(0,0,256,256);x.imageSmoothingQuality='high';x.drawImage(im,X,Y,w,h)};
  $('pf').onchange=e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f),n=new Image;n.onload=()=>{URL.revokeObjectURL(u);im=n;b=256/Math.min(n.naturalWidth,n.naturalHeight);$('pz').value=1;X=(256-n.naturalWidth*b)/2;Y=n.naturalHeight>n.naturalWidth?(256-n.naturalHeight*b)*.3:0;$('pc').hidden=false;$('pk').disabled=false;$('perr').textContent='';paint()};n.onerror=()=>{URL.revokeObjectURL(u);$('perr').textContent='हा फोटो उघडला नाही. JPG किंवा PNG फोटो निवडा.'};n.src=u};
  let zl=1;$('pz').oninput=()=>{const z=+$('pz').value;X=128-(128-X)*z/zl;Y=128-(128-Y)*z/zl;zl=z;paint()};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);g=[e.clientX,e.clientY,X,Y]};cv.onpointermove=e=>{if(!g)return;const s=256/cv.clientWidth;X=g[2]+(e.clientX-g[0])*s;Y=g[3]+(e.clientY-g[1])*s;paint()};cv.onpointerup=cv.onpointercancel=()=>g=null;
  $('pk').onclick=async()=>{let q=.8,d;do{d=cv.toDataURL('image/jpeg',q);q-=.1}while(d.length>46000&&q>.2);const v=nid('f'),k=$('pk');k.disabled=true;k.textContent='जतन होत आहे…';PH[v]=d;
    if(await save([{id:i,up:{ph:v}}],p.n+' यांचा फोटो लावला',[{op:'set',path:'photos/'+v,data:d}])){dirty=false;dlg.close();draw();person(i)}else{delete PH[v];if($('pk')){k.disabled=false;k.textContent='फोटो लावा'}}};
  if($('pd'))$('pd').onclick=async e=>{e.target.disabled=true;if(await save([{id:i,up:{ph:''}}],p.n+' यांचा फोटो काढला')){dirty=false;dlg.close();draw();person(i)}else e.target.disabled=false}}

/* ---------- English मध्ये लिहा, मराठीत मिळवा ---------- */
const MR='#fn,#fsn,#falt,#fmh,#fvil,#fnow,#fnote,#nn,#ns,#rn';
const bar=document.createElement('div');bar.id='mr';let sug=null,marathi=ls('typing')!=='en';
const known=()=>[...new Set(Object.values(P).flatMap(p=>[p.n,p.sn,p.alt,p.mh,p.vil,p.now]).filter(Boolean).flatMap(x=>x.split(/[\s,().]+/)).filter(isDev))];
const setVal=(el,a,b,t)=>{const v=el.value,c=Math.max(el.selectionStart??v.length,b)+t.length-(b-a);el.value=v.slice(0,a)+t+v.slice(b);if(document.activeElement===el)el.setSelectionRange(c,c)};
function drawBar(el){const host=el.closest('.two')||el.closest('label')||el;if(bar.previousSibling!==host)host.after(bar);
  bar.innerHTML=(sug?.o||[]).map((o,i)=>`<button type="button" data-s="${i}" ${o===sug.now?'class="on"':''}>${esc(o)}</button>`).join('')+`<button type="button" class="md" data-m="1">${marathi?'English मध्येच लिहा':'मराठीत लिहा'}</button>`}
/* शेवटचा शब्द; done = जागा सोडली किंवा पुढे गेले, म्हणजे बदलून टाका */
function typed(el,done){if(!marathi){sug=null;return}
  const end=el.selectionStart??el.value.length,m=el.value.slice(0,end).match(/([A-Za-z]+)([\s,.]*)$/);
  if(!m){if(!sug||sug.el!==el||el.value.slice(sug.a,sug.b)!==sug.now)sug=null;return}
  const a=m.index,b=a+m[1].length;if(sug?.el===el&&sug.a===a&&sug.keep===m[1])return;
  const o=[...guess(m[1],known()),m[1]];sug={el,a,b,o,now:m[1]};
  if(m[2]||done){setVal(el,a,b,o[0]);sug.b=a+o[0].length;sug.now=o[0]}}
function finish(el){if(!marathi)return;el.value=el.value.replace(/[A-Za-z]+/g,(w,i)=>sug?.el===el&&sug.keep===w?w:keepEn.has(w)?w:guess(w,known())[0])}
const keepEn=new Set;
document.addEventListener('input',e=>{const el=e.target;if(!el.matches?.(MR)||e.isComposing&&!/[\s,.]$/.test(el.value))return el.matches?.(MR)&&(typed(el),drawBar(el));typed(el);drawBar(el)});
document.addEventListener('focusin',e=>{if(e.target.matches?.(MR)){sug=null;(e.target.defaultValue.match(/[A-Za-z]+/g)||[]).forEach(w=>keepEn.add(w));drawBar(e.target)}});
document.addEventListener('focusout',e=>{if(e.target.matches?.(MR))finish(e.target)});
document.addEventListener('submit',e=>e.target.querySelectorAll(MR).forEach(el=>{(el.defaultValue.match(/[A-Za-z]+/g)||[]).forEach(w=>keepEn.add(w));finish(el)}),true);
bar.addEventListener('pointerdown',e=>e.preventDefault());
bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();e.stopPropagation();const el=sug?.el||(bar.previousSibling?.querySelector?.(MR));
  if(b.dataset.m){marathi=!marathi;ls('typing',marathi?null:'en');sug=null;if(el){el.focus();drawBar(el)}return}
  const o=sug.o[b.dataset.s],en=/^[A-Za-z]/.test(o);setVal(el,sug.a,sug.b,o);sug.b=sug.a+o.length;sug.now=o;sug.keep=en?o:null;if(en)keepEn.add(o);el.focus();drawBar(el)});

/* ---------- उघडणे ---------- */
function show(v){view=v;if(v!=='tree'&&document.body.classList.contains('pane'))dlg.close();for(const k of ['tree','kin','list','log'])$('v-'+k).hidden=k!==v;document.querySelectorAll('nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b&&loaded){show(b.dataset.v);draw()}};
function draw(){build();$('fname').textContent=META.name||'';document.title=(META.name?META.name+', ':'')+'वंशावळ';$('me').innerHTML=P[ME]?face(P[ME]):'मी कोण?';$('me').setAttribute('aria-label',P[ME]?'मी: '+P[ME].n+'. बदलण्यासाठी दाबा':'मी कोण ते निवडा');({tree:drawTree,kin:drawKin,list:drawList,log:drawLog})[view]()}
function got(d){RAW=d.people||{};META=d.meta||{};RO=!!d.ro;$('app').classList.toggle('ro',RO);adopt();const was=loaded;loaded=true;$('wait').hidden=true;loadPhotos();build();if(FAM.kind!=='demo'&&!was)remember(FAM.c,META.name);
  if(was&&dlg.open&&cur?.k!=='p'){dirty=true;return}
  draw();if(was&&dlg.open&&cur?.k==='p')person(cur.i);
  if(!was){if(P[ME]){goTo(ME);SEL=''}else{ME='';Z=.85;drawTree();if(!near)centre(ROOT);if(!ls('skip:'+FAM.c))who()}}}
function route(){
  let h=location.hash.slice(1);store?.stop();store=null;FAM=null;loaded=false;if(dlg.open)dlg.close();
  RAW={};P={};LOG=[];open={};shown=new Set;ROOT=SEL=A=B=FOC='';trail=[];Z=1;
  PH={};asking=new Set;RO=false;gaps=false;const m=h.match(/^([A-Za-z0-9]{3,20})(?:-([a-z2-9]{6}|[a-z2-9]{10}))?$/),named=m&&h!=='demo',low=named?m[1].toLowerCase():'';let addr=h;
  if(named){const had=ls('key:'+low)||'';let key=m[2]||had;if(m[2]&&had.length>m[2].length)key=had;addr=m[1]+(key?'-'+key:'');if(m[2]&&key!==had)ls('key:'+low,key);h=(famList().find(f=>f.c.toLowerCase()===low)||{}).c||m[1]}
  const c=named||/^(demo|l-\w+|[a-z2-9]{22})$/.test(h)?h:'';$('home').hidden=!!c;$('app').hidden=!c;
  if(!c){document.title='वंशावळ';home();if(h)toast('ही लिंक पूर्ण नाही. पाठवणाऱ्याकडून पुन्हा घ्या.');return}
  FAM={c,kind:c==='demo'?'demo':c.startsWith('l-')?'local':'cloud'};ME=FAM.kind==='demo'?'d9':ls('me:'+c)||'';show('tree');
  $('wait').hidden=$('nb').hidden=false;$('nb').hidden=true;$('spin').hidden=false;$('ntext').textContent='वंशावळ उघडत आहे…';$('share').lastElementChild.textContent=FAM.kind==='demo'?'स्वतःचे बनवा':'शेअर';$('share').classList.toggle('demo',FAM.kind==='demo');$('fname').textContent='';
  const f=FAM,bad=e=>{if(f!==FAM)return;if(e==='key'&&named){ls('key:'+low,null);$('codef').hidden=false;$('code').value=''}$('spin').hidden=true;$('nb').hidden=false;$('ntext').textContent=e==='net'?'इंटरनेट तपासा आणि पान पुन्हा उघडा.':e==='key'?(addr.includes('-')?'हा कोड बरोबर नाही. पुन्हा तपासा.':'या वंशावळीसाठी कोड लागतो. तो परिवाराकडून मिळालेल्या लिंकच्या शेवटी असतो.'):'ही वंशावळ सापडली नाही. लिंक पूर्ण आहे का ते तपासा.'};
  $('codef').hidden=true;$('codef').onsubmit=e=>{e.preventDefault();const v=$('code').value.trim().toLowerCase().replace(/^.*-/,'');if(!/^([a-z2-9]{6}|[a-z2-9]{10})$/.test(v))return toast('कोड 6 किंवा 10 अक्षरांचा असतो.');ls('key:'+low,null);location.hash=m[1]+'-'+v;if(location.hash==='#'+h)route()};
  store=FAM.kind==='demo'?deviceStore('',demo()):FAM.kind==='local'?deviceStore(c):SHEET_URL?cloudStore(addr):null;
  if(!store)return bad('none');store.start(d=>f===FAM&&got(d),bad);
}
addEventListener('hashchange',route);
$('back').onclick=$('nb').onclick=()=>{location.hash=''};$('demo').onclick=()=>location.hash='demo';
function start(){sheet(`<h2>नवीन वंशावळ</h2><form id="nf"><label>तुमचे नाव<input id="nn" maxlength="60" autocomplete="off" required></label><label>आडनाव<input id="ns" maxlength="60" autocomplete="off" required></label><label>स्त्री की पुरुष<select id="ng"><option value="m">पुरुष</option><option value="f">स्त्री</option></select></label><p class="note">${SHEET_URL?'सुरू झाल्यावर शेअर करण्यासाठी एक खाजगी लिंक मिळेल.':'ही वंशावळ तुमच्या फोनमध्ये जतन होईल.'}</p><p id="ne" class="err" role="alert"></p><button class="go" id="nk">सुरू करा</button></form>`,{k:'new'});$('nn').focus();
  $('nf').onsubmit=async e=>{e.preventDefault();const n=$('nn').value.trim(),s=$('ns').value.trim();if(!n||!s)return;$('nk').disabled=true;$('nk').textContent='सुरू होत आहे…';const id=nid('p');try{await createFam(s+' परिवार',{[id]:{n,sn:s,g:$('ng').value,f:'',m:'',s:'',at:Date.now()}},id)}catch(x){$('nk').disabled=false;$('nk').textContent='सुरू करा';$('ne').textContent=x==='full'?'या फोनमध्ये जतन करता आले नाही.':'इंटरनेट तपासून पुन्हा करा.'}}}
$('new').onclick=$('new2').onclick=start;
$('imp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const d=JSON.parse(await f.text()),p={};for(const i in d.people)if(/^\w{1,40}$/.test(i)&&d.people[i]?.n)p[i]={...d.people[i],n:String(d.people[i].n).slice(0,80),g:d.people[i].g==='m'?'m':'f'};if(!Object.keys(p).length)throw 0;const ph={};for(const i in d.photos||{})if(/^\w{1,40}$/.test(i)&&JPG.test(d.photos[i]))ph[i]=d.photos[i];await createFam(String(d.name||'माझा परिवार').slice(0,60),p,'',ph)}catch(x){toast('ही फाइल उघडता आली नाही.')}};
function home(){hero();const l=famList();$('mine').hidden=!l.length;$('fams').innerHTML=l.map((f,n)=>`<div><button type="button" data-o="${esc(f.c)}">${esc(f.name||'वंशावळ')}<small>${f.c.startsWith('l-')?'फक्त या फोनमध्ये':'लिंकने शेअर केलेली'}</small></button><button type="button" data-d="${n}">यादीतून काढा</button></div>`).join('');
  if(gone){$('mine').hidden=false;$('fams').insertAdjacentHTML('beforeend',`<p class="gone"><span>“${esc(gone.f.name||'वंशावळ')}” या फोनच्या यादीतून काढली. ${gone.d?'':'माहिती सुरक्षित आहे.'}</span><button type="button" data-back="1">परत आणा</button></p>`)}}
let gone=null;
$('fams').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.back){const l=famList();l.splice(gone.n,0,gone.f);if(gone.d)ls('fam:'+gone.f.c,gone.d);ls('fams',JSON.stringify(l));gone=null;return home()}if(b.dataset.o){gone=null;location.hash=b.dataset.o;return}
  if(!b.dataset.c){b.dataset.c=1;b.textContent='नक्की?';const f=famList()[b.dataset.d];if(f.c.startsWith('l-'))toast('ही वंशावळ फक्त या फोनमध्ये आहे. काढली तर परत मिळणार नाही.');return}
  const l=famList(),n=+b.dataset.d,[f]=l.splice(n,1),loc=f.c.startsWith('l-');gone={f,n,d:loc?ls('fam:'+f.c):''};if(loc)ls('fam:'+f.c,null);ls('fams',JSON.stringify(l));home()};
/* काल्पनिक नमुना */
function demo(){const p={},a=(i,n,g,f='',m='',s='',x={})=>p[i]={n,sn:'साने',g,f,m,s,at:+i.slice(1),...x},v={vil:'आंबेवाडी'};
  a('d1','गणपत','m','','','d2',{late:true,...v});a('d2','यशोदा','f','','','d1',{mh:'लेले'});a('d3','मोहन','m','d1','d2','d4',{o:1,...v});a('d4','सुमन','f','','','d3',{mh:'काळे'});a('d5','अरुण','m','d1','d2','d6',{o:2,now:'पुणे'});a('d6','नीता','f','d15','d16','d5',{mh:'जोशी'});a('d7','लता','f','d1','d2','d8',{o:3,sn:'पाटील',mh:'साने',now:'नाशिक'});a('d8','दिलीप','m','','','d7',{sn:'पाटील'});
  a('d9','अमित','m','d5','d6','d10',{o:1,now:'पुणे'});a('d10','रिया','f','','','d9',{mh:'देव'});a('d11','स्नेहा','f','d5','d6','',{o:2,now:'मुंबई'});a('d12','केदार','m','d3','d4');a('d13','मीरा','f','d3','d4');a('d14','रोहन','m','d8','d7','',{sn:'पाटील'});
  a('d15','वसंत','m','','','d16',{sn:'जोशी',late:true});a('d16','कुसुम','f','','','d15',{sn:'जोशी'});a('d17','सुरेश','m','d15','d16','',{sn:'जोशी'});a('d18','आरव','m','d9','d10');a('d19','ईशा','f','d9','d10');
  return {meta:{name:'साने परिवार (नमुना)'},people:p}}
/* पहिल्या पानावरचे खरे, चालती वंशावळ. ज्या व्यक्तीवर टॅप कराल ती "मी" होते आणि सगळी नाती बदलतात. */
const HP={d1:[140,32],d2:[220,32],d3:[50,170],d5:[140,170],d6:[220,170],d7:[310,170],d12:[50,308],d9:[140,308],d11:[220,308],d14:[310,308]};let HM='d9';
function hero(){RAW=demo().people;build();const w=HM&&rels;$('live').innerHTML=`<svg viewBox="0 0 360 390" aria-hidden="true"><path d="M168 32H192M168 170H192M180 32V122M50 142V132Q50 122 60 122H300Q310 122 310 132V142M140 122V142M180 170V260M140 280V270Q140 260 150 260H210Q220 260 220 270V280M50 250V280M310 250V280"/></svg>`+
  Object.entries(HP).map(([i,[x,y]])=>`<button type="button" class="p ${i===HM?'me':''}" data-i="${i}" style="left:${x/3.6}%;top:${(y-26)/3.9}%">${face(P[i])}<b>${P[i].late?'कै. ':''}${P[i].n}</b><i>${rel(HM,i)}</i></button>`).join('');
  $('lcap').innerHTML=`आता <b>${P[HM].n}</b> म्हणजे “मी”. दुसऱ्या कोणावर टॅप करा, सगळी नाती बदलतील.`}
$('live').onclick=e=>{const b=e.target.closest('.p');if(b){HM=b.dataset.i;hero();$('live').querySelector('.me').focus({preventScroll:true})}};
if(!SHEET_URL)$('h2p').textContent='आजी, आजोबा, आत्या आणि मामांना विचारा आणि त्यांच्या घरातील नावे जोडा.';
route();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
