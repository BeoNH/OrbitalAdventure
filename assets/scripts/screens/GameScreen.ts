import { CAMERA_OFFSET_Y } from '../data/Config';
import { Button, Component, Label, Node, UITransform, Vec2, _decorator, director } from 'cc';
import { Fade, FadeEnd } from '../core/Fade';
import { Fx } from '../core/Fx';
import { Input } from '../core/Input';
import { Pool } from '../core/Pool';
import { Sfx } from '../core/Sfx';
import { LogicEvent, OrbitalLogic } from '../game/OrbitalLogic';
import { createSeededRng } from '../game/SeededRng';

const { ccclass, property } = _decorator;

const HUD_OPACITY = 0.8;
const ENTITY_FADE_IN = 0.3;
const COIN_SIZE = 130;
const COIN_PULSE = 15;
const COIN_PULSE_PERIOD = 2;
const COIN_FPS = 8;
const PLAYER_TRAIL_FPS = 6;
const PLAYER_TRAIL_FADE = 0.4;
const ENEMY_TRAIL_FADE = 0.3;
const ENEMY_TRAIL_OPACITY = 0.7;
const BURST_OPACITY = 0.6;
const BURST_LIFE = 1;
const FLASH_IN = 0.2;
const FLASH_OUT = 0.4;
const PLAYER_WAIT = 0.5;
const PLAYER_FADE = 2;
const DECO_SEED_MIX = 0x9E3779B9;

@ccclass('GameScreen')
export class GameScreen extends Component {
    @property(Node)
    world: Node = null;

    @property(Node)
    backgroundLayer: Node = null;

    @property(Node)
    objectsLayer: Node = null;

    @property(Node)
    playerNode: Node = null;

    @property(Fade)
    playerFade: Fade = null;

    @property(Node)
    wallRedTemplate: Node = null;

    @property(Node)
    wallGrayTemplate: Node = null;

    @property(Node)
    coinTemplate: Node = null;

    @property(Node)
    enemyTemplate: Node = null;

    @property(Node)
    playerTrailTemplate: Node = null;

    @property(Node)
    enemyTrailTemplate: Node = null;

    @property(Node)
    burstTemplate: Node = null;

    @property(Node)
    flashTemplate: Node = null;

    @property(Label)
    scoreText: Label = null;

    @property(Fade)
    scoreFade: Fade = null;

    @property(Fade)
    tutorialFade: Fade = null;

    @property(Button)
    pauseButton: Button = null;

    @property(Node)
    pausePopup: Node = null;

    @property(Button)
    resumeButton: Button = null;

    @property(Button)
    menuButton: Button = null;

    private logic: OrbitalLogic | null = null;
    private decoRng: (() => number) | null = null;
    private onFinished: ((score: number, seconds: number) => void) | null = null;
    private onQuit: (() => void) | null = null;
    private finished = false;
    private lost = false;
    private userPaused = false;
    private seconds = 0;
    private readonly walls = new Map<number, Node>();
    private readonly coins = new Map<number, Node>();
    private readonly enemies = new Map<number, Node>();

    private readonly handlePress = (screenPoint: Vec2): void => {
        const button = this.pauseButton.node;
        if (button.activeInHierarchy && button.getComponent(UITransform).hitTest(screenPoint)) return;
        this.handleKey();
    };

    private readonly handleKey = (): void => {
        if (this.logic && !this.userPaused) this.logic.tap();
    };

    private bindInput(): void {
        Input.bind(this, { press: this.handlePress, key: this.handleKey });
    }

    private readonly handlePauseClick = (): void => {
        if (this.finished || this.lost || this.userPaused) return;
        Sfx.play('touch');
        this.userPaused = true;
        Input.unbind(this);
        director.pause();
        this.pausePopup.active = true;
    };

    private readonly handleResumeClick = (): void => {
        if (!this.userPaused) return;
        Sfx.play('touch');
        this.userPaused = false;
        director.resume();
        this.pausePopup.active = false;
        this.bindInput();
    };

    private readonly handleMenuClick = (): void => {
        if (!this.userPaused) return;
        Sfx.play('touch');
        this.userPaused = false;
        director.resume();
        this.pausePopup.active = false;
        Input.unbind(this);
        if (this.onQuit) this.onQuit();
    };

    onLoad(): void {
        this.pauseButton.node.on(Button.EventType.CLICK, this.handlePauseClick, this);
        this.resumeButton.node.on(Button.EventType.CLICK, this.handleResumeClick, this);
        this.menuButton.node.on(Button.EventType.CLICK, this.handleMenuClick, this);
    }

    init(onFinished: (score: number, seconds: number) => void, onQuit: () => void): void {
        const seed = Date.now() >>> 0;
        this.onFinished = onFinished;
        this.onQuit = onQuit;
        this.finished = false;
        this.lost = false;
        this.userPaused = false;
        this.seconds = 0;
        this.decoRng = createSeededRng((seed ^ DECO_SEED_MIX) >>> 0);
        this.logic = new OrbitalLogic(createSeededRng(seed), createSeededRng((seed + DECO_SEED_MIX) >>> 0));
        this.scoreText.string = '0';
        this.scoreFade.play(2, 0, 0, HUD_OPACITY);
        this.tutorialFade.play(0.2, 0.7, 0.8, HUD_OPACITY, FadeEnd.Destroy);
        this.playerFade.play(0, 0, 0, 1);
        this.syncView();
        this.pausePopup.active = false;
        this.pauseButton.node.active = true;
        this.bindInput();
    }

    onDisable(): void {
        Input.unbind(this);
    }

