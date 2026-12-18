/* Rumah Kue Mini Games — inti poin, hadiah, voucher, dan 3 permainan.
   Data: localStorage (rkGame1 = pemain, rkGameCfg = pengaturan admin). */
const GV_SECRET="rk-2026-ganti-saya";           // ganti agar kode voucher unik untuk tokomu
const ADMIN_PIN="rumahkue-admin";               // ganti PIN admin! (perlindungan sisi-browser, bukan keamanan server)
const h53=(s,seed=0)=>{let a=0xdeadbeef^seed,b=0x41c6ce57^seed;for(let i=0,c;i<s.length;i++){c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return 4294967296*(2097151&b)+(a>>>0)};
const DEF={cap:300,spins:3,
 wheel:[{p:10,w:24},{p:20,w:22},{p:30,w:16},{p:50,w:10},{p:100,w:3},{r:"v5",w:6},{r:"bk",w:2},{p:5,w:17}],
 rewards:[
 {k:"v5",t:"Voucher Rp5.000",type:"fixed",v:5000,min:40000,days:14,cost:200,on:1},
 {k:"v10",t:"Voucher Rp10.000",type:"fixed",v:10000,min:75000,days:14,cost:380,on:1},
 {k:"vs",t:"Voucher Diskon Spesial 15%",type:"percent",v:15,max:20000,min:100000,days:30,cost:650,on:1},
 {k:"bn",t:"Bonus Nastar Premium",type:"bonus",pid:1,min:100000,days:30,cost:1200,stock:10,on:1},
 {k:"bk",t:"Bonus Kue Kacang",type:"bonus",pid:5,min:75000,days:30,cost:1000,stock:10,on:1}]};
const RKCFG=()=>{try{return{...DEF,...(window.RK_GAME_CONFIG||{}),...JSON.parse(localStorage.getItem("rkGameCfg")||"{}")}}catch{return DEF}};
const LEVELS=[[0,"Pemula Manis"],[100,"Pencicip"],[250,"Pembuat Kue"],[500,"Chef Muda"],[900,"Master Baker"],[1500,"Legenda Rumah Kue"]];
const BADGES={p1:["🧩","Puzzle Pertama"],p3:["🏅","Ahli Puzzle (3 menang)"],c1:["🧺","Penangkap Handal (skor 200+)"],w1:["🎡","Pemutar Pertama"],r1:["🎁","Penukar Pertama"],l3:["⭐","Level 3"]};
const gsave=d=>localStorage.setItem("rkGame1",JSON.stringify(d));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
function G(){let d;try{d=JSON.parse(localStorage.getItem("rkGame1"))}catch{}
 d=Object.assign({name:"",pts:0,xp:0,hist:[],red:[],badges:{},best:{puzzle:0,catch:0},day:"",earned:0,spins:0,wins:0,board:[]},d||{});
 if(d.day!==today()){d.day=today();d.earned=0;d.spins=0}return d}
const lvl=xp=>{let i=0;LEVELS.forEach((l,j)=>{if(xp>=l[0])i=j});return{n:i+1,name:LEVELS[i][1],next:LEVELS[i+1]?LEVELS[i+1][0]:null,base:LEVELS[i][0]}};
const fm=n=>"Rp"+Number(n).toLocaleString("id-ID");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rnd=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
function tt(m){typeof toast==="function"?toast(m):alert(m)}
let sndOn=localStorage.getItem("rkSnd")!=="0",AC;
function sfx(f=520,d=.1,t="sine"){if(!sndOn)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=t;o.frequency.value=f;g.gain.value=.06;o.connect(g);g.connect(AC.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.stop(AC.currentTime+d)}catch{}}
/* ---- poin ---- */
function award(game,pts,detail,free){const d=G(),cfg=RKCFG();let got=free?pts:Math.max(0,Math.min(pts,cfg.cap-d.earned));
 if(!free)d.earned+=got;d.pts+=got;d.xp+=got;d.hist.unshift({ts:Date.now(),game,detail,pts:got,cut:got<pts});d.hist=d.hist.slice(0,100);
 const b=(k)=>{if(!d.badges[k]){d.badges[k]=Date.now();tt("🏆 Lencana baru: "+BADGES[k][1])}};
 if(lvl(d.xp).n>=3)b("l3");gsave(d);return{got,d,b}}
function badge(k){const d=G();if(!d.badges[k]){d.badges[k]=Date.now();gsave(d);tt("🏆 Lencana baru: "+BADGES[k][1])}}
/* ---- voucher / hadiah ---- */
function mkCode(r){const e=Math.floor((Date.now()+r.days*864e5)/864e5).toString(36),n=Math.floor(rnd()*1679616).toString(36).padStart(4,"0").toUpperCase(),k=r.k.toUpperCase();
 return`GV-${k}-${e.toUpperCase()}-${n}-${h53(k+e+n+GV_SECRET).toString(36).slice(0,4).toUpperCase()}`}
function decode(code){const m=/^GV-([A-Z0-9]+)-([A-Z0-9]+)-([A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(String(code).trim().toUpperCase());if(!m)return null;
 const ok=h53(m[1]+m[2].toLowerCase()+m[3]+GV_SECRET).toString(36).slice(0,4).toUpperCase()===m[4]||h53(m[1]+m[2]+m[3]+GV_SECRET).toString(36).slice(0,4).toUpperCase()===m[4];
 return{ok,key:m[1].toLowerCase(),exp:parseInt(m[2].toLowerCase(),36)*864e5+864e5-1}}
const bonusLeft=r=>{const used=G().red.filter(x=>x.k===r.k&&x.cost>=0&&x.status!=="batal").length;return Math.max(0,(r.stock??0)-used)};
const prodOk=r=>r.type!=="bonus"||(typeof getStock==="function"&&getStock(r.pid)>0);
function issue(r,src){const d=G(),code=mkCode(r);
 d.red.unshift({code,k:r.k,t:r.t,type:r.type,v:r.v,max:r.max,min:r.min,pid:r.pid,cost:src==="roda"?0:r.cost,src,status:"pending",ts:Date.now(),exp:decode(code).exp});gsave(d);return code}
function redeem(k){const r=RKCFG().rewards.find(x=>x.k===k),d=G();
 if(!r||!r.on)return tt("Hadiah tidak tersedia");
 if(d.pts<r.cost)return tt("Poin belum cukup");
 if(r.type==="bonus"&&(bonusLeft(r)<=0||!prodOk(r)))return tt("Stok bonus/produk sedang habis");
 d.pts-=r.cost;gsave(d);const c=issue(r,"tukar");badge("r1");tt("Berhasil! Kode "+c+" menunggu validasi admin");sfx(700,.2);return c}
function resolveVoucher(code){code=code.trim().toUpperCase();const x=G().red.find(r=>r.code===code);
 if(!x)return{ok:false,error:"Kode voucher game tidak ada di perangkat ini."};
 if(x.status==="pending")return{ok:false,error:"Voucher ini belum divalidasi admin."};
 if(x.status==="used")return{ok:false,error:"Voucher ini sudah dipakai."};
 if(x.status!=="active")return{ok:false,error:"Voucher tidak aktif."};
 if(Date.now()>x.exp)return{ok:false,error:"Voucher sudah kedaluwarsa."};
 return{ok:true,voucher:{type:x.type==="fixed"?"fixed":x.type,value:x.v||0,max:x.max,min:x.min||0,productId:x.pid,title:x.t,desc:x.t+" (min. belanja "+fm(x.min||0)+")"}}}
window.RKGame={isGameCode:c=>/^GV-/.test(c),resolveVoucher,
 activeVouchers:()=>G().red.filter(x=>x.status==="active"&&Date.now()<=x.exp),
 markVoucherUsed(code,oid){const d=G(),x=d.red.find(r=>r.code===code.toUpperCase());if(x){x.status="used";x.order=oid;x.usedAt=Date.now();gsave(d)}}};
/* ---- UI ---- */
const $g=s=>document.querySelector(s),IMGS=()=>PRODUCTS.map(p=>p.img);
let view="home",stop=null;
function gtop(){const d=G(),l=lvl(d.xp),pc=l.next?Math.round((d.xp-l.base)/(l.next-l.base)*100):100;
 return`<div class="gm-top"><div><b>${esc(d.name||"Pemain")}</b> · Lv.${l.n} ${l.name}<div class="gm-bar"><i style="width:${pc}%"></i></div></div><div class="gm-pts">⭐ ${d.pts} poin</div><button class="gm-snd" onclick="sndOn=!sndOn;localStorage.setItem('rkSnd',sndOn?1:0);go(view)">${sndOn?"🔊":"🔇"}</button></div>
 <p class="gm-note">Poin hari ini: ${d.earned}/${RKCFG().cap} (batas harian permainan)</p>`}
function go(v){if(stop){stop();stop=null}view=v;history.replaceState(null,"","#"+v);const el=$g("#gm");
 document.querySelectorAll(".gm-tabs button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));
 (({home,puzzle,wheel,catchg,rewards,profile,rules})[v]||home)(el)}
function nameGate(){const d=G();if(d.name)return true;const n=prompt("Nama pemain (untuk profil & peringkat di perangkat ini):","");if(n&&n.trim()){d.name=n.trim().slice(0,20);gsave(d);return true}tt("Isi nama dulu ya");return false}
function home(el){const c=[["puzzle","🧩","Puzzle Gambar Kue","Susun foto kue jadi utuh. 3 tingkat kesulitan."],["wheel","🎡","Roda Keberuntungan","Putar & menangkan poin, voucher, atau bonus kue."],["catchg","🧺","Tangkap Kue","Tangkap kue yang jatuh, jaga nyawamu!"]];
 el.innerHTML=gtop()+`<div class="gm-cards">${c.map(x=>`<article class="gm-card"><div class="gm-ill">${x[1]}<img src="${PRODUCTS[Math.floor(rnd()*PRODUCTS.length)].img}" alt=""></div><h3>${x[2]}</h3><p>${x[3]}</p><button class="btn" onclick="nameGate()&&go('${x[0]}')">Main ▶</button></article>`).join("")}</div>`}
/* --- puzzle --- */
function puzzle(el){const S={3:20,4:40,5:70};let n=3,img=0,arr=[],sel=-1,t0=0,tm=null,done=false;
 el.innerHTML=gtop()+`<div class="gm-panel"><div class="gm-ctl"><label>Tingkat <select id="pz-n"><option value="3">Mudah 3×3</option><option value="4">Sedang 4×4</option><option value="5">Sulit 5×5</option></select></label><label>Gambar <select id="pz-i">${PRODUCTS.map((p,i)=>`<option value="${i}">${p.name}</option>`).join("")}</select></label><button class="btn" id="pz-go">Mulai / Ulang</button><span class="gm-time" id="pz-t">00:00</span></div><div id="pz" class="pz"></div><p class="gm-note" id="pz-m">Ketuk dua kepingan untuk saling menukar posisi.</p></div>`;
 const fmt=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
 const draw=()=>{const b=$g("#pz");b.style.gridTemplateColumns=`repeat(${n},1fr)`;b.innerHTML=arr.map((v,i)=>`<button class="pt ${i===sel?"sel":""} ${v===i?"ok":""}" data-i="${i}" style="background-image:url(${PRODUCTS[img].img});background-size:${n*100}% ${n*100}%;background-position:${(v%n)*100/(n-1)}% ${Math.floor(v/n)*100/(n-1)}%" aria-label="Kepingan ${i+1}"></button>`).join("")};
 const start=()=>{clearInterval(tm);n=+$g("#pz-n").value;img=+$g("#pz-i").value;done=false;sel=-1;arr=[...Array(n*n).keys()];
  do{for(let i=arr.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}}while(arr.every((v,i)=>v===i));
  t0=Date.now();$g("#pz-m").textContent="Selesaikan secepat mungkin!";tm=setInterval(()=>$g("#pz-t").textContent=fmt(Math.floor((Date.now()-t0)/1000)),500);draw()};
 stop=()=>clearInterval(tm);
 $g("#pz-go").onclick=()=>{nameGate()&&start()};$g("#pz-n").onchange=$g("#pz-i").onchange=()=>arr.length&&start();
 $g("#pz").onclick=e=>{const b=e.target.closest(".pt");if(!b||done)return;const i=+b.dataset.i;if(sel<0)sel=i;else{if(sel!==i){[arr[sel],arr[i]]=[arr[i],arr[sel]];sfx(440,.06)}sel=-1}draw();
  if(arr.every((v,j)=>v===j)){done=true;clearInterval(tm);const s=Math.floor((Date.now()-t0)/1000),par=n*n*6,pts=Math.round(S[n]*(1+.5*Math.max(0,1-s/par)));
   const r=award("Puzzle "+n+"×"+n,pts,PRODUCTS[img].name+" · "+fmt(s));const d=r.d;d.wins++;d.best.puzzle=Math.max(d.best.puzzle,r.got);d.board.push({g:"Puzzle",n:d.name,s:r.got,ts:Date.now()});gsave(d);badge("p1");if(d.wins>=3)badge("p3");sfx(880,.4);
   $g("#pz-m").innerHTML=`🎉 Selesai dalam ${fmt(s)}! +${r.got} poin${r.got<pts?" (dibatasi batas harian)":""}`;document.querySelector(".gm-pts").textContent="⭐ "+G().pts+" poin"}}}
/* --- roda --- */
function wheelSegs(){const c=RKCFG();return c.wheel.map(s=>s.r?{...s,l:c.rewards.find(r=>r.k===s.r)?.t.replace("Voucher ","🎟 ").replace("Bonus ","🎁 ")||s.r}:{...s,l:"+"+s.p+" poin"})}
function wheel(el){const segs=wheelSegs(),N=segs.length,sa=360/N;let rot=0,busy=false;const cfg=RKCFG(),tot=segs.reduce((a,s)=>a+s.w,0);
 const grad=segs.map((s,i)=>`${i%2?"#f5dfc7":"#fffaf2"} ${i*sa}deg ${(i+1)*sa}deg`).join(",");
 el.innerHTML=gtop()+`<div class="gm-panel gm-wheel"><div class="wl-wrap"><i class="wl-ptr">▼</i><div class="wl" id="wl" style="background:conic-gradient(${grad})">${segs.map((s,i)=>`<span style="transform:rotate(${(i+.5)*sa}deg)"><b>${s.l}</b></span>`).join("")}</div></div><button class="btn" id="wl-go">Putar Roda</button><p class="gm-note" id="wl-m">Sisa putaran hari ini: ${cfg.spins-G().spins}/${cfg.spins}</p>
 <details open><summary>Peluang hadiah (transparan)</summary><table class="gm-tab">${segs.map(s=>`<tr><td>${s.l}</td><td>${(s.w/tot*100).toFixed(1)}%</td></tr>`).join("")}</table><small>Hasil diundi dengan pengacak kriptografis browser sebelum roda berputar. Jika stok hadiah habis, hasil dialihkan ke +30 poin.</small></details></div>`;
 $g("#wl-go").onclick=()=>{if(busy||!nameGate())return;const d=G();if(d.spins>=cfg.spins)return tt("Putaran hari ini habis. Kembali lagi besok!");
  d.spins++;gsave(d);busy=true;let x=rnd()*tot,i=0;for(;i<N;i++){x-=segs[i].w;if(x<0)break}i=Math.min(i,N-1);let s=segs[i],note="";
  if(s.r){const r=cfg.rewards.find(q=>q.k===s.r);if(!r||!r.on||(r.type==="bonus"&&(bonusLeft(r)<=0||!prodOk(r)))){s={p:30,l:"+30 poin"};note=" (stok hadiah habis, dialihkan)"}}
  const tgt=360*6-(i*sa+sa*(.2+rnd()*.6));rot=Math.ceil(rot/360)*360+tgt;const w=$g("#wl");w.style.transition="transform 4.5s cubic-bezier(.12,.7,.1,1)";w.style.transform=`rotate(${rot}deg)`;let tk=setInterval(()=>sfx(300+rnd()*200,.03,"square"),180);
  setTimeout(()=>{clearInterval(tk);busy=false;let m;if(s.r){const r=cfg.rewards.find(q=>q.k===s.r);const c=issue(r,"roda");award("Roda",0,r.t+" · "+c,1);m=`🎉 ${r.t}! Kode ${c} — tunjukkan ke admin untuk divalidasi.`}else{const a=award("Roda",s.p,"Hadiah roda",1);m=`🎉 Kamu dapat +${s.p} poin!${note}`}
   const dd=G();dd.board.push({g:"Roda",n:dd.name,s:s.p||0,ts:Date.now()});gsave(dd);badge("w1");sfx(900,.4);$g("#wl-m").textContent=m+` Sisa putaran: ${cfg.spins-G().spins}`;document.querySelector(".gm-pts").textContent="⭐ "+G().pts+" poin"},4600)}}
/* --- tangkap kue --- */
function catchg(el){el.innerHTML=gtop()+`<div class="gm-panel"><div class="ct-hud"><span id="ct-s">Skor 0</span><span id="ct-l">❤❤❤</span><span id="ct-t">60s</span></div><canvas id="ct" width="360" height="520"></canvas><div class="gm-ctl"><button class="btn" id="ct-go">Mulai / Ulang</button></div><p class="gm-note" id="ct-m">Geser jari/mouse atau pakai ← → untuk menggerakkan keranjang. 🌟 emas = +30. Hindari kue gosong (hitam)!</p></div>`;
 const cv=$g("#ct"),cx=cv.getContext("2d"),W=360,H=520,ims=PRODUCTS.map(p=>{const i=new Image();i.src=p.img;return i});let raf,run=false,bx=W/2,keys={};
 const move=e=>{const r=cv.getBoundingClientRect(),x=(e.touches?e.touches[0].clientX:e.clientX);bx=Math.max(40,Math.min(W-40,(x-r.left)/r.width*W));e.preventDefault&&e.cancelable&&e.preventDefault()};
 cv.addEventListener("pointermove",move);cv.addEventListener("touchmove",move,{passive:false});
 const kd=e=>{keys[e.key]=1;if(["ArrowLeft","ArrowRight"].includes(e.key))e.preventDefault()},ku=e=>delete keys[e.key];addEventListener("keydown",kd);addEventListener("keyup",ku);
 stop=()=>{run=false;cancelAnimationFrame(raf);removeEventListener("keydown",kd);removeEventListener("keyup",ku)};
 const frame=()=>{cx.clearRect(0,0,W,H);cx.fillStyle="#fffaf2";cx.fillRect(0,0,W,H);cx.fillStyle="#4a2e20";cx.font="14px sans-serif";cx.fillText("Tekan Mulai",130,260)};frame();
 $g("#ct-go").onclick=()=>{if(!nameGate())return;stop();addEventListener("keydown",kd);addEventListener("keyup",ku);stop=()=>{run=false;cancelAnimationFrame(raf);removeEventListener("keydown",kd);removeEventListener("keyup",ku)};
  let items=[],score=0,lives=3,t=0,sp=0,last=performance.now();run=true;
  const hud=()=>{$g("#ct-s").textContent="Skor "+score;$g("#ct-l").textContent="❤".repeat(lives)+"🖤".repeat(3-lives);$g("#ct-t").textContent=Math.max(0,Math.ceil(60-t))+"s"};
  const end=()=>{run=false;const pts=Math.min(80,Math.floor(score/5)),r=award("Tangkap Kue",pts,"Skor "+score);const d=r.d;d.best.catch=Math.max(d.best.catch,score);d.board.push({g:"Tangkap",n:d.name,s:score,ts:Date.now()});gsave(d);if(score>=200)badge("c1");sfx(300,.5);
   $g("#ct-m").innerHTML=`Permainan selesai! Skor ${score} → +${r.got} poin${r.got<pts?" (dibatasi batas harian)":""}.`;document.querySelector(".gm-pts").textContent="⭐ "+G().pts+" poin"};
  const loop=now=>{if(!run)return;const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;sp+=dt;
   if(keys.ArrowLeft||keys.a)bx-=320*dt;if(keys.ArrowRight||keys.d)bx+=320*dt;bx=Math.max(40,Math.min(W-40,bx));
   if(sp>Math.max(.4,1.05-t/75)){sp=0;const q=rnd();items.push({x:30+rnd()*(W-60),y:-40,k:q<.1?"gold":q<.2?"burnt":"cake",i:Math.floor(rnd()*ims.length)})}
   const v=130+t*3.5;cx.fillStyle="#fffaf2";cx.fillRect(0,0,W,H);
   items=items.filter(o=>{o.y+=v*dt;const hit=o.y>H-70&&o.y<H-20&&Math.abs(o.x-bx)<48;
    if(hit){if(o.k==="burnt"){lives--;sfx(160,.2,"sawtooth")}else{score+=o.k==="gold"?30:10;sfx(o.k==="gold"?1000:600,.08)}hud();return false}
    if(o.y>H){if(o.k!=="burnt"){lives--;sfx(200,.15);hud()}return false}
    cx.save();cx.beginPath();cx.arc(o.x,o.y,24,0,7);cx.clip();if(o.k==="burnt"){cx.fillStyle="#222";cx.fillRect(o.x-24,o.y-24,48,48);cx.fillStyle="#fff";cx.font="20px serif";cx.fillText("🔥",o.x-11,o.y+7)}else cx.drawImage(ims[o.i],o.x-24,o.y-24,48,48);cx.restore();
    if(o.k==="gold"){cx.strokeStyle="#c9a24b";cx.lineWidth=4;cx.beginPath();cx.arc(o.x,o.y,25,0,7);cx.stroke()}return true});
   cx.fillStyle="#6b4530";cx.fillRect(bx-42,H-50,84,28);cx.fillStyle="#c9a24b";cx.fillRect(bx-42,H-50,84,6);hud();
   if(lives<=0||t>=60)return end();raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)}}
/* --- hadiah, profil, aturan --- */
function rewards(el){const d=G(),cfg=RKCFG(),mine=d.red;
 el.innerHTML=gtop()+`<h3 class="gm-h">Katalog Hadiah</h3><div class="gm-cards">${cfg.rewards.filter(r=>r.on).map(r=>{const left=r.type==="bonus"?bonusLeft(r):null,dis=d.pts<r.cost||(r.type==="bonus"&&(left<=0||!prodOk(r)));return`<article class="gm-card"><div class="gm-ill">${r.type==="bonus"?"🎁":"🎟"}</div><h3>${r.t}</h3><p>Min. belanja ${fm(r.min||0)} · berlaku ${r.days} hari${r.type==="bonus"?` · stok bonus ${left}`:""}</p><button class="btn" ${dis?"disabled":""} onclick="redeem('${r.k}');go('rewards')">${r.cost} poin</button></article>`}).join("")}</div>
 <h3 class="gm-h">Hadiah Saya</h3>${mine.length?`<div class="gm-list">${mine.map(x=>`<div class="gm-row"><div><b>${esc(x.t)}</b><br><code>${x.code}</code><br><small>Min. ${fm(x.min||0)} · s/d ${new Date(x.exp).toLocaleDateString("id-ID")} · ${x.src==="roda"?"dari roda":"ditukar "+x.cost+" poin"}</small></div><span class="gm-st ${x.status}">${{pending:"Menunggu validasi admin",active:"Aktif — pakai di checkout",used:"Terpakai"}[x.status]||x.status}</span></div>`).join("")}</div>`:"<p class='gm-note'>Belum ada hadiah.</p>"}`}
function profile(el){const d=G(),l=lvl(d.xp),rows=d.board.slice().sort((a,b)=>b.s-a.s).slice(0,10);
 el.innerHTML=gtop()+`<div class="gm-panel"><h3>Profil</h3><p>Nama: <b>${esc(d.name||"-")}</b> <button class="btn btn-outline btn-sm" onclick="const n=prompt('Nama baru:',G().name);if(n){const d=G();d.name=n.trim().slice(0,20);gsave(d);go('profile')}">Ubah</button><br>Level ${l.n} — ${l.name} · XP ${d.xp}${l.next?" / "+l.next:""} · Total poin ${d.pts}<br>Rekor: Puzzle ${d.best.puzzle} poin · Tangkap Kue ${d.best.catch} skor</p>
 <h3>Lencana</h3><div class="gm-badges">${Object.entries(BADGES).map(([k,b])=>`<span class="${d.badges[k]?"on":""}" title="${b[1]}">${b[0]}<small>${b[1]}</small></span>`).join("")}</div>
 <h3>Papan Peringkat (perangkat ini)</h3><table class="gm-tab">${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.n)}</td><td>${r.g}</td><td>${r.s}</td></tr>`).join("")||"<tr><td>Belum ada permainan</td></tr>"}</table>
 <h3>Riwayat Permainan</h3><div class="gm-list">${d.hist.slice(0,15).map(x=>`<div class="gm-row"><span>${esc(x.game)} · ${esc(x.detail)}<br><small>${new Date(x.ts).toLocaleString("id-ID")}</small></span><b>+${x.pts}</b></div>`).join("")||"<p class='gm-note'>Kosong.</p>"}</div>
 <h3>Riwayat Penukaran</h3><div class="gm-list">${d.red.map(x=>`<div class="gm-row"><span>${esc(x.t)}<br><small>${x.code}</small></span><span class="gm-st ${x.status}">${x.status}</span></div>`).join("")||"<p class='gm-note'>Kosong.</p>"}</div></div>`}
function rules(el){const c=RKCFG();el.innerHTML=gtop()+`<div class="gm-panel"><h3>Aturan Permainan</h3><ul><li>Poin hanya bisa didapat dari permainan; batas poin permainan per hari: <b>${c.cap}</b>. Roda: maks <b>${c.spins}</b> putaran/hari.</li><li>Puzzle: 3×3 = 20, 4×4 = 40, 5×5 = 70 poin, bonus hingga 50% bila cepat. Tangkap Kue: skor ÷ 5 (maks 80 poin).</li><li>Hadiah ditentukan acak dan peluangnya ditampilkan di halaman Roda.</li><li>Voucher & bonus kue <b>baru aktif setelah divalidasi admin</b>. Voucher punya kode unik, masa berlaku, minimum belanja, dan hanya sekali pakai. Bonus kue mengikuti stok produk.</li><li>Poin tidak bisa diuangkan. Admin berhak membatalkan hadiah dari kecurangan.</li></ul><p class="gm-note">Data tersimpan di browser perangkat ini (localStorage): tidak tersinkron antar perangkat, dan peringkat hanya mencakup pemain di perangkat ini.</p></div>`}
document.addEventListener("DOMContentLoaded",()=>{if(!$g("#gm"))return;go((location.hash||"#home").slice(1)||"home")});
addEventListener("hashchange",()=>{if($g("#gm")&&(location.hash.slice(1)||"home")!==view)go(location.hash.slice(1)||"home")});
