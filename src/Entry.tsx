import React,{useEffect,useRef,useState} from 'react';
import './entry.css';

const KEY='mevent-entered-v1';
function visited(){try{return sessionStorage.getItem(KEY)==='1'}catch{return false}}
export default function Entry({children,logo}:{children:React.ReactNode;logo:string}){
 const [entered,setEntered]=useState(visited);
 const [ready,setReady]=useState(false);
 const [leaving,setLeaving]=useState(false);
 const enterButton=useRef<HTMLButtonElement>(null);
 const timer=useRef<number|undefined>(undefined);
 useEffect(()=>{
  if(entered)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const id=window.setTimeout(()=>setReady(true),reduced?0:1250);
  return()=>window.clearTimeout(id);
 },[entered]);
 useEffect(()=>{if(ready&&!entered)enterButton.current?.focus({preventScroll:true})},[ready,entered]);
 useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 const enter=()=>{
  if(!ready||leaving)return;
  try{sessionStorage.setItem(KEY,'1')}catch{}
  setLeaving(true);
  timer.current=window.setTimeout(()=>setEntered(true),window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:520);
 };
 if(entered)return <>{children}</>;
 return <main className={'entry-screen'+(ready?' entry-ready':'')+(leaving?' entry-leaving':'')} aria-labelledby="entry-title">
  <div className="entry-aura" aria-hidden="true"/><div className="entry-grain" aria-hidden="true"/>
  <div className="entry-top"><span>MEVENT</span><span>EVENT CONTINUITY</span></div>
  <div className="entry-center">
   <div className="entry-emblem"><div className="entry-ring" aria-hidden="true"/><img src={logo} alt="Mevent logo"/></div>
   <h1 id="entry-title">Every Event.<br/><span>Accounted For.</span></h1>
   <div className="entry-action">
    {ready?<button ref={enterButton} type="button" className="pill light entry-enter" onClick={enter} disabled={leaving}>Enter</button>:<div className="entry-loading" role="status"><span>Preparing experience</span><div><i/></div></div>}
   </div>
  </div>
  <div className="entry-bottom"><span>MEVENT / STUDIO</span><span>CONTINUITY IN MOTION</span></div>
 </main>;
}
