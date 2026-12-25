'use strict';
const $=i=>document.getElementById(i);
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(e){return v===undefined?null:false}};
const js=(t,d)=>{try{return JSON.parse(t)||d}catch(e){return d}};
const nid=k=>k+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const secret=()=>[...crypto.getRandomValues(new Uint8Array(22))].map(b=>'abcdefghijkmnpqrstuvwxyz23456789'[b&31]).join('');
const clone=o=>JSON.parse(JSON.stringify(o));
let META={},ME='',SEL='',ROOT='',Z=1,pos={},open={},view='tree',FAM=null,store=null,loaded=false,dirty=false,cur=null,A='',B='',shown=new Set;

/* ---------- माहिती साठवणे ---------- */
const put=(o,path,v,merge)=>{const k=path.split('/').filter(Boolean);if(!k.length)return v||{};const r={...o};let x=r;k.slice(0,-1).forEach(i=>x=x[i]={...(x[i]||{})});const l=k[k.length-1];if(v===null)delete x[l];else x[l]=merge?{...(x[l]||{}),...v}:v;return r};
/* फोनमध्ये (local) किंवा फक्त आठवणीत (demo) */
function deviceStore(key,data){
  let d=data||js(ls('fam:'+key),null);if(!d)return null;let fn;
  if(key)addEventListener('storage',e=>{if(e.key==='fam:'+key&&fn){d=js(e.newValue,d);fn(d)}});
  return {start(f){fn=f;f(d)},stop(){fn=null},async log(){return d.log||{}},
    async write(ops){let n=d;for(const o of ops)n=put(n,o.path,o.data,o.op==='update');if(key&&ls('fam:'+key,JSON.stringify(n))===false)throw 'full';d=n;fn?.(d)}};
}
/* Google Sheet, Apps Script web app मार्फत. text/plain मुळे CORS ची अडचण येत नाही. */
async function sheetCall(q){const r=await fetch(SHEET_URL,{method:'POST',body:JSON.stringify(q)});if(!r.ok)throw 'net';const d=await r.json().catch(()=>{throw 'net'});if(d.err)throw d.err;return d}
function cloudStore(c){
  let d=null,rev=0,fn,timer,busy=0;
  const pull=async()=>{const x=await sheetCall({a:'get',c,rev});if(x.same||busy||x.rev<rev)return;rev=x.rev;d={meta:x.meta,people:x.people};fn?.(d)};
  const wake=()=>{if(!document.hidden&&fn&&d)pull().catch(()=>{})};
  return {start(f,bad){fn=f;pull().then(()=>{timer=setInterval(wake,20000);document.addEventListener('visibilitychange',wake)},e=>bad(e==='none'?'none':'net'))},
    stop(){fn=null;clearInterval(timer);document.removeEventListener('visibilitychange',wake)},log:async()=>(await sheetCall({a:'log',c})).log,
    async write(ops){busy++;let x;try{x=await sheetCall({a:'write',c,ops})}finally{busy--}
      if(x.rev===rev+1){for(const o of ops)if(!o.path.startsWith('log/'))d=put(d,o.path,o.data,o.op==='update');rev=x.rev;fn?.(d)}else await pull().catch(()=>{})}};
}
const famList=()=>js(ls('fams'),[]);
const remember=(c,name)=>{const l=famList().filter(f=>f.c!==c);l.unshift({c,name});ls('fams',JSON.stringify(l.slice(0,30)))};
async function createFam(name,people,me){
  const d={meta:{name,at:Date.now()},people};let c;
  if(SHEET_URL){c=secret();await sheetCall({a:'create',c,...d})}
  else{c='l-'+nid('');if(ls('fam:'+c,JSON.stringify(d))===false)throw 'full'}
  if(me)ls('me:'+c,me);remember(c,name);location.hash=c;
}

