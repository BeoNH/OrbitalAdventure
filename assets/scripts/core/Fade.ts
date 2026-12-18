import { Component, UIOpacity, _decorator } from 'cc';
import { Pool } from './Pool';

const { ccclass } = _decorator;

export enum FadeEnd {
    None = 0,
    Destroy = 1,
    Pool = 2,
}

@ccclass('Fade')
export class Fade extends Component {
    private opacityComp: UIOpacity | null = null;
    private inTime = 0;
    private waitTime = 0;
    private outTime = 0;
    private peak = 1;
    private endAction = FadeEnd.None;
    private elapsed = 0;
    private running = false;

    play(inTime: number, waitTime: number, outTime: number, peak = 1, endAction: FadeEnd = FadeEnd.None): void {
        if (!this.opacityComp) this.opacityComp = this.getComponent(UIOpacity) || this.addComponent(UIOpacity);
        this.inTime = inTime;
        this.waitTime = waitTime;
        this.outTime = outTime;
        this.peak = peak;
        this.endAction = endAction;
        this.elapsed = 0;
        this.running = true;
        this.apply();
        if (inTime + waitTime + outTime <= 0) this.finish();
    }

    stop(): void {
        this.running = false;
    }

    onDisable(): void {
        this.running = false;
    }

    update(dt: number): void {
        if (!this.running) return;
        this.elapsed += dt;
        this.apply();
        if (this.elapsed >= this.inTime + this.waitTime + this.outTime) this.finish();
    }

    private apply(): void {
        const t = this.elapsed;
        const holdEnd = this.inTime + this.waitTime;
        let value: number;
        if (t < this.inTime) value = this.peak * (t / this.inTime);
        else if (t < holdEnd) value = this.peak;
        else if (this.outTime > 0) value = t < holdEnd + this.outTime ? this.peak * (1 - (t - holdEnd) / this.outTime) : 0;
        else value = this.peak;
        this.opacityComp.opacity = Math.round(Math.max(0, Math.min(1, value)) * 255);
    }

    private finish(): void {
        this.running = false;
        if (this.endAction === FadeEnd.Destroy) this.node.destroy();
        else if (this.endAction === FadeEnd.Pool) Pool.put(this.node);
    }
}
