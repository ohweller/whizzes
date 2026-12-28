// Chip art: every set draws its own nine symbols. All of it is original to this game.
// One <symbol> per chip holds a group per set; the look in use shows its group through a CSS variable (--v0, --v1 ...),
// so a set switches with the data-chips attribute alone. Colours come from CSS variables too: --f symbol, --c chip colour, --ac accent.
const star=(cx,cy,n,R,r,rot=-90,span=360)=>'M'+Array.from({length:n*2+(span<360?1:0)},(_,i)=>{const a=(rot+i*span/(n*2))*Math.PI/180,q=i%2?r:R;return(cx+q*Math.cos(a)).toFixed(1)+' '+(cy+q*Math.sin(a)).toFixed(1);}).join('L')+'z';
const P=(d,c='')=>`<path ${c?`class="${c}" `:''}d="${d}"/>`,C=(x,y,r,c='')=>`<circle ${c?`class="${c}" `:''}cx="${x}" cy="${y}" r="${r}"/>`,E=(x,y,rx,ry,c='',rot=0)=>`<ellipse ${c?`class="${c}" `:''}cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${rot?` transform="rotate(${rot} ${x} ${y})"`:''}/>`,U=(k,c='')=>`<use ${c?`class="${c}" `:''}href="#p-${k}"/>`;
const RIBS='M17.500 12.500Q9 28 16.500 43.500M30.500 12.500Q39 28 31.500 43.500';
// Locoweed: a spire of blossoms on a stem, shared by the sets and dressed by each
const SPIRE=`<g id="p-t">${C(24,7.5,5.5)}${C(17.5,16,7)}${C(30.5,16,7)}${C(13,27,8)}${C(35,27,8)}${C(24,26,9)}${P('M22.500 33h3v13.500h-3zM24 43c-6 2.500-11 .5-13.500-4 6-2 11 0 13.500 4zm0 0c6 2.500 11 .5 13.500-4-6-2-11 0-13.500 4z')}</g>`;
export const SETS={
  // Trail signs: the plain cut shapes, with a heavy outline
  bold:{w:U('w'),o:U('o'),g:U('g'),b:U('b'),r:U('r'),y:U('y'),p:U('p'),k:U('k'),
    t:P('M24 24C11 27 1 17 3 3c14-2 24 8 21 21 3-13 13-23 21-21 2 14-8 24-21 21 13 3 23 13 21 21-14 2-24-8-21-21-3 13-13 23-21 21C1 31 11 21 24 24z')+C(24,24,14)},
  // Whittled: forest animals inlaid in stained wood
  wood:{
    w:`<g transform="translate(0 -20) scale(1 1.5)">${P(star(24,40,9,22.5,15.5,180,180))}</g>`+P('M4 36h40a3 3 0 0 1 3 3c0 4.500-9 7.500-23 7.500S1 43.500 1 39a3 3 0 0 1 3-3z')+C(42.5,40.5,1.3,'zc'),
    o:U('o')+P(RIBS,'zr'),
    g:E(24,27,14.5,16)+E(24,7.5,5.2,6.5)+E(8.5,15.5,6.5,3.8,'',38)+E(39.5,15.5,6.5,3.8,'',-38)+E(9.5,40,6,3.6,'',-38)+E(38.5,40,6,3.6,'',38)+P('M22 42l2 5.500 2-5.500z')+E(24,27,10.5,12,'zr'),
    b:P('M2 25C8 9 30 8 38 20l8-8c-2 8-2 18 0 26l-8-8C30 42 8 41 2 25zM17 12.500l10-8 3 9z')+C(9.5,22,1.9,'zc')+P('M15 17c3 5 3 11 0 16','zr'),
    r:P('M24 45.500C17 40 5 33 4.500 22L7 2.500l12 9.500q5-1.500 10 0l12-9.500L43.500 22C43 33 31 40 24 45.500z')+P('M9.500 8.500l6 4.500-5.500 4zM38.500 8.500l-6 4.500 5.500 4z','zk')+P('M21.300 40h5.400L24 43.500z','zc'),
    y:P('M10.500 2.500l8 5.500q5.500-1.500 11 0l8-5.500c3 7 3 15 2 23 0 12-7 20-15.500 20S8.500 38 8.500 26c-1-8-1-16 2-23.500z')+C(17.5,14.5,3.9,'zc')+C(30.5,14.5,3.9,'zc')+C(17.5,14.5,1.7)+C(30.500,14.5,1.7)+P('M22.200 17.500h3.600L24 21z','zc'),
    p:E(16,12.5,5.2,12,'',-9)+E(32,12.5,5.2,12,'',9)+E(24,32.5,14.5,13)+E(16,12.5,2,8,'zk',-9)+E(32,12.5,2,8,'zk',9),
    k:C(24,28,17.5)+C(9.5,11.5,6.8)+C(38.5,11.5,6.8)+C(9.5,11.5,3,'zk')+C(38.5,11.5,3,'zk'),
    t:U('t')},
  // Camp pins: cream enamel gear with gold lines
  pins:{
    w:P('M24 1.500c2 9 14 14 14 27a14 13.500 0 0 1-28 0c0-7 4-10 6-16 3 2 4 4 5 7 2-6 2-12 3-18z')+P('M7 41.500l33 5 1-3.500-33-5zM41 41.500l-33 5-1-3.500 33-5z','za'),
    o:U('o')+P(RIBS,'zs'),
    g:P('M24 6l22 37H2z')+P('M21 1.500l3 4.500 3-4.500','zs')+P('M24 35l4.500 8h-9z','zc'),
    b:P('M11 11h24v26a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6zM35 17h3.500a6.500 6.500 0 0 1 6.500 6.500v2a6.500 6.500 0 0 1-6.500 6.500H35v-4h3a2.800 2.800 0 0 0 2.800-2.800v-1.400A2.800 2.800 0 0 0 38 21h-3z')+P('M17 7c-2-2 2-3 0-5.500M27 7c-2-2 2-3 0-5.500','zs'),
    r:P('M15.500 11C15.500 0 32.500 0 32.500 11','zs')+P('M13.500 15h21l-1.500 22H15z')+P('M16 9.500h16l3 5.500H13zM12 37h24v7.500H12z','za'),
    y:C(24,27.5,17)+C(24,5.5,3.3,'zs')+C(24,27.5,12.8,'zs'),
    p:P('M16 4h15l1.500 15.500c6 1.500 13.500 4 14.500 12.500V38H14V9a5 5 0 0 1 2-5z')+P('M13 39h35v5.500H13z','za')+P('M27 9.500h4.500M27.500 14.500H32','zs'),
    k:P('M8.500 25C3 3 45 3 39.500 25','zs')+P('M6 23h36v13a9 9 0 0 1-9 9H15a9 9 0 0 1-9-9z')+P('M8 22q16-10 32 0z','za')+C(24,13.5,2.6,'za'),
    t:U('t')},
  // Night glow: sky and weather drawn in light
  night:{
    w:P('M30.500 2L9 27h12l-5 19 23-27H26.500z','zn'),
    o:U('o','zn')+P(RIBS,'zo'),
    g:C(21,28,13,'zn')+P('M30 17.500L45 3M35 25l11-9M22.500 12L33 2','zo'),
    b:P('M12.500 31a8.500 8.500 0 0 1 .5-17 11.500 11.500 0 0 1 22-2 9.500 9.500 0 0 1 1 19z','zn')+P('M14 37l-2 6.500M24.500 37l-2 6.500M35 37l-2 6.500','zo'),
    r:C(24,24,12.5,'zn')+E(24,24,23,6.5,'zo',-20),
    y:C(24,24,12,'zn')+P('M24 2v5M24 41v5M2 24h5M41 24h5M8.500 8.500L12 12M36 36l3.500 3.500M39.500 8.500L36 12M12 36l-3.500 3.500','zo'),
    p:P('M28 3.500A20.500 20.500 0 1 0 44.500 30 16.500 16.500 0 0 1 28 3.500z','zn')+P(star(38.5,12,4,6,2)),
    k:P('M8 14L25 4l15 12 2 20-19 8L6 33z','zo')+C(8,14,3)+C(25,4,2.4)+C(40,16,3.2)+C(42,36,2.4)+C(23,44,3)+C(6,33,2.2),
    t:U('t','zn')},
};
export const ORDER=Object.keys(SETS);
export const CHIPSYMS=SPIRE+'wogbrypkt'.split('').map(k=>`<symbol id="i-${k}" viewBox="0 0 48 48">${ORDER.map((s,i)=>`<g class="v${i}">${SETS[s][k]}</g>`).join('')}</symbol>`).join('\n');
