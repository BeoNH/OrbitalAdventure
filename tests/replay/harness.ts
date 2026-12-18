import { OrbitalLogic } from '../../assets/scripts/game/OrbitalLogic';
import { createSeededRng } from '../../assets/scripts/game/SeededRng';
import { TICK } from '../../assets/scripts/data/Config';

export interface TraceEntry {
    tick: number;
    state: number;
    score: number;
    difficulty: number;
    player: { x: number; y: number; angle: number; side: number };
    walls: { x: number; y: number }[];
    enemies: { x: number; y: number }[];
    coins: { x: number; y: number }[];
    events: string[];
}

export interface ReplayCase {
    name: string;
    seed: number;
    ticks: number;
    inputs: number[];
    frameRates: number[];
    tape: number[];
    trace: TraceEntry[];
}

export function createRecordingRng(seed: number): { rng: () => number; tape: number[] } {
    const source = createSeededRng(seed);
    const tape: number[] = [];
    return {
        tape,
        rng: () => {
            const value = source();
            tape.push(value);
            return value;
        },
    };
}

export function createTapeRng(tape: number[]): { rng: () => number; draws: () => number } {
    let index = 0;
    return {
        draws: () => index,
        rng: () => {
            if (index >= tape.length) throw new Error(`rng draw #${index + 1} beyond tape length ${tape.length}`);
            return tape[index++];
        },
    };
}

function serializeEvents(logic: OrbitalLogic): string[] {
    const out: string[] = [];
    for (let i = 0; i < logic.eventCount; i++) {
        const e = logic.events[i];
        switch (e.type) {
            case 'tap':
            case 'toMenu':
                out.push(e.type);
                break;
            case 'trail':
                out.push(`trail:${e.x},${e.y},${e.angle}`);
                break;
            case 'despawn':
                out.push(`despawn:${e.kind},${e.id}`);
                break;
            case 'lose':
                out.push(`lose:${e.x},${e.y}`);
                break;
            default:
                out.push(`${e.type}:${e.id},${e.x},${e.y}`);
        }
    }
    return out;
}

export function snapshot(logic: OrbitalLogic): TraceEntry {
    return {
        tick: logic.tick,
        state: logic.state,
        score: logic.score,
        difficulty: logic.difficulty,
        player: { x: logic.player.x, y: logic.player.y, angle: logic.player.angle, side: logic.player.side },
        walls: logic.walls.map((w) => ({ x: w.x, y: w.y })),
        enemies: logic.enemies.map((e) => ({ x: e.x, y: e.y })),
        coins: logic.coins.map((c) => ({ x: c.x, y: c.y })),
        events: serializeEvents(logic),
    };
}

export function firstDifference(expected: unknown, actual: unknown, path: string): string | null {
    if (typeof expected !== 'object' || expected === null || typeof actual !== 'object' || actual === null) {
        return Object.is(expected, actual) ? null : `${path}: ${JSON.stringify(expected)} != ${JSON.stringify(actual)}`;
    }
    if (Array.isArray(expected)) {
        const actualArray = actual as unknown[];
        if (expected.length !== actualArray.length) return `${path}.length: ${expected.length} != ${actualArray.length}`;
        for (let i = 0; i < expected.length; i++) {
            const diff = firstDifference(expected[i], actualArray[i], `${path}[${i}]`);
            if (diff) return diff;
        }
        return null;
    }
    for (const key of Object.keys(expected)) {
        const diff = firstDifference((expected as any)[key], (actual as any)[key], `${path}.${key}`);
        if (diff) return diff;
    }
    return null;
}

export type TapProvider = (logic: OrbitalLogic) => number;
export type StopCondition = (logic: OrbitalLogic) => boolean;

export function recordRun(
    seed: number,
    provideTaps: TapProvider,
    shouldStop: StopCondition,
    maxTicks: number,
): { inputs: number[]; tape: number[]; trace: TraceEntry[]; ticks: number; logic: OrbitalLogic } {
    const { rng, tape } = createRecordingRng(seed);
    const logic = new OrbitalLogic(rng);
    const inputs: number[] = [];
    const trace: TraceEntry[] = [];
    while (logic.tick < maxTicks && !shouldStop(logic)) {
        const taps = provideTaps(logic);
        for (let i = 0; i < taps; i++) {
            logic.tap();
            inputs.push(logic.tick);
        }
        logic.advance(TICK);
        trace.push(snapshot(logic));
    }
    return { inputs, tape, trace, ticks: logic.tick, logic };
}

export function verifyCase(replay: ReplayCase, frameRate: number): string | null {
    const { rng, draws } = createTapeRng(replay.tape);
    const logic = new OrbitalLogic(rng);
    const dt = 1 / frameRate;
    let inputIndex = 0;
    while (logic.tick < replay.ticks) {
        while (inputIndex < replay.inputs.length && replay.inputs[inputIndex] <= logic.tick) {
            logic.tap();
            inputIndex++;
        }
        const startTick = logic.tick;
        const steps = logic.advance(dt);
        if (steps === 0) continue;
        if (logic.tick > replay.ticks) return `frame ${frameRate}: overshoot tick ${logic.tick} > ${replay.ticks}`;
        const finalIndex = logic.tick - 1;
        const expected = replay.trace[finalIndex];
        const mergedEvents: string[] = [];
        for (let i = startTick; i <= finalIndex; i++) mergedEvents.push(...replay.trace[i].events);
        const diff = firstDifference({ ...expected, events: mergedEvents }, snapshot(logic), `trace[${finalIndex}]`);
        if (diff) return frameRate === 60 ? diff : `frame ${frameRate}: ${diff}`;
    }
    if (draws() !== replay.tape.length) return `rng draws ${draws()} != tape ${replay.tape.length}`;
    return null;
}
