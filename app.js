'use strict';
const list=document.querySelector('#list'),search=document.querySelector('input'),info=document.querySelector('#status');
const kinds={expedition:'expeditions',music:'music',theme:'themes'};
const labels={expedition:'expeditions',music:'Cosmic Radio packs',theme:'themes'};
const hex6=/^#[0-9a-f]{6}$/i;
const layouts=new Set(['orbit','dusk','horizon']);
const themeSkies=new Set(['neon','binary','drift','prism','black','chart','moss','tidal','nebula']);
const themePresets=new Map([
 ['bi-nary-star',{tokens:['#0e102b','#1c163d','#291e52','#f7f2ff','#d1c1e8','#7d4b94','#f55ca8','#6ea8ff'],ribbon:['#d60270','#9b4f96','#0038a8'],sky:'binary'}],
 ['event-horizon',{tokens:['#000000','#080a0f','#11151f','#f0f4ff','#a9b6cc','#2e3a4d','#7dd3fc','#fbbf24'],ribbon:['#1e293b','#7dd3fc','#818cf8'],sky:'black'}],
 ['mossy-moonbase',{tokens:['#0a1714','#122620','#1b362e','#eef7f2','#b2cfc2','#3f6b5c','#6ee7b7','#fde047'],ribbon:['#2d6a4f','#6ee7b7','#fde047'],sky:'moss'}],
 ['pan-galactic-drift',{tokens:['#0b1526','#13233d','#1c3254','#f4fbff','#b8d4e8','#2e7da8','#ff5ca8','#ffd84d'],ribbon:['#ff218c','#ffd800','#21b1ff'],sky:'drift'}],
 ['prism-nebula',{tokens:['#110f1d','#1c1930','#282342','#fbf8ff','#c9c2df','#62568a','#5ce1e6','#ffd166'],ribbon:['#e40303','#ff8c00','#ffed00','#008026','#24408e','#732982'],sky:'prism'}],
 ['solar-parchment',{tokens:['#fbf6ec','#fffdf8','#f2e8d5','#231b12','#5c4b37','#b89f80','#b54f06','#1d4ed8'],ribbon:['#b54f06','#e09f3e','#1d4ed8'],sky:'chart'}],
 ['synthwave-supernova',{tokens:['#080416','#130b2b','#1e1342','#f3f7ff','#b7c3eb','#5b3296','#00f5d4','#ff2e97'],ribbon:['#ff2e97','#9d4edd','#00f5d4'],sky:'neon'}],
 ['tidal-night',{tokens:['#101829','#142137','#1c2d45','#edf6fc','#b7cadb','#435b73','#99e2df','#ffe08a'],ribbon:['#437be0','#78e3cc','#ffe08a'],sky:'tidal'}]
]);
const themeFallback=Object.freeze({tokens:['#11192b','#1a253d','#253452','#eef4fb','#b4c4d8','#4b607a','#7fa6c9','#d4e3f2'],ribbon:['#4b607a','#7fa6c9','#d4e3f2'],sky:'nebula'});
let all,kind='expedition';
function add(parent,tag,text){
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 parent.append(el);
 return el;
}

// Descriptions support HTTPS links and show the first two sentences by default.
function descriptionParts(value){
 const links=[];
 const marked=value.replace(/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g,(whole,label,url)=>{
  try{
   const parsed=new URL(url);
   if(parsed.protocol!=='https:'||parsed.username||parsed.password)return whole;
   const index=links.push({label,url:parsed.href})-1;
   return '\u0001'+index+'\u0002';
  }catch{return whole}
 });
 const ends=[...marked.matchAll(/[.!?]+(?=\s|$)/g)];
 if(ends.length>=2){
  const end=ends[1].index+ends[1][0].length;
  const tail=marked.slice(end).trim();
  // A trailing source link belongs with the second sentence.
  if(tail.replace(/\u0001\d+\u0002/g,'').trim())
   return {short:marked.slice(0,end),rest:tail,links};
 }
 return {short:marked,rest:'',links};
}
function appendDescriptionText(parent,value,links){
 const marker=/\u0001(\d+)\u0002/g;
 let start=0;
 for(const match of value.matchAll(marker)){
  parent.append(document.createTextNode(value.slice(start,match.index)));
  const link=links[Number(match[1])];
  const a=add(parent,'a',link.label);
  a.href=link.url;a.rel='noopener noreferrer';a.target='_blank';
  start=match.index+match[0].length;
 }
 parent.append(document.createTextNode(value.slice(start)));
}
function addDescription(parent,value){
 const parts=descriptionParts(value);
 appendDescriptionText(add(parent,'p'),parts.short,parts.links);
 if(parts.rest){
  const details=add(parent,'details');details.className='descriptionMore';
  const summary=add(details,'summary','Read more ↓');
  appendDescriptionText(add(details,'p'),parts.rest,parts.links);
  details.addEventListener('toggle',()=>{summary.textContent=details.open?'Show less ↑':'Read more ↓'});
 }
}

