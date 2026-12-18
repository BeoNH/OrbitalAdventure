import { AudioClip, AudioSource, Node, resources } from 'cc';
import { SFX_DB, SFX_NAMES, dbToLinear } from '../data/Config';
import type { SfxName } from '../data/Config';

export class Sfx {
    private static source: AudioSource | null = null;
    private static clips: { [name: string]: AudioClip } = {};

    static load(host: Node): Promise<void> {
        Sfx.source = host.getComponent(AudioSource) || host.addComponent(AudioSource);
        Sfx.source.playOnAwake = false;
        return Promise.all(SFX_NAMES.map((name) => Sfx.loadClip(name))).then(() => undefined);
    }

    static play(name: SfxName): void {
        const clip = Sfx.clips[name];
        if (!Sfx.source || !clip) return;
        Sfx.source.playOneShot(clip, dbToLinear(SFX_DB[name]));
    }

    private static loadClip(name: SfxName): Promise<void> {
        return new Promise((resolve) => {
            resources.load('audio/' + name, AudioClip, (error, clip) => {
                if (!error && clip) Sfx.clips[name] = clip;
                resolve();
            });
        });
    }
}
