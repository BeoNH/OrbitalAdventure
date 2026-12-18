import { Component, UITransform, _decorator } from 'cc';

const { ccclass } = _decorator;

const TWO_PI = Math.PI * 2;

@ccclass('SinePulse')
export class SinePulse extends Component {
    private transform: UITransform | null = null;
    private baseW = 1;
    private baseH = 1;
    private magnitude = 0;
    private period = 1;
    private elapsed = 0;
    private running = false;

    begin(baseW: number, baseH: number, magnitude: number, period: number): void {
        if (!this.transform) this.transform = this.getComponent(UITransform);
        this.baseW = baseW;
        this.baseH = baseH;
        this.magnitude = magnitude;
        this.period = period;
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
        if (this.elapsed >= this.period) this.elapsed -= this.period;
        this.apply();
    }

    private apply(): void {
        const w = this.baseW + this.magnitude * Math.sin(TWO_PI * this.elapsed / this.period);
        this.transform.setContentSize(w, w * this.baseH / this.baseW);
    }
}
