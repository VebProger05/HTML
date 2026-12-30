'use strict';
// Free cursor: a horizontal sweep through the play area turns the character.
// The rows of buttons and the path to them must not move the player's aim.
window.createHoverLook=function(area,playing,turn){
 const sensitivity=document.getElementById('sensitivity');
 const controls='button, a, input, select, textarea, .joy13, #use13, .duoPad, #h13walk';
 let bounds,viewW,viewH,x,y,last,dir=0,travel=0,rise=0,turning=false;
 function stop(){dir=travel=rise=0;turning=false}
 function reset(){stop();x=null;bounds=null}
 function sample(e){
   if(e.pointerType!=='mouse')return;
   if(e.buttons||e.altKey||document.pointerLockElement||document.hidden||!playing()||e.target.closest(controls))return reset();
   if(!bounds||viewW!==innerWidth||viewH!==innerHeight){
     bounds=area.getBoundingClientRect();viewW=innerWidth;viewH=innerHeight;x=null
   }
   const row=(e.clientY-bounds.top)/bounds.height;
   if(row<.28||row>.56){stop();x=null;return}
   const dx=x==null?0:e.clientX-x,dy=x==null?0:e.clientY-y;
   if(x==null||e.timeStamp-last>120||dx&&Math.sign(dx)!==dir)stop();
   x=e.clientX;y=e.clientY;last=e.timeStamp;
   if(!dx){if(dy)stop();return}
   dir=Math.sign(dx);
   // Discard diagonals before applying a turn, even on a wide display.
   const slope=Math.min(.22,.36*bounds.height/bounds.width);
   if(Math.abs(dy)>1+Math.abs(dx)*slope)return stop();
   travel+=dx;rise+=dy;
   if(Math.abs(rise)>Math.max(1,Math.abs(travel)*slope))return stop();
   if(!turning&&Math.abs(travel)<8)return;
   const delta=turning?dx:travel;
   turning=true;
   if(Math.abs(travel)>=20)travel=rise=0;
   turn(delta*.0032*Number(sensitivity.value))
 }
 area.addEventListener('pointerenter',sample);
 area.addEventListener('pointermove',sample);
 for(const event of ['pointerleave','pointercancel','pointerdown','lostpointercapture'])area.addEventListener(event,reset);
 return {reset}
};
