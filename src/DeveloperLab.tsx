import React,{useState,useRef} from 'react';
import {compareDatasets} from './workbench.mjs';
import './developer-lab.css';

const reference=[{id:'evt-1',payload:'transfer'},{id:'evt-2',payload:'swap'}];
const observed=[reference[0]];
const request=JSON.stringify({reference,observed});
const examples={
 API:{language:'SHELL / HTTP',repo:'mevent-api',code:"curl http://127.0.0.1:8787/v1/reconcile \\\n  -H 'Content-Type: application/json' \\\n  -d '"+request+"'",note:'Start mevent-api locally with npm start before running this command.'},
 SDK:{language:'JAVASCRIPT / NODE',repo:'mevent-sdk',code:"import { MeventClient } from './src/client.mjs';\n\nconst client = new MeventClient();\nconst reference = "+JSON.stringify(reference,null,2)+";\nconst observed = [reference[0]];\nconst result = await client.reconcile(reference, observed);\nconsole.log(result);",note:'Run inside the cloned mevent-sdk repository with the local API running.'},
 MCP:{language:'JSON / STDIO CONFIG',repo:'mevent-mcp',code:JSON.stringify({mcpServers:{mevent:{command:'node',args:['/absolute/path/to/mevent-mcp/src/main.mjs'],env:{MEVENT_API_URL:'http://127.0.0.1:8787'}}}},null,2),note:'Example MCP host configuration. Replace the absolute path and start the local API; host configuration format may vary.'}
} as const;
type Tab=keyof typeof examples;
export default function DeveloperLab(){
 const [tab,setTab]=useState<Tab>('API');
 const [result,setResult]=useState<ReturnType<typeof compareDatasets>|null>(null);
 const [copy,setCopy]=useState('');
 const codeRef=useRef<HTMLPreElement>(null);
 const item=examples[tab];
 const copyCode=async()=>{try{await navigator.clipboard.writeText(item.code);setCopy('Copied')}catch{const selection=window.getSelection();if(selection&&codeRef.current){const range=document.createRange();range.selectNodeContents(codeRef.current);selection.removeAllRanges();selection.addRange(range)}setCopy('Select and copy manually')}};
 return <div className="developer-lab">
  <div className="lab-heading"><div><p className="eyebrow">DEVELOPER LAB</p><h3>From event to integration.</h3></div><a className="pill ghost" href="https://github.com/meventwork/mevent-docs/blob/main/quickstart.md">Quickstart</a></div>
  <div className="lab-terminal">
   <div className="lab-toolbar"><div className="lab-tabs" role="group" aria-label="Integration examples">{(Object.keys(examples) as Tab[]).map(t=><button type="button" key={t} aria-pressed={tab===t} className={'pill ghost '+(tab===t?'lab-active':'')} onClick={()=>{setTab(t);setCopy('')}}>{t}</button>)}</div><span>{item.language}</span></div>
   <pre ref={codeRef} className="lab-code"><code>{item.code}</code></pre>
   <div className="lab-actions"><button className="pill ghost" onClick={copyCode}>Copy code</button><a className="pill ghost" href={'https://github.com/meventwork/'+item.repo}>Repository</a><span role="status">{copy}</span></div>
   <p className="lab-note">{item.note}</p>
  </div>
  <div className="lab-execution"><div><p className="eyebrow">LOCAL EXECUTION / BROWSER</p><h3>Test the event pair.</h3><p>Run the example against the browser reconciliation model. No network request or hosted API is involved.</p><button type="button" className="pill light" onClick={()=>setResult(compareDatasets(JSON.stringify(reference),JSON.stringify(observed)))}>Run local example</button></div><div className="lab-output" aria-live="polite">{result?<><div className="lab-result-line"><span className="bad">{result.missing.length} missing event</span><span>REFERENCE / {result.referenceCount}</span></div><pre>{JSON.stringify(result,null,2)}</pre></>:<><div className="lab-result-line"><span>OUTPUT</span><span>READY</span></div><p>Run the example to inspect the discrepancy report.</p></>}</div></div>
 </div>
}
