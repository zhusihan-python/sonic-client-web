import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarizePerformance } from '../../src/utils/reportPerformance.mjs';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url)));
const [settings, clock, iphone] = cases.map(c => summarizePerformance(
  c.records.map(record => ({ log: JSON.stringify(record) })),
  c.platform === 'Android' ? 1 : 2,
));
assert.equal(settings.total, 0);
assert.equal(clock.total, 18);
assert.deepEqual(clock.counts, {
  'System CPU': 2, 'System Memory': 4, 'System Network': 0,
  'Process CPU': 4, 'Process Memory': 6, 'Process FPS': 0, 'Process Threads': 2,
});
assert.equal(iphone.total, 0);
assert.equal(cases[2].collectorEvidence.code, 'InvalidService');

const mixed = summarizePerformance([{ log: 'broken' }, { log: 'null' },
  { log: '{"type":"fps","fps":0}' }], 2);
assert.equal(mixed.total, 3);
assert.equal(mixed.unreadable, 2);
assert.equal(mixed.counts.FPS, 1);
console.log('PASS: 3 historical cases; malformed payloads and zero-valued FPS');

const { readPerfEvents } = await import('../../src/utils/reportPerformance.mjs');
assert.deepEqual(readPerfEvents([]), []);
const perfEvents = readPerfEvents(['enabled', 'started', 'failed'].map((state, i) => ({
  id: i + 1, time: '12:34:56', log: JSON.stringify({ state, scope: 'system',
    errorCode: state === 'failed' ? 'InvalidService' : '' }),
})));
assert.deepEqual(perfEvents.map(e => e.state), ['enabled', 'started', 'failed']);
assert.equal(perfEvents[2].code, 'InvalidService');
assert.equal(readPerfEvents([{ log: '{"state":"disabled","scope":"case"}' }])[0].state, 'disabled');
assert.equal(readPerfEvents([{ log: 'broken' }])[0].state, 'unknown');
console.log('PASS: collection lifecycle, error evidence, disabled and legacy reports');
