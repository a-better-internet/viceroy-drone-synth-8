window.onload = function () {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioContext();

  const waves = ['sine', 'square', 'triangle', 'sawtooth'];
  const oscillators = {};
  const gains = {};
  const panners = {};
  const pitches = {};

  const masterGain = audioCtx.createGain();
  masterGain.gain.value = 1;

  // Tremolo setup
  const tremoloGain = audioCtx.createGain();
  const tremoloOsc = audioCtx.createOscillator();
  tremoloOsc.frequency.value = 0;
  tremoloOsc.connect(tremoloGain.gain);
  tremoloOsc.start();

  // Filter
  const biquadFilter = audioCtx.createBiquadFilter();
  biquadFilter.type = 'lowpass';
  biquadFilter.frequency.value = 1000;
  
  

  // Distortion #1 & #2
  const distortion = audioCtx.createWaveShaper();
  const distortion2 = audioCtx.createWaveShaper();

  function makeDistortionCurve(amount) {
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      let x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function makeDistortionCurve2(amount) {
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    for (let i = 0; i < n_samples; i++) {
      let x = (i * 2) / n_samples - 1;
      curve[i] = Math.tanh(amount * x);
    }
    return curve;
  }

  function createImpulse(duration = 2, decay = 2) {
    const rate = audioCtx.sampleRate;
    const length = rate * duration;
    const impulse = audioCtx.createBuffer(2, length, rate);
    for (let i = 0; i < 2; i++) {
      let channel = impulse.getChannelData(i);
      for (let j = 0; j < length; j++) {
        channel[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / length, decay);
      }
    }
    return impulse;
  }

  const convolver = audioCtx.createConvolver();
  convolver.buffer = createImpulse();

  // Delay and Feedback
  const delayNode = audioCtx.createDelay();
  delayNode.delayTime.value = 0;

  const delayFeedbackGain = audioCtx.createGain();
  delayFeedbackGain.gain.value = 0;

  delayNode.connect(delayFeedbackGain);
  delayFeedbackGain.connect(delayNode);
  
  // Harmonizer Setup
const harmonizerGain = audioCtx.createGain();
harmonizerGain.gain.value = 0;

const harmonizerDelay = audioCtx.createDelay();
harmonizerDelay.delayTime.value = 0.01; // Small delay for granular pitch shifting

const harmonizerPitchLFO = audioCtx.createOscillator();
const harmonizerPitchGain = audioCtx.createGain();
harmonizerPitchLFO.frequency.value = 5;
harmonizerPitchGain.gain.value = 0.005; // Depth of pitch modulation

harmonizerPitchLFO.connect(harmonizerPitchGain);
harmonizerPitchGain.connect(harmonizerDelay.delayTime);
harmonizerPitchLFO.start();

// Route masterGain to harmonizer chain
masterGain.connect(harmonizerDelay).connect(harmonizerGain).connect(audioCtx.destination);

// Harmonizer UI Controls
document.getElementById('harmonizerVolume').addEventListener('input', (e) => {
  harmonizerGain.gain.value = parseFloat(e.target.value);
});

document.getElementById('harmonizerPitch').addEventListener('input', (e) => {
  const semitones = parseFloat(e.target.value);
  const pitchRatio = Math.pow(2, semitones / 12);
  harmonizerPitchGain.gain.value = 0.005 * (pitchRatio - 1); // Modulate delay time for pitch effect
});

  // Advanced Harmonizer Modes
const chorusGain = audioCtx.createGain();
chorusGain.gain.value = 0;

const chorusDelay = audioCtx.createDelay();
chorusDelay.delayTime.value = 0.02; // Base delay for chorus effect

const chorusLFO = audioCtx.createOscillator();
const chorusLFODepth = audioCtx.createGain();
chorusLFO.frequency.value = 0.25; // Slow modulation for chorus
chorusLFODepth.gain.value = 0.01;

chorusLFO.connect(chorusLFODepth);
chorusLFODepth.connect(chorusDelay.delayTime);
chorusLFO.start();

masterGain.connect(chorusDelay).connect(chorusGain).connect(audioCtx.destination);

document.getElementById('chorusVolume').addEventListener('input', (e) => {
  chorusGain.gain.value = parseFloat(e.target.value);
});

// Tape Wow & Flutter
const wowFlutterGain = audioCtx.createGain();
wowFlutterGain.gain.value = 0;

const wowFlutterDelay = audioCtx.createDelay();
wowFlutterDelay.delayTime.value = 0.005;

const wowFlutterLFO = audioCtx.createOscillator();
const wowFlutterDepth = audioCtx.createGain();
wowFlutterLFO.frequency.value = 0.5; // Slow wow rate
wowFlutterDepth.gain.value = 0.003; // Subtle pitch modulation

wowFlutterLFO.connect(wowFlutterDepth);
wowFlutterDepth.connect(wowFlutterDelay.delayTime);
wowFlutterLFO.start();

masterGain.connect(wowFlutterDelay).connect(wowFlutterGain).connect(audioCtx.destination);

document.getElementById('wowFlutterVolume').addEventListener('input', (e) => {
  wowFlutterGain.gain.value = parseFloat(e.target.value);
});

  // Ring Modulator
  const ringModGain = audioCtx.createGain();
  ringModGain.gain.value = 0;

  const ringModOsc = audioCtx.createOscillator();
  ringModOsc.type = 'sine';
  ringModOsc.frequency.value = 30;
  ringModOsc.start();
  ringModOsc.connect(ringModGain.gain);
  
  // Multi-Voice Detuned Harmonizer Stack (SuperSaw-like)
const supersawGain = audioCtx.createGain();
supersawGain.gain.value = 0;

const detuneOffsets = [-12, -7, -5, 0, 5, 7, 12];
const supersawOscillators = [];

detuneOffsets.forEach(offset => {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const panner = audioCtx.createStereoPanner();

  osc.type = 'sawtooth';
  osc.frequency.value = 110 * Math.pow(2, offset / 12);
  gain.gain.value = 0.1; // Blend level per voice
  panner.pan.value = (Math.random() * 2 - 1) * 0.7; // Spread in stereo field

  osc.connect(gain).connect(panner).connect(supersawGain);
  osc.start();

  supersawOscillators.push({ osc, gain, panner });
});

supersawGain.connect(audioCtx.destination);

document.getElementById('supersawVolume').addEventListener('input', (e) => {
  supersawGain.gain.value = parseFloat(e.target.value);
});
  
  

// Shimmer Reverb (Pitch-Shifted Feedback)
const shimmerGain = audioCtx.createGain();
shimmerGain.gain.value = 0;

const shimmerDelay = audioCtx.createDelay();
shimmerDelay.delayTime.value = 0.2;

const shimmerPitchLFO = audioCtx.createOscillator();
const shimmerPitchGain = audioCtx.createGain();
shimmerPitchLFO.frequency.value = 0.1;
shimmerPitchGain.gain.value = 0.005;

shimmerPitchLFO.connect(shimmerPitchGain);
shimmerPitchGain.connect(shimmerDelay.delayTime);
shimmerPitchLFO.start();

const shimmerFeedback = audioCtx.createGain();
shimmerFeedback.gain.value = 0.4;

shimmerDelay.connect(shimmerFeedback);
shimmerFeedback.connect(shimmerDelay);

const shimmerMix = audioCtx.createGain();
shimmerDelay.connect(shimmerMix);
shimmerMix.connect(shimmerGain).connect(audioCtx.destination);

masterGain.connect(shimmerDelay);

document.getElementById('shimmerVolume').addEventListener('input', (e) => {
  shimmerGain.gain.value = parseFloat(e.target.value);
});

  // Granular Noise Layer
  const granularGain = audioCtx.createGain();
  granularGain.gain.value = 0;

  function createNoiseBuffer() {
    const bufferSize = audioCtx.sampleRate * 2;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * 0.1;
    }
    return noiseBuffer;
  }
  const noiseBuffer = createNoiseBuffer();
// --- Randomness Expansion ---
function initRandomness() {
  // Organic Drift Function
  function createOrganicDrift(targetParam, depth, intervalMs) {
    setInterval(() => {
      const randomVal = (Math.random() * 2 - 1) * depth;
      targetParam.linearRampToValueAtTime(randomVal, audioCtx.currentTime + intervalMs / 1000);
    }, intervalMs);
  }

  waves.forEach((type) => {
    createOrganicDrift(oscillators[type].detune, 5, 3000);
    createOrganicDrift(panners[type].pan, 0.3, 5000);
  });
  createOrganicDrift(biquadFilter.detune, 50, 4000);


}

  let granularSource;
  function playGranular() {
    if (granularSource) {
      granularSource.stop();
      granularSource.disconnect();
    }
    granularSource = audioCtx.createBufferSource();
    granularSource.buffer = noiseBuffer;

    const granularGainNode = audioCtx.createGain();
    granularGainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    granularGainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 0.01);
    granularGainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);

    granularSource.connect(granularGainNode).connect(granularGain).connect(masterGain);
    granularSource.start();
  }

  let granularInterval;

  // Oscillators Setup
  waves.forEach((type) => {
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    const panner = audioCtx.createStereoPanner();

    osc.type = type;
    osc.frequency.value = 110;
    gainNode.gain.value = 0;

    osc.connect(gainNode).connect(panner).connect(masterGain);

    osc.start();

    oscillators[type] = osc;
    gains[type] = gainNode;
    panners[type] = panner;
    pitches[type] = 110;
  });
  
  
