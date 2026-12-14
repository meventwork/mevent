import React,{useState} from 'react';
import FlowPlayback from './FlowPlayback';

type Event={id:number;kind:string;block:number;payload:string};
type Props={reference:Event[];observed:Event[];onScenario:(mode:string)=>void;onRecover:()=>void};
const describe=(expected:Event,actual:Event[])=>{
  const matches=actual.filter(e=>e.id===expected.id);
  if(!matches.length)return 'Missing';
  if(matches.some(e=>e.kind!==expected.kind||e.block!==expected.block||e.payload!==expected.payload))return 'Conflict';
  return matches.length>1?'Duplicate':'Matched';
};
export default function EventFlow({reference,observed,onScenario,onRecover}:Props){
  const [selected,setSelected]=useState(reference[0]?.id);
  const events=reference.map(e=>({...e,status:describe(e,observed)}));
  const current=events.find(e=>e.id===selected)||events[0];
  const actual=observed.filter(e=>e.id===current.id);
  const matched=events.filter(e=>e.status==='Matched').length;
  const missing=events.filter(e=>e.status==='Missing').length;
  const blocks=[...new Set(events.map(e=>e.block))];
  return <section id="event-flow" className="flow-section" aria-labelledby="flow-title">
    <div className="flow-intro"><p className="eyebrow">02 / CONTINUITY IN MOTION</p><h2 id="flow-title">Follow every event.</h2><p>Explore how an interruption changes the observed stream. Select any event, introduce an anomaly, or restore missing entries from the local reference.</p></div>
    <div className="flow-surface">
      <div className="flow-top"><span className="flow-indicator"><i/> INTERACTIVE SIMULATION</span><span>LOCAL REFERENCE / {reference.length} EVENTS</span></div>
      <div className="flow-stage"><div className="flow-ambient" aria-hidden="true"/>
        <svg className="flow-waves" viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="flow-gradient"><stop stopColor="#68dbe0" stopOpacity=".1"/><stop offset=".45" stopColor="#7fe2d6" stopOpacity=".85"/><stop offset="1" stopColor="#e4fafa" stopOpacity=".12"/></linearGradient></defs>
          {[0,1,2,3,4].map((i)=><g key={i}><path d={'M0 '+(45+i*30)+' C180 '+(45+i*30)+' 260 '+(185-i*20)+' 500 '+(110+i*5)+' S800 '+(40+i*30)+' 1000 '+(45+i*30)} fill="none" stroke="url(#flow-gradient)" strokeWidth="1"/><path className="flow-packet" style={{animationDelay:(-i*1.4)+'s'}} d={'M0 '+(45+i*30)+' C180 '+(45+i*30)+' 260 '+(185-i*20)+' 500 '+(110+i*5)+' S800 '+(40+i*30)+' 1000 '+(45+i*30)} fill="none" stroke="#c8fff6" strokeWidth="2" strokeLinecap="round" strokeDasharray="8 180"/></g>)}
        </svg>
        <div className="flow-stages">{[['01','Reference','Expected event set'],['02','Observe','Received records'],['03','Reconcile','Detect discrepancies'],['04','Recover','Restore missing entries']].map(([n,t,d])=><div key={n}><small>{n}</small><i style={{animationDelay:(Number(n)-1)*-.65+"s"}}/><strong>{t}</strong><span>{d}</span></div>)}</div>
      </div>
      <div className="flow-controls"><div className="flow-counts"><div><small>Matched</small><strong className="good" data-testid="flow-matched">{matched}</strong></div><div><small>Missing</small><strong className={missing?'bad':'good'} data-testid="flow-missing">{missing}</strong></div><div><small>Observed</small><strong>{observed.length}</strong></div></div><div className="flow-actions"><button className="pill ghost" onClick={()=>onScenario('gap')}>Interrupt sample</button><button className="pill ghost" onClick={()=>onScenario('conflict')}>Alter sample</button><button className="pill ghost" onClick={()=>onScenario('duplicate')}>Duplicate sample</button><button className="pill light" disabled={!missing} onClick={onRecover}>Restore sample gaps</button><button className="pill ghost" onClick={()=>onScenario('clean')}>Reset sample</button></div></div>
      <div className="flow-grid" role="group" aria-label="Sample events by block">{blocks.map(block=><div key={block} className="flow-block" style={{animationDelay:(blocks.indexOf(block)*-1.1)+"s"}}><small>BLOCK {block}</small>{events.filter(e=>e.block===block).map(e=><button className={'flow-event '+e.status.toLowerCase()} key={e.id} style={{'--event-delay':(events.findIndex(item=>item.id===e.id)*.32)+'s'} as React.CSSProperties} aria-label={'Event '+e.id+' '+e.status} aria-pressed={selected===e.id} onClick={()=>setSelected(e.id)}><i/><span>{e.id}</span><small>{e.kind}</small></button>)}</div>)}</div>
      <div className="flow-detail" aria-live="polite"><div><p className="eyebrow">SELECTED EVENT</p><h3>EVT-{current.id}</h3><span className={current.status==='Matched'?'good':'bad'}>{current.status}</span></div><div><small>Reference payload</small><code>{current.payload}</code></div><div><small>Observed payload</small>{actual.length?actual.map((e,i)=><code key={i}>{e.payload}</code>):<code>Not received</code>}</div><div><small>Block / event type</small><code>{current.block} / {current.kind}</code></div></div>
      <FlowPlayback/>
      <div className="flow-foot"><span><i className="legend-matched"/> Matched</span><span><i className="legend-anomaly"/> Anomaly</span><span>Sample only · no chain authentication</span></div>
    </div>
  </section>;
}
