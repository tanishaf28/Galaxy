class SoundManager {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    
    // Drone nodes
    this.masterGain = null;
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneFilter = null;
    this.lfo = null;
  }
  
  init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    
    // Low pass filter to make drone warm and atmospheric
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.setValueAtTime(150, this.ctx.currentTime);
    this.droneFilter.Q.setValueAtTime(3, this.ctx.currentTime);
    this.droneFilter.connect(this.masterGain);
    
    // Drone Oscillator 1 (Bass rumble)
    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sine';
    this.droneOsc1.frequency.setValueAtTime(55, this.ctx.currentTime); // A1 note
    
    const osc1Gain = this.ctx.createGain();
    osc1Gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    
    this.droneOsc1.connect(osc1Gain);
    osc1Gain.connect(this.droneFilter);
    this.droneOsc1.start();
    
    // Drone Oscillator 2 (Higher pad harmonic)
    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.setValueAtTime(110, this.ctx.currentTime); // A2 note
    
    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    
    this.droneOsc2.connect(osc2Gain);
    osc2Gain.connect(this.droneFilter);
    this.droneOsc2.start();
    
    // Slow LFO to modulate Drone 2 frequency slightly to create texture/swirling
    this.lfo = this.ctx.createOscillator();
    this.lfo.frequency.setValueAtTime(0.08, this.ctx.currentTime); // very slow
    
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(2, this.ctx.currentTime); // modulate pitch by +-2Hz
    
    this.lfo.connect(lfoGain);
    lfoGain.connect(this.droneOsc2.frequency);
    this.lfo.start();
  }
  
  togglePlay() {
    if (!this.ctx) {
      this.init();
    }
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    
    if (this.isPlaying) {
      // Fade out
      this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5);
      this.isPlaying = false;
    } else {
      // Fade in
      this.masterGain.gain.linearRampToValueAtTime(0.35, this.ctx.currentTime + 0.8);
      this.isPlaying = true;
    }
    return this.isPlaying;
  }
  
  setVolume(vol) {
    if (!this.ctx || !this.isPlaying) return;
    this.masterGain.gain.linearRampToValueAtTime(vol * 0.35, this.ctx.currentTime + 0.1);
  }
  
  // Custom synth chime for star selections/clicks
  playChime(freq = 440) {
    if (!this.ctx || !this.isPlaying) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    filter.type = 'peaking';
    filter.frequency.setValueAtTime(freq * 1.5, this.ctx.currentTime);
    filter.Q.setValueAtTime(5, this.ctx.currentTime);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    // Add quick pitch bend up for metallic/stellar spark
    osc.frequency.exponentialRampToValueAtTime(freq * 1.8, this.ctx.currentTime + 0.08);
    
    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.2); // long decay
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination); // Bypass master lowpass for bright chime
    
    osc.start();
    osc.stop(this.ctx.currentTime + 1.3);
  }
  
  // Supernova noise blast + resonant filter sweep + low-frequency blast
  playSupernova() {
    if (!this.ctx || !this.isPlaying) return;
    
    const bufferSize = this.ctx.sampleRate * 2.0; // 2 seconds
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1; // White noise
    }
    
    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(100, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2200, this.ctx.currentTime + 0.15); // sweep up
    filter.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 1.8); // sweep down
    filter.Q.setValueAtTime(2.0, this.ctx.currentTime);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.8);
    
    // Add sub-bass rumble
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(80, this.ctx.currentTime);
    subOsc.frequency.linearRampToValueAtTime(25, this.ctx.currentTime + 1.0);
    
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.0);
    
    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    subOsc.connect(subGain);
    subGain.connect(this.ctx.destination);
    
    noiseNode.start();
    subOsc.start();
    
    noiseNode.stop(this.ctx.currentTime + 2.0);
    subOsc.stop(this.ctx.currentTime + 2.0);
  }
  
  // Singularity active sound
  playSingularity() {
    if (!this.ctx || !this.isPlaying) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(35, this.ctx.currentTime + 0.6); // descending suction sweep
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, this.ctx.currentTime);
    filter.Q.setValueAtTime(8, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.7);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.8);
  }
  
  // Responds to parameter changes
  updateTelemetryAudio(speedFactor) {
    if (!this.ctx || !this.isPlaying) return;
    // Map speed ratio to filter frequency and drone base pitch
    // Higher speed -> slightly higher cutoff and frequency
    const cutoff = 150 + speedFactor * 100; // e.g., 150Hz to 350Hz
    this.droneFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.5);
    this.droneOsc1.frequency.setTargetAtTime(55 + (speedFactor - 1) * 5, this.ctx.currentTime, 0.5);
  }
}
window.soundManager = new SoundManager();
