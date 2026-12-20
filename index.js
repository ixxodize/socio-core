// Each thread belongs to one account and one conversation.
export function pendingReplies(events) {
  const seen = new Map()
  const threads = new Map()
  for (const event of events) {
    const { thread, id, role, at } = event ?? {}
    if (![thread, id].every(x => typeof x === 'string' && x.trim()) ||
        !['customer', 'team'].includes(role) ||
        !Number.isSafeInteger(at) || at < 0) {
      throw new TypeError('Expected thread, id, customer/team role and Unix milliseconds')
    }
    const key = JSON.stringify([thread, id])
    const previous = seen.get(key)
    if (previous) {
      if (previous.role !== role || previous.at !== at) throw new Error('Conflicting duplicate')
      continue
    }
    const row = { role, at }
    seen.set(key, row)
    if (!threads.has(thread)) threads.set(thread, [])
    threads.get(thread).push(row)
  }

  const queue = []
  for (const [thread, rows] of threads) {
    // Count a same-time customer event as pending to avoid silent dismissal.
    rows.sort((a,b) => a.at - b.at || Number(a.role === 'customer') - Number(b.role === 'customer'))
    let pending
    for (const { role, at } of rows) {
      if (role === 'team') pending = undefined
      else {
        pending ??= { thread, since: at, count: 0 }
        pending.count++
      }
    }
    if (pending) queue.push(pending)
  }
  return queue.sort((a,b) => a.since - b.since || (a.thread < b.thread ? -1 : 1))
}
