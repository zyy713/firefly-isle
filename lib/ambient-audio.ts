/** A small, procedural soundscape. Creating the controller never starts audio. */
export type IslandAmbience = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  setVolume: (value: number) => void;
  dispose: () => Promise<void>;
};

type Voice = { source: AudioScheduledSourceNode; start: number; stop: number; offset?: number };
type Session = {
  context: AudioContext;
  master: GainNode;
  bus: DynamicsCompressorNode;
  reverbInput: GainNode;
  white: AudioBuffer;
  pink: AudioBuffer;
  nodes: Set<AudioNode>;
  sources: Map<AudioScheduledSourceNode, number>;
  timers: Set<ReturnType<typeof setTimeout>>;
  stopped: boolean;
  shutdown?: Promise<void>;
};
const between = (low: number, high: number) => low + Math.random() * (high - low);
const clampVolume = (value: number) => Math.min(1, Math.max(0, value));
const MASTER_LEVEL = 0.25;

function hold(parameter: AudioParam, time: number) {
  if (typeof parameter.cancelAndHoldAtTime === 'function') parameter.cancelAndHoldAtTime(time);
  else {
    const current = parameter.value;
    parameter.cancelScheduledValues(time);
    parameter.setValueAtTime(current, time);
  }
}

function keep<T extends AudioNode>(session: Session, node: T): T {
  session.nodes.add(node);
  return node;
}

function noiseBuffer(context: AudioContext, seconds: number, pink: boolean): AudioBuffer {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  const values = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < values.length; i++) {
    const white = Math.random() * 2 - 1;
    if (!pink) { values[i] = white; continue; }
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    values[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
  // Crossfade a short boundary so a repeating noise bed never clicks.
  const edge = Math.min(Math.floor(context.sampleRate * 0.025), values.length / 4);
  for (let i = 0; i < edge; i++) {
    const blend = i / edge;
    const tail = values[values.length - edge + i];
    values[i] = tail * (1 - blend) + values[i] * blend;
  }
  return buffer;
}

function impulse(context: AudioContext): AudioBuffer {
  const duration = 2.7;
  const buffer = context.createBuffer(2, Math.ceil(context.sampleRate * duration), context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const values = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < values.length; i++) {
      smooth += 0.17 * (Math.random() * 2 - 1 - smooth);
      const time = i / context.sampleRate;
      values[i] = smooth * Math.exp(-time * 2.5) * Math.min(1, time / 0.012);
    }
    // A few quiet early reflections keep the space open rather than cavernous.
    for (const [time, level] of [[0.037, 0.22], [0.071, 0.13], [0.119, 0.07]]) {
      const index = Math.floor((time + channel * 0.006) * context.sampleRate);
      values[index] += level;
    }
  }
  return buffer;
}

function filter(session: Session, type: BiquadFilterType, frequency: number, q = 0.7): BiquadFilterNode {
  const result = keep(session, session.context.createBiquadFilter());
  result.type = type;
  result.frequency.value = frequency;
  result.Q.value = q;
  return result;
}

function spatialRoute(session: Session, input: AudioNode, pan: number, wet: number) {
  const panner = keep(session, session.context.createStereoPanner());
  panner.pan.value = pan;
  input.connect(panner);
  panner.connect(session.bus);
  const send = keep(session, session.context.createGain());
  send.gain.value = wet;
  panner.connect(send);
  send.connect(session.reverbInput);
  return { panner, send };
}

function group(session: Session, nodes: AudioNode[], voices: Voice[]) {
  for (const node of nodes) session.nodes.add(node);
  let remaining = voices.length;
  for (const voice of voices) {
    const { source, start, stop, offset } = voice;
    session.sources.set(source, start);
    source.onended = () => {
      session.sources.delete(source);
      remaining--;
      if (remaining === 0) for (const node of nodes) {
        try { node.disconnect(); } catch { /* Already released by stop(). */ }
        session.nodes.delete(node);
      }
    };
    if (offset === undefined) source.start(start);
    else (source as AudioBufferSourceNode).start(start, offset);
    source.stop(stop);
  }
}