// Viceroy Drone Synth — Full CodePen Version with Morph & Evolve

window.onload = function () {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioContext();

  const waves = ['sine', 'square', 'triangle', 'sawtooth'];
  const oscillators = {};
  const gains = {};
  const panners = {};
  const pitches = {};

  const masterGain = audioCtx.createGain();
  masterGain.gain.value = 1;

  const granularGain = audioCtx.createGain();
  granularGain.gain.value = 0;

  const biquadFilter = audioCtx.createBiquadFilter();
  biquadFilter.type = 'lowpass';
  biquadFilter.frequency.value = 1000;

  const distortion = audioCtx.createWaveShaper();
  const distortion2 = audioCtx.createWaveShaper();

  const delayNode = audioCtx.createDelay();
  const delayFeedbackGain = audioCtx.createGain();
  delayFeedbackGain.gain.value = 0;

  const ringModGain = audioCtx.createGain();
  const ringModOsc = audioCtx.createOscillator();
  ringModOsc.type = 'sine';
  ringModOsc.frequency.value = 30;
  ringModOsc.start();
  ringModOsc.connect(ringModGain.gain);

  const tremoloGain = audioCtx.createGain();
  const tremoloOsc = audioCtx.createOscillator();
  tremoloOsc.frequency.value = 0;
  tremoloOsc.connect(tremoloGain.gain);
  tremoloOsc.start();

  const convolver = audioCtx.createConvolver();
  convolver.buffer = createImpulse();

  const shimmerGain = audioCtx.createGain();
  shimmerGain.gain.value = 0;

  // Noise Buffer
  const noiseBuffer = createNoiseBuffer();

  // Oscillator Setup
  waves.forEach((type) => {
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    const panner = audioCtx.createStereoPanner();

    osc.type = type;
    osc.frequency.value = 110;
    gainNode.gain.value = (type === 'sine') ? 1 : 0; // Start with sine wave

    osc.connect(gainNode).connect(panner).connect(masterGain);
    osc.start();

    oscillators[type] = osc;
    gains[type] = gainNode;
    panners[type] = panner;
    pitches[type] = 110;
  });

  // FX Chain
  masterGain.connect(convolver);
  convolver.connect(distortion);
  distortion.connect(distortion2);
  distortion2.connect(biquadFilter);
  biquadFilter.connect(tremoloGain);
  tremoloGain.connect(delayNode);
  delayNode.connect(delayFeedbackGain);
  delayFeedbackGain.connect(delayNode);
  delayNode.connect(ringModGain);
  ringModGain.connect(audioCtx.destination);
  granularGain.connect(audioCtx.destination);
  shimmerGain.connect(audioCtx.destination);

  // Impulse Response
  function createImpulse(duration = 2, decay = 2) {
    const rate = audioCtx.sampleRate;
    const length = rate * duration;
    const impulse = audioCtx.createBuffer(2, length, rate);
    for (let i = 0; i < 2; i++) {
      let channel = impulse.getChannelData(i);
      for (let j = 0; j < length; j++) {
        channel[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / length, decay);
      }
    }
    return impulse;
  }

  function createNoiseBuffer() {
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.1;
    }
    return buffer;
  }

  // --- Wave Morph Fader Logic ---
  document.getElementById('waveMorph').addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    let sineLevel = 0;
    let squareLevel = 0;
    let sawLevel = 0;

    if (val <= 0.5) {
      sineLevel = 1 - (val / 0.5);
      squareLevel = val / 0.5;
      sawLevel = 0;
    } else {
      sineLevel = 0;
      squareLevel = 1 - ((val - 0.5) / 0.5);
      sawLevel = (val - 0.5) / 0.5;
    }

    gains['sine'].gain.value = sineLevel;
    gains['square'].gain.value = squareLevel;
    gains['sawtooth'].gain.value = sawLevel;
  });

  // --- Evolve Button Logic ---
  document.getElementById('evolveBtn').addEventListener('click', () => {
    const evolveDuration = 30;
    biquadFilter.frequency.linearRampToValueAtTime(5000, audioCtx.currentTime + evolveDuration / 2);
    biquadFilter.frequency.linearRampToValueAtTime(1000, audioCtx.currentTime + evolveDuration);

    waves.forEach((type) => {
      oscillators[type].detune.linearRampToValueAtTime(50, audioCtx.currentTime + evolveDuration / 2);
      oscillators[type].detune.linearRampToValueAtTime(0, audioCtx.currentTime + evolveDuration);
    });

    shimmerGain.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + evolveDuration / 2);
    shimmerGain.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + evolveDuration);

    waves.forEach((type) => {
      panners[type].pan.linearRampToValueAtTime((Math.random() * 2 - 1) * 0.7, audioCtx.currentTime + evolveDuration);
    });
  });

  // Organic Drift
  function createOrganicDrift(targetParam, depth, intervalMs) {
    setInterval(() => {
      const randomVal = (Math.random() * 2 - 1) * depth;
      targetParam.linearRampToValueAtTime(randomVal, audioCtx.currentTime + intervalMs / 1000);
    }, intervalMs);
  }

  waves.forEach((type) => {
    createOrganicDrift(oscillators[type].detune, 5, 3000);
    createOrganicDrift(panners[type].pan, 0.3, 5000);
  });
  createOrganicDrift(biquadFilter.detune, 50, 4000);

  // Start Button Logic (simplified)
  document.getElementById('toggleDrone').addEventListener('click', async () => {
    await audioCtx.resume();
    masterGain.gain.value = masterGain.gain.value === 0 ? 1 : 0;
    document.getElementById('toggleDrone').innerText = masterGain.gain.value === 0 ? 'Start Drone' : 'Stop Drone';
  });
};


  // LFO Vibrato
  const lfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  lfo.frequency.value = 5;
  lfoGain.gain.value = 0;

  lfo.connect(lfoGain);
  lfo.start();

  waves.forEach((type) => {
    lfoGain.connect(oscillators[type].frequency);
  });

  // Shortwave Radio Simulator
  const sdrNoiseSource = audioCtx.createBufferSource();
  const sdrNoiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 10, audioCtx.sampleRate);
  const sdrData = sdrNoiseBuffer.getChannelData(0);
  for (let i = 0; i < sdrNoiseBuffer.length; i++) {
    sdrData[i] = (Math.random() * 2 - 1) * 0.4;
  }
  sdrNoiseSource.buffer = sdrNoiseBuffer;
  sdrNoiseSource.loop = true;

  const sdrGain = audioCtx.createGain();
  sdrGain.gain.value = 0;

  const sdrFilter = audioCtx.createBiquadFilter();
  sdrFilter.type = 'bandpass';
  sdrFilter.frequency.value = 7000;
  sdrFilter.Q.value = 5;

  const sdrDetuneLFO = audioCtx.createOscillator();
  const sdrDetuneGain = audioCtx.createGain();
  sdrDetuneLFO.frequency.value = 0.2;
  sdrDetuneGain.gain.value = 100;

  sdrDetuneLFO.connect(sdrDetuneGain);
  sdrDetuneGain.connect(sdrFilter.detune);
  sdrDetuneLFO.start();

  sdrNoiseSource.connect(sdrFilter).connect(sdrGain).connect(audioCtx.destination);
  sdrNoiseSource.start();
  
  
