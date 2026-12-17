import {createRequire} from 'node:module'
const ws=createRequire(import.meta.resolve('@vercel/functions'))('ws')
const base=process.argv[2]
const response=await fetch(base+'/api/play',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({type:'create',seq:1})})
const {code}=await response.json()
const socket=new ws(base.replace('https','wss')+'/api/play?code='+code,{origin:base,headers:{cookie:response.headers.get('set-cookie').split(';')[0]}})
socket.on('error',e=>{console.log(e.message);process.exit(1)})
socket.on('message',msg=>{if(JSON.parse(msg).code===code){console.log('received live room');socket.close();process.exit(0)}})
setTimeout(()=>process.exit(2),10000)