/** Soft resonances and a little splash: small water droplets, never chime-like. */
function droplet(session: Session, when: number, pan: number, strength = 1) {
  if (session.stopped) return;
  const context = session.context;
  const duration = between(0.12, 0.23);
  const fundamental = between(620, 1370);
  const gain = context.createGain();
  const lowpass = context.createBiquadFilter();
  lowpass.type = 'lowpass'; lowpass.frequency.value = 3200; lowpass.Q.value = 0.55;
  const panner = context.createStereoPanner(); panner.pan.value = pan;
  const send = context.createGain(); send.gain.value = 0.18;
  gain.connect(lowpass); lowpass.connect(panner); panner.connect(session.bus); panner.connect(send); send.connect(session.reverbInput);
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(between(0.06, 0.105) * strength, when + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  const nodes: AudioNode[] = [gain, lowpass, panner, send];
  const voices: Voice[] = [];
  for (const [ratio, level] of [[1, 1], [2.42, 0.09]]) {
    const oscillator = context.createOscillator(); oscillator.type = 'sine';
    const partial = context.createGain(); partial.gain.value = level;
    // A bubble's brief rising resonance reads as water rather than a struck bell.
    oscillator.frequency.setValueAtTime(fundamental * ratio * 0.78, when);
    oscillator.frequency.exponentialRampToValueAtTime(fundamental * ratio, when + duration * 0.24);
    oscillator.frequency.exponentialRampToValueAtTime(fundamental * ratio * 0.94, when + duration);
    oscillator.connect(partial); partial.connect(gain);
    nodes.push(oscillator, partial);
    voices.push({ source: oscillator, start: when, stop: when + duration + 0.02 });
  }
  const splash = context.createBufferSource(); splash.buffer = session.white;
  const splashFilter = context.createBiquadFilter(); splashFilter.type = 'bandpass'; splashFilter.frequency.value = 2100; splashFilter.Q.value = 0.8;
  const splashGain = context.createGain();
  splashGain.gain.setValueAtTime(0.012 * strength, when);
  splashGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.065);
  splash.connect(splashFilter); splashFilter.connect(splashGain); splashGain.connect(lowpass);
  nodes.push(splash, splashFilter, splashGain);
  voices.push({ source: splash, start: when, stop: when + 0.075, offset: between(0, 4) });
  group(session, nodes, voices);
}

/** A breathy, rounded owl syllable with a curved pitch and a quiet second formant. */
function hoot(session: Session, when: number, duration: number, pitch: number, pan: number, strength: number) {
  if (session.stopped) return;
  const context = session.context;
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0, when);
  envelope.gain.linearRampToValueAtTime(0.13 * strength, when + duration * 0.19);
  envelope.gain.setTargetAtTime(0.095 * strength, when + duration * 0.3, duration * 0.13);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  const body = context.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 1450; body.Q.value = 0.6;
  const panner = context.createStereoPanner();
  panner.pan.setValueAtTime(pan, when); panner.pan.linearRampToValueAtTime(pan - 0.045, when + duration);
  const send = context.createGain(); send.gain.value = 0.55;
  envelope.connect(body); body.connect(panner); panner.connect(session.bus); panner.connect(send); send.connect(session.reverbInput);
  const vibrato = context.createOscillator(); vibrato.type = 'sine'; vibrato.frequency.value = between(4.0, 4.8);
  const vibratoDepth = context.createGain(); vibratoDepth.gain.value = between(1.5, 2.8);
  vibrato.connect(vibratoDepth);
  const nodes: AudioNode[] = [envelope, body, panner, send, vibrato, vibratoDepth];
  const voices: Voice[] = [{ source: vibrato, start: when, stop: when + duration + 0.025 }];
  for (const [ratio, level] of [[1, 1], [2, 0.115], [3, 0.025]]) {
    const oscillator = context.createOscillator(); oscillator.type = 'sine';
    const partial = context.createGain(); partial.gain.value = level;
    oscillator.frequency.setValueAtTime(pitch * ratio * 0.94, when);
    oscillator.frequency.linearRampToValueAtTime(pitch * ratio, when + duration * 0.17);
    oscillator.frequency.exponentialRampToValueAtTime(pitch * ratio * 0.91, when + duration * 0.81);
    oscillator.frequency.linearRampToValueAtTime(pitch * ratio * 0.89, when + duration);
    vibratoDepth.connect(oscillator.frequency);
    oscillator.connect(partial); partial.connect(envelope);
    nodes.push(oscillator, partial);
    voices.push({ source: oscillator, start: when, stop: when + duration + 0.025 });
  }
  const breath = context.createBufferSource(); breath.buffer = session.pink;
  const breathFilter = context.createBiquadFilter(); breathFilter.type = 'bandpass'; breathFilter.frequency.value = 750; breathFilter.Q.value = 0.65;
  const breathGain = context.createGain(); breathGain.gain.value = 0.07;
  breath.connect(breathFilter); breathFilter.connect(breathGain); breathGain.connect(envelope);
  nodes.push(breath, breathFilter, breathGain);
  voices.push({ source: breath, start: when, stop: when + duration + 0.025, offset: between(0, 2) });
  group(session, nodes, voices);
}

