'use client'
import {useRef,useEffect} from 'react'
// The renderer is optional. A CSS emblem remains when WebGL 2 is unavailable.
export default function Prism({index}:{index:number}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
 let stopped=false,dispose=()=>{}
 const canvas=ref.current!
 if(!canvas.getContext('webgl2'))return
 import('three').then(T=>{
 if(stopped)return
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,2,0.1,20)
 camera.position.z=4
 const core=new T.Mesh(new T.OctahedronGeometry(1.1),new T.MeshNormalMaterial({flatShading:true}))
 const halo=new T.Mesh(new T.TorusGeometry(1.29,.036,6,6+index),new T.MeshBasicMaterial({color:0x66ffd7}))
 scene.add(core,halo)
 renderer.setSize(280,140)
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const draw=(t:number)=>{
 if(document.hidden)return
 core.rotation.set(.4,t*.0008+index,.3)
 halo.rotation.set(1.1,.2,t*.0005)
 renderer.render(scene,camera)
 }
 draw(0)
 if(!reduced)renderer.setAnimationLoop(draw)
 dispose=()=>{renderer.setAnimationLoop(null);for(const m of [core,halo]){m.geometry.dispose();m.material.dispose()}renderer.dispose()}
 })
 return ()=>{stopped=true;dispose()}
 },[index])
 return <canvas ref={ref} aria-label="Emitter crystal" />
}
