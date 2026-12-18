import { Component, Sprite, SpriteFrame, _decorator } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('FrameAnim')
export class FrameAnim extends Component {
    @property([SpriteFrame])
    frames: SpriteFrame[] = [];

    @property
    fps = 8;

    private sprite: Sprite | null = null;
    private elapsed = 0;
    private index = 0;
    private running = false;

    play(fps = 0): void {
        if (!this.sprite) this.sprite = this.getComponent(Sprite);
        if (fps > 0) this.fps = fps;
        this.elapsed = 0;
        this.index = 0;
        this.running = this.frames.length > 0;
        if (this.running) this.sprite.spriteFrame = this.frames[0];
    }

    onDisable(): void {
        this.running = false;
    }

    update(dt: number): void {
        if (!this.running) return;
        const count = this.frames.length;
        this.elapsed += dt;
        const cycle = count / this.fps;
        if (this.elapsed >= cycle) this.elapsed -= cycle;
        const next = Math.min(count - 1, Math.floor(this.elapsed * this.fps));
        if (next !== this.index) {
            this.index = next;
            this.sprite.spriteFrame = this.frames[next];
        }
    }
}
