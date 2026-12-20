import { pendingReplies } from './index.js'

const events = [
  { thread: 'dm-1', id: 'a', role: 'customer', at: 1000 },
  { thread: 'dm-1', id: 'b', role: 'team', at: 2000 },
  { thread: 'comment-2', id: 'c', role: 'customer', at: 3000 },
  { thread: 'comment-2', id: 'd', role: 'customer', at: 4000 }
]
console.log(JSON.stringify(pendingReplies(events)))
