import {useEffect,useState,useRef} from 'react'
export function useTilt(enabled:boolean){
 const [active,set]=useState(false)
 const zero=useRef<number|null>(null)
 const [shift,move]=useState(0)
 async function toggle(){
 if(active){set(false);return}
 try{
 const api=DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>}
 if(api.requestPermission&&await api.requestPermission()!=='granted')return
 zero.current=null;set(true)
 }catch{set(false)}
 }
 useEffect(()=>{
 if(!active||!enabled){move(0);return}
 function read(e:DeviceOrientationEvent){
 if(e.alpha===null||document.hidden)return
 zero.current??=e.alpha
 const angle=(e.alpha-zero.current+540)%360-180
 move(prev=>.8*prev+.2*Math.max(-7,Math.min(7,angle*.4)))
 }
 function reset(){zero.current=null}
 window.addEventListener('deviceorientation',read)
 window.addEventListener('orientationchange',reset)
 return ()=>{window.removeEventListener('deviceorientation',read);window.removeEventListener('orientationchange',reset)}
 },[active,enabled])
 return {shift,active,toggle,recenter:()=>{zero.current=null}}
}
