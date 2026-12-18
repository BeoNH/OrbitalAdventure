import { test, equal, deepEqual, ok } from '../framework';
import { OrbitalLogic } from '../../assets/scripts/game/OrbitalLogic';
import { EveryTimer } from '../../assets/scripts/game/EveryTimer';
import { createSeededRng } from '../../assets/scripts/game/SeededRng';
import { DIAG, eventTypes, makeLogic, near, stepFresh, ticksWithEvent } from './helpers';

const SAFE_X = 1000000;

function quiet(logic: OrbitalLogic): void {
    logic.walls.length = 0;
    logic.enemies.length = 0;
    logic.coins.length = 0;
}

function afterFirstStep(values?: number[]): { logic: OrbitalLogic; draws: () => number } {
    const made = makeLogic(values);
    stepFresh(made.logic);
    return made;
}

test('reset gives initial state', () => {
    const { logic } = makeLogic();
    equal(logic.tick, 0);
    equal(logic.state, 0);
    equal(logic.score, 0);
    equal(logic.difficulty, 5);
    deepEqual(logic.player, { x: 440, y: 1420, angle: 225, side: 1 });
    equal(logic.walls.length + logic.enemies.length + logic.coins.length, 0);
});

test('side 1 moves up-left at 20 px per tick', () => {
    const { logic } = makeLogic();
    stepFresh(logic);
    ok(near(logic.player.x, 440 - DIAG));
    ok(near(logic.player.y, 1420 - DIAG));
    stepFresh(logic);
    ok(near(logic.player.x, 440 - 2 * DIAG));
    ok(near(logic.player.y, 1420 - 2 * DIAG));
    equal(logic.tick, 2);
});

test('tap sets angle now, still moves old direction this step, side flips at end of step', () => {
    const { logic } = makeLogic();
    logic.tap();
    stepFresh(logic);
    equal(logic.player.angle, 315);
    equal(logic.player.side, 0);
    ok(near(logic.player.x, 440 - DIAG));
    stepFresh(logic);
    ok(near(logic.player.x, 440 - DIAG + DIAG));
    ok(near(logic.player.y, 1420 - 2 * DIAG));
});

test('second tap toggles back to angle 225 and side 1', () => {
    const { logic } = makeLogic();
    logic.tap();
    stepFresh(logic);
    logic.tap();
    stepFresh(logic);
    equal(logic.player.angle, 225);
    equal(logic.player.side, 1);
});

test('two taps in the same step behave like one tap but emit two tap events', () => {
    const { logic } = makeLogic();
    logic.tap();
    logic.tap();
    stepFresh(logic);
    equal(logic.player.angle, 315);
    equal(logic.player.side, 0);
    equal(eventTypes(logic).filter((t) => t === 'tap').length, 2);
});

test('tap queue is consumed by exactly one step', () => {
    const { logic } = makeLogic();
    logic.tap();
    stepFresh(logic);
    stepFresh(logic);
    equal(eventTypes(logic).includes('tap'), false);
    equal(logic.player.side, 0);
});

test('Every(0.12) fires at ticks 0, 8, 15, 22, 29 and keeps cadence', () => {
    const { logic } = makeLogic();
    const ticks = ticksWithEvent(logic, 'trail', 60);
    deepEqual(ticks.slice(0, 5), [0, 8, 15, 22, 29]);
    for (let i = 1; i < ticks.length; i++) ok(ticks[i] - ticks[i - 1] === 7 || ticks[i] - ticks[i - 1] === 8);
    equal(ticks.length, 9);
});

test('EveryTimer: first call fires, then waits for interval, catch-up margin resets to t', () => {
    const timer = new EveryTimer();
    equal(timer.fire(0, 5), true);
    equal(timer.fire(4.99, 5), false);
    equal(timer.fire(5, 5), true);
    equal(timer.fire(5.01, 5), false);
    const late = new EveryTimer();
    late.fire(0, 1);
    equal(late.fire(1.5, 1), true);
    equal(late.last, 1.5);
    equal(late.fire(2.4, 1), false);
    equal(late.fire(2.5, 1), true);
});

