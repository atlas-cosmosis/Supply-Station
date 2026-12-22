'use strict';
const list=document.querySelector('#list'),search=document.querySelector('input'),info=document.querySelector('#status');
const kinds={expedition:'expeditions',music:'music',theme:'themes'};
let all,kind='expedition';
function add(parent,tag,text){
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 parent.append(el);
 return el;
}
function render(){
 if(!all)return;
 list.replaceChildren();
 const matches=all.filter(x=>x.type===kind&&(x.title+' '+x.description).toLowerCase().includes(search.value.trim().toLowerCase()));
 info.textContent=matches.length?matches.length+' pack'+(matches.length===1?'':'s')+' available':search.value?'No matches. Try a different search.':'No packs in this category yet.';
 for(const x of matches){
  const card=add(list,'article'),img=add(card,'img');
  img.src=kind+'.webp';img.alt='';
  const detail=add(card,'div');
  add(detail,'small',kind.toUpperCase()+'   ·   V'+x.version);
  add(detail,'h2',x.title);add(detail,'p',x.description);
  const more=add(detail,'details');add(more,'summary','Licence and checksum');
  add(more,'p',x.license);add(more,'code','SHA-256 '+x.sha256);
  const size=x.bytes<1000?x.bytes+' B':x.bytes<1e6?Math.ceil(x.bytes/1000)+' KB':(x.bytes/1e6).toFixed(1)+' MB';
  const a=add(card,'a','Download ↓ · '+size);
  a.href='./'+x.file+'?v='+x.sha256.slice(0,12);a.download=x.file.split('/').pop();a.className='download';
  a.setAttribute('aria-label','Download '+x.title+' · '+size);
 }
}
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 kind=b.dataset.kind;
 for(const other of document.querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===b));
 search.value='';search.placeholder='Search '+kinds[kind];render();
};
search.oninput=render;
fetch('./catalog.json?release=400c2',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
 if(data.schemaVersion!==1||!Array.isArray(data.items)||!data.items.every(x=>Object.hasOwn(kinds,x.type)&&x.file.startsWith('packages/'+kinds[x.type]+'/')&&/^packages\/[a-z]+\/[A-Za-z0-9][\w.-]*$/.test(x.file)&&/^[a-f0-9]{64}$/.test(x.sha256)))throw Error();
 all=data.items;render();
}).catch(()=>{info.textContent='Catalogue unavailable. Check your connection and reload.'});
