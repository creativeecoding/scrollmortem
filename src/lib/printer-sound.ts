type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export function playPrinterSound(muted: boolean) {
  if (muted) return;
  const AudioContextConstructor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
  if (!AudioContextConstructor) return;

  try {
    const context = new AudioContextConstructor();
    const now = context.currentTime;
    const duration = 1.2;
    const master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);

    const noiseBuffer = context.createBuffer(1, Math.floor(context.sampleRate * (duration + 0.3)), context.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;

    // Stepper-motor micro-clicks: short band-passed bursts every ~28–35 ms.
    let time = now + 0.02;
    while (time < now + duration) {
      const click = context.createBufferSource();
      click.buffer = noiseBuffer;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800 + Math.random() * 1400;
      filter.Q.value = 4;
      const gain = context.createGain();
      const length = 0.006 + Math.random() * 0.004;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.35, time + 0.001);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
      click.connect(filter).connect(gain).connect(master);
      click.start(time, Math.random());
      click.stop(time + length + 0.005);
      time += 0.028 + Math.random() * 0.007;
    }

    // Soft paper-feed friction under the clicks.
    const paper = context.createBufferSource();
    paper.buffer = noiseBuffer;
    const paperFilter = context.createBiquadFilter();
    paperFilter.type = 'bandpass';
    paperFilter.frequency.value = 3800;
    paperFilter.Q.value = 0.6;
    const paperGain = context.createGain();
    paperGain.gain.setValueAtTime(0.0001, now);
    paperGain.gain.exponentialRampToValueAtTime(0.035, now + 0.08);
    paperGain.gain.setValueAtTime(0.035, now + duration - 0.1);
    paperGain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.05);
    paper.connect(paperFilter).connect(paperGain).connect(master);
    paper.start(now);
    paper.stop(now + duration + 0.1);

    void context.resume().catch(() => undefined);
    window.setTimeout(() => void context.close(), (duration + 0.5) * 1000);
  } catch {
    // Printing and exports remain functional when Web Audio is unavailable.
  }
}

export function playTearSound(muted: boolean) {
  if (muted) return;
  const AudioContextConstructor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
  if (!AudioContextConstructor) return;
  try {
    const context = new AudioContextConstructor();
    const now = context.currentTime;
    const length = Math.floor(context.sampleRate * 0.32);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const crackle = Math.random() < 0.08 ? 1 : 0.35;
      data[i] = (Math.random() * 2 - 1) * crackle;
    }
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(5200, now + 0.28);
    filter.Q.value = 0.9;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    noise.connect(filter).connect(gain).connect(context.destination);
    noise.start(now);
    noise.stop(now + 0.32);
    void context.resume().catch(() => undefined);
    window.setTimeout(() => void context.close(), 500);
  } catch {
    // Reset still works without Web Audio.
  }
}
