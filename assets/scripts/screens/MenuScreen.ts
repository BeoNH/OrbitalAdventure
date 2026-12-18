import { Button, Component, Label, Node, _decorator } from 'cc';
import { Fade } from '../core/Fade';
import { Input } from '../core/Input';
import { Save } from '../core/Save';
import { Sfx } from '../core/Sfx';
import { SinePulse } from '../core/SinePulse';
import { GuidePopup } from './GuidePopup';
import { HistoryPopup } from './HistoryPopup';
import { Popup } from './Popup';
import { RankPopup } from './RankPopup';

const { ccclass, property } = _decorator;

const TEXT_OPACITY = 0.8;
const LOGO_WIDTH = 875;
const LOGO_HEIGHT = 460;
const LOGO_MAGNITUDE = 26;
const LOGO_PERIOD = 2;

@ccclass('MenuScreen')
export class MenuScreen extends Component {
    @property(SinePulse)
    logoSine: SinePulse = null;

    @property(Fade)
    startFade: Fade = null;

    @property(Fade)
    bestLabelFade: Fade = null;

    @property(Fade)
    bestValueFade: Fade = null;

    @property(Fade)
    scoreLabelFade: Fade = null;

    @property(Fade)
    scoreValueFade: Fade = null;

    @property(Label)
    bestValue: Label = null;

    @property(Label)
    scoreValue: Label = null;

    @property(Node)
    record1: Node = null;

    @property(Node)
    record2: Node = null;

    @property(Button)
    rankButton: Button = null;

    @property(Button)
    historyButton: Button = null;

    @property(Button)
    guideButton: Button = null;

    @property(RankPopup)
    rankPopup: RankPopup = null;

    @property(HistoryPopup)
    historyPopup: HistoryPopup = null;

    @property(GuidePopup)
    guidePopup: GuidePopup = null;

    private onStart: (() => void) | null = null;
    private started = false;
    private popupOpen = false;

    private readonly handlePress = (): void => {
        Sfx.play('touch');
    };

    private readonly handleStart = (): void => {
        if (this.started || !this.onStart) return;
        this.started = true;
        Sfx.play('start');
        this.onStart();
    };

    private readonly handlePopupClosed = (): void => {
        this.popupOpen = false;
        if (!this.started) this.bindInput();
    };

    private bindInput(): void {
        Input.bind(this, { press: this.handlePress, doubleTap: this.handleStart, key: this.handleStart });
    }

    private openPopup(popup: Popup): void {
        if (this.started || this.popupOpen) return;
        this.popupOpen = true;
        Input.unbind(this);
        popup.open(this.handlePopupClosed);
    }

    onLoad(): void {
        this.rankButton.node.on(Button.EventType.CLICK, () => this.openPopup(this.rankPopup), this);
        this.historyButton.node.on(Button.EventType.CLICK, () => this.openPopup(this.historyPopup), this);
        this.guideButton.node.on(Button.EventType.CLICK, () => this.openPopup(this.guidePopup), this);
    }

    refreshBest(): void {
        if (this.record1.active) return;
        this.bestValue.string = String(Save.loadBest());
    }

    init(score: number, onStart: () => void): void {
        this.onStart = onStart;
        this.started = false;
        const best = Save.loadBest();
        const isRecord = score > best;
        this.bestValue.string = String(isRecord ? score : best);
        this.scoreValue.string = String(score);
        this.record1.active = isRecord;
        this.record2.active = isRecord;
        if (isRecord) {
            Save.saveBest(score);
            Sfx.play('record');
        }
        this.logoSine.begin(LOGO_WIDTH, LOGO_HEIGHT, LOGO_MAGNITUDE, LOGO_PERIOD);
        this.startFade.play(0.5, 0, 0, 1);
        this.bestLabelFade.play(0.5, 0, 0, TEXT_OPACITY);
        this.bestValueFade.play(1, 0, 0, TEXT_OPACITY);
        this.scoreLabelFade.play(0.5, 0, 0, TEXT_OPACITY);
        this.scoreValueFade.play(1, 0, 0, TEXT_OPACITY);
        this.bindInput();
    }

    onDisable(): void {
        Input.unbind(this);
    }

    onDestroy(): void {
        Input.unbind(this);
        this.onStart = null;
    }
}
