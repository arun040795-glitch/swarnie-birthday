// Main interactivity for Swarnie's birthday page
const TARGET = new Date('2025-11-04T00:00:00');

// Countdown
function pad(n){return n.toString().padStart(2,'0')}
const countdownEl = document.getElementById('countdown');
function updateCountdown(){
  const now = new Date();
  let diff = TARGET - now;
  if(diff <= 0){
    countdownEl.textContent = "🎉 It's Swarnie's Birthday! 🎂";
    return;
  }
  const days = Math.floor(diff / (1000*60*60*24));
  diff %= (1000*60*60*24);
  const hours = Math.floor(diff / (1000*60*60));
  diff %= (1000*60*60);
  const mins = Math.floor(diff / (1000*60));
  const secs = Math.floor((diff / 1000) % 60);
  countdownEl.textContent = `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}
updateCountdown();
setInterval(updateCountdown,1000);

// Confetti setup
const confettiCanvas = document.getElementById('confetti-canvas');
const jsConfetti = new JSConfetti({ canvas: confettiCanvas });

function smallBurst(){
  jsConfetti.addConfetti({
    confettiNumber: 80,
    confettiRadius: 6,
    confettiColors: ['#ffd36b','#ffb6d5','#ff7ab6','#d4af37'],
  });
}
function bigBurst(){
  jsConfetti.addConfetti({
    confettiNumber: 400,
    confettiRadius: 8,
    confettiColors: ['#ffd36b','#ffb6d5','#ff7ab6','#d4af37'],
    emojis: ['🎉','🥳','🎈'],
  });
}

// Party poppers button
document.getElementById('pop-btn').addEventListener('click', ()=>{
  bigBurst();
  showSparkles();
});

// YouTube embed - injected on click so it can autoplay after user interaction
const YT_LINK = "https://www.youtube.com/embed/GS5LFP4igF0?autoplay=1&rel=0&controls=1";
const ytContainer = document.getElementById('yt-container');
document.getElementById('play-music').addEventListener('click', function playMusic(){
  if(ytContainer.style.display === 'block') return; // already loaded
  const iframe = document.createElement('iframe');
  iframe.setAttribute('src', YT_LINK);
  iframe.setAttribute('allow', 'autoplay; encrypted-media; fullscreen');
  iframe.setAttribute('title','Birthday music');
  ytContainer.appendChild(iframe);
  ytContainer.style.display = 'block';
});

// Sparkles generator (SVG inside cake)
function showSparkles(){
  const sparklesGroup = document.getElementById('sparkles');
  sparklesGroup.innerHTML = '';
  const bboxCenters = [
    {x:200, y:100},
    {x:300, y:80},
    {x:400, y:100},
  ];
  for(let i=0;i<18;i++){
    const cx = bboxCenters[i%3].x + (Math.random()*120 - 60);
    const cy = bboxCenters[i%3].y + (Math.random()*80 - 40);
    const r = 3 + Math.random()*6;
    const circle = document.createElementNS('http://www.w3.org/2000/svg','circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', r);
    circle.setAttribute('fill', i%2 ? '#ffd36b' : '#ff7ab6');
    circle.setAttribute('class','sparkle');
    sparklesGroup.appendChild(circle);
    // animate
    (function(el){
      setTimeout(()=>{
        el.style.opacity = '1';
        el.style.transform = `translateY(${ -10 - Math.random()*20 }px) scale(1.2)`;
      }, 30 + Math.random()*200);
      setTimeout(()=>{
        el.style.opacity = '0';
        el.style.transform = `translateY(${ -40 - Math.random()*40 }px) scale(0.6)`;
      }, 800 + Math.random()*700);
    })(circle);
  }
  sparklesGroup.style.opacity = '1';
  setTimeout(()=>{ sparklesGroup.style.opacity = '0'; }, 1600);
}

// Candle blow detection using microphone
let audioCtx, analyser, dataArray, sourceNode, listening = false;
const blowThreshold = 0.15; // tweak if needed
const blowHoldMs = 220; // minimum sustained loudness to count as blow
let blowTimer = null;
let blown = false;

async function startListening(){
  try{
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    sourceNode = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    sourceNode.connect(analyser);
    dataArray = new Uint8Array(analyser.fftSize);
    listening = true;
    monitorVolume();
  }catch(e){
    console.warn('Microphone access denied or failed:', e);
    alert('Microphone access is required to blow out the candles. Please allow microphone use.');
  }
}

function getRMS(){
  analyser.getByteTimeDomainData(dataArray);
  let sum = 0;
  for(let i=0;i<dataArray.length;i++){
    const v = (dataArray[i] - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / dataArray.length);
}

function monitorVolume(){
  if(!listening) return;
  const rms = getRMS();
  if(rms > blowThreshold){
    if(!blowTimer) blowTimer = Date.now();
    else if(Date.now() - blowTimer > blowHoldMs && !blown){
      // detected blow
      extinguishCandles();
      blown = true;
    }
  }else{
    blowTimer = null;
  }
  requestAnimationFrame(monitorVolume);
}

// Candle extinguish animation
function extinguishCandles(){
  // hide flames
  document.querySelectorAll('.flame').forEach(f => {
    f.classList.add('out');
  });
  // small sparkle and confetti
  showSparkles();
  smallBurst();
  setTimeout(()=>{ bigBurst(); }, 700);
}

// Reset candles to relight
document.getElementById('reset-btn').addEventListener('click', ()=>{
  document.querySelectorAll('.flame').forEach(f => {
    f.classList.remove('out');
  });
  blown = false;
  // re-show small sparkles briefly
  showSparkles();
});

// Start listening when the user interacts (click anywhere inside page wrap)
document.body.addEventListener('click', function initMicro(e){
  if(!listening){
    startListening();
  }
  // remove this listener once started
  document.body.removeEventListener('click', initMicro);
}, { once: true });

// Also start listening when user focuses the play button (access gesture)
document.getElementById('play-music').addEventListener('keydown', ()=>{
  if(!listening) startListening();
});

// Small periodic gentle confetti to keep atmosphere
setInterval(()=>{
  if(!blown) smallBurst();
}, 6000);
