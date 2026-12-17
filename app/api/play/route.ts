import {neon} from '@neondatabase/serverless'
import {randomBytes,createHash} from 'node:crypto'
import {command,room,act,type Room} from '../../../engine'
import {upgradeWebSocket} from '@vercel/functions'
const db=()=>neon(process.env.DATABASE_URL!)
function identity(req:Request){
 const key=req.headers.get('cookie')?.match(/(?:^|; )rush=([a-f0-9]{64})(?:;|$)/)?.[1]??randomBytes(32).toString('hex')
 return {key,id:createHash('sha256').update(key).digest('hex').slice(0,24)}
}
async function read(code:string){
 const sql=db()
 const [row]=await sql`select body from rush_rooms where code=${code} and expires>now()`
 if(!row)throw Error('Room expired or missing')
 return row.body as Room
}
async function save(code:string,state:Room,revision:number){
 const sql=db()
 const rows=await sql`update rush_rooms set body=${JSON.stringify(state)}::jsonb,rev=${state.rev},expires=now()+interval '2 hours' where code=${code} and rev=${revision} and expires>now() returning rev`
 return rows.length>0
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))return new Response(null,{status:403})
 const {key,id}=identity(req)
 try{
 const c=command.parse(await req.json())
 const sql=db()
 const code=c.type==='create'?randomBytes(3).toString('hex').toUpperCase():c.code!
 const reply=(state:Room)=>Response.json({state,code,id,time:Date.now()},{headers:{'Set-Cookie':'rush='+key+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400'+(req.url.startsWith('https')?'; Secure':'')}})
 if(c.type==='create'){
 const state=room(id,c,Date.now())
 await sql`delete from rush_rooms where expires<now()`
 await sql`insert into rush_rooms values(${code},0,${JSON.stringify(state)}::jsonb,now()+interval '2 hours')`
 return reply(state)
 }
 for(let i=0;i<20;i++){
 const state=await read(code)
 const rev=state.rev
 act(state,id,c,Date.now())
 if(rev===state.rev)return reply(state)
 if(await save(code,state,rev))return reply(state)
 }
 throw Error('Room busy, retry')
 }catch(e){return Response.json({error:e instanceof Error&&e.message.length<60?e.message:'Could not process move'},{status:400})}
}
export async function GET(req:Request){
 const url=new URL(req.url)
 if(req.headers.get('origin')!==url.origin||req.headers.get('upgrade')!=='websocket')return new Response(null,{status:403})
 const code=url.searchParams.get('code')||''
 if(!/^[A-F0-9]{6}$/.test(code))return new Response(null,{status:400})
 const {id}=identity(req)
 return upgradeWebSocket(ws=>{
 let rev=-1,timer:ReturnType<typeof setTimeout>
 const sync=command.parse({type:'sync',seq:1})
 ws.on('close',()=>clearTimeout(timer))
 async function send(){
 if(ws.readyState!==1)return
 try{
 const state=await read(code)
 if(!state.players.some(p=>p.id===id))return ws.close()
 const original=state.rev
 act(state,id,sync,Date.now())
 if(state.rev!==original&&!(await save(code,state,original))){
 timer=setTimeout(send,350)
 return
 }
 if(state.rev!==rev){ws.send(JSON.stringify({state,code,id,time:Date.now()}));rev=state.rev}
 timer=setTimeout(send,state.start&&!state.end?650:1600)
 }catch{ws.close()}
 }
 void send()
 },{maxPayload:512})
}
