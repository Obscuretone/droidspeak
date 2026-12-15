/* Stream mono microphone frames to a Droidspeak phrase listener.
   No Web Audio dependency. No retained frame references or network access. */
(() => {
  'use strict';

  // Times are in 10 ms blocks. The decoder splits turns at gaps over 210 ms.
  const LEAD = 8, TAIL = 8, PAUSE = 22, MAX_BLOCKS = 3050;

  class WhistleCapture {
    constructor(rate, onPhrase) {
      if (!Number.isFinite(rate) || rate < 12000 || rate > 192000)
        throw new RangeError('Expected a sample rate from 12000 to 192000 Hz');
      if (typeof onPhrase !== 'function') throw new TypeError('Expected a phrase callback');
      this.rate = rate;
      this.onPhrase = onPhrase;
      this.hop = Math.round(rate / 100);
      this.ring = new Float32Array(MAX_BLOCKS * this.hop);
      // A smaller scratch buffer keeps the pitch gate cheap at high sample rates.
      this.stride = Math.max(1, Math.round(rate / 24000));
      this.probe = new Float32Array(Math.floor(this.hop / this.stride));
      const probeRate = rate / this.stride;
      this.minLag = Math.max(2, Math.floor(probeRate / 4600));
      this.maxLag = Math.ceil(probeRate / 270);
      // Second-order high pass to attenuate mains hum, handling and fan rumble.
      // Keep a flat passband for the lowest Brunt syllables.
      const k = Math.tan(Math.PI * 145 / rate);
      const b = 1 / (1 + Math.SQRT2 * k + k * k);
      this.b = b;
      this.a1 = 2 * (k * k - 1) * b;
      this.a2 = (1 - Math.SQRT2 * k + k * k) * b;
      this.reset();
    }

    reset() {
      this.pointer = this.available = 0;
      this.z1 = this.z2 = this.noise = 0;
      this._idle();
    }

    _idle() {
      this.peak = this.blocks = this.quiet = this.run = this.voiced = 0;
      this.high = 0;
      this.low = Infinity;
      this.discard = false;
    }

    push(frame) {
      const {b, a1, a2, ring, hop} = this;
      for (let i = 0; i < frame.length; i++) {
        const x = Number.isFinite(frame[i]) ? frame[i] * b : 0;
        const y = x + this.z1;
        this.z1 = this.z2 - 2 * x - a1 * y;
        this.z2 = x - a2 * y;
        ring[this.pointer++] = y;
        if (this.pointer % hop === 0) {
          const start = this.pointer - hop;
          if (this.pointer === ring.length) this.pointer = 0;
          this.available = Math.min(MAX_BLOCKS, this.available + 1);
          this._block(start);
        }
      }
    }

    // Return the first distinct periodic peak in the whistle band, or zero.
    // This gate does not depend on a vocabulary, speaker profile or mood.
    _period() {
      const x = this.probe;
      let a = 1, b = 1;
      for (let lag = this.minLag - 1; lag <= this.maxLag + 1; lag++) {
        let dot = 0, power = 0;
        for (let j = lag; j < x.length; j++) {
          const p = x[j], q = x[j - lag];
          dot += p * q;
          power += p * p + q * q;
        }
        const c = 2 * dot / (power + 1e-16);
        if (b > 0.62 && b > a && b >= c)
          return lag - 1 + 0.5 * (a - c) / (a - 2 * b + c);
        a = b;
        b = c;
      }
      return 0;
    }

    _block(start) {
      const {ring, stride, probe} = this;
      let energy = 0;
      for (let i = 0, pos = start; i < probe.length; i++) {
        let sum = 0;
        for (let j = 0; j < stride; j++) sum += ring[pos++];
        const x = sum / stride;
        probe[i] = x;
        energy += x * x;
      }
      const rms = Math.sqrt(energy / probe.length);
      // Decay the local peak slowly within a turn. This prevents reflections
      // from filling the quiet gaps between syllables. Each turn starts fresh.
      this.peak *= 0.975;
      const period = rms >= Math.max(0.00012, 1.8 * this.noise, 0.21 * this.peak)
        ? this._period() : 0;
      if (period) {
        this.peak = Math.max(this.peak, rms);
        if (!this.blocks) this.blocks = Math.min(this.available - 1, LEAD);
        this.voiced++;
        this.high = Math.max(this.high, period);
        this.low = Math.min(this.low, period);
        this.quiet = 0;
      } else {
        // Learn ambient level in pauses. Don't track individual whistle dips.
        if (!this.blocks || this.quiet >= 2)
          this.noise += (rms - this.noise) * (rms < this.noise ? 0.4 : 0.06);
        if (!this.blocks) return;
        this.quiet++;
        if (this.quiet >= 2) this.run = 0;
      }
      // A syllable lasts at most 840 ms. Suppress sustained tones and
      // oversize streams until a turn boundary, without growing the buffer.
      this.blocks++;
      if (++this.run > 100 || this.blocks > MAX_BLOCKS) this.discard = true;
      if (this.quiet < PAUSE) return;

      // Reject clicks, flat whistles and sparse isolated noise before copying.
      if (this.discard || this.voiced < 8 || this.high < this.low * 1.09) {
        this._idle();
        return;
      }
      const length = (this.blocks - PAUSE + TAIL) * this.hop;
      const begin = (this.pointer - this.blocks * this.hop + ring.length) % ring.length;
      const split = Math.min(length, ring.length - begin);
      const clip = new Float32Array(length);
      clip.set(ring.subarray(begin, begin + split));
      if (split < length) clip.set(ring.subarray(0, length - split), split);
      this._idle();
      this.onPhrase(clip, this.rate);
    }
  }

  globalThis.WhistleCapture = WhistleCapture;
  if (typeof module !== 'undefined' && module.exports) module.exports = WhistleCapture;
})();
