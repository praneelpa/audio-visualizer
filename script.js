const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const song = document.getElementById('audio');
const filePicker = document.getElementById('fileInput');
const playPause = document.getElementById('playPause');
const scrubber = document.getElementById('scrubber');
const timer = document.getElementById('timer');
const statusTxt = document.getElementById('status');
const playerBar = document.getElementById('player');
const micToggle = document.getElementById('micToggle');
const viewBtns = document.querySelectorAll('.view-btn');


let ac;
let analyser;
let songNode;
let bins;
let wave;
let using = ''; // file or mic
let micNode;
let stream;
let currentView = 'bars';

function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
}
window.addEventListener('resize', resize);
resize();

function setupAudio() {
    if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext) ();
    analyser = ac.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.82;
    bins = new Uint8Array(analyser.frequencyBinCount);
    wave = new Uint8Array(analyser.fftSize);
    }
    if (ac.state === 'suspended') {
        ac.resume();
    }
}
filePicker.addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;

    setupAudio();
    killMic();
    song.src = URL.createObjectURL(f);
    if (!songNode) {
        songNode = ac.createMediaElementSource(song);
    }
    songNode.connect(analyser);
    analyser.connect(ac.destination);
    using = 'file';
    playerBar.classList.remove('hidden');
    statusTxt.textContent = f.name.toLowerCase();
    song.play();
});
playPause.addEventListener('click', () => {
    if (song.paused) {
        song.play();
    } else {
        song.pause();
    }
});
song.addEventListener('play', () => {
    playPause.textContent = '❚❚';
});
song.addEventListener('pause', () => {
    playPause.textContent = '▶';
});
song.addEventListener('timeupdate', () => {
    if (!song.duration) return;
    scrubber.value = (song.currentTime / song.duration) * 100; 
    timer.textContent = `${secToMin(song.currentTime)} / ${secToMin(song.duration)}`;
});
scrubber.addEventListener('input', () => {
    if(!song.duration) return;
    song.currentTime=(scrubber.value/100) * song.duration;
});
function secToMin(s) {
    const mins = Math.floor(s/60);
    const secs = Math.floor(s%60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
}
viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
        viewBtns.forEach((b) => b.classList.remove('on'));
        btn.classList.add('on');
        currentView = btn.dataset.view;
    });
});

function bars(w,h) {
    analyser.getByteFrequencyData(bins);
    const numBars = 72;
    const spacing = 4;
    const maxW = Math.min(w*0.72, 760);
    const bw = (maxW - spacing * (numBars-1)) / numBars;
    const offsetX = (w-maxW) / 2;
    const centerY = h/2;
    for (let i =0; i<numBars;i++) {
        const level = bins[i] / 255;
        const bh = Math.max(2,level*h*0.42);
        const x = offsetX + i * (bw + spacing);
        ctx.fillStyle = level > 0.72 ? '#ff5a36' : '#e8e8e6';
        ctx.fillRect(x,centerY - bh / 2,bw,bh);
    }
}
function oscilloscope(w,h) {
    analyser.getByteTimeDomainData(wave);
    ctx.beginPath();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#e8e8e6';
    const step = w/wave.length;
    for (let i =0; i < wave.length; i++) {
        const sample = (wave[i] - 128) / 128;
        const x = i * step;
        const y = h/2 + sample * (h * 0.3);
        if (i === 0) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
    }
    ctx.stroke()
}
function circle(w,h) {
    analyser.getByteFrequencyData(bins);
    const cx = w/2;
    const cy=h/2;
    const baseR = Math.min(w,h) * 0.10;
    const pts = 120;
    ctx.beginPath();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#e8e8e6';
    for(let i = 0; i < pts; i++) {
        const idx = i % pts;
        const theta = (idx/pts) * Math.PI * 2 - Math.PI / 2;
        const bump = (bins[idx]/255) * 90;
        const r = baseR + bump;
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
    }
    ctx.closePath();
    ctx.stroke();
}
function flatLine(w, h) {
    ctx.strokeStyle = '#26262a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.15, h / 2);
    ctx.lineTo(w * 0.85, h / 2);
    ctx.stroke();
}
function loop() {
    requestAnimationFrame(loop);
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.fillStyle='rgba(14,14,16,0.35)';
    ctx.fillRect(0,0,w,h);
    if (!using || (using === 'file' && song.paused)) {
        flatLine(w,h);
        return;
    }
    if (currentView === 'bars') bars(w,h);
    else if (currentView === 'wave') oscilloscope(w,h);
    else circle(w,h);
}
loop();
micToggle.addEventListener('click', async () => {
    if (using === 'mic') {
        killMic();
        using = '';
        statusTxt.textContent = 'idle';
        return;
    }
    try {
        setupAudio();
        song.pause();
        if (songNode) songNode.disconnect();
        analyser.disconnect();

        stream = await navigator.mediaDevices.getUserMedia({audio: true});
        micNode = ac.createMediaStreamSource(stream);
        micNode.connect(analyser);

        using = 'mic';
        playerBar.classList.add('hidden');
        micToggle.classList.add('on');
        statusTxt.textContent = 'mic live';
    } catch (err) {
        statusTxt.textContent = 'mic blocked';
    }
});
function killMic() {
    if (micNode) {
        micNode.disconnect();
        micNode = null;
    }
    if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
    }
    micToggle.classList.remove('on');
}
window.addEventListener('keydown', (e)=> {
    if (e.code === "Space" && using==='file') {
        e.preventDefault();
        if (song.paused) song.play();
        else song.pause();
    }
});