/* Optional server. Each code maps to exactly one host. Never write voice or
   room contents to disk. The only persisted data is the public leaderboard. */
'use strict';
const http=require('node:http');
const fs=require('node:fs');
const {WebSocketServer}=require('ws');
const port=Number(process.env.PORT)||8087;
const allowed=(process.env.ORIGINS||'https://vebproger05.github.io').split(',').map(s=>s.trim());
const file=process.env.TABLE_FILE||'records.json';
const rooms=new Map();
const clean=(s,n)=>typeof s==='string'?s.replace(/[^\p{L}\p{N}_.!?+\- ]/gu,'').trim().slice(0,n):'';
function table(rows){
 const out=[],seen=new Set(),modes=new Map();
 for(const r of rows.filter(r=>r&&Number.isInteger(r.seconds)&&r.seconds>0&&r.seconds<=86400).sort((a,b)=>a.seconds-b.seconds)){
  const nick=clean(r.nick,16),mode=clean(r.mode,32),key=nick+'|'+mode;
  if(!nick||!mode||seen.has(key)||(modes.get(mode)||0)>=10)continue;
  seen.add(key);modes.set(mode,(modes.get(mode)||0)+1);out.push({nick,mode,seconds:r.seconds});if(out.length>=100)break
 }
 return out
}
let scores=fs.existsSync(file)?table(JSON.parse(fs.readFileSync(file,'utf8'))):[];
let budget=40;setInterval(()=>budget=40,10000).unref();
const api=http.createServer((req,res)=>{
 if(req.url!=='/records'||!allowed.includes(req.headers.origin)){res.writeHead(403);res.end();return}
 res.setHeader('Access-Control-Allow-Origin',req.headers.origin);res.setHeader('Vary','Origin');
 res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
 res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
 if(req.method==='OPTIONS'){res.writeHead(204);res.end();return}
 if(req.method==='GET'){res.end(JSON.stringify(scores));return}
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')){res.writeHead(400);res.end();return}
 if(--budget<0){res.writeHead(429);res.end();return}
 let text='';
 req.setEncoding('utf8');req.on('data',s=>{text+=s;if(text.length>16000)req.destroy()});
 req.on('end',()=>{
  let arr;try{arr=JSON.parse(text)}catch{}
  if(!Array.isArray(arr)||arr.length>100){res.writeHead(400);res.end();return}
  try{
   const next=table([...scores,...arr]);
   fs.writeFileSync(file+'.tmp',JSON.stringify(next));fs.renameSync(file+'.tmp',file);
   scores=next;res.end(JSON.stringify(scores))
  }catch{res.writeHead(503);res.end()}
 })
});
const wss=new WebSocketServer({server:api,path:'/play',maxPayload:16000,perMessageDeflate:false,
 verifyClient:info=>allowed.includes(info.origin)&&rooms.size<300});
const send=(to,o)=>{if(to?.readyState===1&&to.bufferedAmount<190000)to.send(JSON.stringify(o))};
wss.on('connection',ws=>{
 let count=0,since=Date.now(),room,uid,group;
 const timeout=setTimeout(()=>{if(!group)ws.close()},9000);
 ws.ok=true;ws.on('pong',()=>ws.ok=true);ws.on('error',()=>ws.close());
 ws.on('message',(packet,binary)=>{
  if(binary)return ws.close();
  if(Date.now()-since>=1000){count=0;since=Date.now()}
  if(++count>185)return ws.close();
  let m;try{m=JSON.parse(packet.toString())}catch{return ws.close()}
  if(!m||typeof m!=='object')return ws.close();
  if(!group){
   const code=m.room,id=m.uid;
   if(typeof code!=='string'||!/^[A-HJ-NP-Z2-9]{10}$/.test(code)||typeof id!=='string')return ws.close();
   const leader='k13shift13-'+code,g=rooms.get(code);
   if(m.create){
    if(g||id!==leader){send(ws,{type:'busy'});return ws.close()}
    group={leader,peers:new Map()};rooms.set(code,group)
   }else{
    if(!g||g.peers.size>=4||g.peers.has(id)||!/^student-[A-Z2-9]{14}$/.test(id)){
      send(ws,{type:'busy'});return ws.close()
    }
    group=g
   }
   room=code;uid=id;group.peers.set(id,ws);clearTimeout(timeout);send(ws,{type:'ready'});return
  }
  if(m.to===uid||!group.peers.has(m.to)||!m.data||typeof m.data!=='object')return;
  const audio=m.data.t==='voice';
  if(audio&&(typeof m.data.audio!=='string'||m.data.audio.length>900))return;
  if(!audio&&uid!==group.leader&&m.to!==group.leader)return;
  send(group.peers.get(m.to),{from:uid,data:m.data})
 });
 ws.on('close',()=>{
  clearTimeout(timeout);if(!group)return;group.peers.delete(uid);
  if(uid===group.leader){
    rooms.delete(room);for(const p of group.peers.values()){send(p,{type:'lost',id:uid});p.close()}
  }else send(group.peers.get(group.leader),{type:'lost',id:uid})
 })
});
setInterval(()=>{
 for(const c of wss.clients){
  if(!c.ok){c.terminate();continue}c.ok=false;c.ping()
 }
},17000).unref();
api.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Корпус 13 · сервер слушает порт '+port));
