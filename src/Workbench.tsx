import React, { useState } from 'react';
import {compareDatasets, analyzeRange, payloadDigest, auditBlockLinks} from './workbench.mjs';

const samples = [
  {id:'evt-1',payload:'transfer'},
  {id:'evt-2',payload:'swap'},
  {id:'evt-3',payload:'approval'}
];
const tools = [
  {name:'Dataset Compare',number:'01',description:'Reconcile two event sets and identify discrepancies.'},
  {name:'Range Analyzer',number:'02',description:'Find missing block intervals and plan recovery.'},
  {name:'Payload Digest',number:'03',description:'Compute a reproducible SHA-256 fingerprint locally.'},
  {name:'Block Link Audit',number:'04',description:'Inspect parent hashes, gaps and competing block headers.'}
] as const;
type Tool = typeof tools[number]['name'];
type Result = Record<string, unknown>;
export default function Workbench(){
  const [tool,setTool]=useState<Tool>('Dataset Compare');
  const [reference,setReference]=useState(JSON.stringify(samples,null,2));
  const [observed,setObserved]=useState(JSON.stringify([samples[0],samples[2]],null,2));
  const [first,setFirst]=useState('4200');
  const [last,setLast]=useState('4210');
  const [heights,setHeights]=useState('4200, 4201, 4204, 4205, 4208, 4210');
  const [headers,setHeaders]=useState("[\n  {\n    \"number\": \"4200\",\n    \"hash\": \"0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\n    \"parentHash\": \"0x0000000000000000000000000000000000000000000000000000000000000000\"\n  },\n  {\n    \"number\": \"4201\",\n    \"hash\": \"0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\n    \"parentHash\": \"0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\"\n  },\n  {\n    \"number\": \"4202\",\n    \"hash\": \"0xcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc\",\n    \"parentHash\": \"0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff\"\n  }\n]");
  const [payload,setPayload]=useState('Every Event. Accounted For.');
  const [result,setResult]=useState<Result|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const reset=()=>{setResult(null);setError('')};
  const run=async()=>{
    setBusy(true);reset();
    try {
      if(tool==='Dataset Compare')setResult(compareDatasets(reference,observed));
      else if(tool==='Range Analyzer')setResult(analyzeRange(first,last,heights));
      else if(tool==='Block Link Audit')setResult(auditBlockLinks(headers));
      else setResult(await payloadDigest(payload));
    } catch(e){setError(e instanceof Error?e.message:'Analysis failed.')}
    finally{setBusy(false)}
  };
  const save=()=>{
    if(!result)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='mevent-'+tool.toLowerCase().replaceAll(' ','-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const field=(label:string,value:string,change:(s:string)=>void,rows:number)=> <label className="workbench-field"><span>{label}</span><textarea value={value} rows={rows} disabled={busy} spellCheck={false} onChange={e=>{change(e.target.value);reset()}}/></label>;
  return <section id="tools" className="intro workbench">
    <p className="eyebrow">04 / EVENT WORKBENCH</p>
    <h2>Inspect the data.<br/>Find what's missing.</h2>
    <p>Independent utilities for event diagnostics. Bring your own data or start with a sample. Everything runs in your browser.</p>
    <div className="workbench-tools" role="group" aria-label="Workbench tools">{tools.map(t=><button type="button" key={t.name} className={'workbench-choice '+(tool===t.name?'active':'')} aria-pressed={tool===t.name} disabled={busy} onClick={()=>{setTool(t.name);reset()}}><small>{t.number}</small><strong>{t.name}</strong><span>{t.description}</span></button>)}</div>
    <div className="workspace workbench-shell"><div className="workspace-body">
      <h3>{tool}</h3>
      {tool==='Dataset Compare'?<><p>Paste JSON arrays of objects with string id and payload. The reference is supplied by you and is not authenticated.</p><div className="workbench-inputs">{field('Reference JSON',reference,setReference,8)}{field('Observed JSON',observed,setObserved,8)}</div></>:tool==='Range Analyzer'?<><p>Enter an inclusive block range and observed heights. Missing intervals are returned without expanding large ranges. This does not prove canonical chain coverage.</p><div className="workbench-inputs">{field('First block',first,setFirst,1)}{field('Last block',last,setLast,1)}</div>{field('Observed block heights',heights,setHeights,3)}</>:tool==='Block Link Audit'?<><p>Paste an array of headers with number (decimal string or hexadecimal quantity), hash and parentHash. Checks supplied structural links only; does not authenticate headers or choose a canonical fork.</p>{field('Block headers JSON',headers,setHeaders,10)}</>:<><p>Hash the exact UTF-8 input using browser Web Crypto. This is a payload fingerprint, not an Ethereum receipt proof.</p>{field('Payload text',payload,setPayload,5)}</>}
      <div className="workbench-actions"><button type="button" className="pill light" disabled={busy} onClick={run}>{busy?'Running…':'Run analysis'}</button><button type="button" className="pill ghost" disabled={busy||!result} onClick={save}>Export result</button></div>
      <div aria-live="polite" className="workbench-result">{error?<p role="alert" className="bad">{error}</p>:result?<><p className="eyebrow">ANALYSIS RESULT</p>{tool==='Dataset Compare'?<div className="workbench-metrics">{['missing','duplicates','conflicts','unexpected','referenceDuplicates'].map(k=><div key={k}><small>{k==='referenceDuplicates'?'Reference duplicates':k}</small><strong>{(result[k] as unknown[]).length}</strong></div>)}</div>:tool==='Range Analyzer'?<div className="workbench-metrics">{['expected','present','missing'].map(k=><div key={k}><small>{k}</small><strong>{String(result[k])}</strong></div>)}</div>:tool==='Block Link Audit'?<div className="workbench-metrics">{['checkedLinks','brokenLinks','gaps','forks'].map(k=><div key={k}><small>{k.replace(/([A-Z])/g,' $1')}</small><strong>{Array.isArray(result[k])?(result[k] as unknown[]).length:String(result[k])}</strong></div>)}</div>:null}<pre>{JSON.stringify(result,null,2)}</pre></>:<p className="workbench-empty">Results will appear here after analysis.</p>}</div>
    </div></div>
  </section>;
}
