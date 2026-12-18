import { Component, Widget, _decorator, screen, sys, view } from 'cc';

const { ccclass, property } = _decorator;

const MAX_INSET = 400;

@ccclass('SafeArea')
export class SafeArea extends Component {
    @property
    top = true;

    private widget: Widget | null = null;
    private readonly onResize = (): void => {
        this.apply();
    };

    onEnable(): void {
        this.widget = this.getComponent(Widget);
        screen.on('window-resize', this.onResize);
        screen.on('orientation-change', this.onResize);
        this.apply();
    }

    onDisable(): void {
        screen.off('window-resize', this.onResize);
        screen.off('orientation-change', this.onResize);
    }

    private apply(): void {
        if (!this.widget) return;
        const rect = sys.getSafeAreaRect();
        const visible = view.getVisibleSize();
        const inset = this.top ? visible.height - (rect.y + rect.height) : rect.y;
        const clamped = Math.max(0, Math.min(MAX_INSET, inset));
        if (this.top) this.widget.top = clamped;
        else this.widget.bottom = clamped;
    }
}
