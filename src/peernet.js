/*! Phone-to-phone links use PeerJS, copyright (c) 2015 Michelle Bu and Eric Zhang, MIT licence. Full text: licenses/peerjs-and-its-parts.txt */
// The real network behind room.js: phones find each other through a PeerJS signalling server, then talk directly.
//   claim(id,{ok,taken,fail,link,twin}) -> {up,close(),check()}     dial(ids,{link,fail}) -> {close()}
// Promise to room.js: once something is closed, nothing more is ever heard from it.
const newPeer=(...a)=>new(require('peerjs').Peer)(...a); // PeerJS starts up at the first use, so playing alone never pays for it
const FLUSH=300;       // a closed link lives this much longer, so its last message gets out
const OPEN_WAIT=12000; // give up on a link that hasn't opened by then
const SIGN_WAIT=9000;  // give up on signing in to the signalling server
const QUIET=60000;     // an unused guest peer is put away after this
const rnd=()=>Array.from(crypto.getRandomValues(new Uint8Array(15)),b=>(b%36).toString(36)).join('');
// The same for every visit from this device: it proves to the signalling server that an id is ours after a refresh.
export function deviceToken(key='whizzes.token'){try{let t=localStorage.getItem(key);if(!/^\w{10,40}$/.test(t||'')){t=rnd();localStorage.setItem(key,t);}return t;}catch{return rnd();}}

/* ---- one link to one phone ---- */
function wrap(c,all){
  let live=true;const l={onmsg:null,onclose:null,
    get open(){return live&&c.open;},
    send(s){if(live&&c.open)c.send(s);},
    close(){if(!live)return;live=false;all.delete(l);setTimeout(()=>c.close(),FLUSH);}};
  const end=()=>{if(!live)return;live=false;all.delete(l);c.close();l.onclose?.();};
  c.on('data',d=>{if(live&&typeof d==='string')l.onmsg?.(d);});c.on('close',end);all.add(l);return l;}
// Waits for a connection to open. Whatever happens it is either handed over or closed.
function opening(c,half,all,got){
  let over=false;const stop=()=>{if(over)return;over=true;half.delete(stop);clearTimeout(t);c.close();};
  const t=setTimeout(stop,OPEN_WAIT);half.add(stop);
  c.on('open',()=>{if(over)return;over=true;half.delete(stop);clearTimeout(t);got(wrap(c,all));});c.on('error',stop);return stop;}

/* ---- one sign-in to the signalling server. Losing it never touches links that are already open ---- */
function station(id,opts,on,lazy){
  const peer=newPeer(id,opts),links=new Set(),half=new Set();let dead=false,ever=false,up=false,tries=0,refused=0,retry=0,watch=0,ping=0,began=0,echoes=false,why='';
  const me={links,get up(){return up;},get dead(){return dead;},
    // Is the sign-in still real? A phone that slept can hold a dead socket without knowing it.
    check(){if(dead)return;if(!up){if(retry){clearTimeout(retry);retry=0;}again();return;}
      if(ping)return;if(!echoes)return peer.disconnect();say();ping=setTimeout(()=>{ping=0;peer.disconnect();},2500);},
    dial(to,got){const c=peer.connect(to,{serialization:'raw',reliable:true});return c?opening(c,half,links,got):()=>{};},
    close(){if(dead)return;dead=true;up=false;clearTimeout(retry);clearTimeout(ping);clearInterval(watch);for(const s of[...half])s();
      const had=[...links];for(const l of had)l.close(); // each by hand: PeerJS's own destroy() skips every second link to the same phone
      peer.disconnect();setTimeout(()=>peer.destroy(),had.length?FLUSH+50:0);}};
  // A note to ourselves through the server. It only comes back if the server has us signed in under this id.
  // Only for a server of our own (the older `peer` package stays silent on a take-back). The public service always answers
  // OPEN or ID-TAKEN, and hangs up on anyone who writes to themselves, so it must never get one.
  const own=/^(127\.0\.0\.1|localhost)$/.test(opts.host||''),say=()=>own&&peer.socket.send({type:'CANDIDATE',dst:id,payload:{echo:1}});
  const ready=()=>{if(dead||up)return;up=ever=true;tries=refused=0;peer._lastServerId=id;clearInterval(watch);if(!echoes)say();on.up?.();};
  const lost=w=>{if(dead)return;clearInterval(watch);clearTimeout(ping);ping=0;const was=up;up=false;
    if(!ever||peer.destroyed||w==='taken'&&++refused>3){me.close();return w==='taken'?on.taken?.():on.fail?.();}
    if(!lazy&&!retry)retry=setTimeout(()=>{retry=0;again();},was?200:Math.min(8000,700*2**tries++)*(.8+Math.random()*.4));};
  // The server says OPEN to a new id, but says nothing at all when a device takes back an id it still holds. So ask.
  const look=()=>{began=Date.now();clearInterval(watch);watch=setInterval(()=>{const t=Date.now()-began;
    if(t>SIGN_WAIT){clearInterval(watch);ever?peer.disconnect():lost('slow');}else if(t>600)say();},400);};
  const again=()=>{if(dead||peer.destroyed||!peer.disconnected)return;peer.reconnect();look();};
  peer.on('open',ready);
  peer.socket.on('message',m=>{if(m?.src===id&&m.payload?.echo){echoes=true;clearTimeout(ping);ping=0;ready();}});
  peer.on('connection',c=>{if(dead||!on.link)return c.close();opening(c,half,links,l=>dead?l.close():on.link(l));});
  peer.on('error',e=>{if(e.type==='unavailable-id')why='taken';}); // the rest end in 'disconnected', or are about one link only
  peer.on('disconnected',()=>{const w=why;why='';lost(w);});
  look();return me;}

