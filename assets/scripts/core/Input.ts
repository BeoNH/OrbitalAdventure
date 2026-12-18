import { EventKeyboard, EventTouch, Input as EngineInput, KeyCode, Vec2, input, screen, view } from 'cc';

export interface InputHandlers {
    press?: (screenPoint: Vec2) => void;
    doubleTap?: () => void;
    key?: () => void;
}

const TAP_MAX_MS = 333;
const TAP_MAX_MOVE = 15;
const DOUBLE_MAX_MS = 666;
const DOUBLE_MAX_DIST = 25;
const NO_POINTER = -2;

export class Input {
    private static ready = false;
    private static owner: object | null = null;
    private static handlers: InputHandlers | null = null;
    private static pointer = NO_POINTER;
    private static downTime = 0;
    private static downX = 0;
    private static downY = 0;
    private static hasPrevTap = false;
    private static prevTapTime = 0;
    private static prevTapX = 0;
    private static prevTapY = 0;
    private static keyHeld = false;
    private static readonly point = new Vec2();
    private static readonly screenPoint = new Vec2();

    static init(): void {
        if (Input.ready) return;
        Input.ready = true;
        input.on(EngineInput.EventType.TOUCH_START, Input.onTouchStart);
        input.on(EngineInput.EventType.TOUCH_END, Input.onTouchEnd);
        input.on(EngineInput.EventType.TOUCH_CANCEL, Input.onCancel);
        input.on(EngineInput.EventType.KEY_DOWN, Input.onKeyDown);
        input.on(EngineInput.EventType.KEY_UP, Input.onKeyUp);
    }

    static dispose(): void {
        if (!Input.ready) return;
        Input.ready = false;
        input.off(EngineInput.EventType.TOUCH_START, Input.onTouchStart);
        input.off(EngineInput.EventType.TOUCH_END, Input.onTouchEnd);
        input.off(EngineInput.EventType.TOUCH_CANCEL, Input.onCancel);
        input.off(EngineInput.EventType.KEY_DOWN, Input.onKeyDown);
        input.off(EngineInput.EventType.KEY_UP, Input.onKeyUp);
        Input.owner = null;
        Input.handlers = null;
        Input.resetGesture();
    }

    static bind(owner: object, handlers: InputHandlers): void {
        Input.owner = owner;
        Input.handlers = handlers;
        Input.resetGesture();
    }

    static unbind(owner: object): void {
        if (Input.owner !== owner) return;
        Input.owner = null;
        Input.handlers = null;
        Input.resetGesture();
    }

    private static resetGesture(): void {
        Input.pointer = NO_POINTER;
        Input.hasPrevTap = false;
    }

    private static cssScale(): number {
        return view.getScaleX() / screen.devicePixelRatio;
    }

    private static pointerDown(id: number, x: number, y: number): void {
        const handlers = Input.handlers;
        if (!handlers) return;
        if (Input.pointer === NO_POINTER) {
            Input.pointer = id;
            Input.downTime = performance.now();
            Input.downX = x;
            Input.downY = y;
        }
        if (handlers.press) handlers.press(Input.screenPoint);
    }

    private static pointerUp(id: number, x: number, y: number): void {
        if (id !== Input.pointer) return;
        Input.pointer = NO_POINTER;
        const handlers = Input.handlers;
        if (!handlers) return;
        const scale = Input.cssScale();
        const now = performance.now();
        const moved = Math.hypot(x - Input.downX, y - Input.downY) * scale;
        if (now - Input.downTime > TAP_MAX_MS || moved >= TAP_MAX_MOVE) return;
        if (Input.hasPrevTap && now - Input.prevTapTime <= DOUBLE_MAX_MS
            && Math.hypot(x - Input.prevTapX, y - Input.prevTapY) * scale < DOUBLE_MAX_DIST) {
            Input.hasPrevTap = false;
            if (handlers.doubleTap) handlers.doubleTap();
            return;
        }
        Input.hasPrevTap = true;
        Input.prevTapTime = now;
        Input.prevTapX = x;
        Input.prevTapY = y;
    }

    private static onTouchStart = (event: EventTouch): void => {
        event.getUILocation(Input.point);
        event.getLocation(Input.screenPoint);
        Input.pointerDown(event.getID(), Input.point.x, Input.point.y);
    };

    private static onTouchEnd = (event: EventTouch): void => {
        event.getUILocation(Input.point);
        Input.pointerUp(event.getID(), Input.point.x, Input.point.y);
    };

    private static onCancel = (event: EventTouch): void => {
        if (event.getID() === Input.pointer) Input.pointer = NO_POINTER;
    };

    private static onKeyDown = (event: EventKeyboard): void => {
        if (event.keyCode !== KeyCode.SPACE && event.keyCode !== KeyCode.ENTER) return;
        if (Input.keyHeld) return;
        Input.keyHeld = true;
        const handlers = Input.handlers;
        if (handlers && handlers.key) handlers.key();
    };

    private static onKeyUp = (event: EventKeyboard): void => {
        if (event.keyCode === KeyCode.SPACE || event.keyCode === KeyCode.ENTER) Input.keyHeld = false;
    };
}
