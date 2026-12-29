import { useCallback, useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';

export const SOUND_PRESETS = {
  grand: {
    label: 'Acoustic Grand',
    build: () =>
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle8' },
        envelope: { attack: 0.012, decay: 0.45, sustain: 0.28, release: 1.15 },
      }),
  },
  epiano: {
    label: 'Electric Piano',
    build: () =>
      new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 2,
        modulationIndex: 3.5,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.01, decay: 0.35, sustain: 0.35, release: 0.9 },
        modulation: { type: 'triangle' },
        modulationEnvelope: { attack: 0.01, decay: 0.25, sustain: 0.12, release: 0.5 },
      }),
  },
  warm: {
    label: 'Warm Studio Pad',
    build: () =>
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 0.06, decay: 0.3, sustain: 0.55, release: 1.4 },
      }),
  },
  bright: {
    label: 'Bright Keys',
    build: () =>
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'fatsawtooth', count: 2, spread: 12 },
        envelope: { attack: 0.008, decay: 0.28, sustain: 0.18, release: 0.65 },
      }),
  },
};

function volumeToDb(vol) {
  if (vol <= 0.001) return -60;
  return 20 * Math.log10(vol);
}

export function usePianoAudio() {
  const synthRef = useRef(null);
  const limiterRef = useRef(null);
  const reverbRef = useRef(null);
  const metroRef = useRef(null);
  const metroTimerRef = useRef(null);

  const [audioStatus, setAudioStatus] = useState('locked'); // locked | ready | muted | error
  const [audioError, setAudioError] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.75);
  const [preset, setPreset] = useState('grand');
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [bpm, setBpm] = useState(100);

  const volumeRef = useRef(volume);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const disposeSynth = useCallback(() => {
    if (synthRef.current) {
      try {
        synthRef.current.releaseAll();
        synthRef.current.dispose();
      } catch {
        // Ignore dispose edge cases
      }
      synthRef.current = null;
    }
  }, []);

  const ensureChain = useCallback(
    (presetKey = preset) => {
      if (!limiterRef.current) {
        limiterRef.current = new Tone.Limiter(-1).toDestination();
      }
      if (!reverbRef.current) {
        reverbRef.current = new Tone.Reverb({ decay: 1.6, wet: 0.18 }).connect(
          limiterRef.current
        );
      }

      disposeSynth();
      const builder = SOUND_PRESETS[presetKey]?.build || SOUND_PRESETS.grand.build;
      const synth = builder();
      synth.maxPolyphony = 16;
      synth.volume.value = soundEnabledRef.current ? volumeToDb(volumeRef.current) : -60;
      synth.connect(reverbRef.current);
      synthRef.current = synth;
    },
    [disposeSynth, preset]
  );

  const initAudio = useCallback(async () => {
    try {
      await Tone.start();
      if (!synthRef.current) {
        ensureChain(preset);
      }
      setAudioError(null);
      setAudioStatus(soundEnabledRef.current ? 'ready' : 'muted');
      return true;
    } catch (err) {
      setAudioStatus('error');
      setAudioError(err?.message || 'Unable to initialize Web Audio.');
      return false;
    }
  }, [ensureChain, preset]);

  // Swap instrument preset smoothly
  useEffect(() => {
    if (synthRef.current) {
      ensureChain(preset);
    }
  }, [preset, ensureChain]);

  // Apply volume & mute
  useEffect(() => {
    if (synthRef.current) {
      synthRef.current.volume.value = soundEnabled ? volumeToDb(volume) : -60;
    }
    if (audioStatus === 'ready' || audioStatus === 'muted') {
      setAudioStatus(soundEnabled ? 'ready' : 'muted');
    }
  }, [volume, soundEnabled, audioStatus]);

  const playNote = useCallback(
    async (note, velocity = 0.78) => {
      if (!soundEnabledRef.current) return;
      if (!synthRef.current || Tone.getContext().state !== 'running') {
        const ok = await initAudio();
        if (!ok || !synthRef.current) return;
      }
      try {
        synthRef.current.triggerAttack(note, Tone.now(), velocity);
      } catch {
        // Guard against invalid note names
      }
    },
    [initAudio]
  );

  const releaseNote = useCallback((note) => {
    if (!synthRef.current) return;
    try {
      synthRef.current.triggerRelease(note, Tone.now());
    } catch {
      // Ignore release mismatch
    }
  }, []);

  const triggerNoteWithDuration = useCallback(
    async (note, duration = '4n', velocity = 0.76) => {
      if (!soundEnabledRef.current) return;
      if (!synthRef.current || Tone.getContext().state !== 'running') {
        const ok = await initAudio();
        if (!ok || !synthRef.current) return;
      }
      try {
        synthRef.current.triggerAttackRelease(note, duration, Tone.now(), velocity);
      } catch {
        // Ignore
      }
    },
    [initAudio]
  );

  // Metronome loop
  useEffect(() => {
    if (!metronomeOn) {
      if (metroTimerRef.current) {
        clearInterval(metroTimerRef.current);
        metroTimerRef.current = null;
      }
      return;
    }

    let beat = 0;
    const startMetro = async () => {
      await initAudio();
      if (!metroRef.current) {
        metroRef.current = new Tone.MembraneSynth({
          pitchDecay: 0.02,
          octaves: 2,
          envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.04 },
        }).connect(limiterRef.current);
        metroRef.current.volume.value = -14;
      }

      const intervalMs = Math.max(250, Math.round(60000 / bpm));
      const tick = () => {
        if (!metroRef.current || !soundEnabledRef.current) return;
        const pitch = beat % 4 === 0 ? 'C5' : 'G4';
        metroRef.current.triggerAttackRelease(pitch, '32n', Tone.now(), beat % 4 === 0 ? 0.8 : 0.45);
        beat += 1;
      };
      tick();
      metroTimerRef.current = setInterval(tick, intervalMs);
    };

    startMetro();

    return () => {
      if (metroTimerRef.current) {
        clearInterval(metroTimerRef.current);
        metroTimerRef.current = null;
      }
    };
  }, [metronomeOn, bpm, initAudio]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (metroTimerRef.current) clearInterval(metroTimerRef.current);
      disposeSynth();
      metroRef.current?.dispose();
      reverbRef.current?.dispose();
      limiterRef.current?.dispose();
    };
  }, [disposeSynth]);

  return {
    audioStatus,
    audioError,
    soundEnabled,
    setSoundEnabled,
    volume,
    setVolume,
    preset,
    setPreset,
    metronomeOn,
    setMetronomeOn,
    bpm,
    setBpm,
    initAudio,
    playNote,
    releaseNote,
    triggerNoteWithDuration,
  };
}