function owlPhrase(session: Session, when: number) {
  const pitch = between(395, 475);
  const pan = between(0.38, 0.7);
  const first = between(0.48, 0.63);
  hoot(session, when, first, pitch, pan, 0.76);
  const secondAt = when + first + between(0.23, 0.38);
  hoot(session, secondAt, between(0.84, 1.07), pitch * between(0.93, 0.98), pan - 0.03, 1);
  if (Math.random() < 0.34) hoot(session, secondAt + between(1.16, 1.36), between(0.48, 0.65), pitch * 0.94, pan - 0.05, 0.58);
}

function later(session: Session, seconds: number, callback: () => void) {
  if (session.stopped) return;
  const timer = setTimeout(() => {
    session.timers.delete(timer);
    if (!session.stopped) callback();
  }, seconds * 1000);
  session.timers.add(timer);
}

/** Short, soft wind and leaves; every source stops before the next quiet gap. */
function breeze(session: Session, when: number): number {
  if (session.stopped) return 0;
  const context = session.context, duration = between(3.8, 5.5);
  const nodes: AudioNode[] = [], voices: Voice[] = [];
  const envelope = (parameter: AudioParam, level: number) => {
    const shape = new Float32Array(64);
    for (let i = 0; i < shape.length; i++) shape[i] = level * Math.pow(Math.sin(Math.PI * i / (shape.length - 1)), 2);
    shape[0] = shape[shape.length - 1] = 0;
    parameter.setValueCurveAtTime(shape, when, duration);
    parameter.setValueAtTime(0, when + duration);
  };
  for (const [pan, rate] of [[-0.72, 0.87], [0.68, 1.03]]) {
    const source = context.createBufferSource(); source.buffer = session.pink; source.loop = true; source.playbackRate.value = rate;
    const highpass = filter(session, 'highpass', 110, 0.55);
    const lowpass = filter(session, 'lowpass', between(420, 620), 0.55);
    const gain = context.createGain(); gain.gain.value = 0;
    source.connect(highpass); highpass.connect(lowpass); lowpass.connect(gain);
    const route = spatialRoute(session, gain, pan, 0.025);
    envelope(gain.gain, between(0.065, 0.095));
    nodes.push(source, highpass, lowpass, gain, route.panner, route.send);
    voices.push({source, start: when, stop: when + duration + 0.06, offset: between(0, session.pink.duration - 0.1)});
  }
  const leaves = context.createBufferSource(); leaves.buffer = session.white; leaves.loop = true; leaves.playbackRate.value = 0.91;
  const band = filter(session, 'bandpass', between(1200, 1700), 0.54);
  const lowpass = filter(session, 'lowpass', 2600, 0.55);
  const gain = context.createGain(); gain.gain.value = 0;
  leaves.connect(band); band.connect(lowpass); lowpass.connect(gain);
  const route = spatialRoute(session, gain, between(-0.3, 0.3), 0.04);
  envelope(gain.gain, between(0.006, 0.012));
  nodes.push(leaves, band, lowpass, gain, route.panner, route.send);
  voices.push({source: leaves, start: when, stop: when + duration + 0.06, offset: between(0, session.white.duration - 0.1)});
  group(session, nodes, voices);
  return duration;
}