function themeSpec(x){
 const pv=x?.preview;
 if(pv&&Array.isArray(pv.tokens)&&pv.tokens.length===8&&pv.tokens.every(c=>hex6.test(c))){
  const r=Array.isArray(pv.ribbon)&&pv.ribbon.length>=2&&pv.ribbon.length<=6&&pv.ribbon.every(c=>hex6.test(c))?pv.ribbon:[pv.tokens[6],pv.tokens[7]];
  const sky=typeof pv.sky==='string'&&themeSkies.has(pv.sky)?pv.sky:x.id==='event-horizon'?'black':x.id==='solar-parchment'?'chart':'nebula';
  return {tokens:pv.tokens,ribbon:r,sky};
 }
 return themePresets.get(x?.id)||themeFallback;
}
function thumb(x){
 if(x.type==='theme'){
  const spec=themeSpec(x),t=spec.tokens,r=spec.ribbon;
  const tile=document.createElement('span');
  tile.className='skySample hubThumb';
  tile.dataset.skyPreview=spec.sky;
  tile.setAttribute('aria-hidden','true');
  tile.style.setProperty('--night',t[0]);
  tile.style.setProperty('--beam',t[6]);
  tile.style.setProperty('--dot',t[7]);
  tile.style.setProperty('--ring',t[5]);
  tile.style.setProperty('--stripe','linear-gradient(90deg,'+r.join(',')+')');
  tile.append(document.createElement('i'),document.createElement('b'),document.createElement('em'));
  return tile;
 }
 if(x.type==='music'){
  const p=x.preview||{};
  const layout=layouts.has(p.layout)?p.layout:'orbit';
  const tile=document.createElement('span');
  tile.className='radioArt '+layout+' hubThumb';
  tile.setAttribute('aria-hidden','true');
  tile.style.setProperty('--night',hex6.test(p.base||'')?p.base:'#1c2848');
  tile.style.setProperty('--beam',hex6.test(p.light||'')?p.light:'#8ee7e2');
  const icon=document.createElement('img');
  icon.src='radio.svg';icon.alt='';
  tile.append(icon);
  return tile;
 }
 const wrap=document.createElement('span');
 wrap.className='expThumb hubThumb';
 wrap.setAttribute('aria-hidden','true');
 const img=document.createElement('img');
 img.src=x.cover||kind+'.webp';
 img.alt='';
 wrap.append(img);
 return wrap;
}
async function downloadParts(x,a){const label=a.textContent;a.setAttribute('aria-busy','true');try{const chunks=[];for(let i=0;i<x.parts.length;i++){const p=x.parts[i];a.textContent='Downloading part '+(i+1)+' of '+x.parts.length+'…';const r=await fetch('./'+p.file+'?v='+p.sha256.slice(0,12),{cache:'no-cache'});if(!r.ok)throw Error('Part '+(i+1)+' download failed ('+r.status+').');const b=await r.arrayBuffer();if(b.byteLength!==p.bytes)throw Error('Part '+(i+1)+' has an unexpected size.');const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(n=>n.toString(16).padStart(2,'0')).join('');if(h!==p.sha256)throw Error('Part '+(i+1)+' failed its integrity check.');chunks.push(b)}a.textContent='Checking expedition…';const blob=new Blob(chunks,{type:'application/zip'});if(blob.size!==x.bytes)throw Error('Assembled expedition size mismatch.');const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))].map(n=>n.toString(16).padStart(2,'0')).join('');if(h!==x.sha256)throw Error('Assembled expedition integrity check failed.');const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=x.file.split('/').pop();document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);a.textContent='Download started'}catch(e){a.textContent='Download failed · Retry';a.title=e.message}finally{a.removeAttribute('aria-busy');setTimeout(()=>{if(a.isConnected)a.textContent=label},5000)}}
function render(){
 if(!all)return;
 list.replaceChildren();
 const q=search.value.trim().toLowerCase();
 const matches=all.filter(x=>x.type===kind&&((x.title+' '+x.description).toLowerCase().includes(q)));
 info.textContent=matches.length?matches.length+' pack'+(matches.length===1?'':'s')+' available':q?'No matches. Try a different search.':'No packs in this category yet.';
 for(const x of matches){
  const card=add(list,'article');
  card.append(thumb(x));
  const detail=add(card,'div');
  const tag=x.type==='music'?'COSMIC RADIO':x.type.toUpperCase();
  add(detail,'small',tag+'   ·   V'+x.version);
  add(detail,'h2',x.title);addDescription(detail,x.description);
  const more=add(detail,'details');add(more,'summary','Licence and checksum');
  add(more,'p',x.license);add(more,'code','SHA-256 '+x.sha256);
  const size=x.bytes<1000?x.bytes+' B':x.bytes<1e6?Math.ceil(x.bytes/1000)+' KB':(x.bytes/1e6).toFixed(1)+' MB';
  const a=add(card,'a','Download ↓ · '+size);
  a.href='./'+x.file+'?v='+x.sha256.slice(0,12);a.download=x.file.split('/').pop();a.className='download';if(x.parts)a.addEventListener('click',event=>{event.preventDefault();downloadParts(x,a)});
  a.setAttribute('aria-label','Download '+x.title+' · '+size);
 }
}
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 kind=b.dataset.kind;
 for(const other of document.querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===b));
 const h1=document.querySelector('.hero h1'),art=document.querySelector('.hero .sky img:last-child');if(h1)h1.textContent=b.textContent;if(art)art.src=kind+'.webp';search.value='';search.placeholder='Search '+labels[kind];render();
};
search.oninput=render;
fetch('./catalog.json?release=400c8',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
 if(data.schemaVersion!==1||!Array.isArray(data.items)||!data.items.every(x=>Object.hasOwn(kinds,x.type)&&x.file.startsWith('packages/'+kinds[x.type]+'/')&&/^packages\/[a-z]+\/[A-Za-z0-9][\w.-]*$/.test(x.file)&&/^[a-f0-9]{64}$/.test(x.sha256)&&(!x.parts||(Array.isArray(x.parts)&&x.parts.length>1&&x.parts.every(p=>/^packages\/expeditions\/parts\/[A-Za-z0-9][\w.-]*$/.test(p.file)&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&/^[a-f0-9]{64}$/.test(p.sha256))))))throw Error();
 all=data.items;render();
}).catch(()=>{info.textContent='Catalogue unavailable. Check your connection and reload.'});