test('trail event carries player position and movement angle; enemy trails follow enemies', () => {
    const { logic } = makeLogic();
    stepFresh(logic);
    stepFresh(logic);
    stepFresh(logic);
    ok(logic.enemies.length === 3);
    for (let i = 0; i < 5; i++) stepFresh(logic);
    stepFresh(logic);
    const types = eventTypes(logic);
    equal(logic.tick, 9);
    const trailIndex = types.indexOf('trail');
    ok(trailIndex >= 0);
    equal(logic.events[trailIndex].angle, 225);
    ok(near(logic.events[trailIndex].x, logic.player.x));
    equal(types.filter((t) => t === 'enemyTrail').length, 3);
    equal(logic.events[trailIndex + 1].id, logic.enemies[0].id);
});

test('row spawns at tick 0 with exact offsets, ids increment, y = player.y - 2000', () => {
    const { logic } = afterFirstStep();
    const px = logic.player.x;
    const py = logic.player.y;
    logic.walls.forEach((w, i) => ok(near(w.x - px, [0, -1000, 1000, -2000, 2000][i])));
    ok(logic.walls.every((w) => w.y === py - 2000));
    logic.coins.forEach((c, i) => ok(near(c.x - px, [-500, 500][i])));
    ok(logic.coins.every((c) => c.y === py - 2000));
    deepEqual(logic.walls.map((w) => w.id), [1, 2, 3, 4, 5]);
    deepEqual(logic.coins.map((c) => c.id), [6, 7]);
    const types = eventTypes(logic);
    equal(types.filter((t) => t === 'spawnWall').length, 5);
    equal(types.filter((t) => t === 'spawnCoin').length, 2);
});

test('next row spawns at tick 90 (1.5 s)', () => {
    const { logic } = makeLogic();
    quiet(logic);
    const ticks: number[] = [];
    for (let i = 0; i < 200; i++) {
        quiet(logic);
        logic.clearEvents();
        logic.step();
        if (eventTypes(logic).includes('spawnWall')) ticks.push(logic.tick - 1);
        logic.state = 0;
    }
    deepEqual(ticks, [0, 90, 180]);
});

test('enemy wave draws rng in order plus then minus; enemies created plus, minus, middle', () => {
    const { logic, draws } = afterFirstStep([0.5, 0.25]);
    equal(draws(), 2);
    const px = logic.player.x;
    equal(logic.enemies.length, 3);
    ok(near(logic.enemies[0].x - px, 400 + 0.5 * 700));
    ok(near(px - logic.enemies[1].x, 400 + 0.25 * 700));
    equal(logic.enemies[2].x, px);
    ok(logic.enemies.every((e) => e.y === logic.player.y - 2000));
    deepEqual(logic.enemies.map((e) => e.id), [8, 9, 10]);
    deepEqual(eventTypes(logic).filter((t) => t === 'spawnEnemy').length, 3);
});

test('enemies fall 10 px per tick starting the step after spawn', () => {
    const { logic } = afterFirstStep();
    const y0 = logic.enemies[0].y;
    stepFresh(logic);
    equal(logic.enemies[0].y, y0 + 10);
});

test('wave interval equals difficulty (5 s => tick 300) and the rng is drawn only then', () => {
    const timer = new EveryTimer();
    const fires: number[] = [];
    for (let tick = 0; tick <= 700; tick++) if (timer.fire(tick / 60, 5)) fires.push(tick);
    deepEqual(fires, [0, 300, 600]);
});

