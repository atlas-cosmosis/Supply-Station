'use strict';
const list=document.querySelector('#list');
const search=document.querySelector('#search');
const info=document.querySelector('#status');
const topicFilter=document.querySelector('#topicFilter');
const filterRow=document.querySelector('#filterRow');
const kinds={expedition:'expeditions',music:'music',theme:'themes'};
const categoryNames={expedition:'expeditions',music:'Cosmic Radio packs',theme:'themes'};
const heroTitle=document.querySelector('#heroTitle');
let all=[];
let kind='expedition';
let topic='';

function el(parent,tag,content,className){
 const node=document.createElement(tag);
 if(content!==undefined&&content!==null)node.textContent=content;
 if(className)node.className=className;
 parent.append(node);
 return node;
}
function safeSize(bytes){
 if(bytes<1000)return bytes+' B';
 if(bytes<1000000)return Math.ceil(bytes/1000)+' KB';
 return (bytes/1000000).toFixed(1)+' MB';
}
function cleanTitle(title){return title.replace(/^Solar System\s+/i,'');}
function subjectIcon(item){
 const icons={astr101:'✦',anat101:'⌁',ecol101:'❋',envr111:'◉',hydr311:'≈',plan121:'⌂'};
 return icons[item.id]||'✦';
}
function makeArt(item){
 const art=el(document.createElement('div'),'div',null,'cardArt');
 art.setAttribute('aria-hidden','true');
 art.dataset.course=(item.id||'').toLowerCase();
 const showSubject=()=>{
  el(art,'span',subjectIcon(item),'courseGlyph');
  el(art,'span',item.id.toUpperCase(),'courseCode');
 };
 if(typeof item.cover==='string'&&/^assets\/covers\/[A-Za-z0-9_-]+\.(webp|png|jpe?g)$/i.test(item.cover)){
  const img=el(art,'img');img.alt='';img.loading='lazy';img.decoding='async';
  img.addEventListener('error',()=>{img.remove();showSubject()},{once:true});
  img.src=item.cover;
 }else showSubject();
 return art;
}
function addPill(parent,text,kind=''){return el(parent,'span',text,'pill'+(kind?' '+kind:''));}
function createExpeditionCard(item){
 const card=el(document.createElement('div'),'article',null,'supplyCard expeditionCard');
 card.append(makeArt(item));
 const body=el(card,'div',null,'cardBody');
 const top=el(body,'div',null,'cardTopline');
 el(top,'span','EXPEDITION','typeLabel');
 el(top,'span','v'+item.version+' · '+safeSize(item.bytes),'versionLabel');
 el(body,'h3',cleanTitle(item.title));
 if(item.audience)addPill(body,item.audience,'audiencePill');
 el(body,'p',item.summary||item.description,'cardSummary');
 if(Array.isArray(item.themes)&&item.themes.length){
  const tags=el(body,'ul',null,'topicTags');tags.setAttribute('aria-label','Course themes');
  for(const label of item.themes)addPill(el(tags,'li'),label);
 }
 const stats=el(body,'ul',null,'courseStats');stats.setAttribute('aria-label','Course contents');
 if(item.worlds)el(stats,'li',item.worlds+' themed worlds');
 if(item.exploreLessons)el(stats,'li',item.exploreLessons+' Explore lessons');
 if(item.hardmodeLessons)el(stats,'li',item.hardmodeLessons+' Hardmode lessons');
 if(item.games)el(stats,'li',item.games+' exclusive games');
 const details=el(body,'details',null,'cardDetails');
 el(details,'summary','Course notes and licence');
 if(item.safety)el(details,'p',item.safety,'safetyNote');
 el(details,'p',item.description,'fullDescription');
 el(details,'p',item.license,'licenceText');
 const footer=el(card,'div',null,'cardAction');
 const a=el(footer,'a','Download expedition · '+safeSize(item.bytes),'downloadButton');
 a.href='./'+item.file+'?v='+item.sha256.slice(0,12);a.download=item.file.split('/').pop();a.setAttribute('aria-label','Download '+cleanTitle(item.title)+' · '+safeSize(item.bytes));if(item.parts)a.addEventListener('click',event=>{event.preventDefault();downloadExpedition(item,a);});
 el(footer,'span','Requires '+(item.requires||'see package notes'),'compatibilityNote');
 return card;
}
function createSimpleCard(item){
 const card=el(document.createElement('article'),'article',null,'supplyCard simpleCard');
 const art=el(card,'div',null,item.type==='music'?'simpleArt radioArt':'simpleArt themeArt');art.setAttribute('aria-hidden','true');
 el(art,'span',item.type==='music'?'♫':'✦','simpleGlyph');
 const body=el(card,'div',null,'cardBody');
 const top=el(body,'div',null,'cardTopline');el(top,'span',item.type==='music'?'COSMIC RADIO':'THEME','typeLabel');el(top,'span','v'+item.version+' · '+safeSize(item.bytes),'versionLabel');
 el(body,'h3',item.title);el(body,'p',item.description,'cardSummary');
 el(body,'p',item.license,'smallPrint');
 const a=el(body,'a','Download · '+safeSize(item.bytes),'downloadButton');a.href='./'+item.file+'?v='+item.sha256.slice(0,12);a.download=item.file.split('/').pop();
 return card;
}
async function downloadExpedition(item,link){
 const original=link.textContent;link.setAttribute('aria-busy','true');link.setAttribute('aria-disabled','true');
 try{
  const chunks=[];
  for(let i=0;i<item.parts.length;i++){
   const part=item.parts[i];link.textContent=`Downloading part ${i+1} of ${item.parts.length}…`;
   const response=await fetch('./'+part.file+'?v='+part.sha256.slice(0,12),{cache:'no-cache'});
   if(!response.ok)throw new Error(`Part ${i+1} could not be downloaded (${response.status}).`);
   const bytes=await response.arrayBuffer();
   if(bytes.byteLength!==part.bytes)throw new Error(`Part ${i+1} has an unexpected size.`);
   const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
   if(digest!==part.sha256)throw new Error(`Part ${i+1} failed its integrity check.`);
   chunks.push(bytes);
  }
  link.textContent='Checking expedition…';
  const archive=new Blob(chunks,{type:'application/zip'});
  if(archive.size!==item.bytes)throw new Error('The assembled expedition has an unexpected size.');
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await archive.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==item.sha256)throw new Error('The assembled expedition failed its integrity check.');
  const url=URL.createObjectURL(archive),a=document.createElement('a');a.href=url;a.download=item.file.split('/').pop();document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  link.textContent='Download started';
 }catch(error){link.textContent='Download failed · Retry';link.title=error.message;}
 finally{link.removeAttribute('aria-busy');link.removeAttribute('aria-disabled');setTimeout(()=>{if(link.isConnected)link.textContent=original;},5000);}
}
function updateTopics(){
 const values=[...new Set(all.filter(x=>x.type===kind).flatMap(x=>x.themes||[]))].sort((a,b)=>a.localeCompare(b));
 topicFilter.replaceChildren();const allOption=el(topicFilter,'option','All topics');allOption.value='';
 values.forEach(v=>{const o=el(topicFilter,'option',v);o.value=v;});
 topicFilter.value=values.includes(topic)?topic:'';topic=topicFilter.value;
 filterRow.hidden=kind!=='expedition';
}
function render(){
 if(!all.length)return;
 list.replaceChildren();
 const q=search.value.trim().toLocaleLowerCase();
 const matches=all.filter(x=>x.type===kind&&(!topic||(x.themes||[]).includes(topic))&&(`${x.title} ${x.description} ${x.summary||''} ${(x.themes||[]).join(' ')} ${x.audience||''}`).toLocaleLowerCase().includes(q));
 info.textContent=matches.length?`${matches.length} ${matches.length===1?'supply':'supplies'} shown`:q||topic?'No matches. Clear a filter or try another search.':'No supplies are listed in this collection yet.';
 for(const item of matches)list.append(kind==='expedition'?createExpeditionCard(item):createSimpleCard(item));
}
function setKind(button){
 kind=button.dataset.kind;topic='';
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 heroTitle.innerHTML=kind==='expedition'?'Choose your next<br><em>cosmic supply.</em>':kind==='music'?'Set the mood<br><em>for the mission.</em>':'Give your journey<br><em>a new look.</em>';
 search.value='';search.placeholder='Search '+categoryNames[kind];updateTopics();render();
}
document.querySelectorAll('[data-kind]').forEach(button=>button.addEventListener('click',()=>setKind(button)));
search.addEventListener('input',render);
topicFilter.addEventListener('change',()=>{topic=topicFilter.value;render();});
fetch('./catalog.json?release=refresh-1',{cache:'no-cache'}).then(response=>{if(!response.ok)throw new Error('catalogue request failed');return response.json();}).then(data=>{
 const partPath=/^packages\/expeditions\/parts\/[A-Za-z0-9][\w.-]*$/;
 const safePath=/^packages\/(expeditions|music|themes)\/[A-Za-z0-9][\w.-]*$/;
 if(data.schemaVersion!==1||!Array.isArray(data.items)||!data.items.every(x=>Object.hasOwn(kinds,x.type)&&safePath.test(x.file)&&/^[a-f0-9]{64}$/.test(x.sha256)&&(!x.parts||(Array.isArray(x.parts)&&x.parts.length>1&&x.parts.every(p=>partPath.test(p.file)&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&/^[a-f0-9]{64}$/.test(p.sha256))))))throw new Error('catalogue data invalid');
 all=data.items;updateTopics();render();
}).catch(()=>{info.textContent='Catalogue unavailable. Check your connection and reload.';});
