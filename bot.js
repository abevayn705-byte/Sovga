// Telegram admin bot: raqam yuborasiz -> shuncha QR kod (PNG) qaytaradi
const {png}=require('./qr');
const API=process.env.TG_API||'https://api.telegram.org';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
module.exports=function startBot({token,adminIds,gen,stats,base}){
  const call=async(m,body,form)=>{const r=await fetch(`${API}/bot${token}/${m}`,form?{method:'POST',body:form}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return r.json()};
  const say=(chat,text)=>call('sendMessage',{chat_id:chat,text,parse_mode:'HTML'});
  async function withRetry(fn){for(let i=0;i<4;i++){const r=await fn();if(r.ok)return r;if(r.error_code===429)await sleep((r.parameters?.retry_after||5)*1000+500);else{console.error('TG xato:',r.description);return r}}}
  async function sendQrs(chat,items){
    for(let i=0;i<items.length;i+=10){const part=items.slice(i,i+10);
      await withRetry(()=>{const f=new FormData();f.append('chat_id',String(chat));
        if(part.length===1){f.append('caption',part[0].code);f.append('document',new Blob([part[0].png],{type:'image/png'}),part[0].code+'.png');return call('sendDocument',null,f)}
        f.append('media',JSON.stringify(part.map((it,k)=>({type:'document',media:'attach://f'+k,caption:it.code}))));
        part.forEach((it,k)=>f.append('f'+k,new Blob([it.png],{type:'image/png'}),it.code+'.png'));return call('sendMediaGroup',null,f)});
      await sleep(1500)}
  }
  async function handle(msg){
    if(!msg||!msg.chat||msg.chat.type!=='private'||typeof msg.text!=='string')return;
    const chat=msg.chat.id,uid=String(msg.from.id),text=msg.text.trim();
    if(!adminIds.length)return say(chat,`Admin hali sozlanmagan.\nSizning Telegram ID: <code>${uid}</code>\nUni Railway'da <b>ADMIN_IDS</b> o‘zgaruvchisiga yozing.`);
    if(!adminIds.includes(uid))return say(chat,'Ruxsat yo‘q.');
    if(/^\/(start|help)/.test(text))return say(chat,'🎁 <b>ABE.VAYN admin</b>\nQR kod yaratish uchun raqam yuboring (1–100), masalan: <code>10</code>\n/stats — kodlar holati');
    if(/^\/stats/.test(text)){const s=stats();return say(chat,`📊 Jami kod: <b>${s.total}</b>\n✅ Ishlatilgan: <b>${s.used}</b>\n🎁 Bo‘sh: <b>${s.total-s.used}</b>`)}
    const n=/^\d{1,3}$/.test(text)?parseInt(text):0;
    if(n<1||n>100)return say(chat,'1 dan 100 gacha raqam yuboring, masalan: <code>10</code>');
    if(!base())return say(chat,'⚠️ Railway\'da <b>BASE_URL</b> sozlanmagan.');
    await say(chat,`⏳ ${n} ta QR tayyorlanmoqda...`);
    const items=gen(n).map(code=>({code,png:png(base()+'/?c='+code)}));
    await sendQrs(chat,items);
    await say(chat,`✅ ${n} ta QR yuborildi. Har biri faqat bir marta ishlaydi.`);
  }
  let off=0;
  (async()=>{console.log('Admin bot ishga tushdi (polling)');
    for(;;){try{const r=await call('getUpdates',{offset:off,timeout:25,allowed_updates:['message']});
      if(!r.ok){console.error('getUpdates:',r.description);await sleep(r.error_code===409?8000:4000);continue}
      for(const u of r.result){off=u.update_id+1;try{await handle(u.message)}catch(e){console.error(e)}}
    }catch(e){console.error('poll:',e.message);await sleep(4000)}}})();
};
