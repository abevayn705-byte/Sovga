const http=require('http'),fs=require('fs'),path=require('path');
const {DatabaseSync}=require('node:sqlite');
try{for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*([^#]*?)\s*(#.*)?$/);if(m&&!(m[1] in process.env))process.env[m[1]]=m[2].replace(/^["']|["']$/g,'')}}catch{}
const {BOT_TOKEN,CHAT_ID,PORT=3000,DRY,ADMIN_KEY,BASE_URL,DB_PATH,ADMIN_IDS='',TG_API='https://api.telegram.org'}=process.env;
const baseUrl=()=>{let b=(BASE_URL||'').trim().replace(/\/+$/,'');if(b&&!/^https?:\/\//.test(b))b='https://'+b;return b};
const db=new DatabaseSync(DB_PATH||path.join(__dirname,'data.db'));
db.exec('CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY,used INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP,used_at TEXT,name TEXT,wish TEXT,phone TEXT)');
const q={get:db.prepare('SELECT used FROM codes WHERE code=?'),
 claim:db.prepare("UPDATE codes SET used=1,used_at=CURRENT_TIMESTAMP WHERE code=? AND used=0"),
 save:db.prepare('UPDATE codes SET name=?,wish=?,phone=? WHERE code=?'),
 release:db.prepare('UPDATE codes SET used=0,used_at=NULL WHERE code=?')};
const hits=new Map();
const limited=ip=>{const n=Date.now(),a=(hits.get(ip)||[]).filter(t=>n-t<6e4);a.push(n);hits.set(ip,a);return a.length>20};
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const MIME={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const json=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))};
async function tg(text){
  if(DRY){console.log('[DRY]\n'+text);return}
  const r=await fetch(`${TG_API}/bot${BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:CHAT_ID,text,parse_mode:'HTML',disable_web_page_preview:true})});
  if(!r.ok)throw new Error('Telegram '+r.status+' '+await r.text());
}
const CODE=/^[A-Z0-9]{6,16}$/;
const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',insCode=db.prepare('INSERT OR IGNORE INTO codes(code) VALUES(?)');
function gen(n){const out=[];while(out.length<n){let c='';for(const b of require('crypto').randomBytes(10))c+=A[b%A.length];if(insCode.run(c).changes)out.push(c)}return out}
const stats=()=>{const r=db.prepare('SELECT COUNT(*) t,SUM(used) u FROM codes').get();return{total:r.t,used:r.u||0}};
http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x'),ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim();
  res.setHeader('X-Content-Type-Options','nosniff');
  try{
  if(u.pathname==='/api/status'&&req.method==='GET'){
    const c=(u.searchParams.get('c')||'').toUpperCase();
    const row=CODE.test(c)&&q.get.get(c);
    return json(res,200,{state:!row?'invalid':row.used?'used':'ok'});
  }
  if(u.pathname==='/api/wish'&&req.method==='POST'){
    if(limited(ip))return json(res,429,{error:'Juda ko‘p urinish. Birozdan so‘ng qayta urining.'});
    let b='';for await(const ch of req){b+=ch;if(b.length>8e3)return json(res,413,{error:'Hajm katta'})}
    let d;try{d=JSON.parse(b)}catch{return json(res,400,{error:'Noto‘g‘ri so‘rov'})}
    const code=String(d.code||'').toUpperCase(),name=String(d.name||'').trim(),wish=String(d.wish||'').trim();
    const phone=String(d.phone||'').trim();
    if(!CODE.test(code))return json(res,400,{state:'invalid',error:'Havola noto‘g‘ri'});
    if(name.length<2||name.length>60)return json(res,400,{error:'Ismni to‘g‘ri kiriting'});
    if(wish.length<2||wish.length>1000)return json(res,400,{error:'Tilak 2–1000 belgi bo‘lsin'});
    if(!/^\+?[0-9 ()-]{7,20}$/.test(phone))return json(res,400,{error:'Telefon raqami noto‘g‘ri'});
    if(d.consent!==true)return json(res,400,{error:'Qo‘ng‘iroq uchun rozilik kerak'});
    const row=q.get.get(code);
    if(!row)return json(res,404,{state:'invalid',error:'Kod topilmadi'});
    if(q.claim.run(code).changes!==1)return json(res,409,{state:'used',error:'Siz xabaringizni yuborgansiz!'});
    try{
      const t=new Date().toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent'});
      await tg(`🎁 <b>ABE.VAYN — Yangi yil tilagi 2027</b>\n━━━━━━━━━━━━━━\n👤 <b>Ism:</b> ${esc(name)}\n\n💬 <b>Tilak:</b>\n<i>${esc(wish)}</i>\n\n📞 <b>Telefon (31-dekabr 00:00 da qo‘ng‘iroq):</b> ${esc(phone)}\n━━━━━━━━━━━━━━\n🔑 <code>${code}</code>  •  🕒 ${t}`);
      q.save.run(name,wish,phone||null,code);
      return json(res,200,{ok:true});
    }catch(e){q.release.run(code);console.error(e.message);return json(res,502,{error:'Yuborib bo‘lmadi, qayta urining.'})}
  }
  if(u.pathname.startsWith('/admin/')){
    if(!ADMIN_KEY||u.searchParams.get('key')!==ADMIN_KEY)return json(res,403,{error:'Ruxsat yo‘q'});
    if(u.pathname==='/admin/test'){try{await tg('✅ <b>ABE.VAYN</b>: bot kanalga ulangan, hammasi ishlayapti.');return json(res,200,{ok:true})}catch(e){return json(res,502,{error:e.message})}}
    if(u.pathname==='/admin/gen'){
      const n=Math.min(Math.max(parseInt(u.searchParams.get('n')||'10'),1),2000),base=baseUrl()||('https://'+req.headers.host);
      const rows=['code,url',...gen(n).map(c=>c+','+base+'/?c='+c)];
      res.writeHead(200,{'Content-Type':'text/csv;charset=utf-8','Content-Disposition':'attachment; filename=codes.csv'});return res.end(rows.join('\n')+'\n');
    }
    if(u.pathname==='/admin/stats'){return json(res,200,stats())}
  }
  if(req.method!=='GET')return json(res,405,{error:'x'});
  let f=path.normalize(path.join(__dirname,'public',u.pathname==='/'?'index.html':u.pathname));
  if(!f.startsWith(path.join(__dirname,'public'))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('404')}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'public,max-age=300'});
  fs.createReadStream(f).pipe(res);
  }catch(e){console.error(e);json(res,500,{error:'Server xatosi'})}
}).listen(PORT,'0.0.0.0',()=>{console.log('http://localhost:'+PORT);if(BOT_TOKEN&&!DRY)require('./bot')({token:BOT_TOKEN,adminIds:ADMIN_IDS.split(',').map(s=>s.trim()).filter(Boolean),gen,stats,base:baseUrl})});
