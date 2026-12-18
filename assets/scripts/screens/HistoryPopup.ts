import { Color, _decorator } from 'cc';
import { ListPopup } from './ListPopup';
import { ListRow } from './ListRow';

const { ccclass } = _decorator;

const pad2 = (n: number): string => (n < 10 ? '0' : '') + n;

function formatDate(iso: any): string {
    const date = iso ? new Date(iso) : null;
    if (!date || isNaN(date.getTime())) return '-';
    return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

@ccclass('HistoryPopup')
export class HistoryPopup extends ListPopup {
    protected get path(): string {
        return '/getHistory';
    }

    protected onData(res: any): void {
        this.showItems(res?.history);
    }

    protected bindRow(row: ListRow, data: any, _index: number): void {
        const time = data?.numTime === undefined || data?.numTime === null ? '-' : `${data.numTime}s`;
        row.set(formatDate(data?.date), time, ListPopup.text(data?.numScore), Color.WHITE, false);
    }
}
