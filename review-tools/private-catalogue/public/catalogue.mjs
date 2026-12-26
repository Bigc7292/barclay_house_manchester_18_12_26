import {validateCatalogue,labels,available,filterEntries} from './catalogue-policy.mjs';
const cards=document.querySelector('#cards'), counts=document.querySelector('#counts'), results=document.querySelector('#results'), search=document.querySelector('#search'), filter=document.querySelector('#filter');
const el=(name,text,cls)=>{const e=document.createElement(name);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
function link(text,route){const a=el('a',text);a.href=route;a.rel='noopener';return a}
async function main(){
 const req=await fetch('./catalogue.json',{cache:'no-store'});if(!req.ok)throw Error('Catalogue request failed');
 const j=validateCatalogue(await req.json());const actual=j.entries.filter(available).length;
 counts.textContent=`${j.entries.length} generic placeholders · ${actual} verified preview links · 0 approved production releases`;
 const draw=()=>{cards.replaceChildren();const rows=filterEntries(j,{search:search.value,state:filter.value});results.textContent=`${rows.length} layout${rows.length===1?'':'s'}`;
  for(const e of rows){
   const c=el('article',null,'card');c.append(el('h2',e.title),el('span','Protection probe — placeholder','pill'),el('p',e.notes));
   if(e.preview)c.append(el('p','Scope: '+e.preview.scope));
   if(!e.preview)c.append(el('p','Review link not yet verified.'));
   const links=el('div',null,'links');links.append(e.preview?link(e.preview.kind==='native-limited'?'Open limited native review':'Open visual review',e.preview.route):el('span','Preview pending','disabled'));
   links.append(e.plan?link('Approved coloured plan',e.plan.route):el('span','Coloured plan pending','disabled'));
   c.append(links);cards.append(c);
  }
 };
 search.addEventListener('input',draw);filter.addEventListener('change',draw);draw();
}
main().catch(()=>{counts.textContent='Review unavailable — invalid or unverified catalogue';cards.replaceChildren(el('p','No model or plan link can be opened until the catalogue passes verification.','error'))});
