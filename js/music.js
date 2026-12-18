
(()=>{
 const files=window.gameAudioData;
 const isLoop={forest:true,town:true,fire:true,song:false};
 let ac=null, master=null, current=null;
 const retiring=new Set();
 const CROSSFADE_SECONDS=1.39534864;
 let wanted=null, volume=1, paused=false, token=0, scheduled=-1;
 let resumePending=false, suspendPending=false;
 const decoded={};
 function status(text){const e=document.getElementById('audioStatus');if(e){e.textContent=text;e.hidden=!text}}
 function decode(k){
  if(!decoded[k]){
   decoded[k]=new Promise((resolve,reject)=>{
    try{
     const raw=atob(files[k]),b=new Uint8Array(raw.length);
     for(let i=0;i<raw.length;i++)b[i]=raw.charCodeAt(i);
     ac.decodeAudioData(b.buffer,resolve,reject);
    }catch(error){reject(error)}
   });
   decoded[k].catch(e=>{console.warn('Music decode:',k,e);status('Не удалось загрузить одну из композиций.')});
  }return decoded[k]
 }
 function applyVolume(){
  if(!current||!ac)return;
  current.vol.gain.setTargetAtTime(volume,ac.currentTime,.025);
 }
 function dispose(rec){
  if(!rec)return;retiring.delete(rec);
  try{rec.node.disconnect();rec.blend.disconnect();rec.vol.disconnect()}catch(_){}
 }
 function stopRecord(rec){
  if(!rec)return;rec.node.onended=null;
  try{rec.node.stop()}catch(_){}dispose(rec);
 }
 function stopSource(){
  if(current){stopRecord(current);current=null}
  for(const rec of Array.from(retiring))stopRecord(rec);
 }
 function makeTrack(id,buf,when,offset,blendValue){
  const vol=ac.createGain(),blend=ac.createGain();
  vol.gain.value=volume;blend.gain.value=blendValue;
  vol.connect(master);blend.connect(vol);
  const node=ac.createBufferSource();node.buffer=buf;node.loop=isLoop[id];if(node.loop){node.loopStart=0;node.loopEnd=buf.duration}
  node.connect(blend);
  const rec={node,vol,blend,id,started:when,offset};
  node.onended=()=>{if(current===rec)current=null;dispose(rec)};
  node.start(when,offset);return rec
 }
 function schedule(){
  if(!ac||!wanted||scheduled===token)return;
  const id=wanted, serial=token;scheduled=serial;
  decode(id).then(buf=>{
   if(serial!==token||wanted!==id)return;
   const now=ac.currentTime;
   // The two city loops are aligned arrangements of the same 11.16 s musical phrase.
   // Preserve the phase and fade linearly because their waveforms are highly correlated.
   if(id==='fire'&&current?.id==='town'){
    const old=current,period=old.node.buffer.duration;
    const phase=(((now-old.started+old.offset)%period)+period)%period;
    const offset=phase/period*buf.duration;
    const end=now+CROSSFADE_SECONDS;
    current=makeTrack(id,buf,now,offset,0);
    current.blend.gain.setValueAtTime(0,now);
    current.blend.gain.linearRampToValueAtTime(1,end);
    old.blend.gain.setValueAtTime(1,now);
    old.blend.gain.linearRampToValueAtTime(0,end);
    retiring.add(old);
    old.node.stop(end);
   }else{
    stopSource();
    current=makeTrack(id,buf,now,0,1);
   }
  }).catch(()=>{});
 }
 function resume(){
  if(!ac||paused||ac.state==='running'||resumePending)return;
  resumePending=true;ac.resume().then(()=>{resumePending=false;if(paused)freeze();else status('')}).catch(()=>{resumePending=false;status('Щёлкните по игровому экрану, чтобы включить музыку.')});
 }
 function freeze(){
  if(!ac||!paused||ac.state!=='running'||suspendPending)return;
  suspendPending=true;ac.suspend().then(()=>{suspendPending=false;if(!paused)resume()}).catch(()=>{suspendPending=false});
 }
 function unlock(){
  if(!ac){
   try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C){status('Браузер не поддерживает воспроизведение музыки.');return}
    ac=new C();master=ac.createGain();master.gain.value=1;master.connect(ac.destination);
    // Decode the original loops and final song in advance; no track starts here.
    Object.keys(files).forEach(decode);
   }catch(e){status('Не удалось включить музыку.');return}
  }
  resume();schedule();
 }
 document.addEventListener('click',unlock,true);
 document.addEventListener('keydown',unlock,true);
 window.music={
  sync(name,v=1,isPaused=false){
   const next=name||null;const change=next!==wanted, pauseChange=paused!==!!isPaused;
   volume=Math.max(0,Math.min(1,v));paused=!!isPaused;
   if(change){const cross=next==='fire'&&wanted==='town'&&current?.id==='town';wanted=next;token++;if(!cross)stopSource();schedule()}
   else applyVolume();
   if(pauseChange){if(paused)freeze();else resume()}
  }
 };
})();
