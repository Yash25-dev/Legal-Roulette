
export class AudioService {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  private init() {
    if (!this.ctx) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        this.ctx = new AudioContextClass();
        this.masterGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);
        this.masterGain.gain.value = 0.5;
      } catch (e) {
        console.error("Audio initialization failed", e);
      }
    }
  }

  playSfx(type: 'click' | 'turn' | 'live' | 'blank' | 'item' | 'life-lost' | 'victory' | 'defeat') {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.connect(g);
    g.connect(this.masterGain);

    const now = this.ctx.currentTime;

    switch (type) {
      case 'click':
        osc.type = 'square';
        osc.frequency.setValueAtTime(440, now);
        g.gain.setValueAtTime(0.1, now);
        g.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start();
        osc.stop(now + 0.1);
        break;
      case 'turn':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.2);
        g.gain.setValueAtTime(0.1, now);
        g.gain.linearRampToValueAtTime(0, now + 0.2);
        osc.start();
        osc.stop(now + 0.2);
        break;
      case 'live':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.5);
        g.gain.setValueAtTime(0.3, now);
        g.gain.linearRampToValueAtTime(0, now + 0.5);
        osc.start();
        osc.stop(now + 0.5);
        break;
      case 'blank':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        g.gain.setValueAtTime(0.1, now);
        g.gain.linearRampToValueAtTime(0, now + 0.3);
        osc.start();
        osc.stop(now + 0.3);
        break;
      case 'item':
        osc.type = 'square';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.setValueAtTime(880, now + 0.1);
        g.gain.setValueAtTime(0.1, now);
        g.gain.linearRampToValueAtTime(0, now + 0.2);
        osc.start();
        osc.stop(now + 0.2);
        break;
      case 'life-lost':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.setValueAtTime(120, now + 0.2);
        g.gain.setValueAtTime(0.2, now);
        g.gain.linearRampToValueAtTime(0, now + 0.4);
        osc.start();
        osc.stop(now + 0.4);
        break;
      case 'victory':
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((f, i) => {
          if (!this.ctx || !this.masterGain) return;
          const o = this.ctx.createOscillator();
          const gn = this.ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(f, now + i * 0.15);
          gn.gain.setValueAtTime(0.1, now + i * 0.15);
          gn.gain.linearRampToValueAtTime(0, now + i * 0.15 + 0.5);
          o.connect(gn);
          gn.connect(this.masterGain);
          o.start(now + i * 0.15);
          o.stop(now + i * 0.15 + 0.5);
        });
        break;
      case 'defeat':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.linearRampToValueAtTime(40, now + 1);
        g.gain.setValueAtTime(0.2, now);
        g.gain.linearRampToValueAtTime(0, now + 1);
        osc.start();
        osc.stop(now + 1);
        break;
    }
  }

  startMusic() {
    this.init();
    if (this.musicGain || !this.ctx || !this.masterGain) return;
    
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.05;
    this.musicGain.connect(this.masterGain);

    const playLoop = () => {
      if (!this.musicGain || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      // Very low drone
      const freq = [55, 61.74, 65.41][Math.floor(Math.random() * 3)];
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 4);
      osc.onended = () => {
        if (this.musicGain) playLoop();
      };
    };
    playLoop();
  }

  stopMusic() {
    if (this.musicGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.exponentialRampToValueAtTime(0.0001, now + 1);
      setTimeout(() => {
        if (this.musicGain) {
          this.musicGain.disconnect();
          this.musicGain = null;
        }
      }, 1100);
    }
  }
}

export const audio = new AudioService();