// --- Breathing LFO (Volume Modulation) ---
const breathingLFO = audioCtx.createOscillator();
const breathingGain = audioCtx.createGain();
breathingLFO.type = 'sine';
breathingLFO.frequency.value = 0.05; // ~20 sec cycle
breathingGain.gain.value = 0.05; // ±5% amplitude wobble

breathingLFO.connect(breathingGain);
breathingGain.connect(masterGain.gain);
breathingLFO.start();

// --- Spectral Tilt Modulation (Low Shelf EQ Simulation) ---
const tiltFilter = audioCtx.createBiquadFilter();
tiltFilter.type = 'lowshelf';
tiltFilter.frequency.value = 500;
tiltFilter.gain.value = 0;

biquadFilter.connect(tiltFilter);
tiltFilter.connect(tremoloGain); // continue existing chain

function animateSpectralTilt() {
  const targetGain = (Math.random() * 10) - 5; // Between -5dB to +5dB
  tiltFilter.gain.linearRampToValueAtTime(targetGain, audioCtx.currentTime + 60); // over 1 minute
  setTimeout(animateSpectralTilt, 60000);
}
animateSpectralTilt();

// --- Reverb Wet/Dry Oscillation ---
const shimmerWetDryLFO = audioCtx.createOscillator();
const shimmerWetDryGain = audioCtx.createGain();
shimmerWetDryLFO.type = 'triangle';
shimmerWetDryLFO.frequency.value = 0.01; // 100 sec cycles
shimmerWetDryGain.gain.value = 0.2; // ±20% wet/dry swing

