import { recordRun } from './harness';
import type { ReplayCase, StopCondition, TapProvider } from './harness';
import { coinChaserTaps } from './bot';

const AFTER_LOSE_TICKS = 3;

function tapsAtTicks(ticks: number[]): TapProvider {
    const counts = new Map<number, number>();
    for (const t of ticks) counts.set(t, (counts.get(t) || 0) + 1);
    return (logic) => counts.get(logic.tick) || 0;
}

function everyNTicks(period: number, from: number, to: number): number[] {
    const out: number[] = [];
    for (let t = from; t <= to; t += period) out.push(t);
    return out;
}

function stopAfterLose(extraTicks: number, evenOnly: boolean): StopCondition {
    let loseSeenAt = -1;
    return (logic) => {
        if (logic.state === 1 && loseSeenAt < 0) loseSeenAt = logic.tick;
        if (loseSeenAt < 0) return false;
        return logic.tick >= loseSeenAt + extraTicks && (!evenOnly || logic.tick % 2 === 0);
    };
}

function toReplayCase(name: string, seed: number, frameRates: number[], run: ReturnType<typeof recordRun>): ReplayCase {
    return { name, seed, ticks: run.ticks, inputs: run.inputs, frameRates, tape: run.tape, trace: run.trace };
}

function findCoinSeed(): number {
    for (let seed = 1; seed <= 500; seed++) {
        const run = recordRun(seed, coinChaserTaps, stopAfterLose(AFTER_LOSE_TICKS, false), 1500);
        if (run.logic.score >= 5) return seed;
    }
    throw new Error('no seed with >= 5 coins found');
}

function longestSurvivor(
    seeds: number[],
    shifts: number[],
    buildInputs: (shift: number) => number[],
    evenOnly: boolean,
    maxTicks: number,
): { seed: number; run: ReturnType<typeof recordRun> } {
    let best: { seed: number; run: ReturnType<typeof recordRun> } | null = null;
    for (const seed of seeds) {
        for (const shift of shifts) {
            const run = recordRun(seed, tapsAtTicks(buildInputs(shift)), stopAfterLose(AFTER_LOSE_TICKS, evenOnly), maxTicks);
            if (best === null || run.ticks > best.run.ticks) best = { seed, run };
        }
    }
    return best;
}

function range(from: number, to: number, step = 1): number[] {
    return everyNTicks(step, from, to);
}

function denseTaps(shift: number): number[] {
    return [
        ...everyNTicks(1, 30 + shift, 60 + shift),
        90 + shift, 90 + shift, 120 + shift, 120 + shift, 120 + shift, 150 + shift, 151 + shift, 151 + shift,
        ...everyNTicks(1, 200 + shift, 230 + shift),
        ...everyNTicks(3, 300 + shift, 600 + shift),
    ];
}

function evenTaps(shift: number): number[] {
    return [...everyNTicks(40, 40 + shift, 1600), 100, 100, 220, 222, 224];
}

export function buildAllCases(): ReplayCase[] {
    const cases: ReplayCase[] = [];

    cases.push(toReplayCase('case1-no-input-until-lose', 1, [60],
        recordRun(1, () => 0, stopAfterLose(AFTER_LOSE_TICKS, false), 3000)));

    const zigzag = longestSurvivor(range(2, 21), range(0, 39), (shift) => everyNTicks(40, 40 + shift, 1600), false, 1600);
    cases.push(toReplayCase('case2-zigzag-every-40', zigzag.seed, [60], zigzag.run));

    const dense = longestSurvivor(range(3, 22), range(0, 60), denseTaps, false, 900);
    cases.push(toReplayCase('case3-dense-taps', dense.seed, [60], dense.run));

    const coinSeed = findCoinSeed();
    cases.push(toReplayCase('case4-coins-bot', coinSeed, [60],
        recordRun(coinSeed, coinChaserTaps, stopAfterLose(AFTER_LOSE_TICKS, false), 1500)));

    let loseTick = -1;
    const stopAfterToMenu: StopCondition = (logic) => {
        if (logic.state === 1 && loseTick < 0) loseTick = logic.tick;
        return loseTick >= 0 && logic.tick >= loseTick + 125;
    };
    cases.push(toReplayCase('case5-until-to-menu', 5, [60],
        recordRun(5, () => 0, stopAfterToMenu, 3500)));

    const frames = longestSurvivor(range(6, 25), range(0, 38, 2), evenTaps, true, 1600);
    cases.push(toReplayCase('case6-frame-rates', frames.seed, [60, 30, 144], frames.run));

    return cases;
}
