// Bog‘lanishsiz QR generator (byte rejimi, xato tuzatish M, versiya 1–10) + PNG
const zlib=require('zlib');
const EXP=new Array(512),LOG=new Array(256);
(()=>{let x=1;for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d}for(let i=255;i<512;i++)EXP[i]=EXP[i-255]})();
const mul=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0;
function rsEc(data,n){let g=[1];for(let i=0;i<n;i++){const h=new Array(g.length+1).fill(0);for(let j=0;j<g.length;j++){h[j]^=g[j];h[j+1]^=mul(g[j],EXP[i])}g=h}
  const r=new Array(n).fill(0);for(const b of data){const f=b^r.shift();r.push(0);for(let i=0;i<n;i++)r[i]^=mul(g[i+1],f)}return r}
const V=[0,[10,[[1,16]]],[16,[[1,28]]],[26,[[1,44]]],[18,[[2,32]]],[24,[[2,43]]],[16,[[4,27]]],[18,[[4,31]]],[22,[[2,38],[2,39]]],[22,[[3,36],[2,37]]],[26,[[4,43],[1,44]]]];
const AL=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
const MASK=[(x,y)=>(x+y)%2==0,(x,y)=>y%2==0,(x,y)=>x%3==0,(x,y)=>(x+y)%3==0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2==0,(x,y)=>(x*y)%2+(x*y)%3==0,(x,y)=>((x*y)%2+(x*y)%3)%2==0,(x,y)=>((x+y)%2+(x*y)%3)%2==0];
function matrix(text){
  const bytes=Buffer.from(text,'utf8');let v=1;
  const cap=v=>V[v][1].reduce((a,[c,l])=>a+c*l,0);
  while(v<=10&&4+(v<10?8:16)+8*bytes.length>8*cap(v))v++;
  if(v>10)throw new Error('QR uchun matn juda uzun');
  const bits=[],push=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};
  push(4,4);push(bytes.length,v<10?8:16);for(const b of bytes)push(b,8);
  const total=cap(v)*8;push(0,Math.min(4,total-bits.length));while(bits.length%8)bits.push(0);
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));
  for(let p=0xEC;cw.length<cap(v);p^=0xEC^0x11)cw.push(p);
  const [ecn,groups]=V[v],blocks=[];let o=0;
  for(const [c,l] of groups)for(let i=0;i<c;i++){const d=cw.slice(o,o+l);o+=l;blocks.push({d,e:rsEc(d,ecn)})}
  const out=[],mx=Math.max(...blocks.map(b=>b.d.length));
  for(let i=0;i<mx;i++)for(const b of blocks)if(i<b.d.length)out.push(b.d[i]);
  for(let i=0;i<ecn;i++)for(const b of blocks)out.push(b.e[i]);
  const data=[];for(const b of out)for(let i=7;i>=0;i--)data.push((b>>i)&1);
  const n=17+4*v,m=Array.from({length:n},()=>new Array(n).fill(0)),fn=Array.from({length:n},()=>new Array(n).fill(false));
  const set=(x,y,val)=>{if(x>=0&&y>=0&&x<n&&y<n){m[y][x]=val?1:0;fn[y][x]=true}};
  for(const [cx,cy] of [[0,0],[n-7,0],[0,n-7]])for(let dy=-1;dy<=7;dy++)for(let dx=-1;dx<=7;dx++)
    set(cx+dx,cy+dy,dx>=0&&dx<=6&&dy>=0&&dy<=6&&(dx==0||dx==6||dy==0||dy==6||(dx>=2&&dx<=4&&dy>=2&&dy<=4)));
  for(let i=8;i<n-8;i++){set(i,6,i%2==0);set(6,i,i%2==0)}
  const al=AL[v];for(const ay of al)for(const ax of al){if((ax==6&&ay==6)||(ax==6&&ay==al[al.length-1])||(ay==6&&ax==al[al.length-1]))continue;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(ax+dx,ay+dy,Math.max(Math.abs(dx),Math.abs(dy))!=1)}
  if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>11)*0x1F25);const b=(v<<12)|r;
    for(let i=0;i<18;i++){const bit=(b>>i)&1,a=n-11+i%3,c=Math.floor(i/3);set(a,c,bit);set(c,a,bit)}}
  const fmt=mask=>{let r=mask;for(let i=0;i<10;i++)r=(r<<1)^((r>>9)*0x537);const b=((mask<<10)|r)^0x5412,g=i=>(b>>i)&1;
    for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
    for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,1)};
  fmt(0);
  let k=0;for(let right=n-1;right>=1;right-=2){if(right==6)right=5;for(let vert=0;vert<n;vert++)for(let j=0;j<2;j++){const x=right-j,y=((right+1)&2)==0?n-1-vert:vert;if(!fn[y][x]&&k<data.length)m[y][x]=data[k++]}}
  let best=null,bp=1e9;
  for(let mk=0;mk<8;mk++){
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fn[y][x]&&MASK[mk](x,y))m[y][x]^=1;
    fmt(mk);const p=penalty(m,n);if(p<bp){bp=p;best=m.map(r=>r.slice())}
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fn[y][x]&&MASK[mk](x,y))m[y][x]^=1;
  }
  return best;
}
function penalty(m,n){let p=0,dark=0;const rows=m.map(r=>r.join('')),cols=[];
  for(let x=0;x<n;x++)cols.push(m.map(r=>r[x]).join(''));
  for(const s of rows.concat(cols)){for(const t of s.match(/0{5,}|1{5,}/g)||[])p+=t.length-2;p+=40*(s.match(/(?=00001011101|10111010000)/g)||[]).length}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){dark+=m[y][x];if(x<n-1&&y<n-1&&m[y][x]==m[y][x+1]&&m[y][x]==m[y+1][x]&&m[y][x]==m[y+1][x+1])p+=3}
  return p+(Math.ceil(Math.abs(dark*20-n*n*10)/(n*n))-1)*10}
const CT=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc=b=>{let c=0xFFFFFFFF;for(const x of b)c=CT[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function chunk(t,d){const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]),c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])}
function png(text,target=800){
  const m=matrix(text),n=m.length,q=4,s=Math.max(6,Math.floor(target/(n+2*q))),w=(n+2*q)*s,raw=Buffer.alloc((w+1)*w,255);
  for(let y=0;y<w;y++){raw[y*(w+1)]=0;const my=Math.floor(y/s)-q;if(my<0||my>=n)continue;
    for(let x=0;x<w;x++){const mx=Math.floor(x/s)-q;if(mx>=0&&mx<n&&m[my][mx])raw[y*(w+1)+1+x]=0}}
  const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(w,4);ih[8]=8;ih[9]=0;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
module.exports={png,matrix};
