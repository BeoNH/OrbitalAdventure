import { Label, Node, ScrollView, UITransform, _decorator, instantiate } from 'cc';
import { NetworkManager } from '../core/NetworkManager';
import { Save } from '../core/Save';
import { ListRow } from './ListRow';
import { Popup } from './Popup';

const { ccclass, property } = _decorator;

const ROW_HEIGHT = 64;
const STATUS_LOADING = 'LOADING...';
const STATUS_EMPTY = 'NO DATA';
const STATUS_OFFLINE = 'OFFLINE';

@ccclass('ListPopup')
export abstract class ListPopup extends Popup {
    @property(ScrollView)
    scrollView: ScrollView = null;

    @property(Node)
    content: Node = null;

    @property(ListRow)
    rowTemplate: ListRow = null;

    @property(Label)
    statusLabel: Label = null;

    private sequence = 0;

    protected abstract get path(): string;

    protected abstract onData(res: any): void;

    protected abstract bindRow(row: ListRow, data: any, index: number): void;

    protected resetExtra(): void {}

    protected static text(value: any): string {
        return value === undefined || value === null || value === '' ? '-' : String(value);
    }

    protected handleOpen(): void {
        const sequence = ++this.sequence;
        this.resetExtra();
        this.fill([]);
        if (!Save.userName) {
            this.setStatus(STATUS_OFFLINE);
            return;
        }
        this.setStatus(STATUS_LOADING);
        void NetworkManager.instance.httpPost(this.path, { username: Save.userName }).then((res: any) => {
            if (sequence !== this.sequence || !this.node.isValid || !this.node.active) return;
            this.onData(res);
        });
    }

    protected handleHide(): void {
        this.sequence++;
    }

    protected showItems(items: any): void {
        const list = Array.isArray(items) ? items : [];
        this.fill(list);
        this.setStatus(list.length > 0 ? '' : STATUS_EMPTY);
    }

    private setStatus(text: string): void {
        this.statusLabel.string = text;
        this.statusLabel.node.active = text !== '';
    }

    private fill(items: any[]): void {
        const children = this.content.children.slice();
        for (let i = 0; i < children.length; i++) {
            children[i].removeFromParent();
            children[i].destroy();
        }
        for (let i = 0; i < items.length; i++) {
            const node = instantiate(this.rowTemplate.node);
            node.active = true;
            this.content.addChild(node);
            node.setPosition(0, -(i * ROW_HEIGHT + ROW_HEIGHT / 2), 0);
            this.bindRow(node.getComponent(ListRow), items[i], i);
        }
        const transform = this.content.getComponent(UITransform);
        transform.setContentSize(transform.contentSize.width, items.length * ROW_HEIGHT);
        this.scrollView.scrollToTop(0);
    }
}