/* ---------- झाड ---------- */
const W=100,GP=26,H=200,COL=['#d9480f','#1c7c8c','#8e3b8a','#2f7d3b','#c2185b','#2456b8','#8a5a00','#5a3fc0','#0b7a5e','#a83232'];
const topOf=i=>{const s=new Set;while(P[i]&&!s.has(i)){s.add(i);const n=P[i].f||P[i].m;if(!n)break;i=n}return i};
function roots(){const c=i=>{const s=new Set,q=[i];while(q.length){const x=q.pop();if(!s.has(x)){s.add(x);kids(x).forEach(k=>q.push(k.id))}}return s.size};
  return Object.values(P).filter(p=>!p.f&&!p.m&&!(p.s&&(P[p.s].f||P[p.s].m||(P[p.s].g==='m'&&p.g==='f')||(P[p.s].g===p.g&&P[p.s].id<p.id)))).map(p=>[p,c(p.id)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
function reveal(i){let p=P[i],n=0;while(p&&n++<30){const a=p.f||p.m;if(!a)break;open[a]=1;p=P[a]}}
function layout(){
  pos={};const N=[],T=[],drawn=new Set;
  function node(i,x,r,col){
    drawn.add(i);const p=P[i],sp=P[p.s],own=sp?[p,sp]:[p],w0=own.length*W,first=!pos[i];
    const all=[...new Set([...kids(i),...(sp?kids(sp.id):[])])],cs=all.filter(c=>!drawn.has(c.id)),op=open[i]&&cs.length;
    let cx=x;const xs=[];if(op)cs.forEach((c,n)=>{if(drawn.has(c.id))return;const cc=r?col:COL[n%COL.length],k=node(c.id,cx,r+1,cc);xs.push({x:k.x-(P[c.id].s?W/2:0),m:k.x,u:c.u,col:cc});cx+=k.w+GP});
    let mid=xs.length?(xs[0].m+xs[xs.length-1].m)/2:x+w0/2,w=Math.max(w0,cx-GP-x);if(mid-w0/2<x)mid=x+w0/2;w=Math.max(w,mid+w0/2-x);
    own.forEach((o,k)=>{const q={id:o.id,x:mid-w0/2+W*(k+.5),y:r*H};N.push(q);if(!k||!pos[o.id])pos[o.id]=q});
    T.push({i,x:mid,y:r*H,w:w0,n:cs.length,op,c:xs,col});return {x:mid,w};
  }
  const o=node(ROOT,0,0,'#0f7a63');return {N,T,w:o.w,h:Math.max(...N.map(n=>n.y))+160};
}
let S={w:1,h:1};
const UP=62;
function drawTree(){
  if(!Object.keys(P).length)return;
  const R=roots();if(!P[ROOT]||!R.some(r=>r.id===ROOT))ROOT=(P[ME]?R.find(r=>r.id===topOf(ME)):0)?.id||R[0]?.id||Object.keys(P)[0];
  $('roots').hidden=R.length<2;$('roots').innerHTML=R.map(r=>`<button type="button" data-r="${esc(r.id)}" aria-pressed="${r.id===ROOT}">${esc(r.n+' '+(r.sn||''))}</button>`).join('');
  if(open[ROOT]===undefined)open[ROOT]=1;
  S=layout();S.h+=UP;let l='';const now=new Set;
  for(const t of S.T)if(t.op)for(const c of t.c){const y=t.y+138,e=t.y+H;l+=`<path d="M${t.x} ${y}C${t.x} ${y+44} ${c.x} ${e-44} ${c.x} ${e}" stroke="${c.col}" ${c.u?'stroke-dasharray="3 11"':''}/>`}
  const nw=k=>{now.add(k);return shown.has(k)?'':'pop'};
  $('tree').innerHTML=`<svg width="${S.w}" height="${S.h}" style="top:${UP}px" aria-hidden="true">${l}</svg><button type="button" class="up" data-up="1" style="left:${pos[ROOT].x-(P[ROOT].s?W/2:0)-20}px;top:4px;margin-left:${P[ROOT].s?0:-50}px">+ आई-वडील</button>`+
    S.T.map(t=>`<div class="bg ${nw('b'+t.i)}" style="left:${t.x-t.w/2-4}px;top:${t.y+UP}px;width:${t.w+8}px;--c:${t.col}"></div>`).join('')+
    S.N.map(n=>{const p=P[n.id];return `<button type="button" class="p ${nw(p.id)} ${p.id===ME?'me':p.id===SEL?'sel':''}" data-i="${esc(p.id)}" style="left:${n.x-W/2}px;top:${n.y+UP}px">${face(p)}<b>${p.late?'कै. ':''}${esc(p.n)}</b><i>${esc(rel(ME,p.id)||p.sn||'')}</i></button>`}).join('')+
    S.T.filter(t=>t.n).map(t=>`<button type="button" class="t" data-t="${esc(t.i)}" aria-expanded="${!!t.op}" aria-label="${esc(P[t.i].n)} यांची ${t.n} मुले ${t.op?'लपवा':'दाखवा'}" style="left:${t.x-30}px;top:${t.y+UP+110}px;--c:${t.col}">${t.op?'−':'+ '+t.n}</button>`).join('');
  shown=now;zoom(Z);hint();
}
function hint(){const m=P[ME],n=Object.keys(P).length,h=$('hint');if(!m||n>7||FAM?.kind==='demo'){h.hidden=true;return}
  const o=[['dad','वडील',!m.f],['mom','आई',!m.m],['bro','भाऊ',m.f||m.m],['sis','बहीण',m.f||m.m],['sp',m.g==='m'?'पत्नी':'पती',!m.s],['son','मुलगा',m.s],['dau','मुलगी',m.s]].filter(x=>x[2]).slice(0,4);
  h.hidden=false;h.innerHTML=`<b>आता तुमच्या जवळचे कोण जोडायचे?</b><div>${o.map(([k,t])=>`<button type="button" data-n="${k}">+ ${t}</button>`).join('')}</div>`}
$('hint').onclick=e=>{const b=e.target.closest('button');if(b)form({k:'n',i:ME,n:b.dataset.n})};
function zoom(z,fx,fy){const w=$('wrap'),o=Z,s=$('size');fx??=w.clientWidth/2;fy??=w.clientHeight/2;
  const x=(w.scrollLeft+fx-s.offsetLeft-20)/o,y=(w.scrollTop+fy-20)/o;Z=Math.min(1.8,Math.max(.05,z));
  s.style.width=S.w*Z+40+'px';s.style.height=S.h*Z+130+'px';$('tree').style.transform=`translate(20px,20px) scale(${Z})`;
  if(o!==Z){w.scrollLeft=x*Z+20+s.offsetLeft-fx;w.scrollTop=y*Z+20-fy}}
function centre(i){const w=$('wrap'),c=pos[i];if(!c)return;w.scrollLeft=(c.x+(P[i].s?W/2*(pos[P[i].s]?.x>c.x?1:-1):0))*Z+20+$('size').offsetLeft-w.clientWidth/2;w.scrollTop=(c.y+UP+60)*Z+20-w.clientHeight/2}
function goTo(i){if(!P[i])return;const R=roots().map(x=>x.id);let r=topOf(i);if(!R.includes(r)){const s=P[r].s;r=s&&R.includes(topOf(s))?topOf(s):r}
  if(ROOT!==r)shown=new Set;ROOT=r;reveal(i);if(P[i].s)reveal(P[i].s);SEL=i;if(Z<.6)Z=1;show('tree');drawTree();centre(i)}
$('tree').addEventListener('click',e=>{const t=e.target.closest('.t'),p=e.target.closest('.p');
  if(e.target.closest('.up')){const r=P[ROOT];form({k:'n',i:ROOT,n:!r.f?'dad':'mom'})}
  else if(t){const i=t.dataset.t,w=$('wrap'),a=pos[i],x=a.x*Z-w.scrollLeft,y=a.y*Z-w.scrollTop;open[i]=open[i]?0:1;drawTree();w.scrollLeft=pos[i].x*Z-x;w.scrollTop=pos[i].y*Z-y;$('tree').querySelector(`[data-t="${CSS.escape(i)}"]`)?.focus({preventScroll:true})}
  else if(p){SEL=p.dataset.i;person(SEL)}});
$('roots').onclick=e=>{const b=e.target.closest('button');if(b){ROOT=b.dataset.r;open[ROOT]=1;shown=new Set;drawTree();centre(ROOT)}};
$('zoom').onclick=e=>{const z=e.target.closest('button')?.dataset.z,w=$('wrap');if(!z)return;
  if(z==='fit'){for(const i in P)open[i]=1;drawTree();zoom(Math.min((w.clientWidth-40)/S.w,(w.clientHeight-130)/S.h,1));w.scrollLeft=w.scrollTop=0}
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
  const c=(i,t,k)=>`<button type="button" data-k="${k}">${face(P[i])}<b>${esc(P[i].n)}</b><small>${t}</small></button>`,w=way(A,B);
  $('pair').innerHTML=c(A,yan(P[B].g,rel(A,B)),0)+'<button type="button" data-k="2" aria-label="अदलाबदल करा"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg></button>'+c(B,'कोण?',1);
  $('ans').innerHTML=w.length?`${esc(P[B].n)} ${YM.test(rel(A,B))?'हा':YF.test(rel(A,B))?'ही':P[B].g==='f'?'या':'हे'} ${esc(P[A].n+' '+yan(P[B].g,rel(A,B)))}<b>${esc(rel(A,B))}</b>`:'या दोघांमधला दुवा अजून झाडावर नाही.';
  $('chain').innerHTML=w.length>2?w.map((i,n)=>`<li>${face(P[i])}<div><b>${esc(full(P[i]))}</b>${n?`<small>${esc(of(P[w[n-1]],P[i].g,step(w[n-1],i)))}</small>`:''}</div></li>`).join(''):''}
$('pair').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(k==='2'){[A,B]=[B,A];drawKin()}else if(k)choose('कोण निवडायचे?',i=>{k==='0'?A=i:B=i;if(A===B)k==='0'?B='':A='';drawKin()})};
const row=p=>`<li><button type="button" class="r" data-i="${esc(p.id)}">${face(p)}<span class="x"><b>${esc(full(p))}</b><small>${esc([p.alt,p.now||p.vil].filter(Boolean).join(', '))}</small></span><em>${esc(rel(ME,p.id))}</em></button></li>`;
const find=q=>{q=q.trim().toLowerCase();return Object.values(P).filter(p=>!q||q.split(/\s+/).every(w=>[p.n,p.sn,p.alt,p.mh,p.vil,p.now,P[p.f]?.n].some(t=>hits(t,w)))).map(p=>[p,q&&hits(p.n,q.split(/\s+/)[0])?0:1]).sort((a,b)=>a[1]-b[1]||a[0].n.localeCompare(b[0].n,'mr')).map(x=>x[0])};
function drawList(){const r=find($('q').value),v=new Set(Object.values(P).flatMap(p=>[p.vil,p.now]).filter(Boolean).map(x=>x.split(',')[0].trim())),dp=(i,s=0)=>s>40?s:Math.max(s,...kids(i).map(k=>dp(k.id,s+1)));
  $('stats').innerHTML=[[Object.keys(P).length,'माणसे'],[Math.max(0,...roots().map(x=>dp(x.id)))+1,'पिढ्या'],[v.size,'गावे']].map(x=>`<div><b>${x[0]}</b>${x[1]}</div>`).join('');
  $('cnt').textContent=r.length?($('q').value.trim()?r.length+' सापडले':''):'या नावाचे कोणी सापडले नाही. झाडावर जवळच्या नातेवाईकावर टॅप करून नाव जोडा.';$('list').innerHTML=r.map(row).join('')}
$('q').oninput=drawList;$('list').onclick=e=>{const b=e.target.closest('.r');if(b)person(b.dataset.i)};
let LOG=[];
async function drawLog(){const f=FAM;try{const l=await store.log();if(f!==FAM)return;LOG=Object.entries(l).map(([id,x])=>({...x,id}))}catch(e){$('logs').innerHTML='<li class="log">बदलांची यादी उघडली नाही. इंटरनेट तपासा.</li>';return}
  const seen=new Set;$('logs').innerHTML=LOG.sort((a,b)=>b.at-a.at).slice(0,100).map(l=>{const ids=(l.b||[]).map(x=>x.id),ok=ids.length&&!ids.some(i=>seen.has(i));ids.forEach(i=>seen.add(i));
  return `<li class="log"><div><b>${esc(l.t)}</b><small>${esc(l.w||'नाव न सांगता')}, ${esc(new Date(+l.at||0).toLocaleString('mr-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))}</small></div>${ok?`<button type="button" data-u="${esc(l.id)}">परत करा</button>`:''}</li>`}).join('')||'<li class="log">अजून कोणी बदल केलेला नाही.</li>'}
$('logs').onclick=async e=>{const b=e.target.closest('[data-u]');if(!b)return;if(!b.dataset.c){b.dataset.c=1;b.textContent='नक्की?';return}
  const l=LOG.find(x=>x.id===b.dataset.u);b.disabled=true;await save(l.b.map(x=>({id:x.id,set:x.d||{...RAW[x.id],del:true}})),'परत केले: '+l.t);drawLog()};
const toast=t=>{const o=$('toast');o.textContent=t;o.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>o.hidden=true,3500)};
async function save(c,text){
  const b=c.map(x=>({id:x.id,d:RAW[x.id]?clone(RAW[x.id]):null}));
  try{await store.write([...c.map(x=>({op:x.set?'set':'update',path:'people/'+x.id,data:x.set||x.up})),{op:'set',path:'log/'+nid('l'),data:{at:Date.now(),w:P[ME]?full(P[ME]):'',t:text.slice(0,300),b}}]);toast(FAM.kind==='demo'?'नमुन्यात जोडले. हे जतन होत नाही.':'जतन झाले');return true}
  catch(e){toast('जतन झाले नाही. इंटरनेट तपासून पुन्हा करा.');return false}
}
const backup=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({name:META.name,people:RAW})],{type:'application/json'}));a.download='vanshaval-'+new Date().toLocaleDateString('en-CA')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
$('dl').onclick=backup;
$('ren').onclick=()=>{sheet(`<h2>परिवाराचे नाव</h2><form id="rf"><input id="rn" maxlength="60" value="${esc(META.name)}" aria-label="परिवाराचे नाव" required><button class="go">जतन करा</button></form>`,{k:'r'});$('rf').onsubmit=async e=>{e.preventDefault();const n=$('rn').value.trim();if(!n)return;try{await store.write([{op:'set',path:'meta',data:{...META,name:n}}]);dirty=false;dlg.close();draw()}catch(x){toast('जतन झाले नाही.')}}};

