// Turns the simulator's result files into src/tipsdata.js, and keeps a zipped copy of them for the test.
// node tools/make-tips.mjs [folder with the tables]
import fs from 'node:fs';import zlib from 'node:zlib';
const from=process.argv[2]||'/home/claude/whizzes-sim/sim/results/tables',keep=new URL('../test/tips-results/',import.meta.url),SETS=['1','2','3','4'];
const read=f=>{const t=fs.readFileSync(`${from}/${f}`,'utf8');fs.writeFileSync(new URL(f+'.gz',keep),zlib.gzipSync(t,{level:9}));return t;};
const lines=f=>read(f).trim().split('\n').map(l=>JSON.parse(l));
const buys={},values={},games=new Set(),players=new Set();
for(const s of SETS){
  buys[s]={};values[s]={};
  for(const x of lines(`f_casual_${s}.json`)){
    if(x.set!==s)throw Error('wrong set');games.add(x.games);players.add(x.players);
    // [chips, wins over nothing, margin, points, margin, wins against the best buy, margin, ...]. ~ = too close to the best buy to call.
    const best=x.buys.find(b=>b[0]===x.best),rest=x.buys.filter(b=>b!==best&&b[0]!=='nothing'),tie=b=>b[5]+b[6]>=0;
    const L=[best,...rest.filter(tie).sort((a,b)=>b[1]-a[1]),...rest.filter(b=>!tie(b)).sort((a,b)=>b[1]-a[1])].slice(0,Math.max(10,1+rest.filter(tie).length));
    (buys[s][x.round]??={})[x.coins]=L.map((b,i)=>b[0]+' '+ +b[1].toFixed(1)+(i&&tie(b)?'~':'')).join('|');
  }
  for(const x of lines(`v_casual_${s}.json`))(values[s][x.chip]??=Array(8).fill(null))[x.round-1]=+x.all[1].toFixed(1);
}
if(games.size>1||players.size>1||!players.has(4))throw Error('The files do not all use the same number of games and 4 players');
// One habit changed at a time, in whole games: [wins per 100 games gained, margin, games].
const PICK={brave:['stop.json','gain','gain-0.6'],timid:['stop.json','risk','risk0.12'],third:['stop.json','risk','risk0.36'],start:['stop.json','rubies','start_only'],refill:['stop.json','rubies','flask_then_start'],lateflask:['stop2.json','flask2','flask0w2_r6-9'],points:['stop.json','fizzle','always_points'],shop6:['stop.json','fizzle','shop_to6']};
const J={'stop.json':JSON.parse(read('stop.json')),'stop2.json':JSON.parse(read('stop2.json'))},habits={};
for(const[id,[f,group,name]]of Object.entries(PICK)){habits[id]={};for(const s of SETS){const x=J[f].find(x=>x.set===s&&x.group===group&&x.name===name);if(!x||x.players!==4||x.events)throw Error(`No ${name} for set ${s}`);habits[id][s]=[x.dWin,x.dWinMargin,x.games];}}
const rows=o=>'{\n'+Object.entries(o).map(([s,v])=>`  ${s}:${JSON.stringify(v)}`).join(',\n')+'\n}';
fs.writeFileSync(new URL('../src/tipsdata.js',import.meta.url),`// Made by tools/make-tips.mjs from the simulator's result files. Do not edit by hand.
// 4 players, 9 rounds, no event cards or tubes, chip Sets 1 to 4.
export const BUY_GAMES=${[...games][0]};
// Set, round, coins: buys with the wins they add in 100 games over buying nothing. The best is first. ~ = too close to it to call.
export const BUYS=${rows(buys)};
// Wins in 100 that one chip adds when bought alone, in rounds 1 to 8.
export const VALUES=${rows(values)};
// Whole games with one habit changed: wins in 100 gained or lost, its margin of error, games played.
export const HABITS=${rows(habits)};
`);
console.log('tipsdata.js',fs.statSync(new URL('../src/tipsdata.js',import.meta.url)).size);
