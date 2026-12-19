/* Free posture scan - At Home Chiropractic.
   Photos are read in the browser only; nothing about the photos is uploaded.
   Only the sign-up form (name, email, ZIP, optional mobile + consents) is sent, to Netlify Forms ("posture-scan"). */
(function(){
const $=s=>document.querySelector(s);
const S={front:null,side:null,m:null,F:null};
let model=null,modelP=null;
const deg=r=>r*180/Math.PI,f1=x=>(Math.round(x*10)/10).toFixed(1),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const heightCm=()=>((+$('#hft').value||0)*12+(+$('#hin').value||0))*2.54;
const BASE='/assets/posture/';

/* carry utm tags from the page URL into the form */
(function(){const q=new URLSearchParams(location.search);for(const k of ['utm_source','utm_medium','utm_campaign']){const el=document.querySelector('#gate input[name="'+k+'"]');if(el&&q.get(k))el.value=q.get(k).slice(0,80)}})();

function blobImg(b){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>{URL.revokeObjectURL(i.src);res(i)};i.onerror=rej;i.src=URL.createObjectURL(b)})}
async function norm(file){const img=await blobImg(file);const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return{img:c,w:c.width,h:c.height}}

function getModel(){if(!modelP)modelP=(async()=>{
  while(!window.tf)await new Promise(r=>setTimeout(r,100));
  try{await tf.setBackend('webgl')}catch(e){await tf.setBackend('cpu')}await tf.ready();
  model=await tf.loadGraphModel(BASE+'movenet-thunder.json',{onProgress:p=>{if(!$('#status').dataset.busy)setStatus('Loading the scan engine… '+Math.round(p*100)+'%')}});
  return model})();return modelP}

async function detect(v){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const k=256/Math.max(v.w,v.h),dw=v.w*k,dh=v.h*k,ox=(256-dw)/2,oy=(256-dh)/2;g.fillStyle='#000';g.fillRect(0,0,256,256);g.drawImage(v.img,ox,oy,dw,dh);
  const m=await getModel();const t=tf.tidy(()=>tf.browser.fromPixels(c).toInt());const inp=t.expandDims(0);let out;try{out=m.execute(inp)}catch(e){out=await m.executeAsync(inp)}if(Array.isArray(out))out=out[0];const a=await out.data();tf.dispose([t,inp,out]);
  const kp=[];for(let i=0;i<17;i++)kp.push({x:(a[i*3+1]*256-ox)/k,y:(a[i*3]*256-oy)/k,s:a[i*3+2]});return kp}

function pointsFrom(view,kp,v){const P=i=>({x:kp[i].x,y:kp[i].y});
  if(view==='front'){const eyeY=(kp[1].y+kp[2].y)/2,shY=(kp[5].y+kp[6].y)/2,ankY=Math.max(kp[15].y,kp[16].y),kneeY=(kp[13].y+kp[14].y)/2;
    v.conf=[1,2,5,6,11,12,13,14,15,16].reduce((s,i)=>s+kp[i].s,0)/10;
    return{headTop:{x:(kp[1].x+kp[2].x)/2,y:eyeY-(shY-eyeY)*.62},eyeR:P(2),eyeL:P(1),shR:P(6),shL:P(5),hipR:P(12),hipL:P(11),kneeR:P(14),kneeL:P(13),ankR:P(16),ankL:P(15),floor:{x:(kp[15].x+kp[16].x)/2,y:ankY+(ankY-kneeY)*.11}}}
  const sc=ids=>ids.reduce((s,i)=>s+kp[i].s,0);const L=sc([3,5,11,13,15])>=sc([4,6,12,14,16]);const ids=L?[3,5,11,13,15]:[4,6,12,14,16];const [e,s,h,k,a]=ids;
  v.conf=sc(ids)/5;v.facing=kp[0].x>=kp[e].x?1:-1;const eyeY=kp[e].y;
  return{headTop:{x:kp[e].x+v.facing*(kp[s].y-eyeY)*.12,y:eyeY-(kp[s].y-eyeY)*.75},ear:P(e),sh:P(s),hip:P(h),knee:P(k),ank:P(a),floor:{x:kp[a].x,y:kp[a].y+(kp[a].y-kp[k].y)*.11}}}

