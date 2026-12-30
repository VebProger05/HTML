'use strict';
// Each recording is an independent reply. The whole conversation is local.
const LATIFOV_VOICE=true;
// The jaw follows the measured level of each recording at 40 Hz, including pauses.
const REPLY_LEVELS=["AAAAAAAAABsfIh8nJRtvi5KsrMDt89rZnbO+9+vc2bTq9ff3kB5HPkGnoJaIbD2UdLnG0+fjp3hLCQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMRHiAuJ2y0xNjW1OjUw8XVpZVlMRkAAAAAAAAAAAAA","AAAAAAAAKjpQY5z32IN2b7+lspmAal1GICFMPBUAMGeFQYGAeF04HQAAEQAAAAAAAAAAAAAAAAAAAAAAAAAANVldTlyJ2/f38PPu7/PcvUwyLxAAAGiitLuxjkhHTR4AABmZzL+AmZyqnbKfg2xkVUA1LCAZAwAAAAAAAAA=","AAAAAAAAhNF0fIB0bm+I9/dtNTjHpPekfXz3wllLYlGd6/f3y9/e6tWjQDs4RJWolIyPd1pGNyl/5Xhmjs7B9MiqiBoAFkZCMFPC7vLZs0kPABBUln5cJwIAAAAAAAAAAAAAAAAANnCt28yDbpzz24Dq4ZMlAAAAVLnp9/f35FeWrpmamZSklTwAAFOCl1pDN1aROAA+NJS/tWx1gXR7blRDOScZDCs0GiYgDgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAvnoMqAAAAAFTl99/L19S3j3CX66tnWFGF3ctdDh4kU3RpZo2sw8Skj2dMMQFtpa+wqaikoXRVQT1hioRjNxoaHxw0XS4nBxEyFwsWAAAAAAAAAAAA","AAAAAAAAAABub1lfuvf33IdABwCS99fkZkxEvff385QdAAAYT3VjRzQdAAolLScmHBQOAAAAAAAAAAAAAAAAAAAAAAAAAAAAEy0zNGSvtHVWa+v392zV9+WRHwAAGoNqvsu8kGthmMGspjwAADacnE0wODk6KW+mfEorYJBsSkdEf6WXfDQwHCo1MSURFiEwIQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIBua9/fvoBwAP4ZYDBEAADxLVJarvba/hCQUMDU6NyOXrbOjjDYAABkxJi4vOImTnohog5o/MCZHbHVjVTASACVrhGWgm61WUUeDr6N8ZztBIiYPAAAAAAAAAAAAAA==","AAAAAAAAAAAQIywzOjVLzvf366KPk6GVo9XZv7SRTkBEPTY5Pjc0Zvf39+zctYNTJhkBAAoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANGWJdx0AABfY9/ecLRsAAC+V8qpkbFlUvvf3cBYAfsXI0dK/li8AKEU4MShRSUo9JQgLGyAfGQcnJhkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYfJBoATZ64wJc6BQAyYbj3664/ESBXhJWWi35cQJykbjRFOi9+UikfAAAAiffz8r9BRFV5j4qDiYN/dzsiSqKjbwYOPDsdVouMNwAMAA0RZWJWanuUkIVlQEZIQ3nJvbitfo6Melc9DgAAAAAAAAAAAA==","AAAAAAAAAAAAClZvyvf398mPtrqqhnZoLTApbEprX1koAQAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGENwl7poLz8MDCtkRTFNTkKM5PezbT8MAAAAAAAAAAAAAAAAAAAAAAAAJCUrX7z15/Ojd29FLQ0EAAAAAAAAAAAAAA==","AAAAAAAAAAAAAAAAXXunxPL39/f38/D39/f39+3krotpU1eu9/KbSiJAFlJZRMFhwq7329fDvIYiDRIAABpvkqdnIgAAQYWFgGFbW19YUTYTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGNsk3xvVzImBAAASlO0xcC4s9LIr35dUEBBiMWvW1NLWoG1s7CpZQkhXVp5raJfTGibZpGmWkNMTGpkRj4fhaiuvauflIaJZkQrFR0kGQ4AAAAAAAAAAAAAAAAAADVnZU8OAERrkqPDurHVvaG6vKNZO0Nigpavy862kau7y8Oqo73RyL6+tbewWlhKPK/Cj2E8OzEJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==","AAAAAAAAAAAAAAAAAG2Vz9bCx8zHcls+a6739/X35/Lz9+337ue7OQA1SdeaGR90Z3K5use7lSkWCQBg0O6eKwA3XmdhSDK4oFtIToHL0JUvACcoGyY7NjgkJQkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG18++v7ecjHp9jE8XAAADAAIAAAAAAAAABhcgLS01Mj/H8/fr0rfB2cbBRwAAAFWcpamCOzM0OTU5QT49NS4mIBIFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=","AAAAAAAAAAAAEhsqNX2l1ffv5unSvYIsJhcRAAAABn7i85otLSdglbbZ4vfx9/f3pHNfTkAmFgAAAAAAAAAAAAAAAAAAAAAABRUjJx1EsNHPwWwrJzRh5tfEsrejnZuKZElHLiQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="].map(atob);
function createConversation(T,cam,hero,scale,follow){
 const el=id=>document.getElementById(id);
 const modal=el('conversation'),answers=el('replies'),words=el('speech'),request=el('question');
 const again=el('replay'),mute=el('voiceButton'),leave=el('leave');
 const lines=[
  ['Салам, Латифов!','Салам алейкум, брат! Целый?'],
  ['Целый. Спасибо, что выручил!','Да брось, брат. Своих не оставляем.'],
  ['Где предохранители?','Ищи предохранители в библиотеке, лаборатории и деканате. Потом беги к южному выходу.'],
  ['Есть запасной выход?','Есть другой путь. Собери три записи дежурного. Код откроет сейф в северном коридоре.'],
  ['А ты сам откуда здесь?','Сам я с гор. А тут когда-то учился. Смотритель до сих пор мою зачётку не отдаёт.'],
  ['Ладно, я побежал!','Давай, брат. Если что, зови!'],
  ['Почему ты вернулся?','У меня здесь брат пропал. Я каждый год возвращаюсь, пока его не найду.'],
  ['Где искать улики?','Найди мою тетрадь в общежитии. Там всё написано.'],
  ['Идём вместе!','Я с тобой. Веди!']
 ];
 const {sin,cos,min,max}=Math;
 const root=hero.root,clips=LATIFOV_VOICE?lines.map((_,i)=>{
   const audio=new Audio('voice/'+[0,1,2,3,4,5,12,13,10][i]+'.mp3?v=6');audio.preload=K13Perf.mobile?'none':'auto';audio.volume=.95;return audio
 }):[];
 let reply=0,callback,guide,customReply=false,oldYaw=0,opened=false,age=0,muted=false,stepMotion=0;
 const buttons=[],firstTime=()=>reply===0;
 function choose(i){
   if(!opened||i<0||i>=lines.length)return;
   stopSound();reply=i;age=0;if(i===8)follow(true);if(i===5)follow(false);el('dialogContent').scrollTop=0;
   request.textContent=lines[i][0];
   const info=i===2?guide?.():null;
   customReply=!!info?.reply;
   words.textContent=info?.reply||lines[i][1];
   el('guideDetails').hidden=el('guideGo').hidden=!info?.route;
   el('guideDetails').textContent=info?.route||'';
   el('guideGo').textContent=info?.next||'';
   buttons.forEach((b,k)=>b.classList.toggle('chosen',k+1===i));
   leave.textContent=i===5?'Вернуться в игру':'Закончить разговор';
   modal.classList.toggle('last',i===5);
   refreshVoice();
   const clip=customReply?null:clips[i];
   if(clip&&!muted){
     clip.currentTime=0;
     clip.play().catch(()=>{if(opened&&reply===i)again.title='Нажми, чтобы воспроизвести ответ'});
   }
 }
 function stopSound(){for(const clip of clips)clip.pause()}
 function refreshVoice(){
   mute.hidden=!LATIFOV_VOICE;again.hidden=customReply||mute.hidden;
   mute.querySelector('use').setAttribute('href',muted?'#muted':'#sound');
   mute.title=muted?'Включить голос':'Выключить голос';
 }
 function open(onReturn,isMuted,direction,onGuide){
   guide=onGuide;
   callback=onReturn;muted=isMuted;opened=true;modal.hidden=false;
   oldYaw=root.rotation.y;stepMotion=0;
   root.rotation.y=direction;
   choose(0);
   el('dialogContent').scrollTop=0;answers.scrollTop=0
 }
 function close(){
   if(!opened)return;
   stopSound();
   hero.social(0,0,0);
   root.rotation.y=oldYaw;opened=false;modal.hidden=true;
   cam.clearViewOffset();
 }
 function draw(t,dt){
   if(!opened)return;
   age+=dt;
   const clip=customReply?null:clips[reply];
   const spoken=!customReply&&(clip&&!muted?!clip.paused&&clip.currentTime<clip.duration-.08:age<Math.max(1.7,lines[reply][1].length/15));
   const elapsed=clip&&!muted?clip.currentTime:age;
   const energy=REPLY_LEVELS[reply].charCodeAt(Math.floor(40*elapsed))||0;
   const lip=spoken?energy/255:0;
   stepMotion+=(lip-stepMotion)*min(1,dt*22);
   hero.step(t,dt,0,-1);
   hero.social(t,stepMotion,firstTime()||reply===5?min(1,age/1.76):0);
   const tall=innerWidth<innerHeight*1.04;
   const dir=root.rotation.y,origin=root.position;
   const w=innerWidth,h=innerHeight;
   const d=(tall?.96:.935)*scale;
   cam.position.set(origin.x+sin(dir)*d,1.725*scale,origin.z+cos(dir)*d);
   cam.fov=tall?63:39;
   const shift=tall?0:w*.238;
   cam.setViewOffset(w,h,shift,tall?h*.205:0,w,h);
   cam.lookAt(origin.x,scale*(tall?1.67:1.619),origin.z)
 }
 function keyboard(e){
   if(!opened)return;
   if(e.code==='Escape'||e.code==='KeyH'||e.code==='KeyE'){e.preventDefault();callback();return}
   const d=/^(?:Digit|Numpad)([1-8])$/.exec(e.code);
   if(d){e.preventDefault();choose(+d[1])}
 }
 for(let i=1;i<lines.length;i++){
   const b=document.createElement('button'),k=document.createElement('kbd'),s=document.createElement('span');
   k.textContent=i;s.textContent=lines[i][0];
   b.append(k,s);b.onclick=()=>choose(i);
   answers.appendChild(b);buttons.push(b)
 }
 el('guideGo').onclick=leave.onclick=()=>callback();
 el('dismissTalk').onclick=()=>callback();
 mute.onclick=()=>{muted=!muted;refreshVoice();if(muted)stopSound();else choose(reply)};
 again.onclick=()=>{muted=false;choose(reply)};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&opened)stopSound()});
 return {open,close,draw,keyboard,get opened(){return opened}}
}
