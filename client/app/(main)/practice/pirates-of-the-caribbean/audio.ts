"use client";

type Sfx = "click" | "coin" | "curse" | "sword" | "heart" | "tear" | "thunder";

let context: AudioContext | null = null;
let seaSource: AudioBufferSourceNode | null = null;
let seaGain: GainNode | null = null;
let soundEnabled = false;

function getContext(): AudioContext | null {
    if (typeof window === "undefined") {
        return null;
    }
    if (!context) {
        const Ctor =
            window.AudioContext ??
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) {
            return null;
        }
        context = new Ctor();
    }
    return context;
}

function noiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
    }
    return buffer;
}

export function setSoundEnabled(enabled: boolean): void {
    soundEnabled = enabled;
    const ctx = getContext();
    if (!ctx) {
        return;
    }

    if (!enabled) {
        seaSource?.stop();
        seaSource = null;
        seaGain = null;
        return;
    }

    void ctx.resume();
    if (seaSource) {
        return;
    }

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 460;
    filter.Q.value = 0.6;

    const gain = ctx.createGain();
    gain.gain.value = 0.045;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    seaSource = source;
    seaGain = gain;
}

function tone(
    ctx: AudioContext,
    frequency: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number
): void {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) {
        oscillator.frequency.exponentialRampToValueAtTime(
            Math.max(30, slideTo),
            ctx.currentTime + duration
        );
    }
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration + 0.05);
}

export function playSfx(kind: Sfx): void {
    if (!soundEnabled) {
        return;
    }
    const ctx = getContext();
    if (!ctx) {
        return;
    }
    void ctx.resume();

    switch (kind) {
        case "click":
            tone(ctx, 300, 0.09, "triangle", 0.04, 220);
            break;
        case "coin":
            tone(ctx, 880, 0.12, "triangle", 0.06, 1320);
            window.setTimeout(() => tone(ctx, 1180, 0.14, "sine", 0.045, 1560), 70);
            break;
        case "curse":
            tone(ctx, 110, 0.8, "sawtooth", 0.035, 52);
            break;
        case "sword":
            tone(ctx, 1500, 0.18, "square", 0.03, 480);
            break;
        case "heart":
            tone(ctx, 70, 0.2, "sine", 0.08, 48);
            window.setTimeout(() => tone(ctx, 62, 0.24, "sine", 0.06, 40), 220);
            break;
        case "tear":
            tone(ctx, 1320, 0.3, "sine", 0.04, 880);
            break;
        case "thunder":
            tone(ctx, 90, 1.4, "sawtooth", 0.05, 36);
            window.setTimeout(() => tone(ctx, 60, 1.8, "triangle", 0.04, 28), 180);
            break;
        default:
            break;
    }
}

export function stopAllSound(): void {
    soundEnabled = false;
    seaSource?.stop();
    seaSource = null;
    seaGain = null;
    if (context) {
        void context.close();
        context = null;
    }
}