function overlay(g,view,p,w,h,k){
  const L=(a,b,c,wd)=>{g.strokeStyle=c;g.lineWidth=wd*k;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()};g.lineCap='round';
  if(view==='front'){const cx=(p.ankR.x+p.ankL.x)/2;L({x:cx,y:0},{x:cx,y:h},'rgba(127,163,192,.95)',2);
    for(const [a,b] of [['eyeR','eyeL'],['shR','shL'],['hipR','hipL'],['kneeR','kneeL']]){const q=p[a],r=p[b],dx=r.x-q.x,dy=r.y-q.y;L({x:q.x-dx*.35,y:q.y-dy*.35},{x:r.x+dx*.35,y:r.y+dy*.35},'#f2c14e',3)}}
  else{L({x:p.ank.x,y:0},{x:p.ank.x,y:h},'rgba(127,163,192,.95)',2);const ch=['ear','sh','hip','knee','ank'];for(let i=0;i<4;i++)L(p[ch[i]],p[ch[i+1]],'#f2c14e',3)}
  for(const key in p){if(key==='floor'||key==='headTop')continue;const q=p[key];g.fillStyle='#e8544a';g.strokeStyle='#fff';g.lineWidth=2*k;g.beginPath();g.arc(q.x,q.y,7*k,0,7);g.fill();g.stroke()}}
function paint(c,view){const v=S[view];c.width=v.w;c.height=v.h;const g=c.getContext('2d');g.drawImage(v.img,0,0);overlay(g,view,v.pts,v.w,v.h,Math.max(1,v.w/600))}

function setStatus(t,err){const s=$('#status');s.textContent=t;s.style.color=err?'var(--no)':''}
function ready(){const ok=S.front?.ok&&S.side?.ok&&heightCm()>120;$('#go').disabled=!ok;if(!ok&&!$('#status').dataset.busy)setStatus(heightCm()<=120?'Add your height and both photos to continue.':(S.front&&!S.front.ok)||(S.side&&!S.side.ok)?'Retake the photo marked above to continue.':'Add both photos to continue.')}

function brightness(v){const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(v.img,0,0,32,32);const d=g.getImageData(0,0,32,32).data;let t=0;for(let i=0;i<d.length;i+=4)t+=.299*d[i]+.587*d[i+1]+.114*d[i+2];return t/1024}
function quality(view,kp,v){
  const s=i=>kp[i].s,H=v.h,W=v.w,iss=[];const add=(ok,msg)=>{if(!ok&&msg&&!iss.includes(msg))iss.push(msg)};
  const lum=brightness(v);add(lum>=55&&lum<=235,lum<55?'The photo is too dark. Turn on more lights or face a window.':'The photo is washed out. Move away from bright light behind you.');
  let top,bot,ratio,midX;
  if(view==='front'){
    add(Math.min(s(1),s(2))>=.3,"We can't see your face clearly. Face the camera with your head fully in the photo.");
    add(Math.min(s(5),s(6),s(11),s(12))>=.3,'Your shoulders or hips are hidden. Wear fitted clothes and keep your arms relaxed at your sides.');
    add(Math.min(s(15),s(16))>=.3,"We can't see both feet. Move the camera back so your whole body fits, head to feet.");
    top=Math.min(kp[1].y,kp[2].y);bot=Math.max(kp[15].y,kp[16].y);midX=(kp[5].x+kp[6].x)/2;
    const tor=Math.abs((kp[11].y+kp[12].y)/2-(kp[5].y+kp[6].y)/2);ratio=Math.abs(kp[5].x-kp[6].x)/Math.max(1,tor);
    add(ratio>=.45,'This looks like a side photo. For the front photo, face the camera straight on.');
  }else{
    const sc=ids=>ids.reduce((t,i)=>t+kp[i].s,0);const ids=sc([3,5,11,13,15])>=sc([4,6,12,14,16])?[3,5,11,13,15]:[4,6,12,14,16];
    add(s(ids[0])>=.3,"We can't see your ear. Tuck your hair behind it and keep your head in the photo.");
    add(Math.min(s(ids[1]),s(ids[2]))>=.3,'Your shoulder or hip is hidden. Wear fitted clothes and let your arm hang by your side.');
    add(s(ids[4])>=.3,"We can't see your feet. Move the camera back so your whole body fits, head to feet.");
    top=kp[ids[0]].y;bot=kp[ids[4]].y;midX=kp[ids[1]].x;
    const tor=Math.abs(kp[ids[2]].y-kp[ids[1]].y);ratio=Math.abs(kp[5].x-kp[6].x)/Math.max(1,tor);
    add(ratio<=.45,'This looks like a front photo. For the side photo, turn so your shoulder faces the camera.');
  }
  const frac=(bot-top)/H;add(frac>=.45,"You're too small in the photo. Move the camera closer, keeping your head and feet in frame.");
  add(bot<=.985*H,'Your feet are at the very edge of the photo. Tilt or move the camera so there is a little floor below them.');
  add(top>=.03*H,'Your head is at the very top of the photo. Leave a little space above your head.');
  add(midX>.15*W&&midX<.85*W,'Stand closer to the middle of the photo.');
  return{iss}}

