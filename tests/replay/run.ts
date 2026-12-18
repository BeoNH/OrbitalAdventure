import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAllCases } from './cases';
import { verifyCase } from './harness';
import type { ReplayCase } from './harness';

const goldenDir = join(dirname(fileURLToPath(import.meta.url)), 'golden');

function serialize(replay: ReplayCase): string {
    const { trace, ...head } = replay;
    const headJson = JSON.stringify(head);
    const lines = trace.map((entry) => JSON.stringify(entry)).join(',\n');
    return headJson.slice(0, -1) + ',"trace":[\n' + lines + '\n]}\n';
}

function record(): void {
    mkdirSync(goldenDir, { recursive: true });
    for (const replay of buildAllCases()) {
        const lose = replay.trace.find((entry) => entry.events.some((e) => e.startsWith('lose')));
        const toMenu = replay.trace.find((entry) => entry.events.includes('toMenu'));
        const last = replay.trace[replay.trace.length - 1];
        writeFileSync(join(goldenDir, replay.name + '.json'), serialize(replay));
        console.log(`recorded ${replay.name}: ticks=${replay.ticks} inputs=${replay.inputs.length} draws=${replay.tape.length} score=${last.score} loseTick=${lose ? lose.tick - 1 : '-'} toMenu=${toMenu ? 'yes' : 'no'}`);
    }
}

function verify(): number {
    if (!existsSync(goldenDir)) {
        console.log('no golden cases; run with --record first');
        return 1;
    }
    const files = readdirSync(goldenDir).filter((f) => f.endsWith('.json')).sort();
    let failed = 0;
    for (const file of files) {
        const replay: ReplayCase = JSON.parse(readFileSync(join(goldenDir, file), 'utf8'));
        for (const frameRate of replay.frameRates) {
            let message: string | null;
            try {
                message = verifyCase(replay, frameRate);
            } catch (error) {
                message = String((error as Error).message);
            }
            if (message) {
                failed++;
                console.log(`FAIL ${replay.name} @${frameRate}fps: ${message}`);
            } else {
                console.log(`ok   ${replay.name} @${frameRate}fps`);
            }
        }
    }
    console.log(failed === 0 ? `replay: all ${files.length} cases green` : `replay: ${failed} failure(s)`);
    return failed === 0 ? 0 : 1;
}

if (process.argv.includes('--record')) record();
else process.exit(verify());
