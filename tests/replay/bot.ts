import type { OrbitalLogic } from '../../assets/scripts/game/OrbitalLogic';

const STEER_DEADZONE = 30;

export function coinChaserTaps(logic: OrbitalLogic): number {
    let target = null;
    for (const coin of logic.coins) {
        if (coin.y > logic.player.y) continue;
        if (target === null || coin.y > target.y) target = coin;
    }
    if (target === null) return 0;
    const dx = target.x - logic.player.x;
    const movingRight = logic.player.side === 0;
    if (dx > STEER_DEADZONE && !movingRight) return 1;
    if (dx < -STEER_DEADZONE && movingRight) return 1;
    return 0;
}
