import assert from 'node:assert/strict'
import WS from 'ws'

const origin = new URL(process.argv[2]).origin
const active = new Set()
const clients = Array.from({ length: 11 }, (_, index) => {
  let cookie, sequence = 0
  return {
    async send(type, code) {
      const headers = { origin, 'content-type': 'application/json' }
      if (cookie) headers.cookie = cookie
      const response = await fetch(origin + '/api/play', {
        method: 'POST', headers,
        body: JSON.stringify({ type, code, mode: 1, name: 'Socket' + index, seq: ++sequence }),
        signal: AbortSignal.timeout(12000),
      })
      cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie
      return response.json()
    },
    open(code) {
      const url = new URL('/api/play', origin)
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      url.searchParams.set('code', code)
      const socket = new WS(url, { origin, headers: { cookie } })
      active.add(socket)
      socket.on('close', () => active.delete(socket))
      socket.on('error', () => {})
      const trace = { socket, state: null, received: 0 }
      socket.on('message', payload => {
        trace.state = JSON.parse(payload).state
        trace.received = performance.now()
      })
      return trace
    }
  }
})

async function waitFor(check, timeout = 12000) {
  const start = performance.now()
  while (performance.now() - start < timeout) {
    if (check()) return
    await new Promise(resolve => setTimeout(resolve, 50))
  }
  throw new Error('Timed out waiting for room snapshots')
}

try {
  const host = await clients[0].send('create')
  assert.ok(host.code, host.error)
  const code = host.code
  const joins = await Promise.all(clients.slice(1).map(client => client.send('join', code)))
  assert.equal(joins.filter(result => result.state).length, 9)
  const admitted = clients.filter((_, index) => !index || joins[index - 1].state)
  const feeds = admitted.map(client => client.open(code))
  await waitFor(() => feeds.every(feed => feed.state?.players.length === 10))
  assert.ok(feeds.every(feed => feed.state.players.filter(player => player.team === 0).length === 5))
  const start = performance.now()
  const ready = await admitted[0].send('ready', code)
  assert.ok(ready.state, ready.error)
  await waitFor(() => feeds.every(feed => feed.state.rev >= ready.state.rev))
  const delivery = feeds.map(feed => Math.round(feed.received - start)).sort((a, b) => a - b)
  const other = await clients.find(client => !admitted.includes(client)).send('create')
  assert.notEqual(other.code, code)
  const isolated = await admitted[1].send('sync', other.code)
  assert.ok(isolated.error, 'membership must be isolated')
  feeds[0].socket.terminate()
  await waitFor(() => feeds.slice(1).every(feed => feed.state.host !== host.id), 45000)
  const restored = admitted[0].open(code)
  await waitFor(() => restored.state?.players.length === 10)
  assert.notEqual(restored.state.host, host.id)
  console.log(JSON.stringify({ connections: 10, teams: [5, 5], rejected: 1, isolation: true,
    automaticMigration: true, reconnect: true, deliveryMs: delivery, medianMs: (delivery[4] + delivery[5]) / 2,
    p95Ms: delivery[9] }))
} finally {
  for (const socket of active) socket.terminate()
}