/** A small, uneven ripple, with silence on either side rather than a surf cycle. */
function waterRipple(session: Session, when: number): number {
  if (session.stopped) return 0;
  const context = session.context, duration = between(3.3, 8.4);
  const source = context.createBufferSource(); source.buffer = session.white; source.loop = true;
  source.playbackRate.value = between(0.58, 0.81);
  const highpass = filter(session, 'highpass', 210, 0.55);
  const lowpass = filter(session, 'lowpass', between(1000, 1700), 0.5);
  const body = filter(session, 'peaking', between(450, 780), 0.45); body.gain.value = between(1, 2);
  const gain = context.createGain(); gain.gain.value = 0;
  source.connect(highpass); highpass.connect(lowpass); lowpass.connect(body); body.connect(gain);
  const route = spatialRoute(session, gain, between(-0.62, 0.1), 0.07);
  // Different shoulders and tails prevent the ear from anticipating a repeating wash.
  const knots = [
    [0, 0], [between(0.12, 0.26), between(0.45, 0.85)],
    [between(0.32, 0.5), between(0.35, 1)], [between(0.58, 0.75), between(0.15, 0.55)], [1, 0],
  ];
  const level = between(0.025, 0.05), shape = new Float32Array(96);
  let segment = 0;
  for (let i = 0; i < shape.length; i++) {
    const x = i / (shape.length - 1);
    while (segment < knots.length - 2 && x > knots[segment + 1][0]) segment++;
    const [a, av] = knots[segment], [b, bv] = knots[segment + 1];
    const fraction = (x - a) / (b - a), smooth = fraction * fraction * (3 - 2 * fraction);
    shape[i] = level * (av + (bv - av) * smooth);
  }
  shape[0] = shape[shape.length - 1] = 0;
  gain.gain.setValueCurveAtTime(shape, when, duration);
  gain.gain.setValueAtTime(0, when + duration);
  lowpass.frequency.setTargetAtTime(between(850, 1450), when + duration * between(0.3, 0.65), between(0.8, 1.8));
  group(session, [source, highpass, lowpass, body, gain, route.panner, route.send], [
    {source, start: when, stop: when + duration + 0.05, offset: between(0, session.white.duration - 0.1)},
  ]);
  // Most ripples have no distinct drop at all; an occasional tiny bubble stays in the distance.
  if (Math.random() < 0.24) droplet(session, when + duration * between(0.3, 0.75), between(-0.7, 0.05), between(0.18, 0.32));
  return duration;
}

function makeSession(context: AudioContext, volume: number): Session {
  const master = context.createGain();
  master.gain.value = 0;
  const bus = context.createDynamicsCompressor();
  bus.threshold.value = -18; bus.knee.value = 18; bus.ratio.value = 1.8;
  bus.attack.value = 0.025; bus.release.value = 0.35;
  const reverbInput = context.createGain();
  const session: Session = {
    context, master, bus, reverbInput,
    white: noiseBuffer(context, 5.3, false), pink: noiseBuffer(context, 4.7, true),
    nodes: new Set([master, bus, reverbInput]), sources: new Map(), timers: new Set(), stopped: false,
  };
  const safety = filter(session, 'highpass', 34, 0.6);
  bus.connect(safety); safety.connect(master); master.connect(context.destination);
  const reverb = keep(session, context.createConvolver()); reverb.buffer = impulse(context);
  const reverbLowpass = filter(session, 'lowpass', 3200, 0.55);
  const reverbHighpass = filter(session, 'highpass', 180, 0.55);
  const wet = keep(session, context.createGain()); wet.gain.value = 0.4;
  reverbInput.connect(reverb); reverb.connect(reverbHighpass); reverbHighpass.connect(reverbLowpass); reverbLowpass.connect(wet); wet.connect(bus);

  // A brief breeze, followed by a genuinely quiet interval with no wind source.
  const gust = () => {
    const duration = breeze(session, context.currentTime + 0.04);
    later(session, duration + between(22, 38), gust);
  };
  later(session, between(14, 23), gust);

  // Quiet, separated water details. No persistent hiss, fixed swell, or pan oscillator.
  const lap = () => {
    const duration = waterRipple(session, context.currentTime + 0.04);
    const pause = Math.random() < 0.28 ? between(18, 28) : between(5.5, 16);
    later(session, duration + pause, lap);
  };
  later(session, between(0.8, 2.6), lap);

  const owl = () => {
    owlPhrase(session, context.currentTime + 0.07);
    later(session, between(14, 25), owl);
  };
  // The first reply comes soon enough to discover; later calls stay infrequent.
  later(session, between(5.5, 8), owl);
  master.gain.setValueAtTime(0, context.currentTime);
  master.gain.linearRampToValueAtTime(MASTER_LEVEL * volume, context.currentTime + 1.8);
  return session;
}

