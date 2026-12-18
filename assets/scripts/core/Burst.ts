import { Component, Node, _decorator } from 'cc';

const { ccclass, property } = _decorator;

const START_SPEED = 160;
const DECEL = 200;
const GRAVITY = 10;
const STOP_TIME = START_SPEED / DECEL;
const STOP_DISTANCE = START_SPEED * STOP_TIME - 0.5 * DECEL * STOP_TIME * STOP_TIME;

@ccclass('Burst')
export class Burst extends Component {
    @property([Node])
    dots: Node[] = [];

    private dirX: number[] = [];
    private dirY: number[] = [];
    private elapsed = 0;
    private running = false;

    play(rng: () => number): void {
        const count = this.dots.length;
        for (let i = 0; i < count; i++) {
            const angle = rng() * Math.PI * 2;
            this.dirX[i] = Math.cos(angle);
            this.dirY[i] = Math.sin(angle);
        }
        this.elapsed = 0;
        this.running = true;
        this.apply();
    }

    onDisable(): void {
        this.running = false;
    }

    update(dt: number): void {
        if (!this.running) return;
        this.elapsed += dt;
        this.apply();
    }

    private apply(): void {
        const t = this.elapsed;
        const distance = t < STOP_TIME ? START_SPEED * t - 0.5 * DECEL * t * t : STOP_DISTANCE;
        const drop = 0.5 * GRAVITY * t * t;
        const count = this.dots.length;
        for (let i = 0; i < count; i++) {
            this.dots[i].setPosition(this.dirX[i] * distance, this.dirY[i] * distance - drop, 0);
        }
    }
}
