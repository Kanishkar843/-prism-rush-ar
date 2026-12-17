'use client'

import {useEffect,useState} from 'react'

export function PlatformControls({ playing }: { playing: boolean }) {
  const [update,setUpdate]=useState<ServiceWorker|null>(null)
  const [fullscreen,setFullscreen]=useState(false)
  useEffect(()=>{
    setFullscreen(Boolean(document.fullscreenEnabled))
    if(!('serviceWorker' in navigator))return
    let registration:ServiceWorkerRegistration|undefined, active=true
    const listener=()=> {
      const candidate=registration?.installing
      candidate?.addEventListener('statechange',()=>{
        if(active&&candidate.state==='installed'&&navigator.serviceWorker.controller)setUpdate(candidate)
      })
    }
    void navigator.serviceWorker.register('/sw.js').then(result=>{
      if(!active)return
      registration=result
      if(result.waiting)setUpdate(result.waiting)
      result.addEventListener('updatefound',listener)
    }).catch(()=>{})
    return ()=>{active=false;registration?.removeEventListener('updatefound',listener)}
  },[])
  useEffect(()=>{
    if(!playing||!navigator.wakeLock)return
    let active=true,pending=false,lock:WakeLockSentinel|undefined
    async function acquire(){
      if(document.hidden||pending||lock&&!lock.released)return
      pending=true
      try{
        const next=await navigator.wakeLock.request('screen')
        if(active)lock=next
        else await next.release()
      }catch{}finally{pending=false}
    }
    void acquire()
    document.addEventListener('visibilitychange',acquire)
    return ()=>{active=false;document.removeEventListener('visibilitychange',acquire);void lock?.release()}
  },[playing])
  return <div className="row">
    {fullscreen&&playing&&<button onClick={()=>void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}>Toggle fullscreen</button>}
    {update&&!playing&&<button onClick={()=>{
      navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
      update.postMessage('activate-update')
    }}>Reload to update</button>}
  </div>
}
