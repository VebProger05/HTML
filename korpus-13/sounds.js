// Campus acoustics. Everything is synthesized locally, with no asset or mic access.
function createCampusSound() {
  let ctx, bus, volume, noise, rumble, wind, shade, hunter, distance, direction;
  let muted = false, paused = false, travel = 0, stride = 0, side = 1;
  let drip = 3, draft = 1, beat = 0, breath = 1, spatial = 0, wasRunning = 0;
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
      function bed(hz, q, level, x, rate) {
        const src = ctx.createBufferSource(), f = filter('bandpass', hz, q);
        src.buffer = rumble; src.loop = true; src.playbackRate.value = rate;
        src.connect(f).connect(gain(level)).connect(pan(x)).connect(bus);
        src.start(0,rand(0,4)); return f.frequency;
      }
      bed(67,1.2,0.125,0,0.76);
      wind = bed(345,1.65,0.092,-0.58,1.11);
      shade = bed(190,3.4,0.106,0.64,0.87);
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
  function foot(target, strength, heavy) {
    const v = strength*rand(0.86,1.08);
    knock(target,rand(107,136),heavy?41:60,v*(heavy?0.32:0.15),heavy?0.43:0.27);
    hiss(target,heavy?180:310,1.2,0.68*v,0.24,0.014);
    hiss(target,rand(1250,2300),0.86,v*0.25,0.115,0.04);
    hiss(target,heavy?870:2650,1.2,v*0.1,0.16,0.092,0.025,470);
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
  function update(dt, {speed=0,running,hidden,dist=99,pan=0,pursuerSpeed=0,chasing,occluded}={}) {
    if (!ctx || muted || paused || ctx.state !== 'running') return;
    dt = Math.min(0.12,Math.max(0,dt));
    if ((draft-=dt)<=0) {
      draft=rand(1.8,4.9);
      wind.setTargetAtTime(rand(176,602),ctx.currentTime,1.3);
      shade.setTargetAtTime(rand(138,355),ctx.currentTime,1.6);
    }
    if ((drip-=dt)<=0) { drip = rand(4.2,10.3); pipes(); }
    const near = clamp((23-dist)/19), level = Math.pow(near,1.65)*(occluded?0.42:1);
    if ((spatial-=dt)<=0) {
      spatial = 0.045;
      const t = ctx.currentTime;
      distance.gain.setTargetAtTime(level,t,0.046);
      hunter.frequency.setTargetAtTime(occluded?520:2500+near*9800,t,0.067);
      if (direction.pan) direction.pan.setTargetAtTime(panTo(pan)*0.94,t,0.055);
    }
    if (speed>0.12 && !hidden) {
      travel += dt*speed;
      if (travel >= (running?1.34:0.93)) {
        travel=0;
        foot((side*=-1)*0.14,running?1:0.65,false);
      }
    } else travel=0.45;
    if (running && speed>1.5) wasRunning = Math.min(3,wasRunning+dt);
    else wasRunning=Math.max(0,wasRunning-dt);
    if (near>0 && pursuerSpeed>0.09) {
      stride+=pursuerSpeed*dt;
      if (stride >= (chasing?1.16:0.91)) {
        stride=0; foot(hunter,chasing?1.2:0.87,true);
      }
    }
    if ((breath-=dt)<=0) {
      breath=chasing?rand(0.72,1.14):rand(1.58,2.7);
      if (level>0.015) {
        hiss(hunter,321,2.9,0.8,1.05,0,0.21,103);
        hiss(hunter,1720,1.36,0.14,0.89,0.1,0.18,430);
      }
      if (wasRunning>0.6) hiss(0,1120,0.83,0.033*wasRunning,0.66,0,0.14,480);
    }
    const alarm = Math.max(chasing?0.9:0,clamp((10-dist)/8)*(occluded?0.5:1),wasRunning*0.1);
    if ((beat-=dt)<=0 && alarm>0.08) {
      beat=0.96-0.49*alarm;
      knock(0,92,44,alarm*0.165,0.24);
      knock(0,79,47,alarm*0.115,0.24,0.135);
    }
  }
  function effect(id) {
    if (!ctx || muted || paused) return;
    switch(id) {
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
        knock(0,109,36,0.225,0.73); break;
      case 'caught':
        knock(0,176,36,0.42,0.94);
        hiss(0,225,1,1.42,1.43,0,0.016,72);
        hiss(-0.24,1890,1.68,0.49,0.81,0,0.026,376);
        hiss(0.26,618,6,0.92,1.27,0.035,0.059,185); break;
      case 'map':
        hiss(-0.3,2760,0.78,0.135,0.31,0,0.055,860);
        hiss(0.17,4300,1,0.065,0.22,0.09,0.03,1230); break;
      case 'start': case 'win':
        travel=0.45; beat=0; stride=0; wasRunning=0; spatial=0; drip=3; breath=1;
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
