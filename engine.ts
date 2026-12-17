import {z} from 'zod'
import { encounters, encounterTargets } from './encounters'
export const modes=['Prism Clash','Chroma League','Relay Control','Orbit Break'] as const
export const gear=['Aurora Pulse','Helix Stream','Nova Arc','Prism Echo','Solar Bloom','Orbit Spark','Flux Ribbon','Photon Drift']
export const powers=['Bubble','Recharge','Double points','Decoy','Regenerate','Team shield','Slow field','Combo lock','Reflect','Shared charge']
export const command=z.object({
 type:z.enum(['create','join','sync','leave','kick','lock','team','ready','start','pulse','power','switch','rematch']),
 code:z.string().regex(/^[A-F0-9]{6}$/).optional(), name:z.string().trim().min(1).max(16).regex(/^[\p{L}\p{N} _-]+$/u).default('Pilot'),
 mode:z.number().int().min(0).max(3).default(0), duration:z.number().int().min(30).max(300).default(60),
 limit:z.number().int().min(5).max(100).default(20), gear:z.number().int().min(0).max(7).default(0),
 second:z.number().int().min(0).max(7).default(1),power:z.number().int().min(0).max(9).default(0),
 target:z.string().max(40).default(''),seq:z.number().int().positive(),x:z.number().min(0).max(100).default(0),y:z.number().min(0).max(100).default(0),
 aimAt:z.number().int().nonnegative().optional()
})
export type Cmd=z.infer<typeof command>
export function pilot(id:string,c:Cmd,team:number,now:number){
 return {id,name:c.name,team,gear:c.gear,second:c.second,power:c.power,ready:false,seen:now,seq:c.seq,score:0,energy:8,hp:3,until:0,cool:0,active:0,next:0,shots:0,hits:0,combo:0}
}
export type Pilot=ReturnType<typeof pilot>
export function room(id:string,c:Cmd,now:number){
 return {host:id,players:[pilot(id,c,0,now)],mode:c.mode,duration:c.duration,limit:c.limit,locked:false,start:0,end:0,round:1,rev:0,teams:[0,0],node:-1,boss:0,bossHits:0,bossSince:0}
}
export type Room=ReturnType<typeof room>
export function targets(r:Room,now:number){
 if(r.mode===3)return encounterTargets(r.boss%encounters.length,r.bossHits??0,Math.max(0,now-(r.bossSince||r.start))/1000,r.round)
 const t=(now-r.start)/1000
 const node=Math.floor(t/4)
 const list=r.mode===3?['orb','core','star']:r.mode===2?['node']:r.players.filter(p=>p.until<=now).map(p=>p.id)
 return list.map((id,i)=>{
 const phase=i*2.399+(r.mode===2?node*3:0)
 const speed=r.mode===3?1+Math.min(2,t/40):.75
 const a=t*speed+phase
 return {id,x:50+34*Math.sin(a*.87+phase),y:48+28*Math.cos(a*(1+i%3*.15)+phase),i,open:true,radius:14}
 })
}
function requireRule(ok:unknown,message:string){if(!ok)throw Error(message)}
export function act(r:Room,id:string,c:Cmd,now:number){
 const list=r.players
 let p=list.find(v=>v.id===id)
 const beforeEnd=r.end
 if(r.start && !r.end && now>=r.start+r.duration*1000)r.end=r.start+r.duration*1000
 if(c.type==='join'&&!p){
 requireRule(!r.start&&!r.locked&&list.length<10&&r.mode!==3,'Room full, locked or playing')
 requireRule(!list.some(v=>v.name.toLowerCase()===c.name.toLowerCase()),'Choose another nickname')
 p=pilot(id,c,list.filter(v=>v.team===0).length>list.length/2?1:0,now)
 list.push(p)
 }
 if(!p)throw Error('Join the room again')
 if(c.type==='sync'){
 const host=list.find(v=>v.id===r.host)
 const needsHost=!host||now-host.seen>30000
 if(now-p.seen<9000&&!needsHost&&beforeEnd===r.end)return
 p.seen=now
 if(needsHost)r.host=list.find(v=>now-v.seen<30000)?.id??id
 r.rev++
 return
 }
 if(c.seq<p.seq || c.seq===p.seq&&c.type!=='join')return
 p.seq=c.seq;p.seen=now
 const host=list.find(v=>v.id===r.host)
 if(!host||now-host.seen>30000)r.host=list.find(v=>now-v.seen<30000)?.id??id
 const admin=r.host===id
 if(c.type==='leave'||c.type==='kick'){
 requireRule(c.type==='leave'||admin,'Host only')
 r.players=list.filter(v=>v.id!==(c.type==='leave'?id:c.target))
 if(!r.players.some(v=>v.id===r.host))r.host=r.players[0]?.id??''
 }else if(c.type==='lock'){requireRule(admin,'Host only');r.locked=!r.locked}
 else if(c.type==='ready'||c.type==='team'){
 requireRule(!r.start,'Match started')
 if(c.type==='team'){requireRule(list.filter(v=>v.team!==p.team).length<5,'Team full');p.team=1-p.team}
 else p.ready=!p.ready
 }else if(c.type==='start'){
 requireRule(admin&&!r.start&&list.length>=(r.mode===3?1:2)&&list.every(v=>v.ready),'Everyone must be ready')
 requireRule(r.mode===0||r.mode===3||new Set(list.map(v=>v.team)).size===2,'Fill both teams')
 r.start=now+3000
 }else if(c.type==='rematch'){
 requireRule(r.end,'Finish first')
 p.ready=false
 if(list.every(v=>!v.ready)){
 r.start=r.end=r.boss=r.bossHits=r.bossSince=0;r.round++;r.teams=[0,0];r.node=-1
 r.players=list.map(v=>pilot(v.id,{...c,...v},v.team,v.seen))
 }
 }else if(['pulse','power','switch'].includes(c.type)){
 requireRule(r.start&&now>=r.start&&!r.end&&now>=p.until,'Wait for play')
 if(c.type==='switch'){[p.gear,p.second]=[p.second,p.gear]}
 if(c.type==='power'){
 requireRule(now>=p.cool,'Ability cooling')
 p.cool=now+16000;p.active=now+5000
 if(p.power===1)p.energy=8
 if(p.power===5||p.power===9)for(const v of list)if(v.id===id||r.mode!==0&&v.team===p.team){if(p.power===5)v.hp=5;else v.energy=8}
 }
 if(c.type==='pulse'){
 requireRule(now>=p.next,'Charging')
 p.shots++;p.next=now+180+25*p.gear
 const boosted=p.active>now
 if(!(boosted&&p.power===4)&&!--p.energy){p.energy=8;p.next=now+1200+90*p.gear}
 // Validate against a bounded past projection while keeping cooldowns and
 // match authority on server time. Never rewind across a new encounter.
 const earliest=Math.max(r.start,r.mode===3?r.bossSince||0:0,now-850)
 const sampled=Math.min(now,Math.max(earliest,c.aimAt??now))
 const target=targets(r,sampled).find(v=>v.id===c.target)
 const rival=list.find(v=>v.id===c.target)
 const node=Math.floor((now-r.start)/4000)
 let hit=target?.open&&Math.hypot(target.x-c.x,target.y-c.y)<target.radius+(boosted&&p.power===6?7:0)
 if(r.mode===2){hit=hit&&node===Math.floor((sampled-r.start)/4000)&&node!==r.node;if(hit)r.node=node}
 if(rival){
 hit=hit&&rival!==p&&rival.until<=now&&(!r.mode||rival.team!==p.team)
 if(hit&&rival.active>now&&[0,3,8].includes(rival.power)){if(rival.power===8)p.next=now+1500;hit=false}
 if(hit&&!--rival.hp){rival.hp=3;rival.until=now+3000}
 }
 if(hit){
 p.hits++;p.combo++
 const points=(boosted&&p.power===2?2:1)*(r.mode===3?Math.min(5,1+Math.floor(p.combo/4)):1)
 p.score+=points
 if(r.mode===3){
 const encounter=encounters[r.boss%encounters.length]
 r.bossHits=(r.bossHits??0)+1
 if(r.bossHits>=encounter.hits){
 p.score+=encounter.reward
 r.boss++;r.bossHits=0;r.bossSince=now
 if(r.boss===encounters.length)r.end=now
 }
 }
 if(r.mode===1||r.mode===2)r.teams[p.team]+=points
 if(r.mode!==3&&(r.mode===0?p.score:r.teams[p.team])>=r.limit)r.end=now
 }else if(!(boosted&&p.power===7))p.combo=0
 }
 }
 r.rev++
}
