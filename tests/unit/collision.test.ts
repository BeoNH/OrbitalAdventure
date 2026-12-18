import { test, equal, ok } from '../framework';
import { playerQuadWorld, pointInConvexQuad, quadCircleOverlap } from '../../assets/scripts/game/Collision';
import { near } from './helpers';

const quadAtOrigin = (angle: number) => playerQuadWorld(0, 0, angle, []);

test('quad at angle 0 equals local corners', () => {
    const quad = quadAtOrigin(0);
    equal(quad[0], 54.61);
    equal(quad[1], -75.58);
    equal(quad[4], -68.58);
    equal(quad[5], 72.88);
});

test('quad rotated 90 degrees maps local (x,y) to (-y,x) in y-down', () => {
    const quad = quadAtOrigin(90);
    ok(near(quad[0], 75.58));
    ok(near(quad[1], 54.61));
});

test('quad translates with player position', () => {
    const quad = playerQuadWorld(100, 200, 0, []);
    equal(quad[0], 154.61);
    equal(quad[1], 200 - 75.58);
});

test('circle center inside quad overlaps even with tiny radius', () => {
    ok(quadCircleOverlap(quadAtOrigin(0), 0, 0, 0.001));
    ok(pointInConvexQuad(quadAtOrigin(225), 0, 0));
});

test('circle touching right edge: distance equal to radius overlaps, slightly more does not', () => {
    const quad = quadAtOrigin(0);
    ok(quadCircleOverlap(quad, 54.61 + 60, 0, 60));
    ok(!quadCircleOverlap(quad, 54.61 + 60.001, 0, 60));
});

test('rotated quad: bottom edge after 90 degrees', () => {
    const quad = quadAtOrigin(90);
    ok(quadCircleOverlap(quad, 0, 54.61 + 54, 54));
    ok(!quadCircleOverlap(quad, 0, 54.61 + 54.01, 54));
});

test('corner proximity uses euclidean distance to the corner', () => {
    const quad = quadAtOrigin(0);
    const cx = 54.61 + 30;
    const cy = -75.58 - 30;
    ok(quadCircleOverlap(quad, cx, cy, 42.43));
    ok(!quadCircleOverlap(quad, cx, cy, 42.42));
});

test('circle enclosing the whole quad overlaps', () => {
    ok(quadCircleOverlap(quadAtOrigin(0), 300, 0, 500));
});

test('far circle does not overlap', () => {
    ok(!quadCircleOverlap(quadAtOrigin(225), 1000, 1000, 260));
});
