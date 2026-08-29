// Web Audio API engine for soothing bedtime story music, chime previews, and ambient sounds

class FairyAudioEngine {
  private ctx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private timerId: number | null = null;
  private gainNode: GainNode | null = null;
  private ambientGainNode: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;

  private init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Play a dreamy melody sequence (pentatonic lullaby)
  public playMelody(baseFreq = 440, onStep?: (time: number) => void) {
    this.init();
    if (!this.ctx) return;

    this.stop();
    this.isPlaying = true;

    // Pentatonic scale intervals (soothing, never dissonant)
    const scale = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5, 3];
    const notes = [
      0, 2, 4, 7, 5, 4, 2, 0,
      1, 3, 5, 4, 2, 1, 2, 0,
      4, 5, 7, 8, 7, 5, 4, 2,
      2, 4, 5, 4, 2, 0, 2, 0
    ];

    let step = 0;
    const intervalMs = 600;

    const playNote = () => {
      if (!this.isPlaying || !this.ctx) return;

      const noteIdx = notes[step % notes.length];
      const multiplier = scale[noteIdx % scale.length];
      const freq = baseFreq * multiplier * 0.75;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      // Soft sine + triangle bell tone
      osc.type = step % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      // Gentle bell envelope
      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.18, now + 0.05);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

      osc.connect(noteGain);
      noteGain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 1.3);

      // Chime sparkle every 4 beats
      if (step % 4 === 0) {
        this.playSparkleChime(freq * 2);
      }

      if (onStep) {
        onStep(step);
      }

      step++;
      this.timerId = window.setTimeout(playNote, intervalMs);
    };

    playNote();
  }

  public playSparkleChime(freq = 880) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const chime = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    chime.type = 'sine';
    chime.frequency.setValueAtTime(freq, now);
    chime.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.3);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

    chime.connect(gain);
    gain.connect(this.ctx.destination);

    chime.start(now);
    chime.stop(now + 0.45);
  }

  public setAmbient(type: 'none' | 'rain' | 'stars' | 'wind') {
    this.init();
    if (!this.ctx) return;

    if (this.ambientOsc) {
      try {
        this.ambientOsc.stop();
        this.ambientOsc.disconnect();
      } catch {}
      this.ambientOsc = null;
    }

    if (type === 'none') return;

    const now = this.ctx.currentTime;
    this.ambientGainNode = this.ctx.createGain();
    this.ambientGainNode.gain.setValueAtTime(0.04, now);
    this.ambientGainNode.connect(this.ctx.destination);

    if (type === 'stars' || type === 'wind') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'stars' ? 528 : 110, now);
      osc.connect(this.ambientGainNode);
      osc.start(now);
      this.ambientOsc = osc;
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
}

export const audioEngine = new FairyAudioEngine();