async function addPhoto(view,file){
  const F=view==='front',st=F?$('#stF'):$('#stS'),isEl=F?$('#isF'):$('#isS'),ok=F?$('#okF'):$('#okS');
  isEl.style.display='none';ok.style.display='none';st.innerHTML='<div class="empty">Reading photo…</div>';
  let v;try{v=await norm(file)}catch(e){st.innerHTML='<div class="empty">We couldn\'t open this photo. Try another.</div>';return}
  S[view]=v;const c=document.createElement('canvas');st.innerHTML='';st.append(c);c.width=v.w;c.height=v.h;c.getContext('2d').drawImage(v.img,0,0);
  const b=document.createElement('div');b.className='badge';b.textContent='Checking your photo…';st.append(b);$('#status').dataset.busy=1;
  try{const kp=await detect(v);v.pts=pointsFrom(view,kp,v);v.q=quality(view,kp,v);paint(c,view);b.remove();
    if(v.q.iss.length){isEl.innerHTML='<b>Please retake this photo:</b>'+v.q.iss.map(x=>'<li>'+x+'</li>').join('');isEl.style.display='block';v.ok=false}else{ok.style.display='block';v.ok=true}
    (F?$('#bF'):$('#bS')).textContent=F?'Retake front photo':'Retake side photo'}
  catch(e){b.className='badge warn';b.textContent="We couldn't read this photo. Try another.";v.ok=false}
  delete $('#status').dataset.busy;ready()}

const LOAD=[[0,12],[15,27],[30,40],[45,49],[60,60]];
const neckLoad=a=>{a=clamp(Math.abs(a),0,60);for(let i=0;i<4;i++){const [a0,l0]=LOAD[i],[a1,l1]=LOAD[i+1];if(a<=a1)return l0+(l1-l0)*(a-a0)/(a1-a0)}return 60};
function measure(){const f=S.front.pts,s=S.side.pts,h=heightCm();
  const scS=h/Math.max(1,s.floor.y-s.headTop.y),dir=S.side.facing||1;
  const tilt=(R,L)=>({deg:deg(Math.atan2(Math.abs(L.y-R.y),Math.abs(L.x-R.x))),low:R.y>L.y?'right':'left'});
  const seg=(a,b)=>{const dx=(s[a].x-s[b].x)*dir,dy=Math.abs(s[b].y-s[a].y);return{cm:dx*scS,deg:deg(Math.atan2(dx,Math.max(1,dy)))}};
  const head=seg('ear','sh');return{head:tilt(f.eyeR,f.eyeL),sh:tilt(f.shR,f.shL),hip:tilt(f.hipR,f.hipL),fh:Math.max(0,head.cm),lb:neckLoad(Math.max(0,head.deg)),ub:Math.max(0,seg('sh','hip').cm)}}

function findings(m){const T=d=>clamp((d-2)*4,0,12);return[
  {k:'fh',flag:m.fh>2,pen:clamp((m.fh-2)*5,0,30)+(m.lb>20?clamp((m.lb-20)*.6,0,10):0),name:'Forward head',
   on:'Your photo suggests your head sits about '+f1(m.fh)+' cm ahead of your shoulders. That can add roughly '+Math.round(m.lb)+' lb of load on your neck muscles.',
   off:'Your head sits close to over your shoulders. Nice.'},
  {k:'ub',flag:m.ub>3,pen:clamp((m.ub-3)*3,0,15),name:'Rounded upper back',
   on:'Your shoulders sit about '+f1(m.ub)+' cm forward of your hips, which often goes along with long hours at a desk or on a phone.',
   off:'Your shoulders stack well over your hips.'},
  {k:'ht',flag:m.head.deg>2,pen:T(m.head.deg),name:'Head tilt',
   on:'Your head tips about '+f1(m.head.deg)+'° lower on the '+m.head.low+'. A small tilt often goes along with tension on one side of the neck.',
   off:'Your head looks level.'},
  {k:'st',flag:m.sh.deg>2,pen:T(m.sh.deg),name:'Shoulder tilt',
   on:'Your '+m.sh.low+' shoulder sits about '+f1(m.sh.deg)+'° lower than your '+(m.sh.low==='left'?'right':'left')+'. Uneven shoulders are common and often follow how the head and neck carry themselves.',
   off:'Your shoulders look level.'},
  {k:'hp',flag:m.hip.deg>2,pen:T(m.hip.deg),name:'Hip tilt',
   on:'Your '+m.hip.low+' hip sits about '+f1(m.hip.deg)+'° lower. Habits like standing on one leg or carrying a bag on one side can add to this.',
   off:'Your hips look level.'}]}