export function peerNet({token=deviceToken(),...server}={}){
  const opts={debug:0,...server,token},hosts=new Map(),dials=new Set(),inst=rnd();let guest=null,idle=0;
  // Two tabs on one phone share a token, so the server can't tell them apart. The newer tab tells the older one.
  let bc=null;try{bc=new BroadcastChannel('whizzes-net');bc.onmessage=e=>{if(e.data?.inst!==inst)hosts.get(e.data?.id)?.twin();};}catch{}
  const rest=()=>{clearTimeout(idle);idle=setTimeout(()=>{if(!guest)return;if(dials.size||guest.links.size)return rest();guest.close();guest=null;},QUIET);};
  // Every dial shares one guest peer. It signs in again only when there is somebody to call.
  const caller=()=>{if(guest&&!guest.dead){if(!guest.up)guest.check();return guest;}
    const g=guest=station('whizzes1-g-'+rnd(),opts,{up(){for(const d of[...dials])d.go(g);},fail(){if(guest===g)guest=null;for(const d of[...dials])d.fail();}},true);return g;};
  const net={
    claim(id,cb){let shut=false,first=true;
      const s=station(id,opts,{up(){if(shut||!first)return;first=false;try{bc?.postMessage({id,inst});}catch{}cb.ok();},taken(){if(!shut)cb.taken();},fail(){if(!shut)cb.fail();},link(l){shut?l.close():cb.link(l);}});
      const h={get up(){return s.up;},
        close(){if(shut)return;shut=true;if(hosts.get(id)===h)hosts.delete(id);s.close();},
        check(){if(shut||s.dead)return false;s.check();return true;}, // true: it will sign in again by itself
        twin(){if(!shut)cb.twin?.();}};
      hosts.set(id,h);return h;},
    dial(ids,cb){let shut=false,done=false;const mine=new Set(),stops=[];
      const d={go(g){if(shut||done)return;done=true;clearTimeout(slow);for(const id of ids)if(!hosts.has(id))stops.push(g.dial(id,l=>{if(shut)return l.close();mine.add(l);cb.link(l);}));},
        fail(){if(shut||done)return;done=true;clearTimeout(slow);cb.fail();}};
      const slow=setTimeout(()=>d.fail(),5000);dials.add(d);const g=caller();if(g.up)queueMicrotask(()=>d.go(g));rest();
      return{close(){if(shut)return;shut=true;clearTimeout(slow);dials.delete(d);for(const s of stops)s();for(const l of mine)l.close();mine.clear();rest();}};},
    check(){for(const h of hosts.values())h.check();},
    close(){removeEventListener('online',net.check);bc?.close();clearTimeout(idle);for(const h of[...hosts.values()])h.close();guest?.close();guest=null;},
    stats(){return{hosts:hosts.size,guest:!!guest,guestLinks:guest?.links.size||0,dials:dials.size};}};
  addEventListener('online',net.check);
  return net;}