shimmerWetDryLFO.connect(shimmerWetDryGain);
shimmerWetDryGain.connect(shimmerGain.gain);
shimmerWetDryLFO.start();


  // Main Audio Graph
  masterGain.connect(convolver);
  convolver.connect(distortion);
  distortion.connect(distortion2);
  distortion2.connect(biquadFilter);
  biquadFilter.connect(tremoloGain);
  tremoloGain.connect(delayNode);
  delayNode.connect(ringModGain);
  ringModGain.connect(audioCtx.destination);
  granularGain.connect(audioCtx.destination);

  // UI Bindings
  document.querySelectorAll('.knob.volume').forEach((knob) => {
    knob.addEventListener('input', (e) => {
      const type = e.target.dataset.type;
      gains[type].gain.value = parseFloat(e.target.value);
    });
  });

  document.querySelectorAll('.knob.pitch').forEach((knob) => {
    knob.addEventListener('input', (e) => {
      const type = e.target.dataset.type;
      const val = parseFloat(e.target.value);
      pitches[type] = val;
      oscillators[type].frequency.value = val;
    });
  });

  document.querySelectorAll('.knob.pan').forEach((knob) => {
    knob.addEventListener('input', (e) => {
      const type = e.target.dataset.type;
      panners[type].pan.value = parseFloat(e.target.value);
    });
  });

  document.getElementById('reverb').addEventListener('input', (e) => {
    convolver.buffer = createImpulse(2, parseFloat(e.target.value) * 5);
  });

  document.getElementById('distortion').addEventListener('input', (e) => {
    const amount = parseFloat(e.target.value) * 100;
    distortion.curve = makeDistortionCurve(amount);
  });

  document.getElementById('distortion2').addEventListener('input', (e) => {
    const amount = parseFloat(e.target.value) * 10;
    distortion2.curve = makeDistortionCurve2(amount);
  });

  document.getElementById('tremolo').addEventListener('input', (e) => {
    tremoloOsc.frequency.value = parseFloat(e.target.value);
  });

  document.getElementById('filterFreq').addEventListener('input', (e) => {
    biquadFilter.frequency.value = parseFloat(e.target.value);
  });

  document.getElementById('lfoSpeed').addEventListener('input', (e) => {
    lfo.frequency.value = parseFloat(e.target.value);
  });

  document.getElementById('lfoDepth').addEventListener('input', (e) => {
    lfoGain.gain.value = parseFloat(e.target.value) / 1000;
  });

  document.getElementById('delayTime').addEventListener('input', (e) => {
    delayNode.delayTime.value = parseFloat(e.target.value);
  });

  document.getElementById('delayFeedback').addEventListener('input', (e) => {
    delayFeedbackGain.gain.value = parseFloat(e.target.value);
  });

  document.getElementById('ringModFreq').addEventListener('input', (e) => {
    ringModOsc.frequency.value = parseFloat(e.target.value);
  });
  
  // === Corrected Audio Routing for Ring Modulator ===

