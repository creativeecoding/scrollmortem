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
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.055, now + 0.035);
    master.gain.setValueAtTime(0.055, now + 1.08);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.48);
    master.connect(context.destination);

    const motor = context.createOscillator();
    const motorFilter = context.createBiquadFilter();
    const motorGain = context.createGain();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(116, now);
    motor.frequency.linearRampToValueAtTime(91, now + 1.2);
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 520;
    motorGain.gain.value = 0.34;
    motor.connect(motorFilter).connect(motorGain).connect(master);

    const noiseBuffer = context.createBuffer(1, context.sampleRate * 1.5, context.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = Math.random() * 2 - 1;
    }

    const paper = context.createBufferSource();
    const paperFilter = context.createBiquadFilter();
    const paperGain = context.createGain();
    paper.buffer = noiseBuffer;
    paperFilter.type = 'bandpass';
    paperFilter.frequency.value = 1450;
    paperFilter.Q.value = 0.7;
    paperGain.gain.setValueAtTime(0.08, now);
    paperGain.gain.linearRampToValueAtTime(0.22, now + 0.8);
    paperGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    paper.connect(paperFilter).connect(paperGain).connect(master);

    const tear = context.createBufferSource();
    const tearFilter = context.createBiquadFilter();
    const tearGain = context.createGain();
    tear.buffer = noiseBuffer;
    tearFilter.type = 'highpass';
    tearFilter.frequency.value = 2300;
    tearGain.gain.setValueAtTime(0.0001, now);
    tearGain.gain.setValueAtTime(0.0001, now + 1.12);
    tearGain.gain.exponentialRampToValueAtTime(0.34, now + 1.17);
    tearGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.46);
    tear.connect(tearFilter).connect(tearGain).connect(master);

    motor.start(now);
    paper.start(now);
    tear.start(now);
    motor.stop(now + 1.5);
    paper.stop(now + 1.5);
    tear.stop(now + 1.5);
    void context.resume().catch(() => undefined);
    window.setTimeout(() => void context.close(), 1700);
  } catch {
    // Printing and exports remain functional when Web Audio is unavailable.
  }
}