/* ---------- खिडक्या ---------- */
const dlg=$('dlg'),bd=$('body');
const sheet=(h,c)=>{keepEn.clear();cur=c;bd.innerHTML=h;if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
$('x').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{if(dlg.open)return;cur=null;if(FAM&&loaded){if(dirty){dirty=false;draw()}else if(view==='tree')drawTree()}});
dlg.addEventListener('click',e=>{if(e.target===dlg&&(cur?.k==='p'||cur?.k==='s'))dlg.close()});
const chips=(t,l)=>l.length?`<h3>${t}</h3><div class="ch">${l.map(p=>`<button type="button" data-i="${esc(p.id)}">${esc(full(p))}</button>`).join('')}</div>`:'';
function person(i){const p=P[i];if(!p)return dlg.close();SEL=i;const f=(k,v)=>v?`<dt>${k}</dt><dd>${esc(v)}</dd>`:'',r=rel(ME,i);
  sheet(`<div class="hd">${face(p)}<div><h2>${esc(full(p))}</h2>${r?`<p>${i===ME?'हे तुम्ही आहात':'तुमचे नाते: '+esc(r)}</p>`:''}</div></div>
  <dl>${f('दुसरे नाव',p.alt)}${f('माहेरचे आडनाव',p.mh)}${f('मूळ गाव',p.vil)}${f('सध्या',p.now)}${f('टीप',p.note)}</dl>${p.u?'<p>या व्यक्तीच्या आई-वडिलांच्या नात्याची खात्री बाकी आहे.</p>':''}
  <div class="act"><button type="button" class="go" data-a="add">नातेवाईक जोडा</button><button type="button" class="go" data-a="edit">माहिती बदला</button></div>
  ${chips('आई-वडील',[P[p.f],P[p.m]].filter(Boolean))}${chips(p.g==='m'?'पत्नी':'पती',[P[p.s]].filter(Boolean))}${chips('मुले',kids(i))}${chips('भावंडे',sibs(p))}
  <div class="act"><button type="button" data-a="see">झाडावर दाखवा</button>${i===ME?'':`<button type="button" data-a="me">${p.g==='f'?'ही':'हा'} मी आहे</button>`}</div>`,{k:'p',i})}
