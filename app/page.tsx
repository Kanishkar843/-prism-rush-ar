'use client'
import {useEffect,useRef,useState} from 'react'
import {modes,gear,powers,targets,type Room} from '../engine'
import {encounters} from '../encounters'
import QRCode from 'qrcode'
import Prism from './Prism'
import {useTilt} from './useTilt'
import {useCamera} from './useCamera'
import {InviteScanner} from './InviteScanner'
import {PlatformControls} from './PlatformControls'
type Session={code:string,id:string,state:Room,time:number}
export default function Game(){
 const [session,set]=useState<Session|null>(null)
 const [mode,choose]=useState(3),[name,nick]=useState(''),[code,enter]=useState(''),[msg,say]=useState('')
 const [device,equip]=useState(0),[power,select]=useState(0),[duration,clock]=useState(60)
 const [now,tick]=useState(0),[image,qr]=useState(''),[sound,mute]=useState(true),[best,record]=useState(0)
 const [camera,show]=useState(false),[connected,status]=useState(false)
 const audio=useRef<AudioContext|null>(null)
 const [scanning,scan]=useState(false),[resolution,setResolution]=useState(720)
 const offset=useRef(0),seq=useRef(0),current=useRef<Session|null>(null)
 const sendRef=useRef<typeof send | null>(null)
 const [latency,setLatency]=useState<number|null>(null)
 const r=session?.state,p=r?.players.find(v=>v.id===session?.id)
 const feed=useCamera(camera&&!!r?.start&&!r.end,resolution)
 const host=r?.host===session?.id
 const [sensitivity,setSensitivity]=useState(1)
 const tilt=useTilt(!!r?.start&&!r.end,sensitivity)
 const link=session?location.origin+'/?room='+session.code:''
 function tone(f:number){
 if(!sound||!window.AudioContext)return
 const ctx=audio.current??=new AudioContext(),o=ctx.createOscillator(),g=ctx.createGain()
 o.frequency.value=f;g.gain.value=.07;g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.17)
 o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.18)
 }
 function accept(s:Session){
 if(current.current?.code===s.code&&current.current.state.rev>s.state.rev)return
 offset.current=s.time-Date.now();current.current=s;set(s);sessionStorage.room=s.code
 }
 async function send(type:string,target='',x=0,y=0,aimAt?:number){
 const before=current.current
 const number=seq.current=Math.max(Date.now(),seq.current+1)
 const started=Date.now()
 if(type!=='sync'){tone(type==='pulse'?300+device*60:650);say('')}
 try{
 const res=await fetch('/api/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type,target,x,y,aimAt,seq:number,name:name.trim()||'Pilot',mode,duration,gear:device,second:(device+1)%8,power,code:before?.code||code||undefined})})
 const data=await res.json()
 if(!res.ok)throw Error(data.error)
 if(type==='leave'){exit();return}
 if(before&&!current.current)return
 accept(data)
 const elapsed=Date.now()-started
 offset.current=data.time-started-Math.round(elapsed/2)
 setLatency(elapsed)
 if(type==='create'||type==='join')localStorage.nickname=name
 }catch(e){say(e instanceof Error?e.message:'Connection interrupted')}
 }
 sendRef.current=send
 function exit(){current.current=null;set(null);show(false);sessionStorage.removeItem('room');history.replaceState({},'','/')}
 useEffect(()=>{
 nick(localStorage.nickname||'');record(Number(localStorage.best||0))
 const invite=new URLSearchParams(location.search).get('room')
 if(invite){enter(invite);choose(0)}
 else if(/^[A-F0-9]{6}$/.test(sessionStorage.room||'')){
 const code=sessionStorage.room
 enter(code);choose(0)
 const seqNumber=seq.current=Date.now()
 void fetch('/api/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'sync',code,seq:seqNumber})})
 .then(async res=>{if(res.ok&&!current.current&&sessionStorage.room===code)accept(await res.json())})
 .catch(()=>{})
 }
 },[])
 useEffect(()=>{
 if(!session)return
 let alive=true,ws:WebSocket,timer:number,poll:number,delay=1000,live=false
 status(false)
 QRCode.toDataURL(link).then(qr)
 function connect(){
 ws=new WebSocket(location.origin.replace('http','ws')+'/api/play?code='+session!.code)
 ws.onmessage=e=>{if(alive){accept(JSON.parse(e.data));if(!live){live=true;schedule()}status(true);delay=1000}}
 ws.onclose=()=>{if(alive){live=false;status(false);schedule();timer=window.setTimeout(connect,delay);delay=Math.min(15000,delay*2)}}
 }
 function schedule(){
 clearTimeout(poll)
 poll=window.setTimeout(async()=>{if(!document.hidden)await sendRef.current?.('sync');if(alive)schedule()},live?12000:2000)
 }
 function resume(){if(!document.hidden)void sendRef.current?.('sync')}
 connect()
 schedule()
 document.addEventListener('visibilitychange',resume)
 return ()=>{alive=false;clearTimeout(timer);clearTimeout(poll);document.removeEventListener('visibilitychange',resume);ws.close()}
 },[session?.code])
 useEffect(()=>{
 if(!r?.start||r.end)return
 let frame=0,last=0
 function draw(t:number){if(t-last>32){tick(Date.now()+offset.current);last=t}frame=requestAnimationFrame(draw)}
 frame=requestAnimationFrame(draw)
 const timer=setTimeout(()=>send('sync'),Math.max(0,r.start+r.duration*1000-Date.now()-offset.current)+100)
 return ()=>{cancelAnimationFrame(frame);clearTimeout(timer)}
 },[r?.start,r?.end])
 useEffect(()=>{
 if(!r?.end||!p)return
 show(false);tone(880)
 if(r.mode===3&&p.score>best){localStorage.best=String(p.score);record(p.score)}
 },[r?.end])
 const remaining=r?Math.max(0,Math.ceil((r.start+r.duration*1000-now)/1000)):0
 const sorted=r?[...r.players].sort((a,b)=>b.score-a.score):[]
 const encounter=encounters[(r?.boss??0)%encounters.length]
 return <main className={r?.start&&!r.end?'active-arena':undefined}>
 <header><strong>◭ PRISM <i>RUSH</i> / AR</strong><button onClick={()=>mute(!sound)}>{sound?'Sound on':'Muted'}</button></header>
 {msg&&<p role="alert">{msg}</p>}
 {!r?<section>
 <div className="crystal"><Prism index={device}/></div>
 <small>STATIONARY LIGHT SPORT · 1–10</small>
 <h1>Choose your arena</h1>
 <div className="modes">{modes.map((m,i)=><button key={m} aria-pressed={mode===i} onClick={()=>choose(i)}>{m}<small>{['Free for all','5 vs 5','Capture nodes','Solo waves'][i]}</small></button>)}</div>
 <label>Call sign<input maxLength={16} value={name} placeholder="Pilot" onChange={e=>nick(e.target.value)}/></label>
 <div className="row"><label>Emitter<select value={device} onChange={e=>equip(+e.target.value)}>{gear.map((g,i)=><option key={g} value={i}>{g}</option>)}</select></label>
 <label>Ability<select value={power} onChange={e=>select(+e.target.value)}>{powers.map((g,i)=><option key={g} value={i}>{g}</option>)}</select></label></div>
 <label>Time<select value={duration} onChange={e=>clock(+e.target.value)}>{[30,60,120,180].map(n=><option key={n} value={n}>{n} seconds</option>)}</select></label>
 <button className="go" onClick={()=>send('create')}>{mode===3?'Start solo challenge':'Create private room'}</button>
 <div className="row"><input aria-label="Invitation code" placeholder="Room code" value={code} maxLength={6} onChange={e=>enter(e.target.value.toUpperCase())}/><button disabled={code.length!==6} onClick={()=>send('join')}>Join room</button></div>
 {!scanning?<button onClick={()=>scan(true)}>Scan invitation</button>:<InviteScanner close={()=>scan(false)} accept={code=>{enter(code);scan(false)}}/>}
 <p>Solo best · {best} points</p></section>:p&&session?<>
 <div className="row"><h2>{modes[r.mode]}</h2><small>{connected?'Live':'Syncing'} · {session.code}{latency===null?'':' · '+latency+' ms'}</small></div>
 {!r.start?<section>
 {r.mode!==3&&<><div className="row">{image&&<img src={image} width="110" alt="Room invitation"/>}<button onClick={async()=>{try{if(navigator.share)await navigator.share({url:link});else{await navigator.clipboard.writeText(link);say('Link copied')}}catch{say(link)}}}>Share invitation</button></div>
 {r.players.map(v=><div className="row" key={v.id}><span>{v.team?'◆':'●'} {v.name} {v.id===r.host?'· host':''}</span>{v.ready?'Ready':'Waiting'}{host&&v.id!==p.id&&<button onClick={()=>send('kick',v.id)}>Remove</button>}</div>)}
 {host&&<button onClick={()=>send('lock')}>{r.locked?'Unlock':'Lock'} room</button>}
 {r.mode!==0&&<button onClick={()=>send('team')}>Switch team</button>}</>}
 <p>Stay still in a clear area. Tap virtual {r.mode===2?'nodes once per four seconds':r.mode===3?'crystals to build a combo':'opposing emblems to tag them'}. Camera images stay on this device. No physical tracking.</p>
 <button onClick={()=>show(!camera)}>{camera?'Stop camera':'Enable camera overlay'}</button>
 {camera&&<label>Camera resolution<select value={resolution} onChange={e=>setResolution(+e.target.value)}><option value={480}>480p</option><option value={720}>720p</option><option value={1080}>1080p</option></select></label>}
 <button onClick={tilt.toggle}>{tilt.active?'Disable motion':'Enable motion'}</button>
 <label>Motion sensitivity<input type="range" min=".5" max="2" step=".25" value={sensitivity} onChange={e=>setSensitivity(+e.target.value)}/></label>
 <small>Motion · {tilt.quality}</small>
 <button onClick={()=>send('ready')}>{p.ready?'Unready':'Ready up'}</button>
 {host&&<button className="go" onClick={()=>send('start')}>Launch match</button>}</section>:r.end?<section><h1>{r.mode===3?'Run complete':r.mode===0?sorted.filter(v=>v.score===sorted[0].score).map(v=>v.name).join(' + ')+' on top':r.teams[0]===r.teams[1]?'Draw':r.teams[0]>r.teams[1]?'● wins':'◆ wins'}</h1>
 {sorted.map(v=><p key={v.id}>{v.name} · {v.score} pts · {Math.round(100*v.hits/(v.shots||1))}% accuracy</p>)}
 <button className="go" disabled={!p.ready} onClick={()=>send('rematch')}>{p.ready?'Vote rematch':'Vote recorded'}</button></section>:<>
 <div className="row"><strong>{remaining}s · {p.score} pts</strong>{r.mode===1||r.mode===2?r.teams.join(' / '):'Combo '+p.combo}<span>◈ {p.energy} · ♥ {p.hp}</span></div>
 <div className="field" onClick={()=>send('pulse')}>
 {camera&&<video ref={feed.video} autoPlay muted playsInline/>}
 {now<r.start||now<p.until?<h1>{now<r.start?Math.min(3,Math.ceil((r.start-now)/1000)):'Restoring shield'}</h1>:targets(r,now).map(t=>{
 const v=r.players.find(a=>a.id===t.id)
 if(v&&(v.id===p.id||r.mode!==0&&v.team===p.team))return null
 return <button key={t.id} className="orb" aria-disabled={!t.open} style={{left:(t.x+tilt.aim.x)+'%',top:(t.y+tilt.aim.y)+'%',rotate:tilt.aim.roll+'rad',color:r.mode===3?encounter.color:v?.team?'#ff9055':'#5affdf',opacity:t.open?1:.45}} onClick={e=>{e.stopPropagation();if(t.open)send('pulse',t.id,t.x,t.y,now)}}>{v?.name??(r.mode===2?'Relay':t.open?t.id:'Shielded')}</button>
 })}
 </div>
 {camera&&feed.status!=='Camera active'&&<div className="row"><small>{feed.status}</small><button onClick={feed.restart}>Retry camera</button></div>}
 <div className="row"><button onClick={()=>send('switch')}>{gear[p.gear]} ⇄</button><button disabled={now<p.cool} onClick={()=>send('power')}>{powers[p.power]} {p.cool>now?Math.ceil((p.cool-now)/1000):''}</button></div>
 {tilt.active&&<><button onClick={tilt.recenter}>Recenter</button><small>{tilt.quality}</small></>}
 {r.mode===3&&<div className="row"><div><small>Wave {r.boss+1} · {encounter.name}</small><small>{encounter.cue}</small></div><progress aria-label="Boss shield remaining" max={encounter.hits} value={encounter.hits-(r.bossHits??0)}/></div>}</>}
 <button onClick={()=>send('leave')}>Leave room</button></>:<button onClick={exit}>Return to menu</button>}
 <PlatformControls playing={!!r?.start&&!r.end}/>
 </main>
}
