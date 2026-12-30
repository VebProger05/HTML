'use strict';
// The cursor stays available for HUD buttons. Drag and touch have their own
// handlers, and locked mouse movement comes from the browser's relative input.
window.createHoverLook=function(area,playing,rotate){
 const sensitivity=document.getElementById('sensitivity');
 const controls='button, a, input, select, textarea, .joy13, #use13, .duoPad, #h13walk';
 let x=null,y=null,edge=0,delay=0;
 function reset(){x=y=null;edge=delay=0}
 function active(){return !document.pointerLockElement&&!document.hidden&&playing()}
 function sample(e){
   if(e.pointerType!=='mouse')return;
   if(e.buttons||e.altKey||!active()||e.target.closest(controls))return reset();
   const dx=x===null?0:e.clientX-x,dy=y===null?0:e.clientY-y;
   x=e.clientX;y=e.clientY;
   if(dx||dy)rotate(dx,dy,Number(sensitivity.value));
   // Continue the turn at the very side of a window, away from the controls.
   const side=y>innerHeight*.2&&y<innerHeight*.8?(x<=10?-1:x>=innerWidth-11?1:0):0;
   if(side!==edge){edge=side;delay=.14}
 }
 area.addEventListener('pointerenter',sample);
 area.addEventListener('pointermove',sample);
 for(const event of ['pointerleave','pointercancel','pointerdown','lostpointercapture'])area.addEventListener(event,reset);
 function step(dt){
   if(!edge)return;
   if(!active())return reset();
   delay-=dt;
   if(delay<0)rotate(edge*dt*610*Math.min(1,-delay/.12),0,Number(sensitivity.value))
 }
 return {step,reset}
};
