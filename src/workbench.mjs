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

// Structural linkage only: the supplied hashes are not recomputed or authenticated.
export function auditBlockLinks(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > MAX_INPUT) throw new Error('Input exceeds 256 KiB.');
  const data = JSON.parse(text);
  if (!Array.isArray(data) || data.length < 1 || data.length > MAX_EVENTS) throw new Error('Expected 1 to 2,000 block headers.');
  const hash = value => {
    if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(value)) throw new Error('Expected 32-byte hexadecimal hash with 0x prefix.');
    return value.toLowerCase();
  };
  const groups = new Map();
  const duplicates = [], forks = [], gaps = [], brokenLinks = [], ambiguousLinks = [];
  const hashOwners = new Map(), reusedHashes = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('Each header must be an object.');
    const raw = row.number;
    const n = typeof raw === 'string' && /^0x(?:0|[1-9a-fA-F][0-9a-fA-F]{0,15})$/.test(raw)
      ? BigInt(raw) : height(raw);
    const h = hash(row.hash), p = hash(row.parentHash);
    const key = n.toString();
    if (hashOwners.has(h) && hashOwners.get(h) !== key) reusedHashes.push({hash:h,firstHeight:hashOwners.get(h),otherHeight:key});
    else hashOwners.set(h,key);
    if (!groups.has(n)) groups.set(n,new Map());
    const group = groups.get(n);
    if (group.has(h)) {
      duplicates.push({number:key,hash:h,conflictingParent:group.get(h)!==p});
      // Preserve ambiguity rather than treating contradictory same-hash records as valid.
      if (group.get(h)!==p) group.set(h,null);
    } else group.set(h,p);
  }
  const ordered=[...groups.keys()].sort((a,b)=>a<b?-1:a>b?1:0);
  let checkedLinks=0;
  for(let i=0;i<ordered.length;i++){
    const n=ordered[i],group=groups.get(n);
    if(group.size>1)forks.push({number:n.toString(),hashes:[...group.keys()]});
    if(i===0)continue;
    const prev=ordered[i-1],parents=groups.get(prev);
    if(n>prev+1n){gaps.push({first:(prev+1n).toString(),last:(n-1n).toString()});continue;}
    for(const [h,p] of group){
      if(p===null){ambiguousLinks.push({number:n.toString(),hash:h,reason:'conflicting_parent'});continue;}
      checkedLinks++;
      if(!parents.has(p))brokenLinks.push({number:n.toString(),hash:h,parentHash:p});
    }
  }
  return {mode:'provided_header_linkage',authenticated:false,first:ordered[0].toString(),last:ordered.at(-1).toString(),headers:data.length,uniqueHeights:ordered.length,checkedLinks,consistent:checkedLinks>0&&![duplicates,forks,gaps,brokenLinks,ambiguousLinks,reusedHashes].some(a=>a.length),duplicates,forks,gaps,brokenLinks,ambiguousLinks,reusedHashes};
}
