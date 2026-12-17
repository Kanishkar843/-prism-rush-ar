import {it,expect} from 'vitest'
import {command,room,act,targets} from './engine'
it('persists expiry on a read heartbeat and preserves action sequence',()=>{
 const state=room('host',command.parse({type:'create',seq:7,duration:30}),0)
 state.start=1000
 state.players[0].seen=30000
 const heartbeat=command.parse({type:'sync',seq:100})
 act(state,'host',heartbeat,31040)
 expect(state.end).toBe(31000)
 expect(state.rev).toBe(1)
 expect(state.players[0].seq).toBe(7)
 act(state,'host',heartbeat,32000)
 expect(state.rev).toBe(1)
})
function cmd(type:string,seq:number,values={}){return command.parse({type,seq,...values})}
it('admits ten evenly and rejects eleven',()=>{
 const r=room('a',cmd('create',1),0)
 for(let i=1;i<=9;i++)act(r,String(i),cmd('join',1,{name:'p'+i}),0)
 expect(r.players.filter(p=>p.team===1)).toHaveLength(5)
 expect(()=>act(r,'extra',cmd('join',1,{name:'extra'}),0)).toThrow()
 act(r,'a',cmd('leave',2),1)
 expect(r.host).toBe('1')
})
it('enforces countdown, pulse intervals, duplicate suppression and score limit',()=>{
 const r=room('a',cmd('create',1,{limit:5}),0)
 act(r,'b',cmd('join',1,{name:'B'}),0)
 for(const id of ['a','b'])act(r,id,cmd('ready',2),0)
 act(r,'a',cmd('start',3),100)
 expect(()=>act(structuredClone(r),'a',cmd('pulse',4),3000)).toThrow()
 for(const [i,t] of [3200,3500,3800,7000,7300].entries()){
 const at=targets(r,t)[1]
 const shot=cmd('pulse',4+i,{...at,target:'b'})
 act(r,'a',shot,t);act(r,'a',shot,t)
 if(i===0)expect(()=>act(structuredClone(r),'a',cmd('pulse',5),t+10)).toThrow()
 }
 expect(r.players[0].score).toBe(5)
 expect(r.players[0].energy).toBe(3)
 expect(r.end).toBe(7300)
})
