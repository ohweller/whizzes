// Keeps this phone on the newest version, and the game working with no internet (with sw.js in the root).
// Every build has its own number in the page. We fetch the page again now and then and compare: a different number is a new version.
// Opened as a file or inside another page none of this runs, and nothing complains.
const EVERY=15*6e4,GAP=15000;
const ses={get(k){try{return sessionStorage.getItem('whizzes.'+k);}catch{return null;}},set(k,v){try{sessionStorage.setItem('whizzes.'+k,v);return true;}catch{return false;}},del(k){try{sessionStorage.removeItem('whizzes.'+k);}catch{}}};
export const newer=(a,b)=>{const n=s=>String(s).split('.').map(x=>parseInt(x)||0),x=n(a),y=n(b);for(let i=0;i<Math.max(x.length,y.length);i++)if((x[i]||0)!==(y[i]||0))return(x[i]||0)>(y[i]||0);return false;};
export function fresh(U){ // U: atHome() may refresh by itself, may() may offer to, playing(), save(), render()
  const BUILD=document.querySelector('meta[name=build]')?.content||'';let alone=false;try{alone=self===top;}catch{}
  const on=alone&&!!BUILD&&/^https?:$/.test(location.protocol);let ready='',down=false,last=-1e9,going=false,wait=0,color='',job=null;
  const search=()=>{const q=new URLSearchParams(location.search);q.delete('v');const s=String(q);return s&&'?'+s;};
  const newest=async any=>{const stop=new AbortController(),t=setTimeout(()=>stop.abort(),20000);
    try{const r=await fetch(location.pathname+(any?'?v='+Date.now():''),{cache:'no-cache',signal:stop.signal});if(!r.ok)return'';return/<meta name="build" content="(\w+)"/.exec(await r.text())?.[1]||'';}finally{clearTimeout(t);}};
  const setDown=v=>{if(v!==down){down=v;U.render();}};
  // Looks for a new version. force: ask past every cache on the way, right now.
  function check(force){if(!on||going)return Promise.resolve('');if(job)return force?job.then(()=>check(true)):job;if(!force&&performance.now()-last<GAP)return Promise.resolve(ready);last=performance.now();
    return job=newest(force).then(b=>{setDown(false);if(b)ready=b===BUILD?'':b;return ready;},()=>{setDown(true);return'';}).finally(()=>{job=null;look();});}
  // A new address each time, so no cache on the way can answer with the old page. boot() tidies it up again.
  function go(hash=location.hash){if(going)return;going=true;U.save();if(!hash&&!U.playing())ses.set('stay','1');
    try{if(on){const q=new URLSearchParams(search());q.set('v',ready||Date.now());location.replace(location.pathname+'?'+q+hash);}else{if(hash)history.replaceState(null,'',hash);location.reload();}}catch{}setTimeout(()=>{going=false;look();},15000);}
  // After every render: the small button, or a refresh by itself on the home screen. Once per version, so a slow server can't make it loop.
  function look(){paint();const el=document.querySelector('#fresh'),home=U.atHome(),auto=ready&&home&&!document.hidden&&ses.get('did')!==ready;
    if(auto&&!going&&!wait)wait=setTimeout(()=>{wait=0;if(ready&&U.atHome()&&!document.hidden&&ses.get('did')!==ready&&ses.set('did',ready))go('');else look();},500);
    const show=!!ready&&!going&&!wait&&U.may();if(show===!!el)return;if(el)return el.remove();
    document.querySelector('#toast').insertAdjacentHTML('beforebegin','<button id="fresh"><span role="status">New version ready. Tap to refresh</span></button>');document.querySelector('#fresh').onclick=()=>go();}
  // The phone's own top bar takes the color at the top of the screen.
  function paint(){const pic=document.querySelector('.home,.scene,.ohero'),el=pic?.dataset.theme?pic:document.body,k=(pic?1:0)+el.dataset.theme;if(k===color)return;color=k;
    document.body.classList.toggle('pic',!!pic);const c=getComputedStyle(el).getPropertyValue(pic?'--sky1':'--cream').trim();if(c)document.querySelector('meta[name=theme-color]')?.setAttribute('content',c);}
  return{check,go,look,on,
    get offline(){return navigator.onLine===false||down;},
    // True once after a refresh from the home screen: stay there, even with a game to go back to.
    stay(){const s=ses.get('stay');ses.del('stay');return!!s;},
    boot(){if(navigator.standalone===true)document.body.classList.add('ios');
      addEventListener('offline',()=>U.render());addEventListener('online',()=>{U.render();check();});if(!on)return;
      if(new URLSearchParams(location.search).has('v'))try{history.replaceState(null,'',location.pathname+search()+location.hash);}catch{}
      try{for(const[rel,href]of[['manifest','manifest.webmanifest'],['icon','icon-192.png']])document.head.append(Object.assign(document.createElement('link'),{rel,href}));navigator.serviceWorker?.register('sw.js',{updateViaCache:'none'}).catch(()=>{});}catch{}
      document.addEventListener('visibilitychange',()=>{if(!document.hidden){check();look();}});addEventListener('pageshow',e=>{if(e.persisted)check();});
      setInterval(()=>{if(!document.hidden)check();},EVERY);requestAnimationFrame(()=>setTimeout(()=>check()));}};} // the first look waits until the page has been drawn
