import { Color, Component, Label, Node, _decorator } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('ListRow')
export class ListRow extends Component {
    @property(Node)
    hilite: Node = null;

    @property(Label)
    a: Label = null;

    @property(Label)
    b: Label = null;

    @property(Label)
    c: Label = null;

    set(a: string, b: string, c: string, color: Color, highlighted: boolean): void {
        this.a.string = a;
        this.b.string = b;
        this.c.string = c;
        this.a.color = color;
        this.b.color = color;
        this.c.color = color;
        this.hilite.active = highlighted;
    }
}
