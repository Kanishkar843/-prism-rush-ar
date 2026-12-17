import assert from 'node:assert/strict'
const base=process.argv[2]
const clients=Array.from({length:11},(_,i)=>{
 let cookie='',seq=0
 return async(type,code,params={})=>{
 const res=await fetch(base+'/api/play',{method:'POST',headers:{origin:base,cookie,'content-type':'application/json'},body:JSON.stringify({type,code,seq:++seq,name:'Pilot'+i,mode:1,...params})})
 cookie=res.headers.get('set-cookie')?.split(';')[0]||cookie
 const body=await res.text()
 try{return JSON.parse(body)}catch{throw Error('Response '+res.status)}
 }
})
const first=await clients[0]('create',undefined,{duration:30})
assert.ok(first.code,first.error)
const code=first.code
const joins=await Promise.all(clients.slice(1).map(c=>c('join',code)))
console.log(joins.map(j=>j.error||'joined'))
assert.equal(joins.filter(j=>j.state).length,9)
const members=clients.filter((_,i)=>!i||joins[i-1].state)
const states=await Promise.all(members.map(c=>c('sync',code)))
for(const s of states){
 assert.equal(s.state.players.length,10)
 assert.equal(s.state.players.filter(p=>p.team===1).length,5)
}
await Promise.all(members.map(c=>c('ready',code)))
const game=await members[0]('start',code)
assert.ok(game.state?.start,game.error)
const countdown=await Promise.all(members.map(c=>c('sync',code)))
assert.ok(countdown.every(s=>s.state.start===game.state.start))
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
await wait(game.state.start-game.time+200)
const rival=game.state.players.findIndex(p=>p.team!==game.state.players[0].team)
const phase=rival*2.399
const a=.2*.75+phase
const shot={target:game.state.players[rival].id,x:50+34*Math.sin(a*.87+phase),y:48+28*Math.cos(a*(1+rival%3*.15)+phase),aimAt:game.state.start+200,seq:6}
const scored=await members[0]('pulse',code,shot)
assert.equal(scored.state.teams[0],1)
const repeated=await members[0]('pulse',code,shot)
assert.equal(repeated.state.players[0].shots,1)
await wait(30100)
const final=await Promise.all(members.map(c=>c('sync',code)))
assert.ok(final.every(s=>s.state.end&&s.state.teams.join() === '1,0'))
await Promise.all(members.map(c=>c('rematch',code)))
const next=await members[1]('sync',code)
assert.equal(next.state.round,2)
assert.equal(next.state.start,0)
console.log('All ten countdowns, score deduplication, final results and rematch passed')
await members[0]('leave',code)
const restored=await members[1]('sync',code)
assert.notEqual(restored.state.host,first.id)
assert.equal(restored.state.round,2)
console.log('Admission, snapshot agreement, countdown and migration passed')
await Promise.all(members.slice(1).map(c=>c('leave',code)))
