// A deliberately bad network with a fake clock.
export function world(seed=1,{loss=0,dup=0,min=20,max=80}={}){
  let a=seed>>>0;const rand=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const W={t:1e6,q:[],reg:new Map(),rand,loss,dup,min,max,n:0,sent:0,devices:[]};
  const at=(d,f)=>W.q.push({t:W.t+d,k:W.n++,f});W.at=at;
  W.now=()=>W.t;
  W.run=(ms,step=250,each)=>{const end=W.t+ms;while(W.t<end){const next=Math.min(end,W.t+step);for(;;){W.q.sort((x,y)=>x.t-y.t||x.k-y.k);if(!W.q.length||W.q[0].t>next)break;const e=W.q.shift();W.t=Math.max(W.t,e.t);e.f();}W.t=next;for(const d of W.devices)if(d.awake&&d.room)d.room.tick();each?.();}};
  W.device=()=>{const d={awake:true,online:true,room:null,links:new Set(),inbox:[]};W.devices.push(d);
    const pair=(A,B)=>{const mk=(own,other)=>({own,open:true,send(s){if(!this.open)return;W.sent++;const go=()=>at(W.min+rand()*(W.max-W.min),()=>{const p=this.peer;if(!own.online||!other.online||!p.open)return;if(rand()<W.loss)return;if(!other.awake){return;}p.onmsg?.(s);});go();if(rand()<W.dup)go();},close(){if(!this.open)return;this.open=false;own.links.delete(this);const p=this.peer;at(W.max,()=>{if(p.open&&other.online&&own.online){p.open=false;other.links.delete(p);p.onclose?.();}});}});const x=mk(A,B),y=mk(B,A);x.peer=y;y.peer=x;A.links.add(x);B.links.add(y);return[x,y];};
    d.net={
      claim(id,cb){const h={up:true,d,cb,close(){h.dead=true;if(W.reg.get(id)===h)W.reg.delete(id);},check(){}};at(60,()=>{if(h.dead)return;if(!d.online){h.up=false;return cb.fail();}const o=W.reg.get(id);if(o&&o!==h&&o.d!==d)return cb.taken();W.reg.set(id,h);cb.ok();});d.handles??=[];d.handles.push(h);return h;},
      dial(ids,cb){const h={mine:[],close(){h.dead=true;for(const l of h.mine)if(l.open&&l!==d.room?.link)l.close();}};for(const id of ids)at(80+rand()*200,()=>{const o=W.reg.get(id);if(h.dead||!d.online||!d.awake||!o||!o.d.online||!o.d.awake||o.d===d)return;const[x,y]=pair(d,o.d);h.mine.push(x);o.cb.link(y);cb.link(x);});return h;}};
    d.kill=()=>{d.room=null;for(const l of[...d.links]){l.close();}for(const h of d.handles||[])h.close();};          // page closed or refreshed
    d.offline=()=>{d.online=false;for(const h of d.handles||[]){h.up=false;for(const[k,v]of W.reg)if(v===h)W.reg.delete(k);}};
    d.back=()=>{d.online=true;};
    return d;};
  return W;
}