function setMe(i){ME=i;A='';if(FAM.kind!=='demo')ls('me:'+FAM.c,i||null);draw();if(i)goTo(i)}
function choose(t,cb,extra=''){sheet(`<h2>${t}</h2><input id="wq" type="search" placeholder="नाव शोधा, जसे राहुल किंवा Rahul" aria-label="नाव शोधा" autocomplete="off"><ul id="wl" class="rows"></ul>${extra}`,{k:'w',cb});const d=()=>$('wl').innerHTML=find($('wq').value).map(row).join('');$('wq').oninput=d;d()}
const who=()=>choose('तुम्ही कोण आहात?',setMe,'<button type="button" class="plain" data-a="skip">माझे नाव झाडावर नाही</button>');
$('me').onclick=who;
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
  <p id="err" class="err" role="alert"></p><button class="go" id="ok">${e?'जतन करा':'झाडावर जोडा'}</button>${e?'<button type="button" class="plain" data-a="del">झाडावरून काढा</button>':''}</form>`,c);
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
  if(await save(ch,t)){const i=id||c.i;dirty=false;dlg.close();draw();const v0=view;if(P[i]&&v0==='tree')goTo(i)}else if($('ok')){$('ok').disabled=false;$('ok').textContent=label;err('जतन झाले नाही. पुन्हा प्रयत्न करा.')}
}
bd.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!cur)return;const {a,i,n}=b.dataset,c=cur;
  if(i){if(c.k==='w'){dlg.close();c.cb(i)}else person(i);return}
  if(n)return form({k:'n',i:c.i,n});
  if(a==='add')add(c.i);if(a==='edit')form({k:'e',i:c.i});
  if(a==='see'){dlg.close();goTo(c.i)}if(a==='me'){dlg.close();setMe(c.i)}
  if(a==='skip'){ls('skip:'+FAM.c,'1');dlg.close();setMe('')}
  if(a==='bk')backup();
  if(a==='cp'){try{await navigator.clipboard.writeText($('lk').value);toast('लिंक कॉपी झाली')}catch(x){$('lk').select()}}
  if(a==='ns'){navigator.share({title:META.name,text:shareText(),url:location.href}).catch(()=>{})}
  if(a==='upc'){b.disabled=true;try{await createFam(META.name,RAW,ME);dlg.close()}catch(x){b.disabled=false;toast('इंटरनेट तपासून पुन्हा करा.')}}
  if(a==='del'){const p=P[c.i];if(kids(p.id).length){$('err').textContent='यांची मुले झाडावर आहेत. आधी त्यांची नावे काढा किंवा नाते दुरुस्त करा.';return}
    if(!b.dataset.c){b.dataset.c=1;b.textContent='नक्की काढायचे?';return}
    b.disabled=true;const ch=[{id:p.id,up:{del:true,s:''}}];if(p.s)ch.push({id:p.s,up:{s:''}});if(await save(ch,p.n+' यांचे नाव काढले')){if(ME===p.id){ME='';ls('me:'+FAM.c,null)}dirty=false;dlg.close();draw()}else b.disabled=false}
});
const shareText=()=>META.name+' यांची वंशावळ. तुमचे नाव शोधा आणि घरातील नावे जोडा:';
$('share').onclick=()=>{
  if(FAM.kind==='demo')return start();
  sheet(FAM.kind==='cloud'?`<h2>परिवाराला पाठवा</h2><p>ही लिंक असलेला प्रत्येकजण झाड पाहू आणि बदलू शकतो.</p><input id="lk" readonly value="${esc(location.href)}" aria-label="लिंक"><div class="act"><button type="button" class="go" data-a="cp">लिंक कॉपी करा</button><a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shareText()+' '+location.href)}">WhatsApp</a></div>${navigator.share?'<button type="button" data-a="ns" class="plain">दुसरीकडे पाठवा</button>':''}`
  :SHEET_URL?`<h2>परिवाराला पाठवा</h2><p>ही वंशावळ सध्या फक्त या फोनमध्ये आहे. लिंक बनवली की सगळे मिळून बदल करू शकतील.</p><button type="button" class="go" data-a="upc">शेअर करण्याची लिंक बनवा</button>`
  :`<h2>ही वंशावळ या फोनमध्ये आहे</h2><p>लिंकने शेअर करण्याची सोय अजून सुरू झालेली नाही. तोपर्यंत प्रतीची फाइल पाठवा. समोरची व्यक्ती मुख्य पानावर ती उघडू शकते.</p><button type="button" class="go" data-a="bk">प्रत डाउनलोड करा</button>`,{k:'s'})};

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
function show(v){view=v;for(const k of ['tree','kin','list','log'])$('v-'+k).hidden=k!==v;document.querySelectorAll('nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b&&loaded){show(b.dataset.v);draw()}};
function draw(){build();$('fname').textContent=META.name||'';document.title=(META.name?META.name+', ':'')+'वंशावळ';$('me').textContent=P[ME]?'मी: '+P[ME].n:'मी कोण?';({tree:drawTree,kin:drawKin,list:drawList,log:drawLog})[view]()}
function got(d){RAW=d.people||{};META=d.meta||{};const was=loaded;loaded=true;$('wait').hidden=true;build();if(FAM.kind!=='demo'&&!was)remember(FAM.c,META.name);
  if(was&&dlg.open&&cur?.k!=='p'){dirty=true;return}
  draw();if(was&&dlg.open&&cur?.k==='p')person(cur.i);
  if(!was){if(P[ME]){goTo(ME);SEL=''}else{ME='';Z=.85;drawTree();centre(ROOT);if(!ls('skip:'+FAM.c))who()}}}
function route(){
  const h=location.hash.slice(1);store?.stop();store=null;FAM=null;loaded=false;if(dlg.open)dlg.close();
  RAW={};P={};LOG=[];open={};shown=new Set;ROOT=SEL=A=B='';Z=1;
  const c=/^(demo|l-\w+|[a-z2-9]{22})$/.test(h)?h:'';$('home').hidden=!!c;$('app').hidden=!c;
  if(!c){document.title='वंशावळ';home();if(h)toast('ही लिंक पूर्ण नाही. पाठवणाऱ्याकडून पुन्हा घ्या.');return}
  FAM={c,kind:c==='demo'?'demo':c.startsWith('l-')?'local':'cloud'};ME=FAM.kind==='demo'?'d9':ls('me:'+c)||'';show('tree');
  $('wait').hidden=$('nb').hidden=false;$('nb').hidden=true;$('spin').hidden=false;$('ntext').textContent='झाड उघडत आहे…';$('share').textContent=FAM.kind==='demo'?'स्वतःचे बनवा':'शेअर';$('fname').textContent='';
  const f=FAM,bad=e=>{if(f!==FAM)return;$('spin').hidden=true;$('nb').hidden=false;$('ntext').textContent=e==='net'?'इंटरनेट तपासा आणि पान पुन्हा उघडा.':'ही वंशावळ सापडली नाही. लिंक पूर्ण आहे का ते तपासा.'};
  store=FAM.kind==='demo'?deviceStore('',demo()):FAM.kind==='local'?deviceStore(c):SHEET_URL?cloudStore(c):null;
  if(!store)return bad('none');store.start(d=>f===FAM&&got(d),bad);
}
addEventListener('hashchange',route);
$('back').onclick=$('nb').onclick=()=>{location.hash=''};$('demo').onclick=()=>location.hash='demo';
function start(){sheet(`<h2>नवीन वंशावळ</h2><form id="nf"><label>तुमचे नाव<input id="nn" maxlength="60" autocomplete="off" required></label><label>आडनाव<input id="ns" maxlength="60" autocomplete="off" required></label><label>स्त्री की पुरुष<select id="ng"><option value="m">पुरुष</option><option value="f">स्त्री</option></select></label><p class="note">${SHEET_URL?'सुरू झाल्यावर शेअर करण्यासाठी एक खाजगी लिंक मिळेल.':'ही वंशावळ तुमच्या फोनमध्ये जतन होईल.'}</p><p id="ne" class="err" role="alert"></p><button class="go" id="nk">सुरू करा</button></form>`,{k:'new'});$('nn').focus();
  $('nf').onsubmit=async e=>{e.preventDefault();const n=$('nn').value.trim(),s=$('ns').value.trim();if(!n||!s)return;$('nk').disabled=true;$('nk').textContent='सुरू होत आहे…';const id=nid('p');try{await createFam(s+' परिवार',{[id]:{n,sn:s,g:$('ng').value,f:'',m:'',s:'',at:Date.now()}},id)}catch(x){$('nk').disabled=false;$('nk').textContent='सुरू करा';$('ne').textContent=x==='full'?'या फोनमध्ये जतन करता आले नाही.':'इंटरनेट तपासून पुन्हा करा.'}}}
$('new').onclick=start;
$('imp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const d=JSON.parse(await f.text()),p={};for(const i in d.people)if(/^\w{1,40}$/.test(i)&&d.people[i]?.n)p[i]={...d.people[i],n:String(d.people[i].n).slice(0,80),g:d.people[i].g==='m'?'m':'f'};if(!Object.keys(p).length)throw 0;await createFam(String(d.name||'माझा परिवार').slice(0,60),p)}catch(x){toast('ही फाइल उघडता आली नाही.')}};
function home(){const l=famList();$('mine').hidden=!l.length;$('fams').innerHTML=l.map((f,n)=>`<div><button type="button" data-o="${esc(f.c)}">${esc(f.name||'वंशावळ')}<small>${f.c.startsWith('l-')?'फक्त या फोनमध्ये':'लिंकने शेअर केलेली'}</small></button><button type="button" data-d="${n}">काढा</button></div>`).join('')}
$('fams').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o){location.hash=b.dataset.o;return}
  if(!b.dataset.c){b.dataset.c=1;b.textContent='नक्की?';const f=famList()[b.dataset.d];if(f.c.startsWith('l-'))toast('ही वंशावळ फक्त या फोनमध्ये आहे. काढली तर परत मिळणार नाही.');return}
  const l=famList(),[f]=l.splice(b.dataset.d,1);if(f.c.startsWith('l-'))ls('fam:'+f.c,null);ls('fams',JSON.stringify(l));home()};
/* काल्पनिक नमुना */
function demo(){const p={},a=(i,n,g,f='',m='',s='',x={})=>p[i]={n,sn:'साने',g,f,m,s,at:+i.slice(1),...x},v={vil:'आंबेवाडी'};
  a('d1','गणपत','m','','','d2',{late:true,...v});a('d2','यशोदा','f','','','d1',{mh:'लेले'});a('d3','मोहन','m','d1','d2','d4',{o:1,...v});a('d4','सुमन','f','','','d3',{mh:'काळे'});a('d5','अरुण','m','d1','d2','d6',{o:2,now:'पुणे'});a('d6','नीता','f','d15','d16','d5',{mh:'जोशी'});a('d7','लता','f','d1','d2','d8',{o:3,sn:'पाटील',mh:'साने',now:'नाशिक'});a('d8','दिलीप','m','','','d7',{sn:'पाटील'});
  a('d9','अमित','m','d5','d6','d10',{o:1,now:'पुणे'});a('d10','रिया','f','','','d9',{mh:'देव'});a('d11','स्नेहा','f','d5','d6','',{o:2,now:'मुंबई'});a('d12','केदार','m','d3','d4');a('d13','मीरा','f','d3','d4');a('d14','रोहन','m','d8','d7','',{sn:'पाटील'});
  a('d15','वसंत','m','','','d16',{sn:'जोशी',late:true});a('d16','कुसुम','f','','','d15',{sn:'जोशी'});a('d17','सुरेश','m','d15','d16','',{sn:'जोशी'});a('d18','आरव','m','d9','d10');a('d19','ईशा','f','d9','d10');
  return {meta:{name:'साने परिवार (नमुना)'},people:p}}
/* वडाचे झाड */
{const F=[['वसंत','m',2,'आजोबा',25,17],['कुसुम','f',2,'आजी',44,11],['अरुण','m',1,'बाबा',66,13],['लता','f',1,'आत्या',85,25],['सुरेश','m',1,'मामा',12,38],['नीता','f',1,'आई',35,38],['स्नेहा','f',0,'बहीण',81,49],['अमित','m',0,'मी',58,40]];
  const fk=(n,g)=>({n,g,id:'',late:false}),lf=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  $('banyan').innerHTML=`<svg viewBox="0 0 360 310" aria-hidden="true"><path d="M-2000 330V300Q-300 286 0 286 90 262 180 268t180 8Q900 290 2400 300v30z" fill="#ffb81c"/><path d="M-2000 330V308Q-300 304 0 298q120-22 360-6 700 12 2040 14v24z" fill="#e39a00"/>
  <g style="transform-origin:180px 280px;animation:sway 9s ease-in-out infinite">${[[62,96,58],[130,62,62],[214,58,62],[292,92,60],[180,104,74],[96,132,50],[270,136,52]].map(a=>lf(a[0],a[1]+8,a[2],'#1b6a4d')).join('')}${[[62,86,50],[130,52,54],[214,48,54],[290,82,52],[180,92,62]].map(a=>lf(...a,'#2a8f5c')).join('')}${[[48,70,24],[118,34,28],[204,28,28],[280,64,26]].map(a=>lf(...a,'#47b06c')).join('')}</g>
  <g fill="none" stroke-linecap="round" stroke="#8a4f25">${['M180 286V170','M180 200Q150 160 90 140','M180 196Q214 156 276 146','M180 176Q172 130 132 96','M182 172Q196 126 222 92'].map((d,i)=>`<path d="${d}" pathLength="1" stroke-dasharray="1" style="stroke-width:${i?13:36};animation:grow ${.8+i*.15}s ${i?.4:0}s backwards ease-out"/>`).join('')}${[[78,150],[104,146],[254,152],[284,150],[302,140]].map(([x,y],i)=>`<path d="M${x} ${y}q${i%2?5:-5} 60 0 ${128-i*3}" pathLength="1" stroke-dasharray="1" style="stroke-width:4;stroke:#a8683a;animation:grow 1.200s ${.8+i*.1}s backwards"/>`).join('')}</g><path d="M190 178v106" stroke="#a8683a" style="stroke-width:8"/></svg>`+
  F.map((f,i)=>`<button type="button" class="hf ${f[3]==='मी'?'on':''}" style="left:${f[4]}%;top:${f[5]}%;animation-delay:${.9+i*.12}s">${face(fk(f[0],f[1]),f[2])}<b>${f[3]}</b></button>`).join('');
  $('banyan').onclick=e=>{const b=e.target.closest('.hf');if(!b)return;const n=[...document.querySelectorAll('.hf')].indexOf(b),l=b.querySelector('b');document.querySelectorAll('.hf').forEach((x,k)=>{x.classList.toggle('on',x===b);x.querySelector('b').textContent=x===b?F[k][0]:F[k][3]})};
  $('h1').innerHTML='<span class="art" style="display:contents">'+face(fk('अमित','m'),0)+'</span>';$('h2').innerHTML=face(fk('लता','f'),1)+face(fk('अरुण','m'),1)+face(fk('कुसुम','f'),2);$('h3').innerHTML=face(fk('स्नेहा','f'),0)+'<span>मामे बहीण</span>'+face(fk('केदार','m'),0);
  if(!SHEET_URL){$('h2t').textContent='परिवाराला विचारून भरा';$('h2p').textContent='आजी, आजोबा, आत्या आणि मामांना विचारा आणि त्यांच्या घरातील नावे जोडा.'}}
route();
