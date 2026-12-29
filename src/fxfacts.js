// The bridge between the game and fx.js: turns the state on this screen into plain facts for my own seat.
// Only things the player can already see go in here. Rivals and the order of the bag never do.
import * as E from './engine.js';
import {TRACK} from './data.js';
import {fx} from './fx.js';
const FAR=20; // a pot must reach this space, and be your furthest yet, to count as a big one
/** After every render. m: my player, need: the round whose results are due. */
export function fxSync(S,set,m,need,seat){try{
  const g=S.screen==='game'?S.g:null,o={sound:set.sound,motion:set.motion,fast:quickFx(set),screen:S.screen};if(!g){fx.sync(o);return;}
  // A phone on the table belongs to nobody, so only the sounds for everyone play. Each seat starts its own list of facts.
  if(seat==='t'){fx.sync({...o,game:g.gid+'t',round:g.round,last:E.isFinal(g),dice:document.querySelector('.dice,.srow')?need+(document.querySelector('.cube.idle')?'wait':document.querySelector('.dice')?'die':'st'+S.di):null,intro:S.intro,over:g.phase==='over'&&S.res>=need,won:!!g.winners?.some(i=>!g.players[i].bot)});return;}
  const live=need===g.round&&g.phase!=='over',rep=(live?m.rep:m.lastRep)||[],boom=live?m.boom:m.lastBoom,die=rep.find(r=>r.k==='die'&&!r.by),at=live?E.score(m):m.lastScore,over=g.phase==='over',q=over?{...m,pot:m.lastPot||[]}:m;
  fx.sync({...o,game:g.gid+(seat??''),round:g.round,last:E.isFinal(g),dice:S.anim?null:document.querySelector('.dice,.srow')?need+(document.querySelector('.cube.idle')?'wait':document.querySelector('.dice')?'die':'st'+S.di):null,intro:S.intro,push:m.rats,rubies:m.rubies,drawn:m.drawN||0,boom:!!m.boom,out:m.st==='out'&&!m.boom,white:E.whiteSum(q),room:E.limit(g,q)-E.heat(g,q),risk:g.phase==='draw'&&m.st==='draw'?E.fizzleChance(g,m):0,
    result:S.res<need?{round:need,die:die?.f,ruby:rep.some(r=>r.ruby)||die?.f==='ruby',big:!boom&&at>=FAR&&(m.tally?.log||[]).slice(0,need-1).every(l=>l[0]<at)}:null,over:over&&S.res>=need,won:!!g.winners?.includes(m.id)});}catch(e){console.warn('fx',e);}}
/** My chip has just been shown. before: where my pot stood until then. */
export function fxDraw(g,p,c,before,set){const q=g.phase==='over'?{...p,pot:p.lastPot||[]}:p,d=p.pos-before,land=stillFx(set)||d<=0?0:Math.min(1300,170*d+120)*(quickFx(set)?.5:1);
  fx.play(p.boom?'fizzle':'draw',{colour:c[0],value:+c[1],big:+c[1]>=4,heat:E.heat(g,q),room:E.limit(g,q)-E.heat(g,q),land});
  if(d>0&&!p.boom&&TRACK[E.score(p)].ruby)fx.play('rubyspace',{delay:land});}
/** True when nothing should glide or hop: turned off here, or by the phone. */
export const stillFx=set=>set.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Calm and Off also shorten each draw. */
export const quickFx=set=>set.motion!=='full'||stillFx(set);
export const quietNote=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'<p class="note">Your phone asks for less motion, so animations stay off.</p>':'';
