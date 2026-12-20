import test from 'node:test'
import assert from 'node:assert/strict'
import { pendingReplies as queue } from './index.js'

const a = Object.freeze({ thread: 'a', id: '1', role: 'customer', at: 1, text: 'private' })
const reply = { ...a, id: '2', role: 'team', at: 2 }
const follow = { ...a, id: '3', at: 3 }
const expected = { thread: 'a', since: 1, count: 1 }

test('empty input', () => assert.deepEqual(queue([]), []))
test('drops message content and deduplicates', () => assert.deepEqual(queue([a,a]), [expected]))
test('late delivery', () => assert.deepEqual(queue([reply,a]), []))
test('reopens', () => assert.deepEqual(queue([follow,a,reply]), [{ ...expected, since: 3 }]))
test('groups follow-ups', () => assert.equal(queue([follow,a])[0].count, 2))
test('isolates threads and sorts oldest first', () => {
  assert.deepEqual(queue([follow,{ ...a, thread: 'b' },reply,a]).map(x => x.thread), ['b','a'])
})
test('tie stays pending', () => assert.deepEqual(queue([a,{ ...reply, at: 1 }]), [expected]))
test('rejects conflicts', () => assert.throws(() => queue([a,{ ...a, at: 9 }]), /Conflicting/))
test('rejects malformed events', () => {
  for (const bad of [null, { ...a, role: 'unknown' }, { ...a, at: NaN }, { ...a, id: '' }])
    assert.throws(() => queue([bad]), TypeError)
})
