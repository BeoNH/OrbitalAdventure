import { Color, Label, _decorator } from 'cc';
import { Save } from '../core/Save';
import { ListPopup } from './ListPopup';
import { ListRow } from './ListRow';

const { ccclass, property } = _decorator;

const NAME_MAX = 12;
const MEDALS = [new Color(255, 200, 40, 255), new Color(200, 205, 215, 255), new Color(210, 130, 60, 255)];

const cut = (name: string): string => (name.length > NAME_MAX ? `${name.slice(0, NAME_MAX)}...` : name);

@ccclass('RankPopup')
export class RankPopup extends ListPopup {
    @property(Label)
    youLabel: Label = null;

    protected get path(): string {
        return '/getRankList';
    }

    protected resetExtra(): void {
        this.youLabel.node.active = false;
    }

    protected onData(res: any): void {
        this.showItems(res?.board);
        const you = res?.yourInfo;
        this.youLabel.node.active = !!you;
        if (!you) return;
        this.youLabel.string = `YOU #${ListPopup.text(you.rank)} ${cut(ListPopup.text(you.name))} ${ListPopup.text(you.numScore)}`;
    }

    protected bindRow(row: ListRow, data: any, index: number): void {
        const name = data?.name;
        const own = name !== undefined && name === Save.userName;
        const color = index < MEDALS.length ? MEDALS[index] : Color.WHITE;
        row.set(String(index + 1), cut(ListPopup.text(name)), ListPopup.text(data?.numScore), color, own);
    }
}
