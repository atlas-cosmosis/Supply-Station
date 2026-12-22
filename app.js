'use strict';
let catalogue=[], filter='all';
const status=document.getElementById('status'), list=document.getElementById('items');
function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
function render(){
  list.replaceChildren();
  const items=catalogue.filter(i=>filter==='all'||i.type===filter);
  status.textContent=items.length?items.length+' available':'No supplies published in this category yet.';
  for(const i of items){
    const card=el('article','','item');card.append(el('small',i.type+' · '+i.version),el('h3',i.title),el('p',i.description),el('p',i.license,'muted'));
    const link=el('a','Download pack','download');link.href=new URL(i.file,location.href).href;link.download=i.file.split('/').pop();card.append(link);list.append(card)
  }
}
document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{
 filter=b.dataset.type;document.querySelectorAll('[data-type]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()
});
fetch('catalog.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{
 if(d.schemaVersion!==1||!Array.isArray(d.items))throw Error();
 catalogue=d.items.filter(i=>['expedition','music','theme'].includes(i.type)&&/^packages\/(expeditions|music|themes)\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(i.file));render()
}).catch(()=>{status.textContent='The catalogue could not be loaded. Try again later.'});
