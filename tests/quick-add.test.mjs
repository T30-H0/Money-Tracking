import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../scripts/load-source.mjs';

const { submitTransactionBackground } = loadSource('lib/submit-transaction-background');
const { transactionSchema } = loadSource('schemas/transaction');
const input = { type: 'expense', displayAmount: '25,000', currency: 'VND', categoryId: 'c557e2d5-ea3f-4dd2-88a4-3fa7f660032a', date: '2026-11-26', note: 'Lunch' };
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

test('background submit starts optimistic save and closes before the API settles', async () => {
  const pending = deferred();
  const events = [];
  const result = submitTransactionBackground(input, () => { events.push('save'); return pending.promise; }, () => events.push('close'), () => events.push('failed'));
  assert.equal(result, undefined);
  assert.deepEqual(events, ['save', 'close']);
  pending.resolve({ ok: true, transaction: { id: 'real-id' } });
  await tick();
  assert.deepEqual(events, ['save', 'close']);
});

test('failed writes retain independent immutable drafts when results arrive out of order', async () => {
  const first = deferred(), second = deferred();
  const failures = [];
  let closes = 0;
  const original = { ...input };
  const onFailure = (values, message) => failures.push({ values, message });
  submitTransactionBackground(original, () => first.promise, () => closes++, onFailure);
  submitTransactionBackground({ ...input, note: 'Taxi', currency: 'USD', displayAmount: '10' }, () => second.promise, () => closes++, onFailure);
  original.note = 'Changed after submit';
  second.resolve({ ok: false, message: 'error.serverUnavailable' });
  await tick();
  first.resolve({ ok: false, message: 'error.categoryRequired' });
  await tick();
  assert.equal(closes, 2);
  assert.deepEqual(failures.map((item) => item.values.note), ['Taxi', 'Lunch']);
  assert.equal(failures[0].values.currency, 'USD');
  assert.deepEqual(failures[1].values, input);
  assert.equal(failures[1].message, 'error.categoryRequired');
});

test('rejected and synchronously thrown saves produce recoverable errors without automatic retry', async () => {
  for (const synchronous of [true, false]) {
    let calls = 0, closes = 0;
    const failures = [];
    submitTransactionBackground(input, () => {
      calls++;
      if (synchronous) throw new Error('offline');
      return Promise.reject(new Error('offline'));
    }, () => closes++, (values, message) => failures.push({ values, message }));
    await tick();
    assert.equal(calls, 1);
    assert.equal(closes, 1);
    assert.deepEqual(failures, [{ values: input, message: 'error.serverUnavailable' }]);
  }
});

test('the shared form schema still rejects missing or invalid values before submission', () => {
  assert.equal(transactionSchema.safeParse(input).success, true);
  for (const changes of [{ displayAmount: '' }, { displayAmount: '-1' }, { categoryId: '' }, { date: 'invalid' }]) {
    assert.equal(transactionSchema.safeParse({ ...input, ...changes }).success, false);
  }
});
