import { SONG_META, MEASURES, CHORD_VOICINGS } from './songData.js';

const STEPS_PER_BAR = 16;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.11;

export class AudioEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.drumBus = null;
    this.reverbSend = null;
    this.reverbConvolver = null;
    this.reverbReturn = null;
    this.guitarBus = null;
    this.bassBus = null;
    this.metroBus = null;
    this.noiseBuffer = null;

    this.isPlaying = false;
    this.isCountingIn = false;
    this.countInBeat = 0;

    this.baseBpm = SONG_META.bpm;
    this.speedPct = 100;

    this.loopEnabled = false;
    this.loopStartBar = 1; // 1-indexed inclusive
    this.loopEndBar = SONG_META.totalMeasures; // 1-indexed inclusive

    this.speedTrainerEnabled = false;
    this.speedTrainerStep = 5;
    this.speedTrainerEveryLoops = 2;
    this.loopIterationCount = 0;

    this.metronomeEnabled = false;
    this.countInEnabled = false;

    this.mix = {
      drums: 0.9,
      guitarKeys: 0.45,
      bass: 0.55,
      metronome: 0.7
    };
    this.drumsMuted = false;
    this.drumsSolo = false;
    this.tonePreset = 'lofi'; // 'lofi' | 'studio' | 'tight'

    this.measureIdx = 0;
    this.stepIdx = 0;
    this.nextNoteTime = 0;
    this.countInRemainingBeats = 0;
    this.schedulerTimer = null;

    // Active ringing open hi-hat nodes so closed HH / pedal HF can choke them
    this.activeOpenHatGains = [];
    // Timeline queue for sample-accurate 60fps playhead & pad LEDs
    this.visualQueue = [];
    this.lastVisualEvent = {
      time: 0,
      duration: this._stepDurationSec(),
      measureIdx: 0,
      stepIdx: 0,
      isCountIn: false,
      countInBeat: 0
    };
    this.triggeredEvents = new Set();
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.9, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Buses
      this.drumBus = this.ctx.createGain();
      this.guitarBus = this.ctx.createGain();
      this.bassBus = this.ctx.createGain();
      this.metroBus = this.ctx.createGain();

      // Short room reverb for drums & backing
      this.reverbConvolver = this.ctx.createConvolver();
      this.reverbConvolver.buffer = this._createRoomImpulse(0.95, 2.8);
      this.reverbSend = this.ctx.createGain();
      this.reverbReturn = this.ctx.createGain();

      this.drumBus.connect(this.compressor);
      this.drumBus.connect(this.reverbSend);
      this.reverbSend.connect(this.reverbConvolver);
      this.reverbConvolver.connect(this.reverbReturn);
      this.reverbReturn.connect(this.compressor);

      this.guitarBus.connect(this.compressor);
      this.guitarBus.connect(this.reverbSend);
      this.bassBus.connect(this.compressor);
      this.metroBus.connect(this.masterGain);

      this.noiseBuffer = this._createNoiseBuffer(2.0);
      this._applyMixAndPreset();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _createNoiseBuffer(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _createRoomImpulse(durationSec, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  _applyMixAndPreset() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const drumsVol = this.drumsMuted ? 0 : this.mix.drums;
    const backingFactor = this.drumsSolo ? 0 : 1;

    this.drumBus.gain.setTargetAtTime(drumsVol, t, 0.015);
    this.guitarBus.gain.setTargetAtTime(this.mix.guitarKeys * backingFactor * 0.55, t, 0.015);
    this.bassBus.gain.setTargetAtTime(this.mix.bass * backingFactor * 0.72, t, 0.015);
    this.metroBus.gain.setTargetAtTime(this.mix.metronome * 0.8, t, 0.015);

    const reverbAmount =
      this.tonePreset === 'lofi' ? 0.24 : this.tonePreset === 'studio' ? 0.14 : 0.04;
    this.reverbSend.gain.setTargetAtTime(reverbAmount, t, 0.02);
    this.reverbReturn.gain.setTargetAtTime(0.65, t, 0.02);
  }

  _effectiveBpm() {
    return (this.baseBpm * this.speedPct) / 100;
  }

  _stepDurationSec() {
    return 60 / this._effectiveBpm() / 4; // 16th note duration
  }

  _barDurationSec() {
    return this._stepDurationSec() * STEPS_PER_BAR;
  }

  play() {
    this._ensureContext();
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.visualQueue = [];
    this.triggeredEvents.clear();

    const startTime = this.ctx.currentTime + 0.04;
    this.nextNoteTime = startTime;

    if (this.countInEnabled) {
      this.isCountingIn = true;
      this.countInRemainingBeats = 4;
      this.countInBeat = 1;
    } else {
      this.isCountingIn = false;
      this.countInRemainingBeats = 0;
      this.countInBeat = 0;
    }

    this.lastVisualEvent = {
      time: startTime,
      duration: this._stepDurationSec(),
      measureIdx: this.measureIdx,
      stepIdx: this.stepIdx,
      isCountIn: this.isCountingIn,
      countInBeat: this.countInBeat
    };

    this._startScheduler();
    this._emitStateChange();
  }

  pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.isCountingIn = false;
    this.countInRemainingBeats = 0;
    this.countInBeat = 0;
    this._stopScheduler();
    this._emitStateChange();
  }

  stop() {
    this.pause();
    this.seek(0, 0);
  }

  seek(measureIdx, stepIdx = 0) {
    const clampedMeasure = Math.max(0, Math.min(MEASURES.length - 1, measureIdx));
    const clampedStep = Math.max(0, Math.min(STEPS_PER_BAR - 1, stepIdx));
    this.measureIdx = clampedMeasure;
    this.stepIdx = clampedStep;
    this.visualQueue = [];
    this.triggeredEvents.clear();

    const now = this.ctx ? this.ctx.currentTime + 0.02 : 0;
    if (this.isPlaying && this.ctx) {
      this.nextNoteTime = now;
      this.isCountingIn = false;
      this.countInRemainingBeats = 0;
      this.countInBeat = 0;
    }
    this.lastVisualEvent = {
      time: now,
      duration: this._stepDurationSec(),
      measureIdx: clampedMeasure,
      stepIdx: clampedStep,
      isCountIn: false,
      countInBeat: 0
    };
    this._emitStateChange();
  }

  setSpeed(percent) {
    const next = Math.max(25, Math.min(150, Math.round(percent)));
    this.speedPct = next;
    this._emitStateChange();
  }

  setLoop(enabled, startBar = this.loopStartBar, endBar = this.loopEndBar) {
    this.loopEnabled = Boolean(enabled);
    const s = Math.max(1, Math.min(MEASURES.length, Math.round(startBar)));
    const e = Math.max(s, Math.min(MEASURES.length, Math.round(endBar)));
    this.loopStartBar = s;
    this.loopEndBar = e;
    if (!this.loopEnabled) {
      this.loopIterationCount = 0;
    }
    this._emitStateChange();
  }

  setSpeedTrainer(enabled, stepPct = 5, everyLoops = 2) {
    this.speedTrainerEnabled = Boolean(enabled);
    this.speedTrainerStep = Math.max(1, Math.min(25, Math.round(stepPct)));
    this.speedTrainerEveryLoops = Math.max(1, Math.min(8, Math.round(everyLoops)));
    this.loopIterationCount = 0;
    this._emitStateChange();
  }

  setMetronome(enabled) {
    this.metronomeEnabled = Boolean(enabled);
    this._emitStateChange();
  }

  setCountIn(enabled) {
    this.countInEnabled = Boolean(enabled);
    this._emitStateChange();
  }

  setTrackMix(partialMix) {
    this.mix = { ...this.mix, ...partialMix };
    this._applyMixAndPreset();
    this._emitStateChange();
  }

  setDrumsMuted(muted) {
    this.drumsMuted = Boolean(muted);
    this._applyMixAndPreset();
    this._emitStateChange();
  }

  setDrumsSolo(solo) {
    this.drumsSolo = Boolean(solo);
    this._applyMixAndPreset();
    this._emitStateChange();
  }

  setTonePreset(preset) {
    if (preset === 'lofi' || preset === 'studio' || preset === 'tight') {
      this.tonePreset = preset;
      this._applyMixAndPreset();
      this._emitStateChange();
    }
  }

  auditionDrum(drumCode) {
    this._ensureContext();
    const now = this.ctx.currentTime + 0.01;
    this._triggerDrum(drumCode, now, { vel: 0.9, accent: true });
    if (this.callbacks.onDrumHits) {
      this.callbacks.onDrumHits([{ drum: drumCode, vel: 0.9 }]);
    }
  }

  getPlayheadState() {
    const stepDur = this._stepDurationSec();
    const barDur = stepDur * STEPS_PER_BAR;
    const totalSeconds = barDur * MEASURES.length;

    if (!this.ctx || !this.isPlaying) {
      const mIdx = this.measureIdx;
      const sIdx = this.stepIdx;
      const elapsed = (mIdx * STEPS_PER_BAR + sIdx) * stepDur;
      return {
        isPlaying: false,
        isCountingIn: false,
        countInBeat: 0,
        measureIdx: mIdx,
        stepIdx: sIdx,
        progressInStep: 0,
        currentMeasureNumber: mIdx + 1,
        currentBeat: Math.floor(sIdx / 4) + 1,
        speedPct: this.speedPct,
        effectiveBpm: Math.round(this._effectiveBpm()),
        elapsedSeconds: elapsed,
        totalSeconds
      };
    }

    const now = this.ctx.currentTime;
    while (this.visualQueue.length > 0 && this.visualQueue[0].time <= now) {
      const ev = this.visualQueue.shift();
      this.lastVisualEvent = ev;
      if (ev.hits && ev.hits.length > 0 && this.callbacks.onDrumHits && !this.drumsMuted) {
        this.callbacks.onDrumHits(ev.hits);
      }
      if (ev.onLoopWrapped) {
        this._handleLoopWrap();
      }
      if (ev.onSongEnded) {
        this._handleSongEnd();
        return this.getPlayheadState();
      }
    }

    const ev = this.lastVisualEvent;
    const progressInStep = ev.duration > 0 ? Math.max(0, Math.min(1, (now - ev.time) / ev.duration)) : 0;
    const elapsed = (ev.measureIdx * STEPS_PER_BAR + ev.stepIdx + progressInStep) * stepDur;

    return {
      isPlaying: this.isPlaying,
      isCountingIn: ev.isCountIn,
      countInBeat: ev.countInBeat,
      measureIdx: ev.measureIdx,
      stepIdx: ev.stepIdx,
      progressInStep,
      currentMeasureNumber: ev.measureIdx + 1,
      currentBeat: ev.isCountIn ? ev.countInBeat : Math.floor(ev.stepIdx / 4) + 1,
      speedPct: this.speedPct,
      effectiveBpm: Math.round(this._effectiveBpm()),
      elapsedSeconds: Math.min(totalSeconds, elapsed),
      totalSeconds
    };
  }

  _startScheduler() {
    this._stopScheduler();
    this.schedulerTimer = window.setInterval(() => this._schedulerTick(), LOOKAHEAD_MS);
    this._schedulerTick();
  }

  _stopScheduler() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  _schedulerTick() {
    if (!this.isPlaying || !this.ctx) return;

    while (this.nextNoteTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      if (this.isCountingIn && this.countInRemainingBeats > 0) {
        const beatNum = 5 - this.countInRemainingBeats;
        const beatDur = this._stepDurationSec() * 4;
        this._triggerStickClick(this.nextNoteTime, beatNum === 1);
        this.visualQueue.push({
          time: this.nextNoteTime,
          duration: beatDur,
          measureIdx: this.measureIdx,
          stepIdx: this.stepIdx,
          isCountIn: true,
          countInBeat: beatNum,
          hits: []
        });
        this.nextNoteTime += beatDur;
        this.countInRemainingBeats -= 1;
        if (this.countInRemainingBeats === 0) {
          this.isCountingIn = false;
        }
        continue;
      }

      const currentStepDur = this._stepDurationSec();
      const measure = MEASURES[this.measureIdx];
      const stepHits = (measure && measure.steps[this.stepIdx]) || [];

      // Schedule drums
      for (const h of stepHits) {
        this._triggerDrum(h.drum, this.nextNoteTime, h);
      }

      // Schedule subtle guitar/keys & bass backing
      this._scheduleBacking(measure, this.stepIdx, this.nextNoteTime, currentStepDur);

      // Schedule metronome on quarter notes
      if (this.metronomeEnabled && this.stepIdx % 4 === 0) {
        const isBeatOne = this.stepIdx === 0;
        this._triggerMetronomeClick(this.nextNoteTime, isBeatOne);
      }

      // Advance position and detect loop / song end
      const scheduledMeasureIdx = this.measureIdx;
      const scheduledStepIdx = this.stepIdx;
      let onLoopWrapped = false;
      let onSongEnded = false;

      let nextStep = this.stepIdx + 1;
      let nextMeasure = this.measureIdx;

      if (nextStep >= STEPS_PER_BAR) {
        nextStep = 0;
        nextMeasure += 1;

        if (this.loopEnabled && nextMeasure > this.loopEndBar - 1) {
          nextMeasure = this.loopStartBar - 1;
          onLoopWrapped = true;
        } else if (nextMeasure >= MEASURES.length) {
          onSongEnded = true;
        }
      }

      this.visualQueue.push({
        time: this.nextNoteTime,
        duration: currentStepDur,
        measureIdx: scheduledMeasureIdx,
        stepIdx: scheduledStepIdx,
        isCountIn: false,
        countInBeat: 0,
        hits: stepHits,
        onLoopWrapped,
        onSongEnded
      });

      this.nextNoteTime += currentStepDur;

      if (onSongEnded) {
        // Schedule brief pause after bar 82 tail then end cleanly
        this.measureIdx = 0;
        this.stepIdx = 0;
        break;
      } else {
        this.measureIdx = nextMeasure;
        this.stepIdx = nextStep;
        if (onLoopWrapped && this.countInEnabled) {
          this.isCountingIn = true;
          this.countInRemainingBeats = 4;
        }
      }
    }
  }

  _handleLoopWrap() {
    if (this.loopEnabled && this.speedTrainerEnabled && this.speedPct < 100) {
      this.loopIterationCount += 1;
      if (this.loopIterationCount % this.speedTrainerEveryLoops === 0) {
        this.speedPct = Math.min(100, this.speedPct + this.speedTrainerStep);
        this._emitStateChange();
      }
    }
  }

  _handleSongEnd() {
    this.isPlaying = false;
    this.isCountingIn = false;
    this._stopScheduler();
    this.measureIdx = 0;
    this.stepIdx = 0;
    this.lastVisualEvent = {
      time: this.ctx ? this.ctx.currentTime : 0,
      duration: this._stepDurationSec(),
      measureIdx: 0,
      stepIdx: 0,
      isCountIn: false,
      countInBeat: 0
    };
    this._emitStateChange();
    if (this.callbacks.onSongEnd) {
      this.callbacks.onSongEnd();
    }
  }

  _scheduleBacking(measure, stepIdx, time, stepDur) {
    if (!measure || !measure.chord) return;
    const voicing = CHORD_VOICINGS[measure.chord];
    if (!voicing || voicing.length < 2) return;

    const bassMidi = voicing[0];
    const chordMidis = voicing.slice(1);

    // Bar 82 only rings on beat 1
    if (measure.number === 82) {
      if (stepIdx === 0) {
        this._triggerBassNote(bassMidi, time, stepDur * 14, 0.85);
        this._triggerGuitarChord(chordMidis, time, stepDur * 14, 0.72);
      }
      return;
    }

    // Bass locks with kick bounce: steps 0, 6, 8 (and 14 in chorus/climax)
    if (stepIdx === 0 || stepIdx === 8) {
      this._triggerBassNote(bassMidi, time, stepDur * 4.5, stepIdx === 0 ? 0.85 : 0.72);
    } else if (stepIdx === 6) {
      this._triggerBassNote(bassMidi + 7, time, stepDur * 1.8, 0.62); // fifth bounce
    } else if (stepIdx === 14 && measure.number >= 17) {
      this._triggerBassNote(bassMidi, time, stepDur * 1.6, 0.58);
    }

    // Indie pop guitar & vintage organ strum on 8th / quarter pulse
    if (stepIdx === 0 || stepIdx === 4 || stepIdx === 8 || stepIdx === 12) {
      const vel = stepIdx === 0 ? 0.68 : stepIdx === 8 ? 0.6 : 0.46;
      this._triggerGuitarChord(chordMidis, time, stepDur * 3.4, vel);
    } else if ((stepIdx === 6 || stepIdx === 14) && measure.number >= 17 && measure.number <= 50) {
      this._triggerGuitarChord(chordMidis, time, stepDur * 1.7, 0.36);
    }
  }

  _midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _triggerBassNote(midi, time, duration, vel) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this._midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, time);
    filter.frequency.exponentialRampToValueAtTime(190, time + duration);

    const amp = 0.34 * vel;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bassBus);

    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  _triggerGuitarChord(midis, time, duration, vel) {
    const presetWarmth = this.tonePreset === 'lofi' ? 1650 : 2400;
    const busFilter = this.ctx.createBiquadFilter();
    busFilter.type = 'lowpass';
    busFilter.frequency.setValueAtTime(presetWarmth, time);

    const env = this.ctx.createGain();
    const peak = (0.14 * vel) / Math.sqrt(midis.length);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    busFilter.connect(env);
    env.connect(this.guitarBus);

    midis.forEach((m, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(this._midiToFreq(m), time + idx * 0.006);
      osc.detune.setValueAtTime((idx - 1.5) * 4, time);
      osc.connect(busFilter);
      osc.start(time + idx * 0.006);
      osc.stop(time + duration + 0.04);
    });
  }

  _triggerMetronomeClick(time, isBeatOne) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isBeatOne ? 1480 : 980, time);
    gain.gain.setValueAtTime(isBeatOne ? 0.45 : 0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    osc.connect(gain);
    gain.connect(this.metroBus);
    osc.start(time);
    osc.stop(time + 0.055);
  }

  _triggerStickClick(time, isBeatOne) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isBeatOne ? 1850 : 1420, time);
    osc.frequency.exponentialRampToValueAtTime(920, time + 0.03);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isBeatOne ? 2000 : 1550, time);
    filter.Q.setValueAtTime(3.2, time);

    gain.gain.setValueAtTime(isBeatOne ? 0.55 : 0.38, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.metroBus);

    osc.start(time);
    osc.stop(time + 0.06);
  }

  _chokeOpenHiHats(time) {
    for (let i = this.activeOpenHatGains.length - 1; i >= 0; i--) {
      const entry = this.activeOpenHatGains[i];
      if (time >= entry.endTime) {
        this.activeOpenHatGains.splice(i, 1);
        continue;
      }
      try {
        entry.gain.gain.cancelScheduledValues(time);
        entry.gain.gain.setValueAtTime(Math.max(0.0001, entry.gain.gain.value), time);
        entry.gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.025);
      } catch {
        // Ignore already finished nodes
      }
      this.activeOpenHatGains.splice(i, 1);
    }
  }

  _triggerDrum(code, time, opts = {}) {
    const velBase = Math.max(0.1, Math.min(1.15, opts.vel ?? 0.85));
    const vel = opts.accent ? Math.min(1.2, velBase * 1.15) : opts.ghost ? velBase * 0.42 : velBase;

    if (opts.flam && (code === 'SD' || code === 'T1' || code === 'T2' || code === 'FT')) {
      this._triggerSingleDrum(code, Math.max(this.ctx.currentTime, time - 0.024), vel * 0.45);
    }
    this._triggerSingleDrum(code, time, vel);
  }

  _triggerSingleDrum(code, time, vel) {
    const toneBright = this.tonePreset === 'studio' ? 1.18 : this.tonePreset === 'tight' ? 1.05 : 0.88;
    const decayScale = this.tonePreset === 'tight' ? 0.72 : 1.0;

    switch (code) {
      case 'BD': {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const startHz = this.tonePreset === 'lofi' ? 128 : 148;
        const endHz = this.tonePreset === 'lofi' ? 44 : 48;
        osc.frequency.setValueAtTime(startHz, time);
        osc.frequency.exponentialRampToValueAtTime(endHz, time + 0.085);

        gain.gain.setValueAtTime(0.95 * vel, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34 * decayScale);

        osc.connect(gain);
        gain.connect(this.drumBus);
        osc.start(time);
        osc.stop(time + 0.38);

        // Beater click transient
        const clickSrc = this.ctx.createBufferSource();
        clickSrc.buffer = this.noiseBuffer;
        const clickFilter = this.ctx.createBiquadFilter();
        clickFilter.type = 'bandpass';
        clickFilter.frequency.setValueAtTime(2400 * toneBright, time);
        clickFilter.Q.setValueAtTime(1.5, time);
        const clickGain = this.ctx.createGain();
        clickGain.gain.setValueAtTime(0.28 * vel, time);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.022);
        clickSrc.connect(clickFilter);
        clickFilter.connect(clickGain);
        clickGain.connect(this.drumBus);
        clickSrc.start(time);
        clickSrc.stop(time + 0.03);
        break;
      }

      case 'SD': {
        // Snare drum body
        const bodyOsc = this.ctx.createOscillator();
        const bodyGain = this.ctx.createGain();
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(205, time);
        bodyOsc.frequency.exponentialRampToValueAtTime(118, time + 0.075);
        bodyGain.gain.setValueAtTime(0.46 * vel, time);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14 * decayScale);
        bodyOsc.connect(bodyGain);
        bodyGain.connect(this.drumBus);
        bodyOsc.start(time);
        bodyOsc.stop(time + 0.18);

        // Snare wires noise
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(950 * toneBright, time);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(7500 * toneBright, time);
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.62 * vel, time);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.21 * decayScale);
        noise.connect(hp);
        hp.connect(lp);
        lp.connect(noiseGain);
        noiseGain.connect(this.drumBus);
        noise.start(time);
        noise.stop(time + 0.24);
        break;
      }

      case 'RS': {
        // Woody cross-stick rim click
        [760, 1480].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, time);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.82, time + 0.032);
          gain.gain.setValueAtTime((idx === 0 ? 0.42 : 0.28) * vel, time);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
          osc.connect(gain);
          gain.connect(this.drumBus);
          osc.start(time);
          osc.stop(time + 0.055);
        });
        break;
      }

      case 'HH': {
        this._chokeOpenHiHats(time);
        this._triggerMetallicCymbal(time, {
          duration: 0.065 * decayScale,
          gainAmp: 0.28 * vel,
          hpFreq: 6800 * toneBright,
          noiseRatio: 0.65,
          partials: [315, 445, 585, 790, 995]
        });
        break;
      }

      case 'HO': {
        this._chokeOpenHiHats(time);
        const gainNode = this._triggerMetallicCymbal(time, {
          duration: 0.48 * decayScale,
          gainAmp: 0.34 * vel,
          hpFreq: 5600 * toneBright,
          noiseRatio: 0.72,
          partials: [310, 442, 580, 785, 990]
        });
        this.activeOpenHatGains.push({ gain: gainNode, endTime: time + 0.5 });
        break;
      }

      case 'HF': {
        this._chokeOpenHiHats(time);
        this._triggerMetallicCymbal(time, {
          duration: 0.055,
          gainAmp: 0.24 * vel,
          hpFreq: 4800,
          noiseRatio: 0.85,
          partials: [290, 420]
        });
        break;
      }

      case 'CR':
      case 'CR2': {
        const isSecond = code === 'CR2';
        this._triggerMetallicCymbal(time, {
          duration: (isSecond ? 1.45 : 1.25) * decayScale,
          gainAmp: 0.44 * vel,
          hpFreq: (isSecond ? 3900 : 4500) * toneBright,
          noiseRatio: 0.82,
          partials: isSecond ? [275, 395, 520, 710, 880, 1140] : [305, 430, 565, 760, 955, 1210]
        });
        break;
      }

      case 'RD': {
        this._triggerMetallicCymbal(time, {
          duration: 0.72 * decayScale,
          gainAmp: 0.31 * vel,
          hpFreq: 5200 * toneBright,
          noiseRatio: 0.42,
          partials: [415, 620, 875, 1180, 1690]
        });
        break;
      }

      case 'RB': {
        // Pronounced ride bell ping
        [940, 1495, 2240].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, time);
          gain.gain.setValueAtTime((0.24 / (idx + 1)) * vel, time);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.42 * decayScale);
          osc.connect(gain);
          gain.connect(this.drumBus);
          osc.start(time);
          osc.stop(time + 0.45);
        });
        break;
      }

      case 'T1':
      case 'T2':
      case 'FT': {
        const config =
          code === 'T1'
            ? { start: 215, end: 132, dur: 0.25 }
            : code === 'T2'
              ? { start: 160, end: 98, dur: 0.3 }
              : { start: 108, end: 58, dur: 0.38 };

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(config.start, time);
        osc.frequency.exponentialRampToValueAtTime(config.end, time + config.dur * 0.45);
        gain.gain.setValueAtTime(0.68 * vel, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + config.dur * decayScale);
        osc.connect(gain);
        gain.connect(this.drumBus);
        osc.start(time);
        osc.stop(time + config.dur + 0.04);

        // Stick attack
        const atk = this.ctx.createBufferSource();
        atk.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1600 * toneBright, time);
        const atkGain = this.ctx.createGain();
        atkGain.gain.setValueAtTime(0.18 * vel, time);
        atkGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.025);
        atk.connect(bp);
        bp.connect(atkGain);
        atkGain.connect(this.drumBus);
        atk.start(time);
        atk.stop(time + 0.035);
        break;
      }

      case 'TB': {
        // Double-shake tambourine shimmer
        [0, 0.018].forEach((offset, idx) => {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(8400, time + offset);
          bp.Q.setValueAtTime(1.8, time + offset);
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime((idx === 0 ? 0.22 : 0.16) * vel, time + offset);
          gain.gain.exponentialRampToValueAtTime(0.0001, time + offset + 0.09);
          src.connect(bp);
          bp.connect(gain);
          gain.connect(this.drumBus);
          src.start(time + offset);
          src.stop(time + offset + 0.11);
        });
        break;
      }
    }
  }

  _triggerMetallicCymbal(time, { duration, gainAmp, hpFreq, noiseRatio, partials }) {
    const outGain = this.ctx.createGain();
    outGain.gain.setValueAtTime(Math.max(0.0001, gainAmp), time);
    outGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(hpFreq, time);

    hp.connect(outGain);
    outGain.connect(this.drumBus);

    // Filtered noise layer
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(noiseRatio, time);
    noise.connect(noiseGain);
    noiseGain.connect(hp);
    noise.start(time);
    noise.stop(time + duration + 0.05);

    // Inharmonic metallic partials
    const metalGain = this.ctx.createGain();
    metalGain.gain.setValueAtTime((1 - noiseRatio * 0.5) / partials.length, time);
    metalGain.connect(hp);

    partials.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, time);
      osc.connect(metalGain);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    });

    return outGain;
  }

  _emitStateChange() {
    if (this.callbacks.onStateChange) {
      this.callbacks.onStateChange(this.getPlayheadState());
    }
  }
}
