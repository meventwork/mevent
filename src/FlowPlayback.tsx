import React,{useEffect,useRef,useState} from 'react';
import {playbackFrame,FRAME_COUNT} from './playback.mjs';
import './playback.css';
export default function FlowPlayback(){
 const [step,setStep]=useState(0);
 const [enabled,setEnabled]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [visible,setVisible]=useState(false);
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const node=host.current;if(!node)return;
  if(!('IntersectionObserver' in window)){setVisible(true);return}
  const observer=new IntersectionObserver(([e])=>setVisible(e.isIntersecting),{threshold:0.05});
  observer.observe(node);return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  const m=window.matchMedia('(prefers-reduced-motion: reduce)');
  const change=()=>{if(m.matches)setEnabled(false)};
  m.addEventListener('change',change);return()=>m.removeEventListener('change',change);
 },[]);
 useEffect(()=>{
  if(!enabled||!visible)return;
  let timer:number|undefined;
  const schedule=()=>{window.clearInterval(timer);if(!document.hidden)timer=window.setInterval(()=>setStep(s=>(s+1)%FRAME_COUNT),850)};
  schedule();document.addEventListener('visibilitychange',schedule);
  return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',schedule)};
 },[enabled,visible]);
 const frame=playbackFrame(step);
 return <div ref={host} className="playback" aria-label="Automatic sample replay">
  <div className="playback-top"><div><p className="eyebrow">AUTOMATED SAMPLE REPLAY</p><h3>Watch continuity unfold.</h3></div><button type="button" className="pill ghost" aria-pressed={enabled} onClick={()=>setEnabled(v=>!v)}>Auto replay {enabled?'on':'off'}</button></div>
  <div className="playback-visual">
   <div className="playback-radar" aria-hidden="true"><div className="radar-orbit orbit-one"/><div className="radar-orbit orbit-two"/><div className="radar-orbit orbit-three"/><div className="radar-sweep"/>{Array.from({length:18},(_,i)=><i key={i} className={'radar-point '+frame.states[i]} style={{'--angle':(i*20)+'deg'} as React.CSSProperties}/>)}<div className="radar-core"><strong>{String(frame.received).padStart(2,'0')}</strong><small>RECEIVED</small></div></div>
   <div className="playback-feed"><div className="playback-phase"><span className="flow-indicator"><i/> {frame.phase}</span><span>{String(frame.frame+1).padStart(2,'0')} / {FRAME_COUNT}</span></div><div className="playback-bars" aria-label="Sample event states">{frame.states.map((s,i)=><div key={i} className={'playback-bar '+s} style={{'--bar-height':(30+((i*19)%65))+'%'} as React.CSSProperties} title={'EVT-'+(1001+i)+': '+s}><i/></div>)}</div><div className="playback-track"><i style={{width:((frame.frame+1)/FRAME_COUNT*100)+'%'}}/></div><div className="playback-numbers"><div><small>Inspected</small><strong>{frame.inspected}</strong></div><div><small>Missing</small><strong className={frame.missing?'bad':'good'} data-testid="replay-missing">{frame.missing}</strong></div><div><small>Recovered</small><strong>{frame.recovered}</strong></div></div></div>
  </div>
  <div className="playback-bottom"><span>Illustrative cycle · separate from manual Studio controls</span><button className="pill ghost" type="button" onClick={()=>{setEnabled(false);setStep(s=>(s+1)%FRAME_COUNT)}}>Next step</button></div>
 </div>
}
