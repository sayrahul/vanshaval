'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let RAW={},P={};
/* ---------- नात्यांचे गणित ---------- */
function build(){
  RC_={};P={};for(const id in RAW){const d=RAW[id];if(!d||d.del)continue;P[id]={...d,id,n:String(d.n||'?'),g:d.g==='m'?'m':'f'}}
  for(const p of Object.values(P)){for(const k of ['f','m','s'])if(!P[p[k]]||p[k]===p.id)p[k]=''}
  for(const p of Object.values(P))if(p.s){const q=P[p.s];if(!q.s)q.s=p.id;else if(q.s!==p.id)p.s=''}
}
const by=(a,b)=>(+a.o||99)-(+b.o||99)||(a.at||0)-(b.at||0)||(a.id<b.id?-1:1);
const kids=id=>Object.values(P).filter(p=>p.f===id||p.m===id).sort(by);
const sibs=p=>p.f||p.m?Object.values(P).filter(q=>q.id!==p.id&&(p.f&&q.f===p.f||p.m&&q.m===p.m)).sort(by):[];
const full=p=>(p.late?'कै. ':'')+p.n+(p.sn?' '+p.sn:'');
function up(id){const r={},q=[[id,[id]]];while(q.length){const [i,w]=q.shift();if(r[i])continue;r[i]=w;const p=P[i];if(p.f)q.push([p.f,[...w,p.f]]);if(p.m)q.push([p.m,[...w,p.m]])}return r}
/* वर जाणारे सगळे मार्ग. एकाच व्यक्तीशी दोन बाजूंनी नाते असू शकते, म्हणून एकच मार्ग पुरत नाही. */
function paths(id){const o=[],q=[[id]];while(q.length&&o.length<300){const w=q.shift(),p=P[w[w.length-1]];o.push(w);if(w.length<9)for(const n of [p.f,p.m])if(n&&!w.includes(n))q.push([...w,n])}return o}
function bname(x,y){
  const u=x.length-1,d=y.length-1,a=x[0],b=y[0];if(!u&&!d)return 'मी';
  const m=P[b].g==='m',me=P[a].g==='m',t=(i,j)=>m?i:j;
  const gu=[0,t('वडील','आई'),t('आजोबा','आजी'),t('पणजोबा','पणजी'),t('खापरपणजोबा','खापरपणजी')],gd=[0,t('मुलगा','मुलगी'),t('नातू','नात'),t('पणतू','पणती'),t('खापरपणतू','खापरपणती')];
  if(!d)return gu[u]||'पूर्वज';if(!u)return gd[d]||'वंशज';
  const am=P[x[u-1]].g==='m',bm=P[y[d-1]].g==='m',pre=am?(bm?'चुलत ':'आते '):(bm?'मामे ':'मावस '),k=u-d;
  if(k===0)return (u===1?'':pre)+t('भाऊ','बहीण');
  if(k===1){const dad=P[x[1]].g==='m';return (d===1?'':pre)+(dad?t('काका','आत्या'):t('मामा','मावशी'))}
  if(k>1)return pre+(gu[k]||'पूर्वज');
  const par=P[y[1]].g==='m';
  if(k===-1)return (u===1?'':pre)+(me&&par?t('पुतण्या','पुतणी'):t('भाचा','भाची'));
  return pre+(gd[-k]||'वंशज');
}
/* रक्ताची सगळी नाती, जवळचे आधी: [{t:नाते, w:मधली माणसे}] */
function bloods(a,b){
  const by={};for(const y of paths(b))(by[y[y.length-1]]??=[]).push(y);const o=[];
  for(const x of paths(a))for(const y of by[x[x.length-1]]||[])if(!x.slice(0,-1).some(i=>y.includes(i)))o.push({t:bname(x,y),w:[...x,...y.slice(0,-1).reverse()]});
  o.sort((p,q)=>p.w.length-q.w.length);return o.filter((r,i)=>o.findIndex(q=>q.t===r.t)===i);
}
const blood=(a,b)=>bloods(a,b)[0]?.t||'';
const SP={'वडील':'आई','आई':'वडील','काका':'काकू','आत्या':'आतोबा','मामा':'मामी','मावशी':'काका','भाऊ':'वहिनी','बहीण':'भावजी','आजोबा':'आजी','आजी':'आजोबा','पणजोबा':'पणजी','पणजी':'पणजोबा','खापरपणजोबा':'खापरपणजी','खापरपणजी':'खापरपणजोबा','मुलगा':'सून','मुलगी':'जावई','नातू':'नातसून','नात':'नातजावई','पणतू':'पणतसून','पणती':'पणतजावई','पुतण्या':'पुतणसून','पुतणी':'पुतणजावई','भाचा':'भाचेसून','भाची':'भाचेजावई'};
const wed=t=>{const w=t.split(' '),l=w.pop();return SP[l]?[...w,SP[l]].join(' '):'सोयरे'};
const INL={f:{'वडील':'सासरे','आई':'सासू','भाऊ':'दीर','बहीण':'नणंद'},m:{'वडील':'सासरे','आई':'सासू','भाऊ':'मेहुणा','बहीण':'मेहुणी'}};
let RC_={};
function rels(a,b){
  if(!P[a]||!P[b])return [];const key=a+'|'+b;if(RC_[key])return RC_[key];
  const x=P[a],y=P[b],o=[],put=(t,w)=>{if(t&&!o.some(r=>r.t===t))o.push({t,w})};
  if(a===b)return [{t:'मी',w:[a]}];
  if(x.s===b)put(y.g==='m'?'पती':'पत्नी',[a,b]);
  for(const r of bloods(a,b))put(r.t,r.w);
  if(y.s&&y.s!==a)for(const r of bloods(a,y.s)){const t=wed(r.t);if(t!=='सोयरे')put(t,[...r.w,b])}
  const il=t=>x.g==='f'?t.replace('वहिनी','जाऊ').replace('भाऊ','दीर').replace('बहीण','नणंद'):t.replace('भाऊ','मेहुणा').replace('बहीण','मेहुणी'),down=/मुलगा|मुलगी|नातू|नात|पणतू|पणती|पुतण्या|पुतणी|भाचा|भाची/;
  if(x.s&&x.s!==b){const side=(x.g==='f'?'पती':'पत्नी')+(y.g==='f'?'ची ':'चे ');
    for(const {t,w} of bloods(x.s,b))put(INL[x.g][t]||(t==='आजोबा'?'आजेसासरे':t==='आजी'?'आजेसासू':t==='काका'?'चुलत सासरे':down.test(t)?t:il(t)!==t?il(t):side+t),[a,...w]);
    if(y.s&&y.s!==a)for(const {t,w} of bloods(x.s,y.s)){const z=wed(t);
      put(INL[x.g][z]&&/वडील|आई/.test(z)?INL[x.g][z]:t==='भाऊ'?(x.g==='f'?'जाऊ':'मेहुण्याची पत्नी'):t==='बहीण'?(x.g==='f'?'नणंदेचे पती':'साडू'):t==='काका'?'चुलत सासू':z==='सोयरे'?'':down.test(t)?z:x.g==='f'&&il(z)!==z?il(z):side+z,[a,...w,b])}}
  for(const z of sibs(x))if(z.s&&z.s!==b&&(P[z.s].f===b||P[z.s].m===b))put((z.g==='f'?'बहिणी':'भावा')+(y.g==='m'?'चे सासरे':'ची सासू'),[a,x.f&&z.f===x.f?x.f:x.m,z.id,z.s,b]);
  for(const c of kids(a))if(c.s&&(P[c.s].f===b||P[c.s].m===b))put(y.g==='m'?'व्याही':'विहीण',[a,c.id,c.s,b]);
  if(!o.length)o.push({t:'सोयरे',w:way(a,b)});
  return RC_[key]=o.slice(0,4);
}
const rel=(a,b)=>rels(a,b)[0]?.t||'';
/* झाडावरच्या त्या जागेनुसार नाते: वडिलांकडून आलेले, की जोडीदारामुळे झालेले */
function relAt(a,b,via){if(via&&a!==b&&P[a]?.s!==b&&P[a]&&via!==a){const t=blood(a,via);if(t){const z=wed(t);if(z!=='सोयरे')return z}}return rel(a,b)}
/* ---------- चेहरे ---------- */
const old=p=>{const k=kids(p.id);return !k.length?0:k.some(c=>kids(c.id).length)?2:1};
let PH={};
function face(p,age=old(p)){
  if(p.ph&&PH[p.ph])return `<span class="a ${p.late?'late':''}"><img src="${PH[p.ph]}" alt="" width="100%" height="100%"></span>`;
  const o=age>1,mid=age===1,c=i=>p.n.charCodeAt(i)||0,skin=['#c98a5e','#b97a50','#d79c70'][p.n.length%3],hair=o?'#e9e6df':'#2a1b16',bg=['#ffe3a3','#bfe3d2','#ffd0dc','#cfe0ff'][(c(0)+p.n.length)%4],cl=['#e4572e','#1c7c8c','#8e3b8a','#2f7d3b'][c(1)%4];
  let s=`<rect width="64" height="64" fill="${bg}"/>`;
  if(p.g==='f')s+=(o||mid?'':`<path d="M17 30q0-20 15-20t15 20v22H17z" fill="${hair}"/>`)+`<path d="M8 64q2-17 24-17t24 17z" fill="${cl}"/><path d="M27 40h10v10q-5 4-10 0z" fill="${skin}"/>`+(o?`<path d="M15 50V30Q15 9 32 9t17 21v20q-3-3-5-6V28H20v16q-2 3-5 6z" fill="${cl}"/>`:'')+`<ellipse cx="32" cy="31" rx="12" ry="14" fill="${skin}"/><path d="M19.500 31Q19 15 32 15t12.500 16Q42 21 32 20 22 21 19.500 31z" fill="${hair}"/>`+(mid?`<circle cx="32" cy="12" r="6" fill="${hair}"/>`:'')+`<circle cx="32" cy="25" r="1.700" fill="#c4122f"/><path d="M56 64Q50 48 38 49l-10 15z" fill="#ffd23f" opacity=".55"/>`;
  else s+=`<path d="M8 64q2-17 24-17t24 17z" fill="${o?'#fff':cl}"/><path d="M27 40h10v9q-5 5-10 0z" fill="${skin}"/><ellipse cx="32" cy="31" rx="12.500" ry="14" fill="${skin}"/>`+(o?`<path d="M16 25Q14 9 31 8q19-1 17 17-8-6-16-6t-16 6z" fill="#ff7a1a"/><path d="M18 20q13-9 28-3M20 14q12-6 22-1" fill="none" stroke="#c94f00" stroke-width="2"/>`:`<path d="M19 28Q16 12 32 12t13 16q-3-8-9-8-9 1-13-1-3 3-4 9z" fill="${hair}"/>`)+(age?`<path d="M24.500 38.500q4-4 7.500-1 3.500-3 7.500 1-4 1-7.500 0-3.500 1-7.500 0z" fill="${hair}"/>`:'');
  return `<span class="a ${p.late?'late':''}"><svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">${s}<circle cx="27" cy="30" r="1.600" fill="#2a1b16"/><circle cx="37" cy="30" r="1.600" fill="#2a1b16"/><path d="M28 ${age&&p.g==='m'?41:38}q4 3.500 8 0" fill="none" stroke="#7a2f22" stroke-width="1.600" stroke-linecap="round"/></svg></span>`;
}

const step=(a,b)=>{const p=P[a],q=P[b];return p.s===b?(q.g==='m'?'पती':'पत्नी'):p.f===b?'वडील':p.m===b?'आई':q.g==='m'?'मुलगा':'मुलगी'};
function way(a,b){
  const from={[a]:a},q=[a];
  while(q.length&&!from[b]){const i=q.shift(),p=P[i];for(const n of [p.f,p.m,...kids(i).map(k=>k.id),p.s])if(n&&!from[n]){from[n]=i;q.push(n)}}
  const w=[b];while(w[0]!==a){if(!from[w[0]])return [];w.unshift(from[w[0]])}return w;
}
/* 'अमित यांचे वडील', 'अमित यांच्या आई', 'अमित यांची मुलगी', 'अमित यांचा मुलगा' */
const YM=/(मुलगा|नातू|पणतू|पुतण्या|भाचा)$/,YF=/(मुलगी|नात|पणती|पुतणी|भाची|बहीण|नणंद|मेहुणी|सून)$/;
const yan=(g,w)=>YM.test(w)?'यांचा':YF.test(w)?'यांची':g==='f'?'यांच्या':'यांचे';
const of=(p,g,w)=>p.n+' '+yan(g,w)+' '+w;
