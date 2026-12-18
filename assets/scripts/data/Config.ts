export const TICK = 1 / 60;
export const MAX_STEPS_PER_ADVANCE = 5;
export const ACCUMULATOR_EPSILON = 1e-9;

export const PLAYER_START_X = 440;
export const PLAYER_START_Y = 1420;
export const PLAYER_START_ANGLE = 225;
export const PLAYER_START_SIDE = 1;
export const PLAYER_SPEED = 20;
export const ANGLE_SIDE_0 = 315;
export const ANGLE_SIDE_1 = 225;

export const ENEMY_SPEED = 10;

export const TRAIL_EVERY = 0.12;
export const ROW_EVERY = 1.5;
export const EVERY_CATCHUP_MARGIN = 0.04;

export const SPAWN_AHEAD_Y = 2000;
export const DESPAWN_BELOW_Y = 1500;
export const WALL_OFFSETS_X = [0, -1000, 1000, -2000, 2000];
export const COIN_OFFSETS_X = [-500, 500];
export const WAVE_OFFSET_MIN = 400;
export const WAVE_OFFSET_RANGE = 700;
export const WALL_FRAME_THRESHOLD = 0.5;

export const DIFFICULTY_START = 5;
export const DIFFICULTY_FLOOR = 1;
export const DIFFICULTY_STEP = 0.1;

export const LOSE_TO_MENU_TICKS = 120;

export const WALL_RADIUS = 260;
export const ENEMY_RADIUS = 54;
export const COIN_RADIUS = 60;

export const PLAYER_QUAD_LOCAL = [
    54.61, -75.58,
    54.61, 70.18,
    -68.58, 72.88,
    -68.58, -78.28,
];

export const CAMERA_OFFSET_Y = -300;

export function dbToLinear(db: number): number {
    return Math.pow(10, db / 20);
}

export type SfxName = 'touch' | 'score' | 'lose1' | 'lose2' | 'start' | 'record';

export const SFX_DB: { [name: string]: number } = {
    touch: -5,
    score: -8,
    lose1: 0,
    lose2: -8,
    start: -10,
    record: -5,
};

export const SFX_NAMES: SfxName[] = ['touch', 'score', 'lose1', 'lose2', 'start', 'record'];

export const SAVE_KEY_BEST = 'score_diag';

export function degToRad(deg: number): number {
    return deg * Math.PI / 180;
}
