// Verified v1: POST /v1/feedback {segment_id, rating: good|bad, correction?} -> 201
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({error:'POST only'});
  const key = process.env.SIGN_SPEAK_API_KEY;
  if (!key) return res.status(503).json({error:'not configured'});
  const {segment_id, rating, correction} = req.body||{};
  if (!segment_id || !['good','bad'].includes(rating)) return res.status(400).json({error:'segment_id and rating good|bad required'});
  const r = await fetch('https://api.sign-speak.com/v1/feedback',{method:'POST',
    headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
    body:JSON.stringify({segment_id,rating,...(correction?{correction}:{})})});
  return res.status(r.status).json(await r.json().catch(()=>({})));
}