test('despawn removes wall, enemy, coin with y > player.y + DESPAWN_BELOW_Y, in that order, without coin event', () => {
    const { logic } = makeLogic();
    quiet(logic);
    logic.walls.push({ id: 100, x: SAFE_X, y: 3000, frame: 0 });
    logic.enemies.push({ id: 101, x: SAFE_X, y: 2980 });
    logic.coins.push({ id: 102, x: SAFE_X, y: 3100 });
    logic.enemies.push({ id: 103, x: SAFE_X, y: 1500 });
    logic.walls.push({ id: 104, x: SAFE_X, y: 1420 });
    logic.clearEvents();
    logic.step();
    const names: string[] = [];
    for (let i = 0; i < logic.eventCount; i++) {
        const e = logic.events[i];
        if (e.type === 'despawn') names.push(`${e.kind}:${e.id}`);
    }
    deepEqual(names, ['wall:100', 'enemy:101', 'coin:102']);
    ok(logic.enemies.some((e) => e.id === 103));
    ok(logic.walls.some((w) => w.id === 104));
    equal(eventTypes(logic).includes('coin'), false);
    equal(logic.score, 0);
});

test('entities below player center are passed: no lose, no coin even when overlapping', () => {
    const { logic } = makeLogic();
    quiet(logic);
    logic.walls.push({ id: 300, x: 440, y: 1420 + 100, frame: 0 });
    logic.enemies.push({ id: 301, x: 440, y: 1420 + 20 });
    logic.coins.push({ id: 302, x: 440, y: 1420 + 10 });
    logic.clearEvents();
    logic.step();
    equal(logic.state, 0);
    equal(logic.score, 0);
    ok(logic.coins.some((c) => c.id === 302));
});

test('coin overlap: score +1, coin event, entity removed, difficulty -0.1', () => {
    const { logic } = makeLogic();
    quiet(logic);
    logic.coins.push({ id: 200, x: 440 - DIAG, y: 1420 - DIAG });
    logic.clearEvents();
    logic.step();
    equal(logic.score, 1);
    equal(logic.coins.some((c) => c.id === 200), false);
    ok(near(logic.difficulty, 4.9));
    const coinEvent = logic.events.slice(0, logic.eventCount).find((e) => e.type === 'coin');
    equal(coinEvent.id, 200);
    ok(near(coinEvent.x, 440 - DIAG));
});

test('difficulty only decreases while > 1', () => {
    const { logic } = makeLogic();
    quiet(logic);
    logic.difficulty = 1.05;
    logic.coins.push({ id: 300, x: 440 - DIAG, y: 1420 - DIAG });
    logic.coins.push({ id: 301, x: 440 - DIAG, y: 1420 - DIAG });
    logic.step();
    equal(logic.score, 2);
    equal(logic.difficulty, 1.05 - 0.1);
    logic.difficulty = 1;
    logic.coins.push({ id: 302, x: logic.player.x - DIAG, y: logic.player.y - DIAG });
    logic.step();
    equal(logic.difficulty, 1);
    equal(logic.score, 3);
});

test('lose fires once when enemy and wall both overlap, then state 1', () => {
    const { logic } = makeLogic();
    quiet(logic);
    logic.walls.push({ id: 400, x: 440 - DIAG, y: 1420 - DIAG, frame: 0 });
    logic.enemies.push({ id: 401, x: 440 - DIAG, y: 1420 - DIAG - 10 });
    logic.clearEvents();
    logic.step();
    equal(logic.state, 1);
    equal(eventTypes(logic).filter((t) => t === 'lose').length, 1);
    logic.clearEvents();
    logic.step();
    equal(eventTypes(logic).includes('lose'), false);
});

