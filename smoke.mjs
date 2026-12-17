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
const first=await clients[0]('create')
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
await members[0]('leave',code)
const restored=await members[1]('sync',code)
assert.notEqual(restored.state.host,first.id)
assert.equal(restored.state.start,game.state.start)
console.log('Admission, snapshot agreement, countdown and migration passed')
await Promise.all(members.slice(1).map(c=>c('leave',code)))