window.onload = function () {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioContext();

  const masterGain = audioCtx.createGain();
  masterGain.gain.value = 1;

  const convolver = audioCtx.createConvolver();
  convolver.buffer = createImpulse();

  const distortion = audioCtx.createWaveShaper();
  const distortion2 = audioCtx.createWaveShaper();
  const biquadFilter = audioCtx.createBiquadFilter();
  const tremoloGain = audioCtx.createGain();
  const delayNode = audioCtx.createDelay();
  const delayFeedbackGain = audioCtx.createGain();

  const ringModGain = audioCtx.createGain();
  const ringModOsc = audioCtx.createOscillator();
  ringModOsc.type = 'sine';
  ringModOsc.frequency.value = 30;
  ringModOsc.connect(ringModGain.gain);
  ringModOsc.start();

  const harmonizerGain = audioCtx.createGain();
  const chorusGain = audioCtx.createGain();
  const supersawGain = audioCtx.createGain();
  const shimmerGain = audioCtx.createGain();
  const wowFlutterGain = audioCtx.createGain();
  const granularGain = audioCtx.createGain();

  // Audio Graph Routing Chain
  masterGain.connect(convolver);
  convolver.connect(distortion);
  distortion.connect(distortion2);
  distortion2.connect(biquadFilter);
  biquadFilter.connect(tremoloGain);
  tremoloGain.connect(delayNode);
  delayNode.connect(delayFeedbackGain);
  delayFeedbackGain.connect(delayNode);

  // Combine all FX chains into Ring Modulator
  delayNode.connect(ringModGain);
  harmonizerGain.connect(ringModGain);
  chorusGain.connect(ringModGain);
  supersawGain.connect(ringModGain);
  shimmerGain.connect(ringModGain);
  wowFlutterGain.connect(ringModGain);
  granularGain.connect(ringModGain);

  // Final Output
  ringModGain.connect(audioCtx.destination);

  // Helper Functions
  function createImpulse(duration = 2, decay = 2) {
    const rate = audioCtx.sampleRate;
    const length = rate * duration;
    const impulse = audioCtx.createBuffer(2, length, rate);
    for (let i = 0; i < 2; i++) {
      let channel = impulse.getChannelData(i);
      for (let j = 0; j < length; j++) {
        channel[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / length, decay);
      }
    }
    return impulse;
  }

  // Continue with Oscillators Setup, Controls, and other effects logic as before
  // (this block is the fix for routing only)
};


  document.getElementById('ringModDepth').addEventListener('input', (e) => {
    ringModGain.gain.value = parseFloat(e.target.value);
  });

  document.getElementById('granularDepth').addEventListener('input', (e) => {
    granularGain.gain.value = parseFloat(e.target.value);
  });

  document.getElementById('granularRate').addEventListener('input', (e) => {
    clearInterval(granularInterval);
    if (parseFloat(e.target.value) > 0) {
      granularInterval = setInterval(() => {
        playGranular();
      }, 1000 / parseFloat(e.target.value));
    }
  });

  // Shortwave Radio Simulated Controls
  document.getElementById('radioVolume').addEventListener('input', (e) => {
    sdrGain.gain.value = parseFloat(e.target.value);
  });

  document.getElementById('radioTuning').addEventListener('input', (e) => {
    const freq = 3000 + (parseFloat(e.target.value) / 100) * 27000;
    sdrFilter.frequency.value = freq;
    sdrDetuneGain.gain.value = 50 + (freq / 300);
  });

  document.getElementById('toggleDrone').addEventListener('click', async () => {
    if (masterGain.gain.value === 0) {
      await audioCtx.resume();
      masterGain.gain.value = 1;
      document.getElementById('toggleDrone').innerText = 'Stop Drone';
      const granularDepth = parseFloat(document.getElementById('granularDepth').value);
      const granularRate = parseFloat(document.getElementById('granularRate').value);
      if (granularDepth > 0 && granularRate > 0) {
        granularInterval = setInterval(playGranular, 1000 / granularRate);
      }
    } else {
      masterGain.gain.value = 0;
      document.getElementById('toggleDrone').innerText = 'Start Drone';
      clearInterval(granularInterval);
      if (granularSource) {
        granularSource.stop();
        granularSource.disconnect();
        granularSource = null;
      }
    }
  });

  // Recording
  const dest = audioCtx.createMediaStreamDestination();
  masterGain.connect(dest);

  let mediaRecorder;
  let recordedChunks = [];

  document.getElementById('recordBtn').addEventListener('click', () => {
    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(dest.stream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'viceroy-drone-synth-recording.webm';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 100);
      };
      mediaRecorder.start();
      document.getElementById('recordBtn').innerText = 'Stop Recording';
    } else if (mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      document.getElementById('recordBtn').innerText = 'Start Recording';
    }
  });

  // Visualizer
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  biquadFilter.connect(analyser);

  const canvas = document.getElementById('visualizer');
  const canvasCtx = canvas.getContext('2d');

  function draw() {
    requestAnimationFrame(draw);
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteTimeDomainData(dataArray);

    canvasCtx.fillStyle = '#111';
    canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
    canvasCtx.lineWidth = 2;
    canvasCtx.strokeStyle = '#0ff';
    canvasCtx.beginPath();

    const sliceWidth = canvas.width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] / 128.0;
      const y = v * canvas.height / 2;
      if (i === 0) {
        canvasCtx.moveTo(x, y);
      } else {
        canvasCtx.lineTo(x, y);
      }
      x += sliceWidth;
    }

    canvasCtx.lineTo(canvas.width, canvas.height / 2);
    canvasCtx.stroke();
  }
initRandomness();


  draw();
};