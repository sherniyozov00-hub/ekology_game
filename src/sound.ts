// Ovozlar: haqiqiy yozuvlar (src/sounds), faqat olov va laylak ovozi dasturda yasalgan. Dvigatel ikki aylanmadan: turgan va yurgan holati aylanishga qarab almashadi.
const FILES = import.meta.glob('./sounds/*.mp3', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
type Name = 'idle' | 'run' | 'tyres' | 'water' | 'birds' | 'horn' | 'sheep1' | 'sheep2' | 'sheep3' | 'neigh' | 'snort1' | 'snort2' | 'rooster' | 'hen' | 'cow' | 'dog' | 'coin' | 'clang' | 'hitch' | 'door' | 'lift' | 'rain' | 'night' | 'thunder' | 'olov' | 'laylak';
interface Loop { src: AudioBufferSourceNode; g: GainNode }
export class Sound {
  /** Ilova yashirilganda hamma ovoz to'xtaydi */
  rest(on: boolean) { if (this.ac) void (on ? this.ac.suspend() : this.ac.resume()); }
  mute = false; private ac: AudioContext | null = null; private buf = new Map<string, AudioBuffer>(); private out!: GainNode; private cabin!: BiquadFilterNode; private loops: Partial<Record<Name, Loop>> = {}; private crank = 0; private wet = 0; private ear = { x: 0, z: 0, a: 0 };
  /** Brauzer ovozni faqat ekranga tegilgandan keyin yoqadi */
  wake() {
    try {
      if (this.ac) { void this.ac.resume(); return; } const ac = this.ac = new AudioContext(); void ac.resume(); this.out = ac.createGain(); this.out.gain.value = this.mute ? 0 : 1; const press = ac.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 5; this.out.connect(press).connect(ac.destination);
      this.cabin = ac.createBiquadFilter(); this.cabin.type = 'lowpass'; this.cabin.frequency.value = 9000; this.cabin.connect(this.out);
      for (const [path, url] of Object.entries(FILES)) { const bin = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); const name = path.replace(/^.*\/|\.mp3$/g, ''); ac.decodeAudioData(a.buffer).then(b => { this.buf.set(name, b); }).catch(() => { /* shu ovozsiz */ }); }
    } catch { /* ovozsiz */ }
  }
  setMute(m: boolean) { this.mute = m; if (this.ac) this.out.gain.setTargetAtTime(m ? 0 : 1, this.ac.currentTime, 0.05); }
  /** Quloq — kamera joyi: ovoz masofaga qarab pasayadi, yo'nalishiga qarab chap yoki o'ngdan chiqadi */
  listen(x: number, z: number, a: number) { this.ear = { x, z, a }; }
  play(name: Name, o: { gain?: number; rate?: number; at?: [number, number]; reach?: number } = {}) {
    const ac = this.ac, b = this.buf.get(name); if (!ac || !b || this.mute || document.hidden) return; let g = o.gain ?? 0.6, pan = 0;
    if (o.at) { const dx = o.at[0] - this.ear.x, dz = o.at[1] - this.ear.z, d = Math.hypot(dx, dz), R = o.reach ?? 26; g *= Math.min(1, (R / Math.max(R * 0.4, d)) ** 1.6 * 0.6); if (g < 0.008) return; pan = d > 1 ? Math.max(-0.8, Math.min(0.8, -(dx * Math.cos(this.ear.a) - dz * Math.sin(this.ear.a)) / d)) : 0; }
    const s = ac.createBufferSource(), v = ac.createGain(), p = ac.createStereoPanner(); s.buffer = b; s.playbackRate.value = o.rate ?? 1; v.gain.value = g; p.pan.value = pan; s.connect(v).connect(p).connect(this.out); s.start();
  }
  private loop(name: Name, to: AudioNode): Loop | null {
    const have = this.loops[name]; if (have) return have; const ac = this.ac, b = this.buf.get(name); if (!ac || !b) return null;
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.loop = true; src.loopStart = 0.12; src.loopEnd = 0.12 + LENGTH[name]!; g.gain.value = 0; src.connect(g).connect(to); src.start(0, 0.12); return this.loops[name] = { src, g };
  }
  /** Kalit buraladi: past aylanishdan ko'tariladi */
  ignite() { this.crank = 1.3; }
  water(sec = 2.8) { this.wet = Math.max(this.wet, sec); }
  step(dt: number, e: { on: boolean; rpm: number; gas: number; speed: number; soft: boolean; cab: boolean; pitch: number; wear: number; dig: number; rain?: number; night?: number; /** yong'in qanchalik yaqin va kuchli 0…1 */ fire?: number }) {
    const ac = this.ac; if (!ac) return; const t = ac.currentTime, set = (n: Name, to: AudioNode, gain: number, rate = 1, k = 0.09) => { const l = this.loop(n, to); if (l) { l.g.gain.setTargetAtTime(gain, t, k); l.src.playbackRate.setTargetAtTime(rate, t, k); } };
    this.crank = Math.max(0, this.crank - dt); this.wet = Math.max(0, this.wet - dt); const quiet = document.hidden, on = e.on && !quiet, r = Math.max(0, Math.min(1.1, e.rpm)), c = this.crank > 0 ? 0.42 + 0.5 * (1 - this.crank / 1.3) ** 2 + Math.sin(this.crank * 40) * 0.05 : 1, mix = Math.min(1, Math.max(0, (r - 0.16) * 2.1)), rough = 1 + Math.sin(t * 23) * 0.02 * e.wear;
    this.cabin.frequency.setTargetAtTime(e.cab ? 850 : 9000, t, 0.12);
    set('idle', this.cabin, on ? (1 - mix * 0.8) * 0.75 : 0, (0.92 + r * 0.55) * e.pitch * c * rough); set('run', this.cabin, on ? mix * (0.5 + Math.abs(e.gas) * 0.45) : 0, (0.66 + r * 0.72) * e.pitch * rough);
    set('tyres', this.cabin, on ? Math.min(0.5, (e.speed / 9.5) ** 1.4 * 0.55) * (e.soft ? 0.7 : 1) + e.dig * Math.min(0.6, e.speed * 0.32) : 0, (0.7 + e.speed / 14) * (1 - e.dig * 0.42), 0.2); const nt = e.night ?? 0, rn = e.rain ?? 0; set('birds', this.out, quiet ? 0 : (e.cab ? 0.06 : 0.3) * (1 - nt) * (1 - rn), 1, 0.5); if (nt > 0.02 || this.loops.night) set('night', this.out, quiet ? 0 : (e.cab ? 0.08 : 0.42) * nt * (1 - rn), 1, 0.5); if (rn > 0.02 || this.loops.rain) set('rain', this.cabin, quiet ? 0 : (e.cab ? 0.9 : 0.5) * rn, 1, 0.3); if ((e.fire ?? 0) > 0.01 || this.loops.olov) set('olov', this.cabin, quiet ? 0 : Math.min(1, e.fire ?? 0) * 0.95, 1, 0.3); set('water', this.out, this.wet > 0 && !quiet ? 0.5 : 0, 1.05, 0.2);
  }
}
/** Aylanma uzunligi soniyada: tools/sounds.py chiqargan qiymatlar */
const LENGTH: Partial<Record<Name, number>> = { idle: 3.37, run: 4.17, tyres: 4.26, water: 3.76, birds: 9.69, rain: 3.68, night: 4.44, olov: 4.4 };
