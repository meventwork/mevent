// Browser-only diagnostics. No chain authentication is inferred from these results.
const MAX_INPUT = 256 * 1024;
const MAX_EVENTS = 2000;
const MAX_U64 = (1n << 64n) - 1n;

export function parseEvents(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > MAX_INPUT) throw new Error('Input exceeds 256 KiB.');
  const events = JSON.parse(text);
  if (!Array.isArray(events) || events.length > MAX_EVENTS) throw new Error('Expected an array of at most 2,000 events.');
  return events.map(e => {
    if (!e || typeof e.id !== 'string' || !e.id.trim() || e.id.length > 200 || typeof e.payload !== 'string' || e.payload.length > 8192) throw new Error('Each event requires a string id and string payload within the API limits.');
    return { id: e.id, payload: e.payload };
  });
}

export function compareDatasets(referenceText, observedText) {
  const reference = parseEvents(referenceText);
  const observed = parseEvents(observedText);
  const expected = new Map(), seen = new Set();
  const missing = [], duplicates = [], conflicts = [], unexpected = [], referenceDuplicates = [];
  for (const e of reference) {
    if (expected.has(e.id)) referenceDuplicates.push(e.id);
    expected.set(e.id, e.payload);
  }
  for (const e of observed) {
    if (seen.has(e.id)) duplicates.push(e.id);
    seen.add(e.id);
    if (!expected.has(e.id)) unexpected.push(e.id);
    else if (expected.get(e.id) !== e.payload) conflicts.push(e.id);
  }
  for (const id of expected.keys()) if (!seen.has(id)) missing.push(id);
  return { mode: 'caller_supplied_reference', authenticated: false, referenceCount: reference.length, observedCount: observed.length, consistent: ![missing, duplicates, conflicts, unexpected, referenceDuplicates].some(a => a.length), missing, duplicates, conflicts, unexpected, referenceDuplicates };
}

function height(value) {
  if (typeof value !== 'string' || !/^[0-9]{1,20}$/.test(value.trim())) throw new Error('Use unsigned decimal block heights.');
  const n = BigInt(value.trim());
  if (n > MAX_U64) throw new Error('Height exceeds uint64.');
  return n;
}

export function analyzeRange(firstText, lastText, observedText) {
  const first = height(firstText), last = height(lastText);
  if (first > last) throw new Error('Start must not exceed end.');
  if (typeof observedText !== 'string' || observedText.length > MAX_INPUT) throw new Error('Observed input is too large.');
  const values = observedText.trim() ? observedText.trim().split(/[\s,]+/) : [];
  if (values.length > 10000) throw new Error('At most 10,000 observed heights.');
  const seen = new Set(), duplicates = [], outside = [];
  for (const v of values) {
    const n = height(v);
    if (n < first || n > last) { outside.push(n.toString()); continue; }
    if (seen.has(n)) duplicates.push(n.toString());
    seen.add(n);
  }
  const ordered = [...seen].sort((a,b)=>a<b?-1:a>b?1:0);
  const gaps = [];
  let next = first;
  for (const n of ordered) {
    if (n > next) gaps.push({first:next.toString(),last:(n-1n).toString()});
    next = n + 1n;
  }
  if (next <= last) gaps.push({first:next.toString(),last:last.toString()});
  const total = last-first+1n;
  return {mode:'provided_block_heights',authenticated:false,expected:total.toString(),present:ordered.length,missing:(total-BigInt(ordered.length)).toString(),gaps,duplicates,outside};
}

export async function payloadDigest(text) {
  if (typeof text !== 'string') throw new Error('Expected text.');
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > MAX_INPUT) throw new Error('Payload exceeds 256 KiB.');
  if (!globalThis.crypto?.subtle) throw new Error('SHA-256 requires a secure browser context (HTTPS or localhost).');
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes));
  return {algorithm:'SHA-256',encoding:'UTF-8',bytes:bytes.length,digest:Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')};
}
