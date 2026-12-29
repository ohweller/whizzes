// Flat faces for the neighbors, put together from the colors and parts named in people.js. A 48 by 48 square, cut to a circle.
const HEAD='<ellipse cx="24" cy="24" rx="10.500" ry="12"/>';
// Each cut: what goes behind the head, then what goes in front.
const CUTS={
  bun:['<circle cx="24" cy="7" r="5.500"/><path d="M12.500 25C11 12 17 9 24 9s13 3 11.500 16z"/>','<path d="M13.500 22C13 13 18 10.500 24 10.500S35 13 34.500 22C32 17 28 16 24 15.500 20 16 16 17 13.500 22z"/>'],
  short:['','<path d="M13 22c-2-10 4-14 11-14s13 4 11 14l-1.500-1c0-4-2-6-4-6.500-4 1.500-9 1-12-.5-2 1-3 3-3 7z"/>'],
  curly:['<g><circle cx="13" cy="19" r="6"/><circle cx="35" cy="19" r="6"/><circle cx="16" cy="12" r="6.500"/><circle cx="32" cy="12" r="6.500"/><circle cx="24" cy="9" r="7"/><circle cx="12" cy="26" r="4.500"/><circle cx="36" cy="26" r="4.500"/></g>','<path d="M14 20c1-6 5-8 10-8s9 2 10 8c-3-3-6-4-10-4s-7 1-10 4z"/>'],
  long:['<path d="M10.500 40C9 14 14 8 24 8s15 6 13.500 32z"/>','<path d="M13.500 23C13 14 18 11 24 11s11 3 10.500 12C31 20 27 17 25 13c-2 5-7 7-11.500 10z"/>'],
  bob:['<path d="M10.500 31C9 13 14 8 24 8s15 5 13.500 23c-2 1.500-4 1.500-6 1h-15c-2 .5-4 .5-6-1z"/>','<path d="M13.500 21.500C13 13 18 10.500 24 10.500s11 2.500 10.500 11c-7 .8-14 .8-21 0z"/>'],
  bald:['<path d="M12.500 27c-1.500-3-1.500-6 0-8h23c1.500 2 1.500 5 0 8z"/>',''],
  braids:['<path d="M12.500 25C11 12 16 8 24 8s13 4 11.500 17z"/><g><circle cx="11.500" cy="28" r="3.500"/><circle cx="11" cy="33.500" r="3.200"/><circle cx="11.500" cy="38.500" r="2.800"/><circle cx="36.500" cy="28" r="3.500"/><circle cx="37" cy="33.500" r="3.200"/><circle cx="36.500" cy="38.500" r="2.800"/></g>','<path d="M13.500 22C13 13 18 10.500 24 10.500S35 13 34.500 22c-2-5-6-7-10.500-9.500-4.500 2.500-8.500 4.500-10.500 9.500z"/>'],
  waves:['<path d="M12 21c-4 3-2 6-3 9s0 6 2 8h26c2-2 3-5 2-8s1-6-3-9c0-9-5-13-12-13s-12 4-12 13z"/>','<path d="M13.500 23C12.500 14 17 11 22 10.500c6-.5 12 2.500 12.500 12C31 21 25 19 22 14c-1.500 4-5 7-8.500 9z"/>'],
  scarf:['<path d="M10.500 33C9 13 14 7.500 24 7.500S39 13 37.500 33l-5 6h-17z"/>','<path d="M13.500 25C12 14 17 10 24 10s12 4 10.500 15c-1-7-4-10-10.500-10s-9.500 3-10.500 10z"/>'],
  cap:['<path d="M12.500 26c-1.500-3-1-6 0-8h23c1 2 1.500 5 0 8z"/>','<path d="M13 19c0-8 5-11 11-11s11 3 11 11z" fill="#C8453B"/><path d="M12 19.500c4-2.500 20-2.500 27.500 0 1 1.500 0 2.500-1.500 2.500H14c-2 0-2.500-1-2-2.500z" fill="#A5352D"/>']};
const EXTRA={
  glasses:'<g fill="none" stroke="#3A3F47" stroke-width="1.300"><circle cx="19.500" cy="25" r="3.700"/><circle cx="28.500" cy="25" r="3.700"/><path d="M23.200 24.600h1.600"/></g>',
  mustache:h=>`<path d="M24 29.200c-2-1.500-5.500-.8-6.500 1.800 2.500.8 5 .5 6.500-.6 1.500 1.100 4 1.400 6.500.6-1-2.600-4.500-3.300-6.500-1.800z" fill="${h}"/>`,
  freckles:'<g fill="#8A4B2A" opacity=".45"><circle cx="17" cy="29" r=".7"/><circle cx="19" cy="30" r=".7"/><circle cx="29" cy="30" r=".7"/><circle cx="31" cy="29" r=".7"/></g>',
  earrings:'<circle cx="13.300" cy="30" r="1.500" fill="#F2B632"/><circle cx="34.700" cy="30" r="1.500" fill="#F2B632"/>',
  brows:h=>`<path d="M16.800 20.800q2.600-1.800 5-.4M26.200 20.400q2.400-1.400 5 .4" fill="none" stroke="${h}" stroke-width="1.500" stroke-linecap="round"/>`};
const BEARD=h=>`<path d="M13.600 25c.5 8 4 13.500 10.400 13.500S33.900 33 34.400 25c-1.500 3-3 4-5 4-2.500-.8-8.300-.8-10.800 0-2 0-3.500-1-5-4z" fill="${h}"/>`;
export function portrait(p,size=40,cls=''){const f=p.face,x=f.extras||[],[back,front]=CUTS[f.cut]||CUTS.short,add=k=>typeof EXTRA[k]==='function'?EXTRA[k](f.hair):EXTRA[k]||'';
  const inside=p.svg||f.svg||`<rect width="48" height="48" fill="${f.bg}"/><g fill="${f.hair}">${back}</g><path d="M4 50c1-9 8-12 20-12s19 3 20 12z" fill="${f.shirt}"/><path d="M19.500 32h9v7c-2 3-7 3-9 0z" fill="${f.skin}"/><path d="M19.500 34.500c3 2.500 6 2.500 9 0v2.500c-3 2-6 2-9 0z" opacity=".15"/><g fill="${f.skin}"><circle cx="13.500" cy="25.500" r="2.300"/><circle cx="34.500" cy="25.500" r="2.300"/>${HEAD}</g>${x.includes('beard')?BEARD(f.hair):''}<g fill="${f.hair}">${front}</g><g fill="#E9785F" opacity=".35"><circle cx="17.500" cy="28.700" r="2.200"/><circle cx="30.500" cy="28.700" r="2.200"/></g><g fill="#2A2320"><circle cx="19.700" cy="25" r="1.500"/><circle cx="28.300" cy="25" r="1.500"/></g><path d="M20.500 31.500q3.500 3 7 0" fill="none" stroke="${x.includes('beard')?'#F7E3D3':'#7A3328'}" stroke-width="1.500" stroke-linecap="round"/>${x.filter(k=>k!=='beard').map(add).join('')}`;
  return`<svg class="nface ${cls}" style="--n:${size}px" viewBox="0 0 48 48" aria-hidden="true">${inside}</svg>`;}
