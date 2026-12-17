// Vercel serverless proxy. Secret key server-side only: SIGN_SPEAK_API_KEY
// Verified v1 flow (docs.sign-speak.com, 2026-12-17): POST /v1/sign/translations
// {model, input:{data,mime_type}, hint} -> 202 queued; poll GET /v1/sign/translations/{id}.
// Confidence is ONE whole-request 0-1 score (no per-segment, by policy).
const hits = new Map(); // per-IP live cap, resets on cold start (demo-grade shield)
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({error:'POST only'});
  const key = process.env.SIGN_SPEAK_API_KEY;
  if (!key) return res.status(503).json({error:'live mode not configured (SIGN_SPEAK_API_KEY missing)'});
  const ip = (req.headers['x-forwarded-for']||'unknown').split(',')[0];
  const now = Date.now(), day = new Date().toISOString().slice(0,10);
  const k = ip+day, n = hits.get(k)||0;
  const cap = Number(process.env.SIGNRECEIPT_DAILY_LIVE_CAP || 5);
  if (n >= cap) return res.status(429).json({error:'daily live cap reached; sample mode is zero-credit'});
  const {data, mime_type, template} = req.body||{};
  if (!data || data.length > 5_000_000) return res.status(413).json({error:'clip missing or over demo size cap'});
  hits.set(k, n+1);
  const H = {Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()};
  const create = await fetch('https://api.sign-speak.com/v1/sign/translations',{method:'POST',headers:H,
    body:JSON.stringify({model:'iris.5.glance',input:{data,mime_type:mime_type||'video/mp4'},
      hint:`front-desk check-in (${template||'clinic'}): symptoms, duration, allergies, appointment`})});
  const job = await create.json().catch(()=>({}));
  if (!create.ok) return res.status(create.status).json({error:job.error?.message||'create failed'});
  const deadline = Date.now()+110_000;
  while (Date.now()<deadline) {
    await new Promise(r=>setTimeout(r,3000));
    const poll = await fetch(`https://api.sign-speak.com/v1/sign/translations/${job.id}`,{headers:{Authorization:`Bearer ${key}`}});
    const d = await poll.json().catch(()=>({}));
    if (d.status==='completed') return res.status(200).json({model:d.model,confidence:d.confidence??null,
      segments:(d.segments||[]).map(s=>({id:s.id,start:s.start,end:s.end,text:s.text}))});
    if (d.status==='failed'||d.status==='canceled') return res.status(502).json({error:d.error?.message||d.status});
  }
  return res.status(504).json({error:'still processing; try a shorter clip'});
}
