'use strict';
const $=i=>document.getElementById(i);
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(e){return v===undefined?null:false}};
const js=(t,d)=>{try{return JSON.parse(t)||d}catch(e){return d}};
const nid=k=>k+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const secret=()=>[...crypto.getRandomValues(new Uint8Array(22))].map(b=>'abcdefghijkmnpqrstuvwxyz23456789'[b&31]).join('');
const clone=o=>JSON.parse(JSON.stringify(o));
let RO=false,META={},ME='',SEL='',view='tree',FAM=null,store=null,loaded=false,dirty=false,cur=null,A='',B='';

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
function roots(){const c=i=>{const s=new Set,q=[i];while(q.length){const x=q.pop();if(!s.has(x)){s.add(x);kids(x).forEach(k=>q.push(k.id))}}return s.size};
  return Object.values(P).filter(p=>!p.f&&!p.m&&!(p.s&&(P[p.s].f||P[p.s].m||(P[p.s].g==='m'&&p.g==='f')||(P[p.s].g===p.g&&P[p.s].id<p.id)))).map(p=>[p,c(p.id)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
/* एका वेळी एक शाखा: वरून खाली पूर्वज, मध्ये निवडलेली व्यक्ती, खाली तिची मुले. जोडीदाराचे माहेर किंवा घर एका बटणावर. */
let FOC='',trail=[];
const wide=matchMedia('(min-width:900px)');wide.addEventListener('change',()=>FAM&&loaded&&view==='tree'&&drawTree());
const base=i=>{const p=P[i],q=P[p.s];return !p.f&&!p.m&&q&&(q.f||q.m||q.g==='m'&&p.g==='f')?q.id:i};
const chain=i=>{const l=[i];for(let p=P[i];(p=P[p.f]||P[p.m])&&!l.includes(p.id);)l.unshift(p.id);return l};
const brood=i=>[...new Set([...kids(i),...(P[P[i].s]?kids(P[i].s):[])])].sort(by);
const row0=p=>[p,...sibs(p)].sort(by);
const cnt=n=>n===1?'1 मूल':n+' मुले';
const yanche=(p,w)=>`${esc(p.n)} यांचे ${w}`;
const mate=p=>P[p.s]?(P[p.s].g==='m'?'पती ':'पत्नी ')+(P[p.s].late?'कै. ':'')+P[p.s].n:'';
const kin=i=>i===ME?'मी':P[ME]?rels(ME,i).slice(0,2).map(x=>x.t).join(', '):'';
const nm=p=>(p.late?'कै. ':'')+esc(p.n);
const homeOf=p=>{const t=P[chain(p.id)[0]].sn||p.sn;return (t?t+' ':'')+'परिवार'};
function drawTree(){
  const o=$('near'),all=Object.keys(P).length;if(!all){o.innerHTML='';return}
  if(!P[FOC])FOC=P[ME]?ME:roots()[0].id;
  const b=base(FOC),p=P[b],l=chain(b),s=P[p.s],ks=brood(b),top=P[l[0]],far=s&&(s.f||s.m);
  $('mode').innerHTML=(trail.length?`<button type="button" class="bk" data-m="back"><svg viewBox="0 0 24 24"><path d="M10 6l-5 5 5 5M5 11h9q5 0 5 5v2"/></svg>आधीचे</button>`:'')+(wide.matches?`<b>${esc(full(P[FOC]))}</b><button type="button" data-m="info">पूर्ण माहिती</button>${RO?'':'<button type="button" data-m="plus">नातेवाईक जोडा</button>'}`:'')+(P[ME]?FOC!==ME?'<button type="button" class="mine" data-m="me">माझी जागा</button>':'':'<button type="button" class="mine" data-m="who">तुम्ही कोण ते निवडा</button>');
  $('mode').hidden=!$('mode').innerHTML;
  const upB=RO||top.f||top.m?'':`<button type="button" class="upb" data-n="dad" data-of="${esc(l[0])}">+ ${yanche(top,'वडील')}</button>`;
  o.classList.toggle('wd',wide.matches);(wide.matches?drawWide:drawNarrow)(o,{b,p,l,s,ks,far,upB});hint();
}
const badge=i=>{const k=rels(ME,i).length;return P[ME]&&k>1?`<u aria-label="${k} नाती">${k}</u>`:''};
function drawNarrow(o,{b,p,l,s,ks,far,upB}){
  o.innerHTML=upB+l.map((i,k)=>{const q=P[i],last=i===b,n=k?sibs(q).length:0,sub=[kin(i),mate(q)].filter(Boolean).join(', ');
    return `<div class="st ${k||upB?'ln':''}"><button type="button" class="c ${last?'on':''} ${i===ME?'me':''}" ${last?'data-info':'data-i'}="${esc(i)}" ${last?'aria-current="true"':''}>${face(q)}<span><b>${nm(q)}</b><small>${esc(sub||q.sn||'')}</small></span>${badge(i)}</button>${n?`<button type="button" class="sb" data-i="${esc(l[k-1])}" aria-label="${yanche(q,'इतर '+n+(n===1?' भावंड':' भावंडे'))}"><b>+ ${n}</b>${n===1?'भावंड':'भावंडे'}</button>`:''}</div>`}).join('')+
  `<section class="kd"><h2>${ks.length?esc(p.n)+(ks.length===1?' यांचे ':' यांची ')+cnt(ks.length):esc(p.n)+' यांचा परिवार'}</h2>${ks.length?`<div class="kg">${ks.map(q=>{const n=brood(q.id).length;return `<button type="button" class="k ${q.id===ME?'me':''} ${q.u?'un':''}" data-i="${esc(q.id)}">${face(q)}<b>${nm(q)}</b><small>${esc(kin(q.id)||q.sn||'')}</small>${n?`<em>${cnt(n)}</em>`:''}${badge(q.id)}</button>`}).join('')}</div>`:''}
  ${s?`<button type="button" class="mt ${far?'far':''} ${s.id===FOC?'me':''}" ${far?'data-i':'data-info'}="${esc(s.id)}">${face(s)}<span><b>${esc(s.g==='m'?'पती ':'पत्नी ')+nm(s)}</b><small>${far?(s.g==='m'?'यांचे घर: ':'यांचे माहेर: ')+esc(homeOf(s)):'माहिती पहा'}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`:''}
  <div class="two"><button type="button" data-info="${esc(FOC)}">पूर्ण माहिती</button>${RO?'':`<button type="button" class="go" data-plus="${esc(FOC)}">नातेवाईक जोडा</button>`}</div></section>`}
function drawWide(o,{b,p,l,s,ks,far,upB}){
  const W=164,G=14,H=78,V=122,rows=l.map((i,k)=>k?row0(P[i]).map(q=>q.id):[i]),end=ks.map(q=>q.id);if(far)end.push('*');if(end.length)rows.push(end);
  const len=r=>r.length*(W+G)-G,w=Math.max(o.clientWidth-40,...rows.map(len)),y0=upB?62:16;let px=w/2,n='',a='',c='',du='';
  rows.forEach((r,k)=>{const rw=len(r),x0=Math.min(Math.max(px-rw/2,0),w-rw),y=y0+k*V,cx=i=>x0+i*(W+G)+W/2,on=r.indexOf(l[k]);
    if(k){const kd=r.filter(i=>i!=='*'),e=[px,...kd.map((_,i)=>cx(i))];if(kd.length)a+=`M${px} ${y-V+H}V${y-22}M${Math.min(...e)} ${y-22}H${Math.max(...e)}`+kd.map((i,m)=>P[i].u?'':`M${cx(m)} ${y-22}V${y}`).join('');kd.forEach((i,m)=>{if(P[i].u)du+=`M${cx(m)} ${y-22}V${y}`});c+=on<0?'':`M${px} ${y-V+H}V${y-22}H${cx(on)}V${y}`}
    r.forEach((i,m)=>{const st=`style="left:${x0+m*(W+G)}px;top:${y}px"`;if(i==='*'){n+=`<button type="button" class="c far" data-i="${esc(s.id)}" ${st}>${face(s)}<span><b>${nm(s)}</b><small>${s.g==='m'?'पती':'पत्नी'}</small><small>${s.g==='m'?'घर: ':'माहेर: '}${esc(P[chain(s.id)[0]].sn||s.sn||'')}</small></span></button>`;return}
      const q=P[i],kn=brood(i).length;n+=`<button type="button" class="c ${i===b?'on':m===on?'via':''} ${i===ME?'me':''}" ${i===b?'data-info aria-current="true"':''} data-i="${esc(i)}" ${st}>${face(q)}<span><b>${nm(q)}</b><small>${esc(kin(i).split(', ')[0]||mate(q)||q.sn||'')}</small>${m!==on&&kn?`<em>+ ${cnt(kn)}</em>`:kin(i)&&mate(q)?`<small>${esc(mate(q))}</small>`:''}</span>${badge(i)}</button>`});
    if(on>=0)px=cx(on)});
  const h=y0+rows.length*V;o.innerHTML=`<div class="cv" style="width:${w}px;height:${h}px">${upB}<svg width="${w}" height="${h}" aria-hidden="true"><path d="${a}"/><path stroke-dasharray="3 5" d="${du}"/><path class="on" d="${c}"/></svg>${n}</div>`;
  const f=o.querySelector('.on.c');if(f)o.scrollLeft=f.offsetLeft+W/2-o.clientWidth/2}
$('near').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('info' in d)person(d.info||d.i);else if(d.plus)add(d.plus);else if(d.n)form({k:'n',i:d.of,n:d.n});else if(d.i)goTo(d.i)};
$('mode').onclick=e=>{const k=e.target.closest('button')?.dataset.m;if(!k)return;
  if(k==='back'){let i;while((i=trail.pop())&&!P[i]);FOC=SEL=i||ME;move()}else if(k==='me')goTo(ME);else if(k==='who')who();else if(k==='info')person(FOC);else add(FOC)};
function move(){const o=$('near');drawTree();o.classList.remove('in');void o.offsetWidth;o.classList.add('in');const f=o.querySelector('.on');if(f)o.scrollTop=Math.max(0,f.getBoundingClientRect().bottom+o.scrollTop-o.getBoundingClientRect().top-o.clientHeight*.55)}
function goTo(i){if(!P[i])return;if(P[FOC]&&FOC!==i)trail.push(FOC);FOC=SEL=i;show('tree');move()}
function hint(){const m=P[ME],n=Object.keys(P).length,h=$('hint');if(RO||!m||n>7||FAM?.kind==='demo'){h.hidden=true;return}
  const o=[['dad','वडील',!m.f],['mom','आई',!m.m],['bro','भाऊ',m.f||m.m],['sis','बहीण',m.f||m.m],['sp',m.g==='m'?'पत्नी':'पती',!m.s],['son','मुलगा',m.s],['dau','मुलगी',m.s]].filter(x=>x[2]).slice(0,4);
  h.hidden=false;h.innerHTML=`<b>आता तुमच्या जवळचे कोण जोडायचे?</b><div>${o.map(([k,t])=>`<button type="button" data-n="${k}">+ ${t}</button>`).join('')}</div>`}
$('hint').onclick=e=>{const b=e.target.closest('button');if(b)form({k:'n',i:ME,n:b.dataset.n})};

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
const sheet=(h,c)=>{keepEn.clear();const side=wide.matches&&c.k==='p'&&view==='tree',was=document.body.classList.contains('pane');if(dlg.open&&(side!==was))dlg.close();cur=c;bd.innerHTML=h;
  document.body.classList.toggle('pane',side);if(!dlg.open){if(side)dlg.show();else{dlg.showModal();if(!history.state?.s)history.pushState({s:1},'')}dlg.focus({preventScroll:true})}dlg.scrollTop=0;if(side)drawTree()};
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
  if(await save(ch,t)){const i=id||c.i;dirty=false;dlg.close();draw();const v0=view;if(P[i]&&v0==='tree')goTo(c.k==='n'&&!/^(bro|sis)$/.test(c.n)?FOC:i)}else if($('ok')){$('ok').disabled=false;$('ok').textContent=label;err('जतन झाले नाही. पुन्हा प्रयत्न करा.')}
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
  if(!was){if(P[ME]){goTo(ME);SEL=''}else{ME='';drawTree();if(!ls('skip:'+FAM.c))who()}}}
function route(){
  let h=location.hash.slice(1);store?.stop();store=null;FAM=null;loaded=false;if(dlg.open)dlg.close();
  RAW={};P={};LOG=[];SEL=A=B=FOC='';trail=[];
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
