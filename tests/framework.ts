import assert from 'node:assert/strict';

interface TestCase { name: string; run: () => void; }

const cases: TestCase[] = [];

export function test(name: string, run: () => void): void {
    cases.push({ name, run });
}

export const equal = assert.equal;
export const deepEqual = assert.deepEqual;
export const ok = assert.ok;
export const throws = assert.throws;

export function runAll(): number {
    let passed = 0;
    const failures: string[] = [];
    for (const testCase of cases) {
        try {
            testCase.run();
            passed++;
        } catch (error) {
            failures.push(testCase.name + '\n    ' + String(error && (error as Error).message).split('\n').join('\n    '));
        }
    }
    for (const failure of failures) console.log('FAIL ' + failure);
    console.log(`${passed}/${cases.length} tests passed`);
    return failures.length;
}
