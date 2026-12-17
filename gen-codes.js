// Ishlatish: node gen-codes.js 100   -> codes.csv (kod,havola)
const fs=require('fs'),crypto=require('crypto'),path=require('path');
const {DatabaseSync}=require('node:sqlite');
try{for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*([^#]*?)\s*(#.*)?$/);if(m&&!(m[1] in process.env))process.env[m[1]]=m[2]}}catch{}
const n=parseInt(process.argv[2]||'10'),base=(process.env.BASE_URL||'http://localhost:3000').replace(/\/$/,'');
const db=new DatabaseSync(process.env.DB_PATH||path.join(__dirname,'data.db'));
db.exec('CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY,used INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP,used_at TEXT,name TEXT,wish TEXT,phone TEXT)');
const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',ins=db.prepare('INSERT OR IGNORE INTO codes(code) VALUES(?)');
const rows=['code,url'];
while(rows.length<=n){let c='';for(const b of crypto.randomBytes(10))c+=A[b%A.length];if(ins.run(c).changes)rows.push(`${c},${base}/?c=${c}`)}
fs.writeFileSync('codes.csv',rows.join('\n')+'\n');console.log(n+' ta kod yaratildi -> codes.csv');
