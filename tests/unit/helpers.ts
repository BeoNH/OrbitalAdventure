import { OrbitalLogic } from '../../assets/scripts/game/OrbitalLogic';
import { createSeededRng } from '../../assets/scripts/game/SeededRng';

export function scriptedRng(values: number[]): { rng: () => number; draws: () => number } {
    let index = 0;
    return {
        draws: () => index,
        rng: () => {
            if (index >= values.length) throw new Error('scripted rng exhausted');
            return values[index++];
        },
    };
}

export function makeLogic(values: number[] = [0.5, 0.5, 0.5, 0.5], decoRng?: () => number): { logic: OrbitalLogic; draws: () => number } {
    const { rng, draws } = scriptedRng(values);
    return { logic: new OrbitalLogic(rng, decoRng || createSeededRng(7)), draws };
}

export function eventTypes(logic: OrbitalLogic): string[] {
    const out: string[] = [];
    for (let i = 0; i < logic.eventCount; i++) out.push(logic.events[i].type);
    return out;
}

export function stepFresh(logic: OrbitalLogic): void {
    logic.clearEvents();
    logic.step();
}

export function ticksWithEvent(logic: OrbitalLogic, type: string, steps: number): number[] {
    const ticks: number[] = [];
    for (let i = 0; i < steps; i++) {
        const tickBefore = logic.tick;
        stepFresh(logic);
        if (eventTypes(logic).includes(type)) ticks.push(tickBefore);
    }
    return ticks;
}

export function near(actual: number, expected: number, epsilon = 1e-9): boolean {
    return Math.abs(actual - expected) <= epsilon;
}

export const DIAG = 20 * Math.SQRT1_2;
