# audio visualizer

A minimal audio visualizer built with plain HTML, CSS, and JavaScript using the Web Audio API and HTML5 Canvas.

**Live demo:** [audio-visualizer-ruby-sigma.vercel.app](https://audio-visualizer-ruby-sigma.vercel.app)

## features
- **local audio playback:** drop in any audio file (`.mp3`, `.wav`, `.ogg`, etc.) with a custom bottom player bar, scrubber, timestamp, and spacebar play/pause
- **live mic mode:** visualizes real-time audio from your microphone using `getUserMedia`
- **3 visual modes:**
  - `bars` — centered frequency bars that flash orange (`#ff5a36`) when a frequency bin hits loud peaks
  - `wave` — real-time oscilloscope waveform
  - `ring` — circular frequency spectrum
- **clean canvas rendering:** HiDPI (`devicePixelRatio`) scaling so lines stay sharp on retina displays.

## how it works
No external libraries or frameworks—just the browser's built-in Web Audio API:
1. Audio from either the `<audio>` element or the mic stream gets routed into an `AnalyserNode` (`fftSize = 512`, `smoothingTimeConstant = 0.82`).
2. Every animation frame (`requestAnimationFrame`), the canvas pulls either frequency data (`getByteFrequencyData`) for the bars/ring modes or time-domain data (`getByteTimeDomainData`) for the wave mode.
3. Each mode maps those 0–255 byte values to bar heights, line offsets, or radial points around the center of the screen.

## errors faced while building
- **second song crash:** creating a new `MediaElementSource` every time a new file was uploaded threw an `InvalidStateError`. Fixed it by caching `songNode` and reusing the same `AudioContext`.
- **mic feedback loop:** switching from a song to mic mode left the analyser connected to `ac.destination`, which caused instant speaker screeching. Fixed it by disconnecting the analyser from the output whenever mic mode is active and stopping the media tracks when toggling off.
- **blurry canvas:** the canvas looked fuzzy on high-DPI screens until I scaled the backing buffer by `window.devicePixelRatio` and applied `ctx.setTransform`.

## running it locally
If you only want to test local audio files, you can just clone the repo and open `index.html` in your browser.

Browsers block microphone access on `file://` URLs, so to use mic mode locally, run a quick server in the project folder:
```bash
python -m http.server
