/* Huruitul motorului, cât ține zborul: foșnet trecut printr-un filtru, peste un ton gros. Amândouă urcă odată cu multiplicatorul. */
import { audio, duce, iesireAudio, stinge, zgomotAlb } from '../../nucleu/sunet.js';
import { stare } from '../../nucleu/stare.js';

const FILTRU = [380, 520], TON = [55, 30]; // cât are la pornire, cât crește la fiecare treaptă

function aprinde(c) {
  const volum = new GainNode(c, { gain: 0 }), filtru = new BiquadFilterNode(c, { type: 'lowpass', frequency: FILTRU[0] });
  const fosnet = new AudioBufferSourceNode(c, { buffer: zgomotAlb(), loop: true }), gros = new OscillatorNode(c, { type: 'sawtooth', frequency: TON[0] });
  fosnet.connect(filtru).connect(volum);
  gros.connect(new GainNode(c, { gain: .035 })).connect(volum);
  volum.connect(iesireAudio());
  duce(volum.gain, [c.currentTime, 0], [c.currentTime + .5, .3, 'drept']);
  fosnet.start(); gros.start();
  return { filtru, gros, stinge: () => stinge(c, volum.gain, fosnet, gros) };
}

export function motor() {
  let pornit = null;
  return {
    merge(da) {
      if (!da) { pornit?.stinge(); pornit = null; return; }
      if (pornit || !stare.setari.sunet) return;
      const c = audio(); if (c?.state === 'running') pornit = aprinde(c);
    },
    ton(multiplicator) {
      if (!pornit) return;
      const treapta = Math.min(3, Math.log(multiplicator));
      pornit.filtru.frequency.value = FILTRU[0] + FILTRU[1] * treapta;
      pornit.gros.frequency.value = TON[0] + TON[1] * treapta;
    },
  };
}
