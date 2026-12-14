// Airflow and motor cues. All gains are relative to the existing game volume.
export function engine(bus) {
  let volume, wind, tone, overtone, filter;
  function start() {
    if (volume || !bus?.ctx || !bus.master || !bus.noise) return;
    const c = bus.ctx;
    volume = c.createGain();
    volume.gain.value = 0;
    volume.connect(bus.master);
    function voice(a, gain) {
      const gainNode = c.createGain();
      gainNode.gain.value = gain;
      a.connect(gainNode);
      gainNode.connect(volume);
      return a;
    }
    filter = voice(c.createBiquadFilter(), 0.53);
    filter.type = 'lowpass';
    filter.Q.value = -4;
    wind = c.createBufferSource();
    wind.buffer = bus.noise;
    wind.loop = true;
    wind.connect(filter);
    wind.start();
    tone = voice(c.createOscillator(), 0.082);
    tone.type = 'triangle';
    tone.start();
    overtone = voice(c.createOscillator(), 0.032);
    overtone.type = 'sine';
    overtone.start();
  }
  function stop() {
    if (!volume) return;
    const t = bus.ctx.currentTime;
    volume.gain.setTargetAtTime(0, t, 0.047);
    for (const osc of [wind, tone, overtone]) osc.stop(t + 0.29);
    const old = volume;
    setTimeout(() => old.disconnect(), 360);
    volume = null;
  }
  function tick(p, run) {
    if (!run) {
      stop();
      return;
    }
    if (!volume) start();
    if (!volume) return;
    const t = bus.ctx.currentTime,
      r = p.speed / 48,
      hz = 56 + 41 * r + 6 * p.pitch;
    volume.gain.setTargetAtTime(0.18 + r * 0.68, t, 0.14);
    filter.frequency.setTargetAtTime(340 + 1200 * r, t, 0.2);
    tone.frequency.setTargetAtTime(hz, t, 0.12);
    overtone.frequency.setTargetAtTime(hz * 2.015, t, 0.16);
  }
  return { tick, stop };
}
