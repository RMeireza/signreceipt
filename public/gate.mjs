// Confidence gate + high-stakes locks. Pure, tested, no network.
export const HOLD_TEXT = '[UNVERIFIED — CONFIRM WITH QUALIFIED INTERPRETER]';
const HIGH_STAKES = [
  { kind:'negation', re:/\b(no|not|never|none|without|isn't|don't|doesn't|can't)\b/i },
  { kind:'number', re:/\b\d+(\.\d+)?\b|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i },
  { kind:'date-duration', re:/\b(today|tomorrow|yesterday|days?|weeks?|months?|hours?|minutes?|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i },
  { kind:'dosage', re:/\b(mg|ml|tablets?|pills?|dose|twice|once daily|insulin|inhaler)\b/i },
  { kind:'allergy', re:/\b(allerg\w*|penicillin|peanut|latex|asthma)\b/i },
  { kind:'body-part', re:/\b(head|chest|stomach|back|arm|leg|hand|foot|throat|ear|eye|tooth|knee|shoulder|heart|lung|skin)\b/i },
];
export function highStakesKinds(text=''){ return HIGH_STAKES.filter(h=>h.re.test(text)).map(h=>h.kind); }
// score: 0-1 or null. v1 API gives ONE whole-request score; legacy gives log-confidence per region.
export function normalizeScore(raw, {log=false}={}){
  if(raw==null || Number.isNaN(Number(raw))) return null;
  const v = log ? Math.exp(Number(raw)) : Number(raw);
  return Math.min(1, Math.max(0, v));
}
export function classifySegment(seg, wholeScore=null){
  const score = seg.score!=null ? normalizeScore(seg.score) : normalizeScore(wholeScore);
  const kinds = highStakesKinds(seg.text);
  let level = 'green';
  if(score==null) level='amber';            // unknown confidence never sails through
  else if(score < 0.5) level='red';
  else if(score < 0.75) level='amber';
  if(kinds.length && level==='green') level='amber'; // confident-but-wrong guard
  return {...seg, score, kinds, level, status: level==='green' ? 'verified' : 'needs_check', resolution:null};
}
export function classifyAll(segments, wholeScore=null){ return segments.map(s=>classifySegment(s, wholeScore)); }
export function canExport(regions){ return regions.length>0 && regions.every(r=>r.status==='verified' || r.status==='held'); }
export function resolveRegion(region, action, value=null){
  // action: confirm | chip | edit | hold | resign
  if(action==='hold') return {...region, status:'held', resolution:{action, text:HOLD_TEXT}};
  if(action==='resign') return {...region, status:'needs_check', resolution:{action}};
  const text = value ?? region.text;
  return {...region, status:'verified', resolution:{action, text}};
}
export function receiptLines(regions){
  return regions.map(r=>({
    time:`${fmt(r.start)}–${fmt(r.end)}`,
    text: r.status==='held' ? HOLD_TEXT : (r.resolution?.text ?? r.text),
    badge: r.status==='held' ? 'HELD FOR INTERPRETER' : (r.resolution && r.resolution.text!==r.text ? 'SIGNER-CORRECTED' : 'SIGNER-VERIFIED'),
    level:r.level, kinds:r.kinds,
  }));
}
export function fmt(sec){ const s=Math.max(0,Math.round(sec||0)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; }
export async function sha256Hex(text){
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
