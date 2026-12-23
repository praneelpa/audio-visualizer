const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const song = document.getElementById('audio');
const filePicker = document.getElementById('fileInput');
const playPause = document.getElementById('playPause');
const scrubber = document.getElementById('scrubber');
const timer = document.getElementById('timer');
const statusTxt = document.getElementById('status');
const playerBar = document.getElementById('player');

let ac;
let analyser;
let bins;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

filePicker.addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;

    ac = new (window.AudioContext || window.webkitAudioContext) ();
    analyser = ac.createAnalyser();
    analyser.fftSize = 512;
    bins = new Uint8Array(analyser.frequencyBinCount);

    song.src = URL.createObjectURL(f);
    const src = ac.createMediaElementSource(song);
    src.connect(analyser);
    analyser.connect(ac.destination);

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
    song.currentTime = (scrubber.value / 100) * song.duration; 
});
function secToMin(s) {
    const mins = Math.floor(s/60);
    const secs = Math.floor(s%60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
}