test('after lose only input/end steps run: no movement, no trails, no spawns, taps ignored', () => {
    const { logic } = makeLogic();
    quiet(logic);
    logic.walls.push({ id: 500, x: 440 - DIAG, y: 1420 - DIAG, frame: 0 });
    logic.step();
    equal(logic.state, 1);
    const frozen = { x: logic.player.x, y: logic.player.y };
    logic.enemies.push({ id: 501, x: SAFE_X, y: 0 });
    logic.tap();
    for (let i = 0; i < 100; i++) {
        stepFresh(logic);
        ok(!eventTypes(logic).some((t) => t !== 'toMenu'));
    }
    equal(logic.player.x, frozen.x);
    equal(logic.player.y, frozen.y);
    equal(logic.enemies.find((e) => e.id === 501).y, 0);
    equal(logic.player.angle, 225);
});

test('toMenu is emitted exactly 120 ticks after the lose step, once', () => {
    const { logic } = makeLogic();
    quiet(logic);
    logic.walls.push({ id: 600, x: 440 - DIAG, y: 1420 - DIAG, frame: 0 });
    logic.step();
    const loseTick = logic.tick - 1;
    const menuTicks: number[] = [];
    for (let i = 0; i < 300; i++) {
        const before = logic.tick;
        stepFresh(logic);
        if (eventTypes(logic).includes('toMenu')) menuTicks.push(before);
    }
    deepEqual(menuTicks, [loseTick + 120]);
});

test('advance: accumulator runs whole steps, caps at 5, drops the excess', () => {
    const { logic } = makeLogic();
    equal(logic.advance(1 / 60), 1);
    equal(logic.advance(1 / 30), 2);
    equal(logic.advance(0.001), 0);
    equal(logic.tick, 3);
    equal(logic.advance(1), 5);
    equal(logic.tick, 8);
    equal(logic.advance(0), 0);
});

test('advance at 1/144 and 1/30 reaches the same tick counts as 1/60', () => {
    const a = makeLogic().logic;
    const b = makeLogic().logic;
    const c = makeLogic().logic;
    for (let i = 0; i < 144; i++) a.advance(1 / 144);
    for (let i = 0; i < 30; i++) b.advance(1 / 30);
    for (let i = 0; i < 60; i++) c.advance(1 / 60);
    equal(a.tick, 60);
    equal(b.tick, 60);
    equal(c.tick, 60);
    equal(a.player.x, c.player.x);
    equal(b.player.y, c.player.y);
});

test('advance merges events of all steps and clears the previous advance', () => {
    const { logic } = makeLogic();
    logic.advance(1 / 30);
    const firstCount = logic.eventCount;
    ok(firstCount > 0);
    logic.advance(1 / 60);
    ok(logic.eventCount < firstCount);
});

test('drainEvents visits all events then clears', () => {
    const { logic } = makeLogic();
    logic.advance(1 / 60);
    const expected = logic.eventCount;
    let seen = 0;
    logic.drainEvents(() => { seen++; });
    equal(seen, expected);
    equal(logic.eventCount, 0);
});

test('wall frames come from decoRng and never touch the gameplay rng', () => {
    const decoValues = [0.1, 0.9, 0.49, 0.5, 0.0];
    let i = 0;
    const { logic, draws } = makeLogic([0.5, 0.5], () => decoValues[i++]);
    stepFresh(logic);
    deepEqual(logic.walls.map((w) => w.frame), [0, 1, 0, 1, 0]);
    equal(draws(), 2);
    equal(i, 5);
});

test('same seed + same inputs produce identical state', () => {
    const run = () => {
        const rng = createSeededRng(99);
        const logic = new OrbitalLogic(rng);
        for (let t = 0; t < 400; t++) {
            if (t % 37 === 0) logic.tap();
            logic.step();
        }
        return JSON.stringify([logic.tick, logic.state, logic.score, logic.player, logic.walls, logic.enemies, logic.coins]);
    };
    equal(run(), run());
});

test('reset restarts ids and clears entities', () => {
    const { logic } = afterFirstStep();
    ok(logic.walls.length > 0);
    logic.reset();
    equal(logic.tick, 0);
    equal(logic.walls.length, 0);
    stepFresh(logic);
    equal(logic.walls[0].id, 1);
});
