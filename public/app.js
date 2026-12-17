import {classifyAll, canExport, resolveRegion, receiptLines, sha256Hex, fmt} from './gate.mjs';
let regions=[], template='clinic';
const $=s=>document.querySelector(s);
document.querySelectorAll('#templates button').forEach(b=>b.onclick=()=>{template=b.dataset.t;
 document.querySelectorAll('#templates button').forEach(x=>x.setAttribute('aria-pressed',x===b));});
$('#sample').onclick=async()=>{ const d=await (await fetch('sample-clinic.json')).json();
 regions=classifyAll(d.segments,d.wholeScore); $('#status').textContent=d.note; render(); };
$('#file').onchange=async e=>{ const f=e.target.files[0]; if(!f)return;
 if(f.size>3.5*1024*1024){$('#status').textContent='Clip too large for live demo cap (3.5 MB). Trim to under 30 seconds.';return;}
 $('#status').textContent='Uploading to Sign-Speak IRIS 5…';
 const data=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result.split(',')[1]);fr.readAsDataURL(f);});
 const res=await fetch('/api/recognize',{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({data,mime_type:f.type||'video/mp4',template})});
 const d=await res.json();
 if(!res.ok){$('#status').textContent='Live recognition unavailable: '+(d.error||res.status)+'. Sample mode still works.';return;}
 regions=classifyAll(d.segments,d.confidence); $('#status').textContent=`Live result, model ${d.model}, whole-request confidence ${d.confidence==null?'not reported':Math.round(d.confidence*100)+'%'}.`; render(); };
function chipsFor(r){
 const chips=['Yes','No','Unsure','Today','3 days','1 week'];
 return chips.map(c=>`<button data-act="chip" data-v="${c}">${c}</button>`).join('');
}
function render(){
 $('#review').hidden=false;
 $('#regions').innerHTML=regions.map((r,i)=>`<div class="region ${r.level}">
  <div class="rhead"><div><span class="badge">${r.level.toUpperCase()}</span> <span class="time">${fmt(r.start)}–${fmt(r.end)} ASL</span>
  ${r.score!=null?`· confidence ${Math.round(r.score*100)}%`:''} ${r.kinds.length?'· high-stakes: '+r.kinds.join(', '):''}</div>
  ${r.status!=='needs_check'?`<span class="pill${r.status==='held'?' held':''}">${r.status==='held'?'HELD':'VERIFIED'}</span>`:''}</div>
  <p>${r.resolution?.text??r.text}</p>
  ${r.status==='needs_check'?`<div data-i="${i}">
   <button data-act="confirm">This is right</button>${chipsFor(r)}
   <button data-act="resign">Re-sign this phrase</button>
   <button data-act="hold">Hold for interpreter</button>
   <button data-act="edit">Edit text (optional)</button></div>`
  :''}
 </div>`).join('');
 document.querySelectorAll('#regions [data-i]').forEach(box=>{
  const i=+box.dataset.i;
  box.querySelectorAll('button').forEach(b=>b.onclick=async()=>{
   let v=b.dataset.v||null;
   if(b.dataset.act==='edit'){ v=prompt('Corrected English (optional):',regions[i].text); if(v==null)return; }
   if(b.dataset.act==='chip') v=regions[i].text+` [signer confirmed: ${v}]`;
   regions[i]=resolveRegion(regions[i],b.dataset.act,v);
   if(regions[i].id && !regions[i].id.startsWith('seg_sample')) feedback(regions[i]);
   render(); });});
 $('#export').disabled=!canExport(regions);
 const done=canExport(regions); $('#stepfoot').textContent=done?'Step 3 of 3 · Receipt':'Step 2 of 3 · Verify';
}
async function feedback(r){ try{ await fetch('/api/feedback',{method:'POST',headers:{'content-type':'application/json'},
 body:JSON.stringify({segment_id:r.id,rating:r.resolution?.action==='confirm'?'good':'bad',correction:r.resolution?.text})}); }catch{} }
$('#export').onclick=async()=>{
 const lines=receiptLines(regions);
 const body=lines.map(l=>`${l.time} [${l.badge}] ${l.text}`).join('\n');
 const hash=await sha256Hex(body);
 $('#receipt').innerHTML=`<span class="seal"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9"/></svg></span><h3>Signer-Verified English Check-In Summary</h3>
 <p>With ASL Timestamp Reference · template: ${template} · ${new Date().toISOString()}</p>
 ${lines.map(l=>`<p><b>${l.time}</b> [${l.badge}] ${l.text}</p>`).join('')}
 <span class="stamp">Verified<br>check-in</span><p class="hash">SHA-256: ${hash}</p><div class="barcode" aria-hidden="true"></div>
 <p><i>Communication aid for check-in only. Not medical advice, not a certified interpreter. Confirm held items with a qualified interpreter.</i></p>
 <button class="print" onclick="window.print()">Print / save PDF</button>`;
};