    onDestroy(): void {
        Input.unbind(this);
        if (this.userPaused) director.resume();
        this.userPaused = false;
        this.onFinished = null;
        this.onQuit = null;
        this.logic = null;
    }

    update(dt: number): void {
        const logic = this.logic;
        if (!logic || this.finished) return;
        if (!this.lost) this.seconds += dt;
        logic.advance(dt);
        const count = logic.eventCount;
        for (let i = 0; i < count; i++) this.handleEvent(logic.events[i]);
        this.syncView();
        if (this.finished && this.onFinished) this.onFinished(logic.score, this.seconds);
    }

    private syncView(): void {
        const logic = this.logic;
        const player = logic.player;
        this.playerNode.setPosition(player.x, -player.y, 0);
        this.playerNode.angle = -player.angle;
        this.world.setPosition(-player.x, player.y + CAMERA_OFFSET_Y, 0);
        const enemies = logic.enemies;
        for (let i = 0; i < enemies.length; i++) {
            const node = this.enemies.get(enemies[i].id);
            if (node) node.setPosition(enemies[i].x, -enemies[i].y, 0);
        }
    }

    private handleEvent(event: LogicEvent): void {
        switch (event.type) {
            case 'tap':
                Sfx.play('touch');
                break;
            case 'trail':
                this.spawnPlayerTrail(event);
                break;
            case 'enemyTrail':
                this.spawnEnemyTrail(event);
                break;
            case 'spawnWall':
                this.spawnWall(event);
                break;
            case 'spawnCoin':
                this.spawnCoin(event);
                break;
            case 'spawnEnemy':
                this.spawnEnemy(event);
                break;
            case 'despawn':
                this.despawn(event);
                break;
            case 'coin':
                this.collectCoin(event);
                break;
            case 'lose':
                this.lose(event);
                break;
            case 'toMenu':
                Sfx.play('lose2');
                this.finished = true;
                break;
        }
    }

    private spawnPlayerTrail(event: LogicEvent): void {
        const fx = Pool.get(this.playerTrailTemplate, this.objectsLayer, Fx);
        fx.node.setPosition(event.x, -event.y, 0);
        fx.node.angle = -event.angle;
        fx.anim.play(PLAYER_TRAIL_FPS);
        fx.fade.play(0, 0, PLAYER_TRAIL_FADE, 1, FadeEnd.Pool);
    }

    private spawnEnemyTrail(event: LogicEvent): void {
        const fx = Pool.get(this.enemyTrailTemplate, this.objectsLayer, Fx);
        fx.node.setPosition(event.x, -event.y, 0);
        fx.fade.play(0, 0, ENEMY_TRAIL_FADE, ENEMY_TRAIL_OPACITY, FadeEnd.Pool);
    }

    private spawnWall(event: LogicEvent): void {
        const template = this.wallFrameOf(event.id) === 0 ? this.wallRedTemplate : this.wallGrayTemplate;
        const fx = Pool.get(template, this.backgroundLayer, Fx);
        fx.node.setPosition(event.x, -event.y, 0);
        fx.fade.play(ENTITY_FADE_IN, 0, 0, 1);
        this.walls.set(event.id, fx.node);
    }

    private spawnCoin(event: LogicEvent): void {
        const fx = Pool.get(this.coinTemplate, this.backgroundLayer, Fx);
        fx.node.setPosition(event.x, -event.y, 0);
        fx.anim.play(COIN_FPS);
        fx.sine.begin(COIN_SIZE, COIN_SIZE, COIN_PULSE, COIN_PULSE_PERIOD);
        fx.fade.play(ENTITY_FADE_IN, 0, 0, 1);
        this.coins.set(event.id, fx.node);
    }

    private spawnEnemy(event: LogicEvent): void {
        const fx = Pool.get(this.enemyTemplate, this.objectsLayer, Fx);
        fx.node.setPosition(event.x, -event.y, 0);
        fx.fade.play(ENTITY_FADE_IN, 0, 0, 1);
        this.enemies.set(event.id, fx.node);
    }

    private despawn(event: LogicEvent): void {
        const map = event.kind === 'wall' ? this.walls : event.kind === 'coin' ? this.coins : this.enemies;
        this.release(map, event.id);
    }

    private release(map: Map<number, Node>, id: number): void {
        const node = map.get(id);
        if (!node) return;
        map.delete(id);
        Pool.put(node);
    }

    private collectCoin(event: LogicEvent): void {
        this.release(this.coins, event.id);
        Sfx.play('score');
        this.scoreText.string = String(this.logic.score);
        const fx = Pool.get(this.burstTemplate, this.objectsLayer, Fx);
        fx.node.setPosition(event.x, -event.y, 0);
        fx.burst.play(this.decoRng);
        fx.fade.play(0, 0, BURST_LIFE, BURST_OPACITY, FadeEnd.Pool);
    }

    private lose(event: LogicEvent): void {
        this.lost = true;
        this.pauseButton.node.active = false;
        Sfx.play('lose1');
        const fx = Pool.get(this.flashTemplate, this.objectsLayer, Fx);
        fx.node.setPosition(event.x, -event.y, 0);
        fx.fade.play(FLASH_IN, 0, FLASH_OUT, 1, FadeEnd.Pool);
        this.playerFade.play(0, PLAYER_WAIT, PLAYER_FADE, 1);
    }

    private wallFrameOf(id: number): number {
        const walls = this.logic.walls;
        for (let i = 0; i < walls.length; i++) {
            if (walls[i].id === id) return walls[i].frame;
        }
        return 0;
    }
}
