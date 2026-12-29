import {symbols} from './chipart.js';
// Looks only: themes, chip sets and chip shapes. A chip set is a whole look: its own symbols, material and colours (chipart.js, style.css). Saved on each phone, never part of the rules.
export const THEMES=[['day','Summer','#8CC4E2','#93B57C'],['dawn','Sunrise','#F3B7A0','#8FA07A'],['sea','Fall','#A9CDDD','#D9B45C'],['rose','Snow day','#AFCBE0','#F6FAFC'],['night','Starry night','#0E1A30','#2F5146'],['pine','Deep forest','#16302A','#2F5B45']];
export const CHIPSETS=[['bold','Trail signs','Plain shapes, strong contrast'],['wood','Whittled','Forest animals in stained wood'],['pins','Camp pins','Enamel and gold camping gear'],['night','Night glow','Sky and weather in lights'],['gems','Gems','A different cut for every color'],['paper','Cut paper','Layers of autumn leaves']];
export const SHAPES=[['pebble','Pebble'],['round','Round'],['tile','Tile']];
const pick=(L,v)=>L.some(x=>x[0]===v)?v:L[0][0];
// The chip symbols of one set, put in the page: the set in use as #i-w, the samples in Settings as #wood-w.
const fillSet=(set,id)=>{document.querySelector('#chipset').insertAdjacentHTML(id==='i'?'afterbegin':'beforeend',symbols(set,id));};
export function wearLook(set,el=document.body){const chips=pick(CHIPSETS,set.chips);if(el.dataset.chips!==chips){for(const s of document.querySelectorAll('#chipset>[id^="i-"]'))s.remove();fillSet(chips,'i');}
  el.dataset.theme=pick(THEMES,set.theme);el.dataset.chips=chips;el.dataset.shape=pick(SHAPES,set.shape);}
export function looksHTML(set,chip){if(!document.querySelector('#wood-w'))for(const[k]of CHIPSETS)fillSet(k,k);
  const on=(L,k,v)=>{const y=pick(L,set[k])===v;return`class="th ${y?'on':''}" aria-pressed="${y}"`;};
  return`<h3>Theme</h3><div class="themes">${THEMES.map(([k,t,a,b])=>`<button data-a="look:theme:${k}" ${on(THEMES,'theme',k)}><i style="background:linear-gradient(${a} 50%,${b} 50%)"></i>${t}</button>`).join('')}</div>
  <h3>Chip set</h3><div class="themes">${CHIPSETS.map(([k,t])=>`<button data-a="look:chips:${k}" ${on(CHIPSETS,'chips',k).replace('"th ','"th tall ')}><span class="demo four" data-chips="${k}" aria-hidden="true">${['w1','o1','g2','b1','r2','y1','p1','k1'].map(c=>chip(c,30).replace('#i-',`#${k}-`)).join('')}</span>${t}</button>`).join('')}</div>
  <h3>Chip shape</h3><div class="themes three">${SHAPES.map(([k,t])=>`<button data-a="look:shape:${k}" ${on(SHAPES,'shape',k).replace('"th ','"th tall ')}><span class="demo" data-shape="${k}" aria-hidden="true">${chip('g1',30)}</span>${t}</button>`).join('')}</div>`;}
export const setLook=(set,k,v)=>{const L={theme:THEMES,chips:CHIPSETS,shape:SHAPES}[k];if(L)set[k]=pick(L,v);};
