import { EVERY_CATCHUP_MARGIN } from '../data/Config';

export class EveryTimer {
    last = -Infinity;

    reset(): void {
        this.last = -Infinity;
    }

    fire(t: number, interval: number): boolean {
        if (t < this.last + interval) return false;
        this.last += interval;
        if (t >= this.last + EVERY_CATCHUP_MARGIN) this.last = t;
        return true;
    }
}
