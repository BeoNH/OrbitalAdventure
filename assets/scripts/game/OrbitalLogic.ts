import {
    ACCUMULATOR_EPSILON, ANGLE_SIDE_0, ANGLE_SIDE_1, COIN_OFFSETS_X, COIN_RADIUS, DIFFICULTY_FLOOR, DIFFICULTY_START,
    DESPAWN_BELOW_Y, DIFFICULTY_STEP, ENEMY_RADIUS, ENEMY_SPEED, LOSE_TO_MENU_TICKS, MAX_STEPS_PER_ADVANCE, PLAYER_SPEED,
    PLAYER_START_ANGLE, PLAYER_START_SIDE, PLAYER_START_X, PLAYER_START_Y, ROW_EVERY, SPAWN_AHEAD_Y, TICK,
    TRAIL_EVERY, WALL_FRAME_THRESHOLD, WALL_OFFSETS_X, WALL_RADIUS, WAVE_OFFSET_MIN, WAVE_OFFSET_RANGE, degToRad,
} from '../data/Config';
import { quadCircleOverlap, playerQuadWorld } from './Collision';
import { EveryTimer } from './EveryTimer';
import { createSeededRng } from './SeededRng';

export type EventType = 'tap' | 'trail' | 'enemyTrail' | 'spawnWall' | 'spawnCoin' | 'spawnEnemy' | 'despawn' | 'coin' | 'lose' | 'toMenu';
export type EntityKind = 'wall' | 'enemy' | 'coin';

export class LogicEvent {
    type: EventType = 'tap';
    kind: EntityKind | '' = '';
    id = 0;
    x = 0;
    y = 0;
    angle = 0;
}

export interface Wall { id: number; x: number; y: number; frame: number; }
export interface Enemy { id: number; x: number; y: number; }
export interface Coin { id: number; x: number; y: number; }
export interface Player { x: number; y: number; angle: number; side: number; }

const DECO_DEFAULT_SEED = 0x0A11CE;

const MOVE_ANGLE_BY_SIDE = [ANGLE_SIDE_0, ANGLE_SIDE_1];
const MOVE_DX_BY_SIDE = MOVE_ANGLE_BY_SIDE.map((a) => PLAYER_SPEED * Math.cos(degToRad(a)));
const MOVE_DY_BY_SIDE = MOVE_ANGLE_BY_SIDE.map((a) => PLAYER_SPEED * Math.sin(degToRad(a)));

export class OrbitalLogic {
    tick = 0;
    state = 0;
    score = 0;
    difficulty = DIFFICULTY_START;
    player: Player = { x: PLAYER_START_X, y: PLAYER_START_Y, angle: PLAYER_START_ANGLE, side: PLAYER_START_SIDE };
    walls: Wall[] = [];
    enemies: Enemy[] = [];
    coins: Coin[] = [];
    events: LogicEvent[] = [];
    eventCount = 0;

    private rng: () => number;
    private decoRng: () => number;
    private accumulator = 0;
    private pendingTaps = 0;
    private nextId = 1;
    private loseTick = -1;
    private toMenuSent = false;
    private trailTimer = new EveryTimer();
    private rowTimer = new EveryTimer();
    private waveTimer = new EveryTimer();
    private quad: number[] = [0, 0, 0, 0, 0, 0, 0, 0];

    constructor(rng: () => number, decoRng?: () => number) {
        this.rng = rng;
        this.decoRng = decoRng || createSeededRng(DECO_DEFAULT_SEED);
        this.reset();
    }

    reset(): void {
        this.tick = 0;
        this.state = 0;
        this.score = 0;
        this.difficulty = DIFFICULTY_START;
        this.player.x = PLAYER_START_X;
        this.player.y = PLAYER_START_Y;
        this.player.angle = PLAYER_START_ANGLE;
        this.player.side = PLAYER_START_SIDE;
        this.walls.length = 0;
        this.enemies.length = 0;
        this.coins.length = 0;
        this.eventCount = 0;
        this.accumulator = 0;
        this.pendingTaps = 0;
        this.nextId = 1;
        this.loseTick = -1;
        this.toMenuSent = false;
        this.trailTimer.reset();
        this.rowTimer.reset();
        this.waveTimer.reset();
    }

    tap(): void {
        this.pendingTaps++;
    }

    clearEvents(): void {
        this.eventCount = 0;
    }

    drainEvents(handler: (event: LogicEvent) => void): void {
        for (let i = 0; i < this.eventCount; i++) handler(this.events[i]);
        this.eventCount = 0;
    }

    advance(dt: number): number {
        this.eventCount = 0;
        this.accumulator += dt;
        let steps = 0;
        while (this.accumulator >= TICK - ACCUMULATOR_EPSILON && steps < MAX_STEPS_PER_ADVANCE) {
            this.step();
            this.accumulator -= TICK;
            steps++;
        }
        if (this.accumulator >= TICK - ACCUMULATOR_EPSILON) this.accumulator = 0;
        return steps;
    }

