import { PLAYER_QUAD_LOCAL, degToRad } from '../data/Config';

export function playerQuadWorld(x: number, y: number, angleDeg: number, out: number[]): number[] {
    const rad = degToRad(angleDeg);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    for (let i = 0; i < 8; i += 2) {
        const lx = PLAYER_QUAD_LOCAL[i];
        const ly = PLAYER_QUAD_LOCAL[i + 1];
        out[i] = x + lx * c - ly * s;
        out[i + 1] = y + lx * s + ly * c;
    }
    return out;
}

function distanceSquaredToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const abx = bx - ax;
    const aby = by - ay;
    const lengthSquared = abx * abx + aby * aby;
    let t = lengthSquared === 0 ? 0 : ((px - ax) * abx + (py - ay) * aby) / lengthSquared;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const dx = px - (ax + abx * t);
    const dy = py - (ay + aby * t);
    return dx * dx + dy * dy;
}

export function pointInConvexQuad(quad: ArrayLike<number>, px: number, py: number): boolean {
    let hasPositive = false;
    let hasNegative = false;
    for (let i = 0; i < 8; i += 2) {
        const j = (i + 2) % 8;
        const cross = (quad[j] - quad[i]) * (py - quad[i + 1]) - (quad[j + 1] - quad[i + 1]) * (px - quad[i]);
        if (cross > 0) hasPositive = true;
        else if (cross < 0) hasNegative = true;
        if (hasPositive && hasNegative) return false;
    }
    return true;
}

export function quadCircleOverlap(quad: ArrayLike<number>, cx: number, cy: number, radius: number): boolean {
    if (pointInConvexQuad(quad, cx, cy)) return true;
    const radiusSquared = radius * radius;
    for (let i = 0; i < 8; i += 2) {
        const j = (i + 2) % 8;
        if (distanceSquaredToSegment(cx, cy, quad[i], quad[i + 1], quad[j], quad[j + 1]) <= radiusSquared) return true;
    }
    return false;
}
