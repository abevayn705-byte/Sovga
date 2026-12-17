const $=s=>document.querySelector(s),gift=$('#gift'),cv=$('#fx'),cx=cv.getContext('2d');
const code=(new URLSearchParams(location.search).get('c')||'').toUpperCase();
let W,H,D=Math.min(devicePixelRatio||1,2),flakes=[],sparks=[],opened=false;
function rs(){W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;cx.setTransform(D,0,0,D,0,0)}rs();addEventListener('resize',rs);
const N=innerWidth<600?90:150;
for(let i=0;i<N;i++)flakes.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*2.6+.6,v:Math.random()*.9+.4,s:Math.random()*Math.PI*2,w:Math.random()*.02+.005});
// bokeh + lights
const bk=$('#bokeh');for(let i=0;i<26;i++){const e=document.createElement('i'),s=Math.random()*46+10;e.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*70}%;width:${s}px;height:${s}px;--d:${2+Math.random()*4}s;animation-delay:-${Math.random()*4}s`;bk.appendChild(e)}
const L=$('#lights');for(let i=0;i<28;i++)L.insertAdjacentHTML('beforeend',`<circle cx="${Math.random()*400}" cy="${70+Math.random()*140}" r="1.4" opacity="${.4+Math.random()*.6}"/>`);
function loop(){cx.clearRect(0,0,W,H);cx.fillStyle='rgba(255,255,255,.85)';
 for(const f of flakes){f.y+=f.v;f.s+=f.w;f.x+=Math.sin(f.s)*.5;if(f.y>H+5){f.y=-5;f.x=Math.random()*W}cx.beginPath();cx.arc(f.x,f.y,f.r,0,6.283);cx.fill()}
 for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.vx*=.985;p.l-=.012;if(p.l<=0){sparks.splice(i,1);continue}
  cx.globalAlpha=p.l;cx.fillStyle=p.c;cx.shadowColor='#f6c660';cx.shadowBlur=8;cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fill()}
 cx.globalAlpha=1;cx.shadowBlur=0;requestAnimationFrame(loop)}loop();
function burst(x,y){for(let i=0;i<150;i++){const a=Math.random()*6.283,s=Math.random()*7+1.5;sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-2,r:Math.random()*2.6+.8,l:1,c:['#fff2b8','#f6c660','#e8b64a'][i%3]})}}
// holat
let state='ok';
fetch('/api/status?c='+encodeURIComponent(code)).then(r=>r.json()).then(d=>{state=d.state;if(state==='used')showState('Siz xabaringizni yuborgansiz!',true)}).catch(()=>{});
function showState(t,instant,sub){$('#form').hidden=true;$('.msg').hidden=$('.call').hidden=true;const s=$('#state');s.textContent=t;if(sub){const m=document.createElement('small');m.textContent=sub;s.appendChild(m)}s.hidden=false;if(instant){gift.style.display='none';$('#sheet').style.transition='none';$('#sheet').classList.add('up')}}
// drag
let sy=0,dy=0,drag=false,vy=0,lt=0,ly=0;
gift.addEventListener('pointerdown',e=>{if(opened)return;drag=true;sy=e.clientY;ly=sy;lt=performance.now();gift.setPointerCapture(e.pointerId);gift.classList.add('drag');gift.style.transition='none'});
gift.addEventListener('pointermove',e=>{if(!drag)return;dy=Math.min(0,e.clientY-sy);const n=performance.now();vy=(e.clientY-ly)/(n-lt||1);ly=e.clientY;lt=n;
 gift.style.transform=`translate3d(${Math.sin(dy/40)*3}px,${dy}px,0) rotate(${dy*.015}deg) scale(${1+dy/-2500})`});
const end=()=>{if(!drag)return;drag=false;gift.classList.remove('drag');
 if(-dy>H*.25||vy<-.9&&-dy>60)openGift();else{gift.style.transition='transform .6s cubic-bezier(.2,1.4,.4,1)';gift.style.transform='';dy=0}};
gift.addEventListener('pointerup',end);gift.addEventListener('pointercancel',end);
function openGift(){opened=true;const r=gift.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height*.4;
 gift.classList.add('open');gift.style.transform=`translate3d(0,${dy-H*.25}px,0) scale(1.25)`;
 setTimeout(()=>{burst(x,y);const f=document.createElement('div');f.id='flash';document.body.appendChild(f);f.classList.add('go');setTimeout(()=>f.remove(),1100);navigator.vibrate&&navigator.vibrate(30)},250);
 const th=$('#thanks');setTimeout(()=>th.classList.add('show'),650);
 setTimeout(()=>{th.classList.add('hide');if(state==='invalid')showState('Bu havola noto‘g‘ri. Iltimos, sovg‘adagi QR kodni qayta skanerlang.');$('#sheet').classList.add('up')},3300)}
// forma
const ph=$('#phone'),cs=$('#consent');
$('#form').addEventListener('submit',async e=>{e.preventDefault();const err=$('#err'),b=$('#send');err.textContent='';
 const name=$('#name').value.trim(),wish=$('#wish').value.trim();
 if(name.length<2)return err.textContent='Ismingizni kiriting';
 if(wish.length<2)return err.textContent='Tilagingizni yozing';
 if(!/^\+?[0-9 ()-]{7,20}$/.test(ph.value.trim()))return err.textContent='Telefon raqamini to‘g‘ri kiriting';
 if(!cs.checked)return err.textContent='Qo‘ng‘iroq uchun rozilik belgisini qo‘ying';
 b.disabled=true;b.textContent='Yuborilmoqda...';
 try{const r=await fetch('/api/wish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,name,wish,phone:ph.value,consent:cs.checked})}),d=await r.json();
  if(d.ok){showState('Maktubingiz ABE.VAYN ga yuborildi ✨',false,'ABE.VAYN har bir obunachisini yaxshi ko‘radi ❤️');burst(W/2,H/2)}
  else if(d.state==='used')showState('Siz xabaringizni yuborgansiz!');
  else if(d.state==='invalid')showState('Bu havola noto‘g‘ri.');
  else{err.textContent=d.error||'Xatolik';b.disabled=false;b.textContent='Tilagimni yuborish'}
 }catch{err.textContent='Aloqa yo‘q. Qayta urining.';b.disabled=false;b.textContent='Tilagimni yuborish'}});
