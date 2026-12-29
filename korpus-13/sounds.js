// Campus acoustics. Everything is synthesized locally, with no asset or mic access.
function createCampusSound() {
  let ctx, bus, volume, noise, rumble, wind, shade, hunter, distance, direction;
  let mechanism, mains, tension, air, ringSource, ready, dark, cover;
  let muted = false, paused = false, travel = 0, stride = 0, side = 1;
  let drip = 3, draft = 1, beat = 0, breath = 1, spatial = 0, wasRunning = 0;
  let lungs = 0, unease = 0, limp = false, emptyUntil = 0;
  const rand = (a,b) => a + Math.random() * (b-a);
  const clamp = n => Math.max(0, Math.min(1, n));
  const panTo = p => Math.max(-1, Math.min(1, p));
  function adjust() {
    if (!ctx) return;
    const g = volume.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(paused || muted ? 0 : 0.83, t, 0.018);
  }
  function filter(type, hz, q) {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = hz; f.Q.value = q;
    return f;
  }
  function gain(value) {
    const g = ctx.createGain(); g.gain.value = value;
    return g;
  }
  function pan(p) {
    const n = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
    if (n.pan) n.pan.value = p;
    return n;
  }
  function start() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try { ctx = new Audio(); } catch { return; }
      bus = gain(1); volume = gain(0);
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -12; limit.knee.value = 8; limit.ratio.value = 12;
      limit.attack.value = 0.002; limit.release.value = 0.19;
      const clean = filter('highpass', 33, 0.7);
      bus.connect(clean).connect(limit).connect(volume).connect(ctx.destination);
      // Damped early reflections in the two wings of the corridor.
      for (const [delay, x] of [[0.089,-0.72],[0.143,0.72]]) {
        const echo = ctx.createDelay(0.2); echo.delayTime.value = delay;
        const damp = filter('lowpass', 2140, 0.52);
        clean.connect(echo).connect(damp).connect(gain(0.38)).connect(echo);
        damp.connect(pan(x)).connect(gain(0.18)).connect(limit);
      }
      hunter = filter('lowpass',10500,0.5);
      distance = gain(0); direction = pan(0);
      hunter.connect(direction).connect(distance).connect(bus);

      const frames = Math.floor(ctx.sampleRate * 4);
      noise = ctx.createBuffer(1,frames,ctx.sampleRate);
      rumble = ctx.createBuffer(1,frames,ctx.sampleRate);
      const w = noise.getChannelData(0), r = rumble.getChannelData(0);
      let n = 0;
      for (let i=0; i<frames; i++) {
        w[i] = rand(-1,1);
        n = 0.981*n + 0.075*w[i];
        r[i] = n * Math.min(1,i/500,(frames-1-i)/500);
      }
      function bed(hz, q, level, x, rate, destination=bus) {
        const src = ctx.createBufferSource(), f = filter('bandpass', hz, q);
        src.buffer = rumble; src.loop = true; src.playbackRate.value = rate;
        src.connect(f).connect(gain(level)).connect(pan(x)).connect(destination);
        src.start(0,rand(0,4)); return f.frequency;
      }
      mains = gain(1); air = gain(1); tension = gain(0);
      mains.connect(bus); air.connect(bus); tension.connect(bus);
      bed(67,1.2,0.125,0,0.76,mains);
      bed(593,16,0.05,0.35,0.97,mains);
      wind = bed(345,1.65,0.092,-0.58,1.11,air);
      shade = bed(190,3.4,0.106,0.64,0.87,air);
      bed(86,2.7,0.24,0,0.83,tension);
      bed(593,3.8,0.129,-0.22,1.31,tension);
      mechanism = alarmBuffer();
      adjust();
    }
    if (ctx.state !== 'running') ctx.resume().catch(()=>{});
  }

  // One-shot envelopes. A numeric target is a position; the hunter has a moving bus.
  function play(src, out, target, level, duration, delay, attack) {
    const t = ctx.currentTime + delay, env = gain(0), a = env.gain;
    a.setValueAtTime(0, t);
    a.linearRampToValueAtTime(level, t+attack);
    a.exponentialRampToValueAtTime(0.00005, t+duration);
    out.connect(env);
    if (typeof target === 'number') env.connect(pan(target)).connect(bus);
    else env.connect(target);
    if (src.buffer) src.start(t,rand(0,2)); else src.start(t);
    src.stop(t+duration+0.01);
  }
  function hiss(target, hz, q, level, dur, wait=0, attack=0.005, end=hz) {
    const src = ctx.createBufferSource(), f = filter('bandpass',hz,q);
    src.buffer = hz < 420 ? rumble : noise;
    if (end !== hz) {
      const t = ctx.currentTime + wait;
      f.frequency.setValueAtTime(hz,t);
      f.frequency.exponentialRampToValueAtTime(end,t+dur);
    }
    src.connect(f);
    play(src,f,target,level,dur,wait,attack);
  }
  function knock(target, hz, end, level, dur, wait=0) {
    const src = ctx.createOscillator(), t = ctx.currentTime+wait;
    src.frequency.setValueAtTime(hz,t);
    src.frequency.exponentialRampToValueAtTime(end,t+dur*0.7);
    play(src,src,target,level,dur,wait,0.004);
  }
  // Rattling steel bells. One reusable mono sample instead of dozens of live voices.
  function alarmBuffer() {
    const rate = ctx.sampleRate, b = ctx.createBuffer(1, Math.ceil(1.53*rate), rate);
    const samples = b.getChannelData(0);
    for (let i=0;i<16;i++) {
      const start = Math.floor((i*0.083+rand(0,0.006))*rate);
      const freq = (i%2?1840:2014)*rand(0.997,1.003), amp = rand(0.74,1);
      for (let j=0;j<rate*0.25;j++) {
        const t = j/rate, a = 2*Math.PI*t*freq;
        const attack = Math.min(1,t*2200);
        const metal = Math.sin(a)+0.41*Math.sin(a*1.619)+0.2*Math.sin(a*2.441);
        const clack = 0.3*Math.sin(2770*t)+0.42*rand(-1,1);
        samples[start+j] += attack*amp*(0.056*metal*Math.exp(-22*t)+0.15*clack*Math.exp(-140*t));
      }
    }
    return b;
  }
  // Pulsed airflow through a moving resonance, with a slow intake and broken exhale.
  function rasp(target, strength, duration, delay=0) {
    const src = ctx.createBufferSource(), env = gain(0), f = filter('bandpass',355,1.25);
    const t = ctx.currentTime+delay, curve = new Float32Array(270);
    let pulse = 0;
    for (let i=0;i<curve.length;i++) {
      const x = i/(curve.length-1);
      pulse += (48-25*x+rand(-3,3))*duration*2*Math.PI/curve.length;
      const pressure = Math.sin(Math.PI*Math.pow(x,0.67));
      curve[i] = strength*pressure*(0.61+0.33*Math.sin(pulse))*rand(0.78,1);
    }
    src.buffer = rumble; src.connect(f).connect(env);
    if (typeof target==='number') env.connect(pan(target)).connect(bus);
    else env.connect(target);
    f.frequency.setValueAtTime(rand(329,415),t);
    f.frequency.exponentialRampToValueAtTime(rand(113,159),t+duration);
    env.gain.setValueCurveAtTime(curve,t,duration);
    src.start(t,rand(0,1.6)); src.stop(t+duration);
    hiss(target,rand(980,1560),1.23,0.16*strength,duration,delay,0.2*duration,395);
  }
  function foot(target, strength, heavy) {
    const v = strength*rand(0.86,1.08);
    knock(target,rand(107,136),heavy?41:60,v*(heavy?0.32:0.15),heavy?0.43:0.27);
    hiss(target,heavy?180:310,1.2,0.68*v,0.24,0.014);
    hiss(target,rand(1250,2300),0.86,v*0.25,0.115,0.04);
    hiss(target,heavy?870:2650,1.2,v*0.1,0.16,0.092,0.025,470);
    if (heavy && limp) {
      hiss(target,637,2.8,v*0.21,0.35,0.113,0.08,261);
      hiss(target,2750,5,v*0.072,0.19,0.167,0.036,525);
    }
  }
  // A short, breathy finger whistle. Pitch follows the pressure of one exhale.
  function whistle(p) {
    const src=ctx.createOscillator(), env=gain(0), t=ctx.currentTime+0.022;
    const pitch=rand(0.974,1.024);
    for (const [d,hz,v] of [[0,966,0],[0.032,1370,0.048],[0.085,1610,0.084],
      [0.139,1570,0.058],[0.151,1588,0.069],[0.183,1554,0.059],
      [0.235,1410,0.042],[0.287,1032,0.001],[0.303,938,0]]) {
      src.frequency.linearRampToValueAtTime(hz*pitch,t+d);
      env.gain.linearRampToValueAtTime(v,t+d);
    }
    src.connect(env).connect(pan(p)).connect(bus);
    src.start(t); src.stop(t+0.31);
    hiss(p,1280,0.83,0.21,0.39,0,0.064,2170);
    hiss(p,3250,1.95,0.105,0.24,0.133,0.046,1230);
  }
  function pipes() {
    const p = (Math.random()<0.5?-1:1)*rand(0.38,0.94);
    const choice = Math.random();
    if (choice<0.45) {
      knock(p,rand(880,1080),1750,0.057,0.074);
      hiss(p,2900,1.6,0.062,0.145);
      knock(p,1240,1780,0.022,0.053,0.165);
    } else if (choice<0.76) {
      hiss(p,252,4,0.5,0.6);
      knock(p,137,89,0.089,0.51);
      hiss(p,430,3.1,0.14,0.34,0.22);
    } else {
      hiss(p,rand(410,640),26,0.45,1.65,0,0.32,178);
      hiss(p,184,6,0.21,1.18,0.22,0.25,348);
    }
  }
  function update(dt, {speed=0,running,hidden,dist=99,pan=0,pursuerSpeed=0,chasing,occluded,
      stunned=false, flashReady, crouch=false, blackout=false}={}) {
    if (!ctx || muted || paused || ctx.state !== 'running') return;
    dt = Math.min(0.12,Math.max(0,dt));
    if (dark!==blackout || cover!==hidden) {
      dark=blackout; cover=hidden;
      mains.gain.setTargetAtTime(dark?0:(cover?0.36:1),ctx.currentTime,dark?0.03:0.6);
      air.gain.setTargetAtTime(cover?0.31:(dark?0.66:1),ctx.currentTime,0.23);
    }
    if (ready===false && flashReady) {
      hiss(0.26,2490,3.2,0.14,0.064);
      knock(0.26,575,435,0.048,0.085,0.044);
    }
    ready=flashReady;
    if ((draft-=dt)<=0) {
      draft=rand(1.8,4.9);
      wind.setTargetAtTime(rand(176,602),ctx.currentTime,1.3);
      shade.setTargetAtTime(rand(138,355),ctx.currentTime,1.6);
    }
    if ((drip-=dt)<=0) { drip = rand(4.2,10.3); if (!chasing) pipes(); }
    const near = clamp((23-dist)/19), level = Math.pow(near,1.65)*(occluded?0.42:1);
    const panic = chasing && !stunned;
    const danger = Math.max(panic?0.94:0,clamp((11-dist)/9)*(occluded?0.54:1)*(stunned?0.32:1));
    unease += (danger-unease)*Math.min(1,dt*(danger>unease?4.8:0.69));
    if ((spatial-=dt)<=0) {
      spatial = 0.045;
      const t = ctx.currentTime;
      distance.gain.setTargetAtTime(level,t,0.046);
      hunter.frequency.setTargetAtTime(occluded?520:2500+near*9800,t,0.067);
      tension.gain.setTargetAtTime(unease*unease,t,0.14);
      if (direction.pan) direction.pan.setTargetAtTime(panTo(pan)*0.94,t,0.055);
    }
    if (speed>0.12 && !hidden) {
      travel += dt*speed;
      if (travel >= (crouch?0.72:running?1.34:0.93)) {
        travel=0;
        foot((side*=-1)*0.14,crouch?0.17:running?1:0.65,false);
      }
    } else travel=0.45;
    if (running && speed>1.5) wasRunning = Math.min(3,wasRunning+dt);
    else wasRunning=Math.max(0,wasRunning-dt);
    if (near>0 && pursuerSpeed>0.09 && !stunned) {
      stride+=pursuerSpeed*dt;
      if (stride >= (panic?1.16:0.91)*(limp?1.11:0.89)) {
        stride=0; limp=!limp; foot(hunter,(panic?1.2:0.87)*(limp?1:0.8),true);
      }
    }
    if ((breath-=dt)<=0) {
      breath=panic?rand(0.69,1.04):rand(1.42,2.34);
      if (level>0.015 && !stunned) rasp(hunter,panic?1.04:0.73,breath*0.59);
    }
    const alarm = Math.max(unease,wasRunning*0.1);
    if ((lungs-=dt)<=0) {
      const exertion = Math.max(wasRunning/3,unease*(hidden?0.46:0.72));
      lungs=1.64-0.85*exertion;
      if (exertion>0.12) {
        hiss(-0.048,860,0.85,0.105*exertion,0.51,0,0.13,1680);
        hiss(0.046,1130,0.8,0.145*exertion,0.63,0.36,0.08,490);
      }
    }
    if ((beat-=dt)<=0 && alarm>0.08) {
      beat=0.96-0.49*alarm;
      knock(0,92,44,alarm*0.165,0.24);
      knock(0,79,47,alarm*0.115,0.24,0.135);
    }
  }
  function effect(id,position=0) {
    if (!ctx || muted || paused) return;
    const p = panTo(Number(position)||0);
    switch(id) {
      case 'assist':
        whistle(p); break;
      case 'heroStep':
        // Rubber sole on polished tile, lighter and quicker than the hunter.
        knock(p,rand(162,188),68,0.154,0.196);
        hiss(p,306,0.84,0.58,0.177);
        hiss(p,rand(1930,2430),0.94,0.209,0.113,0.016,0.006,810);
        hiss(p,rand(914,1185),8.2,0.182,0.126,0.041,0.017,1610);
        break;
      case 'grow':
        // Falling resonance as the watchman's silhouette fills the hallway.
        // Stagger the fabric creaks, then let both soles take the extra weight.
        hiss(p,385,2.1,0.94,1.30,0,0.84,59);
        hiss(p,1520,1.47,0.21,1.19,0.018,0.52,214);
        rasp(p,0.90,1.09,0.072);
        for (const d of [0.19,0.49,0.61,0.875]) {
          hiss(p,rand(675,1170),2.6,0.33,0.22,d,0.032,237);
          knock(p,rand(220,291),78,0.081,0.13,d+0.021);
        }
        knock(p*0.68,105,39,0.193,0.327,0.964);
        hiss(p,225,0.97,0.61,0.249,1.041,0.008,85);
        break;
      case 'shrink':
        // Reverse the growth sweep and draw its air back to a point.
        hiss(p,109,1.16,0.71,0.83,0,0.23,407);
        hiss(p,546,2.14,0.31,0.71,0.023,0.43,2285);
        hiss(p,1654,0.86,0.165,0.32,0.381,0.12,319);
        knock(p,rand(155,191),61,0.10,0.202,0.538);
        break;
      case 'guard':
        // Hard double snap on the forearms. Short and brighter than a body hit.
        hiss(p,rand(2510,3720),0.82,0.44,0.086,0,0.001,1050);
        knock(p,rand(315,393),127,0.14,0.099);
        hiss(p,rand(827,1380),1.09,0.39,0.148,0.014,0.002,370);
        hiss(p,311,1.37,0.48,0.215,0.018,0.008,149);
        break;
      case 'body':
        // A coat softens the transient. Keep the final spinning kick heavier.
        hiss(p,rand(1400,2140),0.69,0.292,0.125,0,0.002,454);
        knock(p,rand(162,209),55,0.176,0.186);
        hiss(p,rand(249,340),0.79,0.76,0.286,0.006,0.006,108);
        knock(p*0.74,93,42,0.123,0.309,0.014);
        hiss(p,677,1.06,0.191,0.285,0.026,0.036,293);
        break;
      case 'dash': {
        // The attacking sleeve travels from its owner's side towards the centre.
        const rush=pan(p), t=ctx.currentTime;
        if (rush.pan) {
          rush.pan.setValueAtTime(p,t);
          rush.pan.linearRampToValueAtTime(-p*0.16,t+0.188);
        }
        rush.connect(bus);
        hiss(rush,rand(2010,3170),1.19,0.144,0.21,0,0.056,490);
        hiss(rush,373,1.24,0.51,0.26,0.013,0.118,127);
        hiss(rush,610,0.88,0.197,0.153,0.054,0.065,1790);
        break;
      }
      case 'clinch':
        knock(p,149,58,0.109,0.231);
        hiss(p,335,1.3,0.53,0.27,0.002,0.007,139);
        // Sleeves rubbing in opposite directions, then tension on the lapel.
        hiss(p,2050,0.98,0.203,0.291,0.018,0.059,509);
        hiss(p*0.84,673,1.27,0.241,0.325,0.136,0.119,2450);
        hiss(p,rand(1130,1620),2.92,0.205,0.298,0.305,0.084,401);
        break;
      case 'slam':
        // Broad landing, slap of the free hand, then a late heel on the tile.
        hiss(p,rand(940,1380),0.71,0.341,0.225,0,0.003,343);
        knock(p,rand(123,158),52,0.198,0.313);
        hiss(p,214,0.81,0.88,0.479,0.007,0.014,71);
        knock(p*0.35,76,36,0.213,0.673,0.022);
        hiss(p,2310,0.89,0.291,0.133,0.064,0.002,713);
        hiss(p,1508,1.44,0.18,0.41,0.111,0.07,312);
        knock(p,rand(146,185),69,0.101,0.171,0.20);
        break;
      case 'scuff':
        hiss(p,rand(1860,2940),0.91,0.17,0.214,0,0.043,743);
        hiss(p,rand(880,1230),9.2,0.233,0.175,0.017,0.042,534);
        hiss(p,319,1.27,0.32,0.21,0.041,0.059,139);
        knock(p,138,76,0.067,0.117,0.105);
        break;
      case 'spin': {
        // Heel pivot, jacket, then a moving rush of air peaking just before contact.
        const sweep=pan(panTo(p-0.34)), t=ctx.currentTime;
        if (sweep.pan) {
          sweep.pan.setValueAtTime(panTo(p-0.34),t);
          sweep.pan.linearRampToValueAtTime(p,t+0.236);
          sweep.pan.linearRampToValueAtTime(panTo(p+0.32),t+0.32);
        }
        sweep.connect(bus);
        hiss(p,1730,8,0.37,0.158,0,0.019,830);
        hiss(sweep,3080,1.31,0.16,0.262,0.012,0.061,491);
        hiss(sweep,338,1.25,0.83,0.342,0,0.222,110);
        hiss(sweep,506,0.92,0.39,0.234,0.092,0.132,1640);
        break;
      }
      case 'impact':
        unease*=0.35;
        tension.gain.setTargetAtTime(0,ctx.currentTime,0.053);
        // Shoe slap, compressed fabric, and a low transient with a short tail.
        hiss(p,2150,0.7,0.54,0.118,0,0.002,480);
        knock(p,208,59,0.251,0.166);
        hiss(p,368,0.9,1.09,0.276,0.008,0.005,110);
        knock(p*0.62,87,37,0.285,0.535,0.018);
        hiss(p,783,1.21,0.33,0.365,0.031,0.022,239);
        break;
      case 'floor':
        // Shoulder lands first, followed by a heel and the jacket zipper.
        hiss(p,280,0.77,0.81,0.493,0,0.011,105);
        knock(p,124,42,0.213,0.494);
        hiss(p,1020,0.76,0.31,0.244,0.012,0.017,410);
        knock(p,184,72,0.146,0.261,0.112);
        for (const d of [0.08,0.109,0.17]) {
          hiss(p,3170,3,0.139,0.063,d);
          knock(p,rand(1790,2110),1330,0.027,0.091,d);
        }
        hiss(p,1306,1.33,0.183,0.43,0.141,0.058,305);
        break;
      case 'waking':
        hiss(p,712,0.96,0.22,0.54,0,0.09,270);
        rasp(p,0.63,0.76,0.121);
        knock(p,147,64,0.092,0.233,0.51);
        hiss(p,1130,1.2,0.22,0.398,0.54,0.088,2705);
        break;
      case 'burst':
        hiss(0.22,3180,1.6,0.41,0.078);
        knock(0.12,352,113,0.17,0.14,0.018);
        hiss(0,1700,0.56,0.56,0.33,0.034,0.002,218);
        hiss(-0.14,4900,12,0.17,0.93,0.085,0.03,2570);
        hiss(0.24,850,1.9,0.21,0.12,0.18); break;
      case 'dazed':
        hiss(p,1845,1.5,0.22,0.52,0,0.06,363);
        rasp(p,1.42,0.74,0.04); rasp(p,0.72,0.55,0.91); break;
      case 'lure':
        hiss(0.28,545,0.95,0.34,0.39,0,0.095,2360);
        knock(p,241,97,0.19,0.23,0.33);
        hiss(p,2160,2.1,0.31,0.16,0.33);
        knock(p,1790,1710,0.05,0.2,0.4);
        hiss(p,1274,2.5,0.21,0.14,0.52); break;
      case 'ring':
        if (ringSource) ringSource.stop();
        ringSource=ctx.createBufferSource(); ringSource.buffer=mechanism;
        ringSource.connect(pan(p)).connect(bus); ringSource.start(); break;
      case 'empty':
        if (ctx.currentTime<emptyUntil) break;
        emptyUntil=ctx.currentTime+0.22;
        knock(0.21,255,100,0.09,0.074);
        hiss(0.21,1710,3.1,0.17,0.063,0.064); break;
      case 'supply':
        hiss(-0.06,1270,0.97,0.19,0.5,0,0.07,3100);
        for (const d of [0.082,0.158,0.218]) {
          knock(0.12,rand(450,660),223,0.082,0.1,d);
          hiss(0.16,2770,2.7,0.17,0.086,d);
        }
        break;
      case 'note':
        for (let k=0;k<4;k++) hiss(0.08-k*0.065,rand(2500,4200),0.85,0.105,
          0.31,k*0.072,0.042,rand(810,1730));
        break;
      case 'safe':
        for (const d of [0,0.038,0.11]) {
          knock(-0.2,rand(2090,2580),1850,0.047,0.19,d);
          hiss(-0.2,3130,1.2,0.11,0.092,d);
        }
        hiss(0.21,359,1.8,0.65,0.4,0.25,0.04,132);
        knock(0.21,141,51,0.29,0.46,0.35);
        hiss(-0.31,465,8.5,0.46,1.69,0.46,0.23,139); break;
      case 'blackout':
        mains.gain.setTargetAtTime(0,ctx.currentTime,0.018);
        air.gain.setTargetAtTime(cover?0.31:0.66,ctx.currentTime,0.12);
        dark=true;
        hiss(p,2900,0.74,0.32,0.16);
        hiss(-0.48,1080,1.9,0.23,0.24,0.058);
        knock(p,146,37,0.31,0.62,0.089);
        hiss(0.24,333,4,0.67,0.88,0.123,0.038,74); break;
      case 'escape':
        knock(p,155,47,0.32,0.61);
        for (let i=0;i<8;i++) hiss(-0.35+0.095*i,rand(1240,3800),0.88,
          rand(0.18,0.32),0.12,0.02+i*0.032,0.006,714);
        hiss(0.55,256,1.2,0.92,0.51,0.38,0.016,135);
        knock(0.55,147,59,0.21,0.34,0.41);
        hiss(-0.06,1180,1,0.25,0.67,0.53,0.15,2180); break;
      case 'torch':
        hiss(0.24,3300,1.7,0.38,0.061);
        knock(0.24,710,370,0.064,0.049,0.049); break;
      case 'pick':
        hiss(0.15,1340,1.4,0.27,0.24,0,0.032,4300);
        knock(0.11,2620,2500,0.047,0.33,0.09);
        hiss(0.09,3500,3,0.25,0.15,0.12); break;
      case 'locked': case 'unlock':
        for (const d of [0,0.12]) {
          hiss(0.18,1350,1.4,0.37,0.15,d);
          knock(0.1,168,90,0.17,0.21,d);
        }
        if (id==='unlock') hiss(-0.36,490,10,0.63,1.48,0.2,0.1,155);
        break;
      case 'hide': case 'unhide':
        hiss(-0.5,716,9,0.34,0.47,0,0.05,261);
        hiss(0.38,196,1,0.87,0.37,0.24);
        knock(0.38,138,53,0.22,0.31,0.24); break;
      case 'chase':
        hiss(hunter,306,2.4,1.25,1.26,0,0.12,99);
        hiss(hunter,1100,2,0.32,0.85,0,0.09,370);
        rasp(hunter,1.15,0.79,0.1); breath=0.92;
        knock(0,109,36,0.225,0.73); break;
      case 'shriek':
        hiss(p,320,8.4,.73,1.35,0,.078,1180);
        hiss(-.4,1290,6,.46,.91,.26,.12,361);
        hiss(.2,1700,2,.41,1.5,.04,.034,390);
        hiss(0,197,1.1,.85,1.41,.03,.063,62);break;
      case 'shock':
        for(let i=0;i<11;i++)hiss(p,3700,1.8,.29,.05,i*.047,.002,890);
        hiss(0,180,4.8,.57,.53,.01,.003,96);break;
      case 'foam':
        hiss(.2,3400,1.6,.47,1.8,0,.04,720);
        hiss(.1,1820,.7,.28,2.4,.16,.11,590);break;
      case 'smash':
        for(let i=0;i<8;i++)hiss(.5-i*.13,rand(800,2800),1.2,.56,.27,i*.036,.005,118);
        hiss(.2,244,1.38,.83,.68,.064,.005,63);break;
      case 'caught':
        unease=0;
        tension.gain.setTargetAtTime(0,ctx.currentTime,0.32);
        if (ringSource) { ringSource.stop(); ringSource=null; }
        knock(0,176,36,0.42,0.94);
        hiss(0,225,1,1.42,1.43,0,0.016,72);
        hiss(-0.24,1890,1.68,0.49,0.81,0,0.026,376);
        hiss(0.26,618,6,0.92,1.27,0.035,0.059,185); break;
      case 'map':
        hiss(-0.3,2760,0.78,0.135,0.31,0,0.055,860);
        hiss(0.17,4300,1,0.065,0.22,0.09,0.03,1230); break;
      case 'start': case 'win':
        travel=0.45; beat=0; stride=0; wasRunning=0; spatial=0; drip=3; breath=1;
        lungs=0; unease=0; ready=undefined; dark=undefined;
        tension.gain.setTargetAtTime(0,ctx.currentTime,0.14);
        if (ringSource) { ringSource.stop(); ringSource=null; }
        hiss(-0.3,245,1.6,0.55,1.72,0,0.14,74);
        if (id==='start') {
          knock(0.38,168,37,0.26,0.81);
          hiss(0.38,916,1.25,0.29,0.32);
        } else hiss(0.36,840,0.96,0.14,2.8,0,0.39,310);
        break;
    }
  }
  return {start, update, effect, mute(value){muted=!!value; adjust();}, pause(value){paused=!!value; adjust();}};
}