const EX={
 fh:{t:'Starter exercise: chin nods',s:['Lie on your back, knees bent, head on a thin folded towel.','Gently nod as if saying a small "yes", sliding the back of your head up the towel.','Hold 5 seconds, relax. Repeat 10 times, once or twice a day.'],o:'For you it would lead with forward head work: chin nods, chin tucks and screen and phone height.'},
 ub:{t:'Starter exercise: doorway chest stretch',s:['Stand in a doorway with forearms on the frame, elbows at shoulder height.','Step one foot forward until you feel a gentle stretch across your chest.','Hold 20–30 seconds, breathing slowly. Repeat 3 times.'],o:'For you it would lead with opening the upper back: chest stretches, towel extensions and wall angels.'},
 tilt:{t:'Starter exercise: side neck stretch',s:['Sit tall and let your right ear drift toward your right shoulder.','Hold 20 seconds, then switch sides. Hold a little longer on the side that feels tighter.','Repeat twice on each side.'],o:'For you it would lead with balance work: stretches on both sides and the everyday habits that pull one side lower.'},
 none:{t:'Starter exercise: chin nods',s:['Lie on your back, knees bent, head on a thin folded towel.','Gently nod as if saying a small "yes".','Hold 5 seconds, relax. Repeat 10 times.'],o:'For you it would keep your good alignment going with a short daily routine.'}};

function results(){
  const m=measure(),F=findings(m);S.m=m;S.F=F;
  const score=Math.round(clamp(100-F.reduce((t,x)=>t+x.pen,0),30,100));
  const top=F.filter(x=>x.flag).sort((a,b)=>b.pen-a.pen)[0];S.top=top;
  $('#score').textContent=score;$('#arc').setAttribute('stroke-dasharray',(score/100*326.7)+' 400');$('#arc').setAttribute('stroke',score>=80?'#6f9a7a':score>=60?'#d9a441':'#c9604a');
  $('#hl').textContent=top?top.name:'Well balanced';$('#hlt').textContent=top?top.on:'Your posture looks well balanced in these photos.';
  paint($('#pf'),'front');paint($('#ps'),'side');
  $('#res').style.display='block';$('#res').scrollIntoView({behavior:'smooth',block:'start'})}

function full(){
  const zip=$('#zip').value.trim();const F=S.F,top=S.top;
  $('#flist').innerHTML=F.sort((a,b)=>b.flag-a.flag||b.pen-a.pen).map(x=>'<li class="'+(x.flag?'flag':'')+'"><i></i><span><b>'+x.name+'</b>'+(x.flag?x.on:x.off)+'</span></li>').join('');
  const key=!top?'none':top.k==='fh'?'fh':top.k==='ub'?'ub':'tilt';const e=EX[key];
  $('#exbox').innerHTML='<h3>'+e.t+'</h3><ol>'+e.s.map(x=>'<li>'+x+'</li>').join('')+'</ol><p class="note" style="margin:10px 0 0">Stop if it causes pain, numbness, tingling or dizziness.</p>';
  $('#otxt').textContent='A short daily routine from Dr. Sylvia, matched to what your scan found. '+e.o;
  $('#local').style.display=/^(293|296)/.test(zip)?'block':'none';
  for(const id of ['#full','#offer'])$(id).style.display='block';$('#gate').style.display='none';$('#full').scrollIntoView({behavior:'smooth',block:'start'})}

$('#fileF').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)addPhoto('front',f)});
$('#fileS').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)addPhoto('side',f)});
$('#hft').addEventListener('input',ready);$('#hin').addEventListener('input',ready);
$('#go').addEventListener('click',()=>{try{results()}catch(e){setStatus('Something went wrong reading the photos. Try retaking them.',true)}});
$('#gate').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target,btn=form.querySelector('button[type=submit]');btn.disabled=true;btn.textContent='Saving…';
  try{const r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)).toString()});
    if(!r.ok)throw new Error(r.status);
    try{if(window.fbq)fbq('track','Lead')}catch(_){}
  }catch(err){$('#gerr').style.display='block'}
  full()});
getModel().then(()=>ready()).catch(()=>setStatus('The scan engine could not load. Check your connection and refresh.',true));
})();
