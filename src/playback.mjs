// Deterministic, isolated sample playback; never a live network feed.
export const FRAME_COUNT=24;
export function playbackFrame(step, size=18){
  if(!Number.isSafeInteger(step)||step<0||size!==18)throw new RangeError('Expected a nonnegative step and the 18-event fixture');
  const frame=step%FRAME_COUNT;
  const skipped=[6,11];
  const inspected=Math.min(frame+1,18);
  const recovered=frame>=21?2:frame>=19?1:0;
  const missing=skipped.filter(i=>i<inspected).slice(recovered);
  const states=Array.from({length:size},(_,i)=>i>=inspected?'queued':missing.includes(i)?'gap':skipped.includes(i)?'recovered':'received');
  const received=states.filter(s=>s==='received'||s==='recovered').length;
  const phase=frame<6?'Receiving':frame<18?'Scanning':frame<19?'Gap detected':frame<21?'Recovering':frame<23?'Reconciled':'Cycle complete';
  return {frame,states,received,missing:missing.length,inspected,recovered,phase};
}
