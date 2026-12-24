const byId = id => document.getElementById(id);
const card = byId('card'), cover = byId('cover'), letter = byId('letter');
const sound = byId('sound'), song = byId('song'), frog = byId('frog');
const video = byId('clip'), screenFrog = byId('laugh');
const frame = screenFrog.getContext('2d', {willReadFrequently: true});
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let musicWanted = false, muted = false, playing = false, frameId;
song.volume = .48;
video.volume = .78;

const code = byId('code');
code.oninput = () => {
  code.removeAttribute('aria-invalid');
  byId('error').textContent = '';
};
byId('unlock').onsubmit = event => {
  event.preventDefault();
  if (code.value !== '1224') {
    code.setAttribute('aria-invalid', 'true');
    byId('error').textContent = '密码不对，再试一次吧';
    code.focus();
    code.select();
    return;
  }
  code.value = '';
  byId('entry').hidden = true;
  card.hidden = false;
  byId('open').focus({preventScroll:true});
};

function syncSound() {
  video.muted = muted;
  if (playing || !musicWanted || muted) song.pause();
  else song.play().catch(() => { if (song.paused && !playing) showSound(false); });
  showSound(!muted && (playing || musicWanted));
}
function showSound(on) {
  sound.setAttribute('aria-pressed', String(on));
  sound.setAttribute('aria-label', on ? '关闭声音' : playing ? '开启原声' : '播放音乐');
}
sound.onclick = () => {
  muted = sound.getAttribute('aria-pressed') === 'true';
  if (!playing) musicWanted = !muted;
  syncSound();
};

// Keep the original frame timing and audio together. Key out the white studio backdrop.
function paintFrame() {
  if (!playing) return;
  if (video.readyState >= 2) {
    const {width, height} = screenFrog;
    frame.drawImage(video, 0, 0, width, height);
    const pixels = frame.getImageData(0, 0, width, height);
    const data = pixels.data;
    for (let i=0; i<data.length; i+=4) {
      const low = Math.min(data[i],data[i+1],data[i+2]);
      if (low>193) data[i+3] = (221-low)*10;
    }
    frame.putImageData(pixels, 0, 0);
    screenFrog.hidden = false;
    frog.classList.add('live');
  }
  frameId = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(paintFrame) : requestAnimationFrame(paintFrame);
}
function stopLaugh() {
  if (!playing) return;
  playing = false;
  if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameId);
  else cancelAnimationFrame(frameId);
  video.pause();
  video.currentTime = 0;
  screenFrog.hidden = true;
  frog.classList.remove('live');
  frog.setAttribute('aria-pressed','false');
  frog.setAttribute('aria-label','戳奶蛙，播放大笑原声和动作');
  syncSound();
}
frog.onclick = () => {
  if (playing) return stopLaugh();
  playing = true;
  syncSound();
  frog.setAttribute('aria-pressed','true');
  frog.setAttribute('aria-label','停止大笑');
  video.play().then(() => {
    if (playing) paintFrame();
  }).catch(stopLaugh);
};
video.onended = stopLaugh;
video.onerror = stopLaugh;

function changeCard(open) {
  stopLaugh();
  cover.hidden = open;
  letter.hidden = !open;
  card.classList.toggle('inside',open);
  byId(open ? 'close' : 'open').focus({preventScroll:true});
  if (open) {
    musicWanted = !muted;
    syncSound();
    celebrate();
  }
}
byId('open').onclick = () => changeCard(true);
byId('close').onclick = () => changeCard(false);
byId('again').onclick = celebrate;
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!letter.hidden) changeCard(false);
  else stopLaugh();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopLaugh();
    song.pause();
  } else syncSound();
});

const canvas = byId('confetti'), ctx = canvas.getContext('2d');
const colors = ['#e71c21','#ffba00','#0b90ff','#ff7b96','#23bc95','#ff822a'];
let shower;
function celebrate() {
  cancelAnimationFrame(shower);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio,2);
  canvas.width = w*dpr;
  canvas.height = h*dpr;
  ctx.scale(dpr,dpr);
  const rand = Math.random, count = reduce.matches ? 35 : w < 700 ? 108 : 180;
  const pieces = Array.from({length:count}, (_,i) => ({
    side:i%2, color:colors[i%colors.length], speed:.08+rand()*.62, lift:1.08+rand()*1.02,
    rot:rand()*6, size:Math.min(w,h)*(.006+rand()*.009), delay:rand()*.24
  }));
  const start = performance.now();
  function render(now) {
    const elapsed = (now-start)/850;
    ctx.clearRect(0,0,w,h);
    if (elapsed > (reduce.matches ? .65 : 3.2)) return;
    for (const p of pieces) {
      const t = (reduce.matches ? .7 : elapsed) - p.delay;
      if (t<0) continue;
      const x = w*(p.side+(p.side ? -1 : 1)*p.speed*(1-Math.exp(-1.8*t)))+Math.sin(6*t+p.rot)*12;
      const y = h*(.78-p.lift*t+.83*t*t);
      if (y>h+20) continue;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(p.rot+t*5);
      ctx.scale(Math.cos(p.rot+8*t),1);
      ctx.fillStyle=p.color;
      ctx.fillRect(-p.size/2,-p.size,p.size,2*p.size);
      ctx.restore();
    }
    shower = requestAnimationFrame(render);
  }
  shower = requestAnimationFrame(render);
}
