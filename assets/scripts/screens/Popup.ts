import { Button, Component, _decorator } from 'cc';
import { Sfx } from '../core/Sfx';

const { ccclass, property } = _decorator;

@ccclass('Popup')
export class Popup extends Component {
    @property(Button)
    closeButton: Button = null;

    private onClosed: (() => void) | null = null;

    onLoad(): void {
        this.closeButton.node.on(Button.EventType.CLICK, this.handleClose, this);
    }

    open(onClosed: () => void): void {
        this.onClosed = onClosed;
        this.node.active = true;
        this.handleOpen();
    }

    close(): void {
        if (!this.node.active) return;
        this.node.active = false;
        this.handleHide();
        const callback = this.onClosed;
        this.onClosed = null;
        if (callback) callback();
    }

    onDestroy(): void {
        this.onClosed = null;
        this.handleHide();
    }

    protected handleOpen(): void {}

    protected handleHide(): void {}

    private handleClose(): void {
        Sfx.play('touch');
        this.close();
    }
}