    step(): void {
        const t = this.tick / 60;
        const player = this.player;
        const playing = this.state === 0;
        let pendingSide = player.side;

        if (playing) {
            for (let i = 0; i < this.pendingTaps; i++) {
                this.emit('tap');
                if (player.side === 0) {
                    player.angle = ANGLE_SIDE_1;
                    pendingSide = 1;
                } else {
                    player.angle = ANGLE_SIDE_0;
                    pendingSide = 0;
                }
            }
        }
        this.pendingTaps = 0;

        if (playing) {
            player.x += MOVE_DX_BY_SIDE[player.side];
            player.y += MOVE_DY_BY_SIDE[player.side];

            if (this.trailTimer.fire(t, TRAIL_EVERY)) {
                const event = this.emit('trail');
                event.x = player.x;
                event.y = player.y;
                event.angle = MOVE_ANGLE_BY_SIDE[player.side];
                for (const enemy of this.enemies) {
                    const enemyEvent = this.emit('enemyTrail');
                    enemyEvent.id = enemy.id;
                    enemyEvent.x = enemy.x;
                    enemyEvent.y = enemy.y;
                }
            }

            for (const enemy of this.enemies) enemy.y += ENEMY_SPEED;

            if (this.rowTimer.fire(t, ROW_EVERY)) this.spawnRow();
            if (this.waveTimer.fire(t, this.difficulty)) this.spawnWave();

            this.despawnBehindPlayer();
            this.collectCoins();
            this.checkLose();
        }

        player.side = pendingSide;

        if (this.state === 1 && !this.toMenuSent && this.tick - this.loseTick >= LOSE_TO_MENU_TICKS) {
            this.toMenuSent = true;
            this.emit('toMenu');
        }

        this.tick++;
    }

    private emit(type: EventType): LogicEvent {
        if (this.eventCount === this.events.length) this.events.push(new LogicEvent());
        const event = this.events[this.eventCount++];
        event.type = type;
        event.kind = '';
        event.id = 0;
        event.x = 0;
        event.y = 0;
        event.angle = 0;
        return event;
    }

    private spawnRow(): void {
        const baseX = this.player.x;
        const y = this.player.y - SPAWN_AHEAD_Y;
        for (const offset of WALL_OFFSETS_X) {
            const wall: Wall = {
                id: this.nextId++,
                x: baseX + offset,
                y,
                frame: this.decoRng() < WALL_FRAME_THRESHOLD ? 0 : 1,
            };
            this.walls.push(wall);
            const event = this.emit('spawnWall');
            event.id = wall.id;
            event.x = wall.x;
            event.y = wall.y;
        }
        for (const offset of COIN_OFFSETS_X) {
            const coin: Coin = { id: this.nextId++, x: baseX + offset, y };
            this.coins.push(coin);
            const event = this.emit('spawnCoin');
            event.id = coin.id;
            event.x = coin.x;
            event.y = coin.y;
        }
    }

    private spawnWave(): void {
        const baseX = this.player.x;
        const y = this.player.y - SPAWN_AHEAD_Y;
        const plusOffset = WAVE_OFFSET_MIN + this.rng() * WAVE_OFFSET_RANGE;
        const minusOffset = WAVE_OFFSET_MIN + this.rng() * WAVE_OFFSET_RANGE;
        this.addEnemy(baseX + plusOffset, y);
        this.addEnemy(baseX - minusOffset, y);
        this.addEnemy(baseX, y);
    }

    private addEnemy(x: number, y: number): void {
        const enemy: Enemy = { id: this.nextId++, x, y };
        this.enemies.push(enemy);
        const event = this.emit('spawnEnemy');
        event.id = enemy.id;
        event.x = x;
        event.y = y;
    }

    private despawnBehindPlayer(): void {
        const limit = this.player.y + DESPAWN_BELOW_Y;
        this.compact(this.walls, 'wall', limit);
        this.compact(this.enemies, 'enemy', limit);
        this.compact(this.coins, 'coin', limit);
    }

    private compact(list: { id: number; y: number }[], kind: EntityKind, limit: number): void {
        let write = 0;
        for (let read = 0; read < list.length; read++) {
            const entity = list[read];
            if (entity.y > limit) {
                const event = this.emit('despawn');
                event.kind = kind;
                event.id = entity.id;
            } else {
                list[write++] = entity;
            }
        }
        list.length = write;
    }

    private refreshQuad(): number[] {
        return playerQuadWorld(this.player.x, this.player.y, this.player.angle, this.quad);
    }

    private collectCoins(): void {
        if (this.coins.length === 0) return;
        const quad = this.refreshQuad();
        let write = 0;
        for (let read = 0; read < this.coins.length; read++) {
            const coin = this.coins[read];
            if (coin.y <= this.player.y && quadCircleOverlap(quad, coin.x, coin.y, COIN_RADIUS)) {
                this.score += 1;
                const event = this.emit('coin');
                event.id = coin.id;
                event.x = coin.x;
                event.y = coin.y;
                if (this.difficulty > DIFFICULTY_FLOOR) this.difficulty -= DIFFICULTY_STEP;
            } else {
                this.coins[write++] = coin;
            }
        }
        this.coins.length = write;
    }

    private checkLose(): void {
        const quad = this.refreshQuad();
        const passedY = this.player.y;
        let hit = false;
        for (const enemy of this.enemies) {
            if (enemy.y <= passedY && quadCircleOverlap(quad, enemy.x, enemy.y, ENEMY_RADIUS)) {
                hit = true;
                break;
            }
        }
        if (!hit) {
            for (const wall of this.walls) {
                if (wall.y <= passedY && quadCircleOverlap(quad, wall.x, wall.y, WALL_RADIUS)) {
                    hit = true;
                    break;
                }
            }
        }
        if (!hit) return;
        this.state = 1;
        this.loseTick = this.tick;
        const event = this.emit('lose');
        event.x = this.player.x;
        event.y = this.player.y;
    }
}
