import { Component, _decorator } from 'cc';
import { Burst } from './Burst';
import { Fade } from './Fade';
import { FrameAnim } from './FrameAnim';
import { SinePulse } from './SinePulse';

const { ccclass, property } = _decorator;

@ccclass('Fx')
export class Fx extends Component {
    @property(Fade)
    fade: Fade = null;

    @property(SinePulse)
    sine: SinePulse = null;

    @property(FrameAnim)
    anim: FrameAnim = null;

    @property(Burst)
    burst: Burst = null;
}
