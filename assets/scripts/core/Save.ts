import { sys } from 'cc';
import { SAVE_KEY_BEST } from '../data/Config';

export class Save {
    static userName = '';

    static key(base: string): string {
        return Save.userName ? `${base}_${Save.userName}` : base;
    }

    static loadBest(): number {
        const raw = sys.localStorage.getItem(Save.key(SAVE_KEY_BEST));
        const value = raw === null || raw === undefined ? 0 : parseInt(raw, 10);
        return isNaN(value) ? 0 : value;
    }

    static saveBest(value: number): void {
        sys.localStorage.setItem(Save.key(SAVE_KEY_BEST), String(Math.floor(value)));
    }
}
