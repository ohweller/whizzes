// A player's icon: one or two letters on one of ten colors. Phones send it as a short string such as "AB:3".
export const COLORS=[['Gold brown','#945A05'],['Green','#2F6B52'],['Purple','#6A4C9C'],['Red','#B5432A'],['Blue','#2B6C93'],['Pink','#B8297A'],['Navy','#2A3F9E'],['Olive','#66700F'],['Dark brown','#5E3A28'],['Plum','#7A1746']];
// Letters and digits of any alphabet, but no emoji, marks or invisible letters.
export const cleanTag=s=>String(s??'').slice(0,40).normalize('NFC').toUpperCase().normalize('NFC').replace(/[^\p{L}\p{N}]|[\u{10000}-\u{10ffff}\u115f\u1160\u3164\uffa0]/gu,'').slice(0,2);
export const firstTag=name=>cleanTag(name).slice(0,1)||'?';
export const makeLook=(tag,name,c)=>`${cleanTag(tag)||firstTag(name)}:${c}`;
export const readLook=v=>{const m=typeof v==='string'&&v.length<=4&&/^([^:]{1,2}):(\d)$/.exec(v);return m&&cleanTag(m[1])===m[1]?{t:m[1],c:+m[2]}:null;};
export const cleanLook=v=>readLook(v)?v:null;
// Who wears what, by seat. The earliest seat keeps a color two players want; then the others, then bots, get the next free one.
export function wear(seats){const L=seats.map(s=>s.bot?null:readLook(s.look)),out=L.map((l,i)=>({t:l?.t||firstTag(seats[i].name),c:-1})),used=new Set();
  L.forEach((l,i)=>{if(l&&!used.has(l.c))used.add(out[i].c=l.c);});
  const free=(i,from)=>{let c=from%COLORS.length;while(used.has(c))c=(c+1)%COLORS.length;used.add(out[i].c=c);};
  for(const bots of[false,true])out.forEach((o,i)=>{if(o.c<0&&!!seats[i].bot===bots)free(i,L[i]?L[i].c:i);});return out;}
