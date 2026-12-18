import { Camera, Color, Component, Node, Prefab, ResolutionPolicy, _decorator, instantiate, resources, screen, view } from 'cc';
import { GameScreen } from '../screens/GameScreen';
import { MenuScreen } from '../screens/MenuScreen';
import { Input } from './Input';
import { NetworkManager, urlParam } from './NetworkManager';
import { Pool } from './Pool';
import { Save } from './Save';
import { Sfx } from './Sfx';

const { ccclass, property } = _decorator;

const DESIGN_WIDTH = 1080;
const DESIGN_HEIGHT = 1920;
const TALL_RATIO = DESIGN_HEIGHT / DESIGN_WIDTH;
const MENU_BACKGROUND = new Color(56, 48, 84, 255);
const GAME_BACKGROUND = new Color(94, 94, 94, 255);
const PRELOAD_DIRS = ['textures', 'fonts'];

@ccclass('GameApp')
export class GameApp extends Component {
    @property(Prefab)
    menuPrefab: Prefab = null;

    @property(Prefab)
    gamePrefab: Prefab = null;

    @property(Camera)
    camera: Camera = null;

    private current: Node | null = null;
    private menu: MenuScreen | null = null;
    private fixedWidth: boolean | null = null;
    private alive = true;

    private readonly onResize = (): void => {
        this.applyScalePolicy();
    };

    onLoad(): void {
        Input.init();
        this.applyScalePolicy();
        screen.on('window-resize', this.onResize);
        screen.on('orientation-change', this.onResize);
    }

    async start(): Promise<void> {
        await Promise.all([...PRELOAD_DIRS.map((dir) => GameApp.preloadDir(dir)), Sfx.load(this.node)]);
        if (!this.alive) return;
        this.showMenu(0);
        void this.login();
    }

    onDestroy(): void {
        this.alive = false;
        screen.off('window-resize', this.onResize);
        screen.off('orientation-change', this.onResize);
        Input.dispose();
        Pool.clear();
    }

    private static preloadDir(dir: string): Promise<void> {
        return new Promise((resolve) => {
            resources.loadDir(dir, () => resolve());
        });
    }

    private applyScalePolicy(): void {
        const size = screen.windowSize;
        if (size.width <= 0 || size.height <= 0) return;
        const fixedWidth = size.height / size.width >= TALL_RATIO;
        if (fixedWidth === this.fixedWidth) return;
        this.fixedWidth = fixedWidth;
        view.setDesignResolutionSize(
            DESIGN_WIDTH,
            DESIGN_HEIGHT,
            fixedWidth ? ResolutionPolicy.FIXED_WIDTH : ResolutionPolicy.FIXED_HEIGHT,
        );
    }

    private async login(): Promise<void> {
        const token = urlParam('token');
        if (!token) return;
        const net = NetworkManager.instance;
        const loginRes = await net.httpPost('/login', { token });
        if (!this.alive || !loginRes) return;
        Save.userName = typeof loginRes.username === 'string' ? loginRes.username : '';
        if (!Save.userName) return;
        this.refreshMenuBest();
        const bestRes = await net.httpPost('/getHighestScore', { username: Save.userName });
        if (!this.alive || !bestRes) return;
        const raw = bestRes.yourInfo?.numScore;
        const best = raw === undefined || raw === null || raw === '' ? NaN : Number(raw);
        if (!Number.isFinite(best)) return;
        Save.saveBest(best);
        this.refreshMenuBest();
    }

    private refreshMenuBest(): void {
        if (this.menu && this.menu.isValid) this.menu.refreshBest();
    }

    private swap(prefab: Prefab, background: Color): Node {
        this.menu = null;
        if (this.current) {
            this.current.active = false;
            this.current.destroy();
            this.current = null;
        }
        Pool.clear();
        this.camera.clearColor = background;
        const node = instantiate(prefab);
        this.node.addChild(node);
        this.current = node;
        return node;
    }

    private showMenu(score: number): void {
        const node = this.swap(this.menuPrefab, MENU_BACKGROUND);
        const menu = node.getComponent(MenuScreen);
        this.menu = menu;
        menu.init(score, () => this.showGame());
    }

    private finishRun(score: number, seconds: number): void {
        if (Save.userName) {
            void NetworkManager.instance.httpPost('/saveScore', {
                username: Save.userName,
                score,
                time: Math.round(seconds),
            });
        }
        this.showMenu(score);
    }

    private showGame(): void {
        const node = this.swap(this.gamePrefab, GAME_BACKGROUND);
        node.getComponent(GameScreen).init(
            (score, seconds) => this.finishRun(score, seconds),
            () => this.showMenu(0),
        );
    }
}
