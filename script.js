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

let ac;
let analyser;
let songNode;
let bins;
let wave;
let using = ''; // file or mic
let micNode;
let stream;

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
    song.currentTime = (song.currentTime / song.duration) * 100; 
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

function bars(w,h) {
    analyser.getByteFrequencyData(bins);
    const numBars = 72;
    const spacing = 4;
    const maxW = Math.min(w*0.72, 760);
    const bw = (maxW - spacing * (numBars-1)) / numBars;
    const offsetX = (w-maxW) / 2;
    ctx.fillStyle='#e8e8e6';
    for (let i =0; i<numBars;i++) {
        const level = bins[i] / 255;
        const bh = Math.max(2,level*h*0.42);
        const x = offsetX + i *(bw + spacing);
        ctx.fillRect(x,h-bh-90,bw,bh);
    }
}
function loop() {
    requestAnimationFrame(loop);
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.fillStyle='#0e0e10';
    ctx.fillRect(0,0,w,h);
    if (!using || (using === 'file' && song.paused)) return;
    bars(w,h);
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