function release(session: Session): Promise<void> {
  if (session.shutdown) return session.shutdown;
  session.stopped = true;
  for (const timer of session.timers) clearTimeout(timer);
  session.timers.clear();
  session.shutdown = (async () => {
    const context = session.context;
    const now = context.currentTime;
    const fadeEnd = now + 1;
    if (context.state !== 'closed') {
      try {
        hold(session.master.gain, now);
        session.master.gain.linearRampToValueAtTime(0, fadeEnd);
      } catch { /* Closing or interrupted contexts are already silent. */ }
      for (const [source, scheduledStart] of session.sources) {
        try { source.stop(scheduledStart > now ? now : fadeEnd + 0.025); } catch { /* Source has ended. */ }
      }
      // Suspended contexts are silent and need no wall-clock fade.
      if (context.state === 'running') await new Promise<void>(resolve => setTimeout(resolve, 1060));
    }
    for (const source of session.sources.keys()) {
      source.onended = null;
      try { source.stop(); } catch { /* Already stopped. */ }
    }
    session.sources.clear();
    for (const node of session.nodes) try { node.disconnect(); } catch { /* Already disconnected. */ }
    session.nodes.clear();
    if (context.state !== 'closed') try { await context.close(); } catch { /* Idempotent teardown. */ }
  })().catch(() => { /* stop/dispose always settle successfully. */ });
  return session.shutdown;
}

export function createIslandAmbience(): IslandAmbience {
  let volume = 0.7;
  let active: Session | null = null;
  let disposed = false;
  const closing = new Set<Promise<void>>();
  const stop = async () => {
    const session = active;
    active = null;
    if (!session) return;
    const pending = release(session);
    closing.add(pending);
    try { await pending; } finally { closing.delete(pending); }
  };
  return {
    start: async () => {
      if (disposed) throw new Error('This ambience controller has been disposed.');
      if (active && active.context.state !== 'closed') {
        await active.context.resume();
        return;
      }
      if (typeof window === 'undefined') throw new Error('Audio is only available in a browser.');
      const audioWindow = window as Window & { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
      const AudioContextClass = audioWindow.AudioContext || audioWindow.webkitAudioContext;
      if (!AudioContextClass) throw new Error('This browser does not support Web Audio.');
      const context = new AudioContextClass({ latencyHint: 'playback' });
      // resume() runs inside the initiating click, before any await or timers.
      const resumed = context.resume();
      let session: Session;
      try { session = makeSession(context, volume); }
      catch (error) {
        void resumed.catch(() => undefined);
        try { await context.close(); } catch { /* Construction failed before use. */ }
        throw error;
      }
      active = session;
      try { await resumed; }
      catch (error) {
        if (active === session) active = null;
        await release(session);
        throw error;
      }
    },
    stop,
    setVolume: (value: number) => {
      if (!Number.isFinite(value)) return;
      volume = clampVolume(value);
      const session = active;
      if (!session || session.stopped || session.context.state === 'closed') return;
      const now = session.context.currentTime;
      hold(session.master.gain, now);
      session.master.gain.linearRampToValueAtTime(MASTER_LEVEL * volume, now + 0.18);
    },
    dispose: async () => {
      disposed = true;
      await stop();
      await Promise.allSettled([...closing]);
    },
  };
}
