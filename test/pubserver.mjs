// A signalling server that behaves like the public PeerJS one:  node test/pubserver.mjs PORT
// The same device taking back an id gets OPEN, and its older connection gets ID-TAKEN and is closed. Another device gets ID-TAKEN.
// Anyone who writes to themselves is cut off.
import {WebSocketServer} from 'ws';
const all=new Map(),say=(w,m)=>{try{w.send(JSON.stringify(m));}catch{}};
new WebSocketServer({host:'127.0.0.1',port:+process.argv[2]}).on('connection',(w,req)=>{
  const q=new URL(req.url,'http://x').searchParams,id=q.get('id'),token=q.get('token'),old=all.get(id);
  if(old&&old.token!==token){say(w,{type:'ID-TAKEN',payload:{msg:'ID is taken'}});return w.close();}
  if(old){say(old.w,{type:'ID-TAKEN',payload:{msg:'ID is taken'}});old.w.close();console.log('takeback',id);}
  all.set(id,{w,token});say(w,{type:'OPEN'});
  w.on('message',s=>{let m;try{m=JSON.parse(s);}catch{return;}if(m.type==='HEARTBEAT')return;if(m.dst===id){console.log('self',id);return w.close();}
    const to=all.get(m.dst);if(to)say(to.w,{...m,src:id});else if(m.type==='OFFER')setTimeout(()=>say(w,{type:'EXPIRE',src:m.dst,dst:id}),5000);});
  w.on('close',()=>{if(all.get(id)?.w===w)all.delete(id);});});
