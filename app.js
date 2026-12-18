/* Rumah Kue Premium - interaksi frontend
   Fitur: detail produk, checkout, voucher, review, pelacakan pesanan.
   (Asisten "Tanya AI" ada di tanya-ai.js) */

/* ============================================================
   1. DATA & PENGATURAN  (ubah di sini)
   ============================================================ */
let PRODUCTS = [
 {id:1,name:"Nastar Premium",cat:"Nastar",price:45000,weight:"Toples",stock:24,desc:"Kue nastar lembut dengan isian selai nanas homemade yang legit dan aroma butter.",img:"assets/nastar-premium.webp"},
 {id:2,name:"Kastengel Keju",cat:"Kastengel",price:48000,weight:"Toples",stock:8,desc:"Kastengel renyah dan gurih dengan taburan keju pilihan di setiap gigitan.",img:"assets/kastengel-keju.webp"},
 {id:3,name:"Cookies Cokelat",cat:"Cookies",price:42000,weight:"Toples",stock:18,desc:"Cookies cokelat dengan rasa kakao pekat, tekstur renyah di luar dan lembut di dalam.",img:"assets/cookies-cokelat.webp"},
 {id:4,name:"Putri Salju",cat:"Putri Salju",price:47000,weight:"Toples",stock:20,desc:"Kue kering lembut berbentuk bulan sabit dengan taburan gula halus melimpah yang lumer di mulut.",img:"assets/putri-salju.webp"},
 {id:5,name:"Kue Kacang",cat:"Kue Kacang",price:40000,weight:"Toples",stock:20,desc:"Kue kering klasik dengan topping kacang pilihan, rasa gurih dan renyah di setiap gigitan.",img:"assets/kue-kacang.webp"}
 /* Tambah foto galeri: gallery:["assets/foto-1.webp","assets/foto-2.webp"]
    Stok: ubah angka "stock". Stok berkurang otomatis di browser setelah pesanan dibuat. */
];
// Sinkronisasi katalog dari dashboard admin (tetap lokal pada browser ini).
try { const saved = JSON.parse(localStorage.getItem("rkAdminProducts") || "null"); if (Array.isArray(saved) && saved.length) PRODUCTS = saved; } catch {}

// Masukkan nomor WhatsApp admin format 62xxxxxxxxxx agar tombol pemesanan membuka chat toko.
const WHATSAPP_NUMBER = "";

const SHIPPING_FEE = 12000;        // ongkos kirim standar
const FREE_SHIPPING_MIN = 150000;  // gratis ongkir mulai subtotal ini
const LOW_STOCK_LIMIT = 10;        // tampil "stok menipis" jika <= angka ini

// Voucher promo. type: percent = diskon persen, shipping = gratis ongkir.
const VOUCHERS = {
 HEMAT10:   {type:"percent",  value:10, min:50000,  title:"Diskon 10%",  desc:"Diskon 10% untuk belanja minimal Rp50.000"},
 RUMAHKUE15:{type:"percent",  value:15, min:100000, title:"Diskon 15%",  desc:"Diskon 15% untuk belanja minimal Rp100.000"},
 ONGKIR:    {type:"shipping", value:0,  min:0,      title:"Gratis ongkir", desc:"Gratis ongkos kirim (untuk belanja di bawah Rp150.000)"}
};

// Isi jika ingin menampilkan ulasan awal. Contoh: {name:"Nama",rating:5,message:"...",pid:1,ts:Date.now()}
const SEED_REVIEWS = [];

// Pelacakan pesanan: SIMULASI otomatis berdasarkan waktu sejak pesanan dibuat (menit).
const TRACK_STAGES = [
 {title:"Pesanan dibuat",       desc:"Pesananmu sudah tercatat."},
 {title:"Dikonfirmasi toko",    desc:"Admin memeriksa pesanan dan ketersediaan stok."},
 {title:"Sedang disiapkan",     desc:"Kue kering disiapkan dengan teliti."},
 {title:"Dikemas",              desc:"Toples dikemas rapi agar aman selama perjalanan."},
 {title:"Dalam pengiriman",     desc:"Pesanan dalam perjalanan ke alamatmu."},
 {title:"Pesanan selesai",      desc:"Pesanan sudah sampai. Selamat menikmati!"}
];
const TRACK_STAGE_MINUTES = [0,1,3,6,10,15];

/* ============================================================
   2. UTILITAS
   ============================================================ */
const $ = s => document.querySelector(s);
const money = n => "Rp" + Number(n).toLocaleString("id-ID");
const safeRead = (key,fallback=[]) => {try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback))}catch{return fallback}};
const safeWrite = (key,value) => {try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const escapeHTML = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate = ts => new Date(ts).toLocaleString("id-ID",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
const starsText = n => "★".repeat(Math.round(n)) + "☆".repeat(5-Math.round(n));
const productById = id => PRODUCTS.find(p=>p.id===Number(id));
const asArray = v => Array.isArray(v) ? v : [];

function toast(message){
 let el=document.getElementById("rk-toast");
 if(!el){el=document.createElement("div");el.id="rk-toast";el.className="rk-toast";el.setAttribute("role","status");document.body.appendChild(el)}
 el.textContent=message;el.classList.add("show");clearTimeout(window.rkToastTimer);
 window.rkToastTimer=setTimeout(()=>el.classList.remove("show"),2800);
}

/* ============================================================
   3. STOK, KERANJANG, WISHLIST
   ============================================================ */
const getSold = () => { const s=safeRead("rumahKueSold",{}); return s&&typeof s==="object"&&!Array.isArray(s)?s:{} };
const getStock = id => { const p=productById(id); return p ? Math.max(0,p.stock-(Number(getSold()[id])||0)) : 0 };
const getWishlist = () => asArray(safeRead("rumahKueWishlist",[]));
const getCart = () => asArray(safeRead("kueCart",[]))
 .filter(x=>x&&productById(x.id)&&x.qty>0)
 .map(x=>({id:x.id,qty:Math.min(99,Math.floor(x.qty),getStock(x.id))}))
 .filter(x=>x.qty>0);
const cartQtyOf = id => (getCart().find(x=>x.id===id)||{}).qty||0;

function saveCart(c){safeWrite("kueCart",c);updateBadges()}
function updateBadges(){
 document.querySelectorAll(".cart-count").forEach(e=>e.textContent=getCart().reduce((s,x)=>s+x.qty,0));
 document.querySelectorAll(".wishlist-count").forEach(e=>e.textContent=getWishlist().length);
}
function addToCart(id,qty=1){
 const p=productById(id); if(!p)return false;
 const stock=getStock(id), have=cartQtyOf(id), room=Math.min(99,stock)-have;
 if(stock<=0){toast("Maaf, stok "+p.name+" sedang habis");return false}
 if(room<=0){toast("Jumlah di keranjang sudah mencapai stok ("+stock+")");return false}
 const add=Math.min(qty,room);
 const c=getCart(),item=c.find(x=>x.id===id);
 if(item)item.qty+=add;else c.push({id,qty:add});
 saveCart(c);
 toast(add<qty?"Stok tersisa "+stock+". Jumlah disesuaikan.":"✓ Produk ditambahkan ke keranjang");
 return true;
}
function toggleWishlist(id){
 let w=getWishlist();w=w.includes(id)?w.filter(x=>x!==id):[...w,id];
 safeWrite("rumahKueWishlist",w);updateBadges();refreshProductViews();
 toast(w.includes(id)?"♡ Ditambahkan ke wishlist":"Produk dihapus dari wishlist");
}

/* ============================================================
   4. VOUCHER & TOTAL
   ============================================================ */
function calcTotals(cart,code){
 const sub=cart.reduce((s,x)=>{const p=productById(x.id);return s+(p?p.price*x.qty:0)},0);
 const shipBase=sub===0?0:(sub>=FREE_SHIPPING_MIN?0:SHIPPING_FEE);
 let discount=0,shipDiscount=0,voucher=null,error="";
 code=String(code||"").trim().toUpperCase();
 if(code){
  let v=VOUCHERS[code],gerr="";
  if(!v&&window.RKGame&&RKGame.isGameCode(code)){const r=RKGame.resolveVoucher(code);if(r.ok)v=r.voucher;else gerr=r.error}
  if(!v)error=gerr||"Kode voucher tidak ditemukan.";
  else if(sub===0)error="Tambahkan produk ke keranjang dulu sebelum memakai voucher.";
  else if(sub<v.min)error="Voucher "+code+" berlaku untuk belanja minimal "+money(v.min)+".";
  else if(v.type==="bonus"&&getStock(v.productId)-((cart.find(x=>x.id===v.productId)||{}).qty||0)<1)error="Stok bonus kue sedang habis."
  else if(v.type==="shipping"&&shipBase===0)error="Ongkir kamu sudah gratis, voucher ONGKIR tidak diperlukan.";
  else{
   voucher={code,...v};
   if(v.type==="percent"){discount=Math.round(sub*v.value/100);if(v.max)discount=Math.min(discount,v.max)}
   if(v.type==="fixed")discount=Math.min(v.value,sub);
   if(v.type==="shipping")shipDiscount=shipBase;
  }
 }
 const ship=shipBase-shipDiscount;
 return {sub,discount,shipBase,shipDiscount,ship,total:sub-discount+ship,voucher,error,bonus:voucher&&voucher.type==="bonus"?productById(voucher.productId):null};
}

/* ============================================================
   5. REVIEW PELANGGAN
   ============================================================ */
const getReviews = () => [...asArray(safeRead("rumahKueReviews",[])),...SEED_REVIEWS]
 .map(r=>({name:String(r.name||"Pelanggan"),rating:Math.min(5,Math.max(1,Math.round(Number(r.rating))||5)),message:String(r.message||""),pid:Number(r.pid)||0,ts:r.ts||0}));
function reviewStats(pid){
 const list=getReviews().filter(r=>!pid||r.pid===pid);
 const dist=[0,0,0,0,0,0];list.forEach(r=>dist[r.rating]++);
 const count=list.length,avg=count?list.reduce((s,r)=>s+r.rating,0)/count:0;
 return {list,count,avg,dist};
}
const RATING_HINT = {1:"Tidak puas",2:"Kurang",3:"Cukup",4:"Puas",5:"Sangat puas"};

function reviewSummaryHTML(st){
 if(!st.count)return '<div class="rating-summary empty-rating"><strong>Belum ada ulasan</strong><span>Jadilah pelanggan pertama yang memberi ulasan.</span></div>';
 const bars=[5,4,3,2,1].map(n=>`<div class="bar-row"><span>${n} ★</span><div class="bar"><i style="width:${Math.round(st.dist[n]/st.count*100)}%"></i></div><span>${st.dist[n]}</span></div>`).join("");
 return `<div class="rating-summary"><div class="rating-big"><strong>${st.avg.toFixed(1).replace(".",",")}</strong><div class="review-stars" aria-label="Rating ${st.avg.toFixed(1)} dari 5">${starsText(st.avg)}</div><span>${st.count} ulasan</span></div><div class="rating-bars">${bars}</div></div>`;
}
function reviewCard(r,showProduct){
 const p=productById(r.pid);
 return `<article class="panel review-card"><div class="review-head"><strong>${escapeHTML(r.name)}</strong>${r.ts?`<small>${fmtDate(r.ts).split(",")[0]}</small>`:""}</div><div class="review-stars" aria-label="Rating ${r.rating} dari 5">${starsText(r.rating)}</div>${showProduct&&p?`<span class="review-tag">${p.name}</span>`:""}<p class="muted-copy">${escapeHTML(r.message)}</p></article>`;
}
function renderReviewBlock(summaryEl,listEl,pid,limit,showProduct){
 const st=reviewStats(pid);
 if(summaryEl)summaryEl.innerHTML=reviewSummaryHTML(st);
 if(listEl)listEl.innerHTML=st.count?st.list.slice(0,limit).map(r=>reviewCard(r,showProduct)).join(""):'';
}
function renderReviews(){
 const list=document.getElementById("review-list");
 if(list)renderReviewBlock(document.getElementById("review-summary"),list,0,6,true);
 const dList=document.getElementById("detail-review-list");
 if(dList){const p=currentProduct();renderReviewBlock(document.getElementById("detail-review-summary"),dList,p.id,10,false)}
}
function reviewFormHTML(prefix,pid){
 const productField=pid
  ?`<input type="hidden" name="pid" value="${pid}">`
  :`<div class="form-field"><label for="${prefix}-pid">Produk yang diulas</label><select id="${prefix}-pid" name="pid"><option value="0">Rumah Kue secara umum</option>${PRODUCTS.map(p=>`<option value="${p.id}">${p.name}</option>`).join("")}</select></div>`;
 const stars=[5,4,3,2,1].map(r=>`<input type="radio" name="rating" id="${prefix}-r${r}" value="${r}"><label for="${prefix}-r${r}" title="${r} bintang"><span class="sr-only">${r} bintang</span>★</label>`).join("");
 return `<h3>Tulis ulasanmu</h3><form class="review-form" novalidate>${productField}
  <div class="form-field"><label for="${prefix}-name">Nama</label><input id="${prefix}-name" name="name" required maxlength="40" placeholder="Nama kamu" autocomplete="name"></div>
  <div class="form-field"><span class="field-label">Rating</span><div class="star-row"><fieldset class="star-input"><legend class="sr-only">Pilih rating</legend>${stars}</fieldset><span class="rating-hint" aria-live="polite">Pilih bintang</span></div></div>
  <div class="form-field"><label for="${prefix}-msg">Komentar</label><textarea id="${prefix}-msg" name="message" rows="3" maxlength="300" required placeholder="Ceritakan rasa, kemasan, atau pengalamanmu..."></textarea></div>
  <button class="btn" type="submit">Kirim Ulasan</button></form>`;
}
function initReviewForms(){
 document.querySelectorAll(".review-form-root").forEach((root,i)=>{
  const pid=root.dataset.pid==="current"?currentProduct().id:(Number(root.dataset.pid)||0);
  root.innerHTML=reviewFormHTML("rf"+i,pid);
  const f=root.querySelector("form"),hint=root.querySelector(".rating-hint");
  f.addEventListener("change",e=>{if(e.target.name==="rating")hint.textContent=RATING_HINT[e.target.value]});
  f.addEventListener("submit",e=>{
   e.preventDefault();
   const name=f.elements.name.value.trim(),message=f.elements.message.value.trim(),rating=Number(f.elements.rating.value);
   if(!rating){toast("Pilih rating bintang dulu ya");return}
   if(!name){toast("Isi namamu dulu ya");f.elements.name.focus();return}
   if(message.length<5){toast("Komentar minimal 5 karakter");f.elements.message.focus();return}
   const reviews=asArray(safeRead("rumahKueReviews",[]));
   reviews.unshift({name,rating,message,pid:Number(f.elements.pid.value)||0,ts:Date.now()});
   safeWrite("rumahKueReviews",reviews.slice(0,200));
   f.reset();hint.textContent="Pilih bintang";
   refreshProductViews();renderReviews();renderDetail();
   toast("Terima kasih atas ulasannya!");
  });
 });
}

/* ============================================================
   6. KATALOG, BERANDA, WISHLIST
   ============================================================ */
function stockBadge(p){
 const s=getStock(p.id);
 if(s<=0)return '<span class="stock-badge out">Stok habis</span>';
 if(s<=LOW_STOCK_LIMIT)return `<span class="stock-badge low">Sisa ${s}</span>`;
 return "";
}
function productCard(p){
 const liked=getWishlist().includes(p.id),st=reviewStats(p.id),out=getStock(p.id)<=0;
 return `<article class="product-card"><div class="product-image-wrap"><a href="detail.html?id=${p.id}"><img src="${p.img}" alt="${p.name}" loading="lazy"></a><button class="wish-btn ${liked?'liked':''}" onclick="toggleWishlist(${p.id})" aria-label="${liked?'Hapus dari':'Tambah ke'} wishlist">${liked?'♥':'♡'}</button><span class="product-badge">Homemade</span>${stockBadge(p)}</div><div class="product-info"><span class="product-cat">${p.cat.toUpperCase()}</span><h3><a href="detail.html?id=${p.id}">${p.name}</a></h3>${st.count?`<div class="card-rating"><span class="review-stars">★</span> ${st.avg.toFixed(1).replace(".",",")} <small>(${st.count})</small></div>`:""}<p>${p.desc}</p><div class="product-bottom"><span class="price">${money(p.price)}</span><button class="add-btn" onclick="addToCart(${p.id});refreshProductViews()" aria-label="Tambah ${p.name}" ${out?"disabled":""}>+</button></div></div></article>`;
}
function renderHomeProducts(){["home-products","story-products"].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML=PRODUCTS.map(productCard).join("")})}
function renderHome(){renderHomeProducts();renderReviews()}

const shopState={cat:"Semua",q:"",sort:"featured"};
function drawShop(){
 const grid=document.getElementById("shop-grid");if(!grid)return;
 const {cat,q,sort}=shopState;
 let items=PRODUCTS.filter(p=>(cat==="Semua"||p.cat===cat)&&(p.name.toLowerCase().includes(q)||p.desc.toLowerCase().includes(q)));
 if(sort==="price-low")items.sort((a,b)=>a.price-b.price);
 if(sort==="price-high")items.sort((a,b)=>b.price-a.price);
 if(sort==="name")items.sort((a,b)=>a.name.localeCompare(b.name,"id"));
 grid.innerHTML=items.length?items.map(productCard).join(""):'<div class="empty"><strong>Produk belum ditemukan</strong>Coba kata kunci atau kategori lainnya.</div>';
}
function renderShop(){
 if(!document.getElementById("shop-grid"))return;
 document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");shopState.cat=b.dataset.cat;drawShop()}));
 document.getElementById("search")?.addEventListener("input",e=>{shopState.q=e.target.value.toLowerCase().trim();drawShop()});
 document.getElementById("sort-products")?.addEventListener("change",e=>{shopState.sort=e.target.value;drawShop()});
 drawShop();
}
function renderWishlist(){
 const root=document.getElementById("wishlist-grid");if(!root)return;
 const items=PRODUCTS.filter(p=>getWishlist().includes(p.id));
 root.innerHTML=items.length?items.map(productCard).join(""):'<div class="empty"><strong>Wishlist masih kosong</strong>Simpan produk favorit dengan menekan ikon hati.<br><br><a class="btn" href="produk.html">Jelajahi Produk</a></div>';
}
function refreshProductViews(){renderHomeProducts();drawShop();renderWishlist()}

/* ============================================================
   7. HALAMAN DETAIL PRODUK
   ============================================================ */
const currentProduct = () => productById(new URLSearchParams(location.search).get("id")) || PRODUCTS[0];

function galleryViews(p){
 const imgs=p.gallery&&p.gallery.length?p.gallery:[p.img];
 const v=imgs.map((src,i)=>({src,label:"Foto "+(i+1),scale:1,pos:"50% 50%"}));
 if(v.length<3){
  v.push({src:imgs[0],label:"Close-up",scale:1.7,pos:"50% 50%"});
  v.push({src:imgs[0],label:"Detail tekstur",scale:2.3,pos:"22% 72%"});
 }
 return v.slice(0,5);
}
function renderDetail(){
 const root=document.getElementById("detail-root");if(!root)return;
 const p=currentProduct(),liked=getWishlist().includes(p.id);
 document.title=p.name+" | Rumah Kue";
 const stock=getStock(p.id),inCart=cartQtyOf(p.id),maxQty=Math.max(0,Math.min(99,stock)-inCart);
 const views=galleryViews(p),st=reviewStats(p.id);
 let view=0,n=maxQty?1:0;
 const stockClass=stock<=0?"out":stock<=LOW_STOCK_LIMIT?"low":"ok";
 const stockText=stock<=0?"Stok habis":stock<=LOW_STOCK_LIMIT?`Stok menipis — tersisa ${stock} toples`:`Stok tersedia — ${stock} toples`;
 const hint=stock<=0?"Produk ini sedang tidak tersedia.":maxQty===0?`Semua stok (${stock}) sudah ada di keranjangmu.`:inCart?`${inCart} sudah ada di keranjang. Kamu bisa menambah maksimal ${maxQty}.`:"";
 root.innerHTML=`<div class="gallery"><div class="gallery-main"><img id="gallery-img" src="${views[0].src}" alt="${p.name}"></div><div class="gallery-thumbs" role="group" aria-label="Galeri foto">${views.map((v,i)=>`<button type="button" class="thumb ${i===0?"active":""}" data-view="${i}" aria-label="${v.label}" aria-pressed="${i===0}"><img src="${v.src}" alt="" style="transform:scale(${v.scale});transform-origin:${v.pos}"></button>`).join("")}</div></div>
 <div class="detail-copy"><span class="eyebrow">${p.cat.toUpperCase()} • HOMEMADE</span><h1>${p.name}</h1>
 <a class="detail-rating" href="#ulasan">${st.count?`<span class="review-stars">${starsText(st.avg)}</span> ${st.avg.toFixed(1).replace(".",",")} · ${st.count} ulasan`:"Belum ada ulasan · tulis yang pertama"}</a>
 <div class="detail-price">${money(p.price)} <small>/ ${p.weight.toLowerCase()}</small></div><p>${p.desc}</p>
 <div class="stock-info ${stockClass}">● ${stockText}</div>
 <ul class="detail-list"><li>Dibuat dengan bahan pilihan</li><li>Dikemas rapi dalam toples</li><li>Cocok untuk camilan dan hadiah</li><li>Kemasan: ${p.weight}</li></ul>
 <div class="qty-row"><div class="qty"><button id="minus" type="button" aria-label="Kurangi jumlah">−</button><strong id="qty" aria-live="polite">${n}</strong><button id="plus" type="button" aria-label="Tambah jumlah">+</button></div><div class="qty-total">Subtotal <strong id="qty-subtotal">${money(p.price*n)}</strong></div></div>
 ${hint?`<p class="qty-hint">${hint}</p>`:""}
 <div class="detail-actions"><button class="btn" id="add-detail" ${maxQty?"":"disabled"}>Tambah ke Keranjang →</button><button class="btn btn-dark" id="buy-detail" ${stock>0&&(maxQty||inCart)?"":"disabled"}>Beli Sekarang</button><button class="btn btn-outline" id="wish-detail">${liked?'♥ Tersimpan':'♡ Wishlist'}</button></div>
 <div class="notice">Simpan di tempat sejuk dan kering agar kerenyahannya tetap terjaga.</div></div>`;
 const img=document.getElementById("gallery-img"),minus=document.getElementById("minus"),plus=document.getElementById("plus");
 const upd=()=>{document.getElementById("qty").textContent=n;document.getElementById("qty-subtotal").textContent=money(p.price*n);minus.disabled=n<=1;plus.disabled=n>=maxQty};
 const setView=i=>{view=i;const v=views[i];img.src=v.src;img.style.transform=`scale(${v.scale})`;img.style.transformOrigin=v.pos;root.querySelectorAll(".thumb").forEach((b,j)=>{b.classList.toggle("active",j===i);b.setAttribute("aria-pressed",j===i)})};
 root.querySelectorAll(".thumb").forEach(b=>b.onclick=()=>setView(Number(b.dataset.view)));
 minus.onclick=()=>{n=Math.max(1,n-1);upd()};
 plus.onclick=()=>{n=Math.min(maxQty,n+1);upd()};
 document.getElementById("add-detail").onclick=()=>{if(addToCart(p.id,n))renderDetail()};
 document.getElementById("buy-detail").onclick=()=>{if(maxQty>0&&!addToCart(p.id,n))return;location.href="checkout.html"};
 document.getElementById("wish-detail").onclick=()=>{toggleWishlist(p.id);renderDetail()};
 upd();
}

/* ============================================================
   8. CHECKOUT, VOUCHER, KONFIRMASI
   ============================================================ */
function removeItem(id){saveCart(getCart().filter(x=>x.id!==id));window.rkDrawCheckout?.();toast("Produk dihapus dari keranjang")}
function changeQty(id,v){
 const c=getCart(),x=c.find(x=>x.id===id),stock=getStock(id);
 if(x){let q=Math.min(99,Math.max(1,parseInt(v,10)||1));if(q>stock){q=stock;toast("Stok tersedia hanya "+stock)}x.qty=q}
 saveCart(c);window.rkDrawCheckout?.();
}
window.removeItem=removeItem;window.changeQty=changeQty;

function newOrderId(){
 const used=new Set(asArray(safeRead("rumahKueOrders",[])).map(o=>o.id));
 let id;do{id="RK-"+Date.now().toString().slice(-6)+String(Math.floor(Math.random()*90+10))}while(used.has(id));
 return id;
}
const toIntlPhone = p => String(p).replace(/^\+/,"").replace(/^0/,"62");
function buildWhatsAppMessage(o){
 const lines=o.items.map(x=>`- ${x.name} x${x.qty} = ${money(x.price*x.qty)}`).join("\n");
 return `Halo Rumah Kue, saya ingin memesan:\n${lines}\nSubtotal: ${money(o.subtotal)}\n`+(o.bonus?`Bonus gratis: ${o.bonus.name} x1\n`:"")+(o.discount?`Diskon (${o.voucher}): -${money(o.discount)}\n`:"")+`Ongkir: ${o.shipping?money(o.shipping):"Gratis"}\nTotal: ${money(o.total)}\n\nNama: ${o.name}\nNo. HP: ${o.phone}\nAlamat: ${o.address}, ${o.city} ${o.postal}\n`+(o.note?`Catatan: ${o.note}\n`:"")+`Pembayaran: ${o.payment}\nKode pesanan: ${o.id}`;
}

function renderCheckout(){
 const list=document.getElementById("cart-list");if(!list)return;
 let code=String(safeRead("rumahKueVoucher","")||"");
 let pending=null;
 const $id=id=>document.getElementById(id);
 const setStep=n=>document.querySelectorAll(".co-steps li").forEach((li,i)=>{li.classList.toggle("done",i<n-1);li.classList.toggle("active",i===n-1)});
 const voucherMsg=(text,type)=>{const m=$id("voucher-msg");m.textContent=text||"";m.className="voucher-msg "+(type||"")};

 const draw=()=>{
  const cart=getCart();
  list.innerHTML=cart.length?cart.map(x=>{
   const p=productById(x.id),stock=getStock(x.id);
   return `<div class="cart-row"><img src="${p.img}" alt="${p.name}"><div><h4>${p.name}</h4><small>${money(p.price)} / ${p.weight}${x.qty>=stock?" · stok maksimal":""}</small><br><button class="remove" type="button" onclick="removeItem(${p.id})">Hapus</button></div><input type="number" min="1" max="${Math.min(99,stock)}" value="${x.qty}" onchange="changeQty(${p.id},this.value)" aria-label="Jumlah ${p.name}"></div>`}).join("")
  :'<div class="empty"><strong>Keranjang masih kosong</strong>Yuk pilih kue kering favoritmu.<br><br><a class="btn" href="produk.html">Lihat Produk</a></div>';
  let t=calcTotals(cart,code);
  if(code&&!t.voucher){voucherMsg(t.error,"error");code="";safeWrite("rumahKueVoucher","");t=calcTotals(cart,"")}
  $id("subtotal").textContent=money(t.sub);
  $id("discount-line").hidden=!t.discount;
  $id("discount-label").textContent=t.voucher?`Diskon ${t.voucher.code}`:"Diskon";
  $id("discount").textContent="−"+money(t.discount);
  $id("shipping").innerHTML=t.shipDiscount?`<s>${money(t.shipBase)}</s> Gratis`:(t.ship===0?"Gratis":money(t.ship));
  $id("total").textContent=money(t.total);
  $id("shipping-note").textContent=t.sub>=FREE_SHIPPING_MIN?"Selamat! Kamu mendapatkan gratis ongkir.":t.sub>0?`Belanja ${money(FREE_SHIPPING_MIN-t.sub)} lagi untuk gratis ongkir.`:"Gratis ongkir untuk belanja minimal "+money(FREE_SHIPPING_MIN)+".";
  $id("voucher-applied").innerHTML=t.voucher?`<span class="voucher-chip">✓ <b>${t.voucher.code}</b> · ${t.voucher.title}<button type="button" id="voucher-remove" aria-label="Lepas voucher">×</button></span>`:"";
  $id("voucher-remove")?.addEventListener("click",()=>{code="";safeWrite("rumahKueVoucher","");voucherMsg("Voucher dilepas.","");draw()});
  $id("submit-order").disabled=!cart.length;
 };
 window.rkDrawCheckout=draw;

 const applyVoucher=raw=>{
  const entered=String(raw||"").trim().toUpperCase();
  if(!entered){voucherMsg("Masukkan kode voucher dulu.","error");return}
  const t=calcTotals(getCart(),entered);
  if(t.voucher){code=entered;safeWrite("rumahKueVoucher",code);$id("voucher-code").value="";voucherMsg("Voucher berhasil dipakai: "+t.voucher.desc+".","ok");draw()}
  else voucherMsg(t.error,"error");
 };
 $id("voucher-apply").addEventListener("click",()=>applyVoucher($id("voucher-code").value));
 $id("voucher-code").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();applyVoucher(e.target.value)}});
 $id("voucher-chips").innerHTML=Object.entries(VOUCHERS).map(([k,v])=>`<button type="button" class="chip" data-code="${k}" title="${v.desc}">${k}</button>`).join("")+(window.RKGame?RKGame.activeVouchers().map(w=>`<button type="button" class="chip" data-code="${w.code}">🎮 ${escapeHTML(w.t)}</button>`).join(""):"");
 $id("voucher-chips").addEventListener("click",e=>{const b=e.target.closest("[data-code]");if(b)applyVoucher(b.dataset.code)});

 // --- validasi form ---
 const validate=()=>{
  const v=id=>$id(id).value.trim();
  const data={name:v("nama"),phone:v("telepon").replace(/[\s\-().]/g,""),email:v("email"),address:v("alamat"),city:v("kota"),postal:v("kodepos"),note:v("catatan"),payment:$id("pembayaran").value};
  const err={};
  if(data.name.length<3)err.nama="Isi nama lengkap (minimal 3 huruf).";
  if(!/^(\+62|62|0)8\d{8,11}$/.test(data.phone))err.telepon="Nomor WhatsApp belum valid. Contoh: 081234567890.";
  if(data.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))err.email="Format email belum benar.";
  if(data.address.length<10)err.alamat="Tulis alamat lengkap (jalan, nomor, kecamatan).";
  if(data.city.length<3)err.kota="Isi kota/kabupaten.";
  if(!/^\d{5}$/.test(data.postal))err.kodepos="Kode pos terdiri dari 5 angka.";
  ["nama","telepon","email","alamat","kota","kodepos"].forEach(k=>{$id("err-"+k).textContent=err[k]||"";$id(k).setAttribute("aria-invalid",err[k]?"true":"false")});
  const first=Object.keys(err)[0];
  if(first){$id(first).focus();return null}
  return data;
 };

 // --- dialog konfirmasi ---
 const dlg=$id("confirm-dialog");
 const openConfirm=data=>{
  const cart=getCart(),t=calcTotals(cart,code);pending={data,code:t.voucher?t.voucher.code:""};
  $id("confirm-body").innerHTML=`<h3>Periksa pesananmu</h3>
  <div class="confirm-items">${cart.map(x=>{const p=productById(x.id);return `<div><span>${p.name} × ${x.qty}</span><strong>${money(p.price*x.qty)}</strong></div>`}).join("")}</div>
  ${t.bonus?`<div class="confirm-items"><div><span>🎁 Bonus: ${t.bonus.name} × 1</span><strong>GRATIS</strong></div></div>`:""}<div class="confirm-sum"><div><span>Subtotal</span><span>${money(t.sub)}</span></div>${t.discount?`<div><span>Diskon ${t.voucher.code}</span><span>−${money(t.discount)}</span></div>`:""}<div><span>Ongkos kirim</span><span>${t.ship?money(t.ship):"Gratis"}</span></div><div class="total"><span>Total</span><span>${money(t.total)}</span></div></div>
  <dl class="confirm-data"><dt>Penerima</dt><dd>${escapeHTML(data.name)} · ${escapeHTML(data.phone)}${data.email?"<br>"+escapeHTML(data.email):""}</dd><dt>Alamat</dt><dd>${escapeHTML(data.address)}, ${escapeHTML(data.city)} ${escapeHTML(data.postal)}</dd>${data.note?`<dt>Catatan</dt><dd>${escapeHTML(data.note)}</dd>`:""}<dt>Pembayaran</dt><dd>${escapeHTML(data.payment)}</dd></dl>`;
  setStep(3);
  dlg.showModal?dlg.showModal():dlg.setAttribute("open","");
 };
 const closeConfirm=()=>{dlg.close?dlg.close():dlg.removeAttribute("open");setStep(2)};
 $id("confirm-cancel").addEventListener("click",closeConfirm);
 dlg.addEventListener("cancel",()=>setStep(2));
 $id("confirm-ok").addEventListener("click",()=>{if(pending)placeOrder(pending.data,pending.code)});

 const placeOrder=(data,voucherCode)=>{
  const cart=getCart();
  if(!cart.length){closeConfirm();toast("Keranjang masih kosong");return}
  const short=cart.find(x=>x.qty>getStock(x.id));
  if(short){closeConfirm();draw();toast("Stok berubah, periksa jumlah pesananmu");return}
  const t=calcTotals(cart,voucherCode),now=Date.now();
  const order={id:newOrderId(),createdAt:now,date:new Date(now).toLocaleString("id-ID"),...data,
   items:cart.map(x=>({id:x.id,name:productById(x.id).name,qty:x.qty,price:productById(x.id).price})),
   subtotal:t.sub,discount:t.discount,voucher:t.voucher?t.voucher.code:"",shipping:t.ship,total:t.total,
   status:"Menunggu konfirmasi toko",bonus:t.bonus?{id:t.bonus.id,name:t.bonus.name,qty:1}:null};
  const orders=asArray(safeRead("rumahKueOrders",[]));orders.unshift(order);safeWrite("rumahKueOrders",orders);
  const sold=getSold();cart.forEach(x=>{sold[x.id]=(Number(sold[x.id])||0)+x.qty});if(t.bonus)sold[t.bonus.id]=(Number(sold[t.bonus.id])||0)+1;
  if(t.voucher&&window.RKGame&&RKGame.isGameCode(t.voucher.code))RKGame.markVoucherUsed(t.voucher.code,order.id);safeWrite("rumahKueSold",sold);
  saveCart([]);code="";safeWrite("rumahKueVoucher","");
  closeConfirm();showSuccess(order);
 };

 const showSuccess=o=>{
  $id("checkout-main").hidden=true;$id("checkout-title").textContent="Pesanan Berhasil Dibuat";
  const box=$id("order-success");box.hidden=false;setStep(5);
  const wa=WHATSAPP_NUMBER?`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage(o))}`:"";
  box.innerHTML=`<div class="panel success-panel"><div class="success-icon">✓</div><h2>Terima kasih, ${escapeHTML(o.name.split(" ")[0])}!</h2><p class="muted-copy">Pesananmu sudah tercatat. Simpan kode pesanan berikut untuk melacak statusnya.</p>
  <div class="order-code" id="order-code">${o.id}</div><button class="btn btn-outline" type="button" id="copy-code">Salin kode</button>
  <div class="success-total"><span>Total pesanan</span><strong>${money(o.total)}</strong></div>
  <div class="notice">${wa?"Langkah terakhir: kirim detail pesanan ke WhatsApp toko agar admin dapat mengonfirmasi dan memberi instruksi pembayaran.":"Nomor WhatsApp toko belum diatur, jadi pesanan hanya tersimpan di perangkat ini. Admin dapat mengisi WHATSAPP_NUMBER di app.js."}</div>
  <div class="success-actions">${wa?`<a class="btn" href="${wa}" target="_blank" rel="noopener">Konfirmasi via WhatsApp →</a>`:""}<a class="btn ${wa?"btn-outline":""}" href="lacak.html?kode=${o.id}">Lacak Pesanan</a><a class="btn btn-outline" href="produk.html">Belanja Lagi</a></div></div>`;
  $id("copy-code").addEventListener("click",()=>{(navigator.clipboard?navigator.clipboard.writeText(o.id):Promise.reject()).then(()=>toast("Kode pesanan disalin"),()=>toast("Salin manual: "+o.id))});
  window.scrollTo({top:0,behavior:"smooth"});
 };

 $id("order-form").addEventListener("submit",e=>{
  e.preventDefault();
  if(!getCart().length){toast("Keranjang masih kosong");return}
  const data=validate();if(data)openConfirm(data);
 });
 setStep(2);draw();
}

/* ============================================================
   9. RIWAYAT & PELACAKAN PESANAN
   ============================================================ */
const getOrders = () => asArray(safeRead("rumahKueOrders",[]));
function normalizeCode(s){
 let c=String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
 if(/^\d{8}$/.test(c))c="RK"+c;
 if(/^RK\d{8}$/.test(c))c="RK-"+c.slice(2);
 return c;
}
const findOrder = raw => getOrders().find(o=>o.id===normalizeCode(raw));
function trackStageIndex(o){
 if(!o)return 0;
 const manual={"Menunggu konfirmasi":0,"Menunggu konfirmasi toko":0,"Dikonfirmasi":1,"Sedang disiapkan":2,"Dikemas":3,"Dalam pengiriman":4,"Selesai":5,"Dibatalkan":0};
 if(o.adminStatus && Object.prototype.hasOwnProperty.call(manual,o.adminStatus))return manual[o.adminStatus];
 if(!o.createdAt)return 0;
 const mins=(Date.now()-o.createdAt)/60000;let idx=0;
 TRACK_STAGE_MINUTES.forEach((m,i)=>{if(mins>=m)idx=i});
 return idx;
}
const trackLabel = o => TRACK_STAGES[trackStageIndex(o)].title;

function timelineHTML(o){
 const idx=trackStageIndex(o),last=TRACK_STAGES.length-1;
 return `<ol class="timeline">${TRACK_STAGES.map((s,i)=>{
  const state=(i<idx||idx===last)?"done":i===idx?"current":"todo";
  const time=o.createdAt&&i<=idx?fmtDate(o.createdAt+TRACK_STAGE_MINUTES[i]*60000):"Menunggu";
  return `<li class="tl-item ${state}"${state==="current"?' aria-current="step"':""}><span class="tl-dot">${state==="done"?"✓":i+1}</span><div><strong>${s.title}</strong><p>${s.desc}</p><small>${time}</small></div></li>`}).join("")}</ol>`;
}
function renderHistory(){
 const el=document.getElementById("history-list");if(!el)return;
 const orders=getOrders();
 el.innerHTML=orders.length?orders.map(o=>`<article class="panel" style="margin-bottom:14px"><div class="history-head"><strong>${escapeHTML(o.id)}</strong><small>${escapeHTML(o.date)}</small></div><p class="muted-copy">${asArray(o.items).map(i=>`${escapeHTML(i.name)} × ${i.qty}`).join(" • ")}</p><strong>${money(o.total)}</strong>${o.voucher?` <small class="muted-copy">· voucher ${escapeHTML(o.voucher)}</small>`:""}<p class="history-status">${o.createdAt?"Status: "+escapeHTML(trackLabel(o)):escapeHTML(o.status||"")}</p><a class="btn btn-outline btn-sm" href="lacak.html?kode=${encodeURIComponent(o.id)}">Lacak pesanan</a></article>`).join(""):'<div class="empty"><strong>Belum ada pesanan</strong>Pesanan yang kamu buat akan tampil di sini.</div>';
}
function renderTracking(){
 const form=document.getElementById("track-form");if(!form)return;
 const input=document.getElementById("track-code"),out=document.getElementById("track-result"),recent=document.getElementById("track-recent");
 let shown=null,timer=null;
 const draw=()=>{
  const o=shown;if(!o)return;
  const idx=trackStageIndex(o),done=idx===TRACK_STAGES.length-1;
  const wa=WHATSAPP_NUMBER?`<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Halo Rumah Kue, saya ingin menanyakan pesanan "+o.id)}">Tanya admin via WhatsApp</a>`:"";
  out.innerHTML=`<section class="panel"><div class="track-head"><div><span class="eyebrow">KODE PESANAN</span><h2>${escapeHTML(o.id)}</h2><small class="muted-copy">Dibuat ${escapeHTML(o.createdAt?fmtDate(o.createdAt):o.date)}</small></div><span class="status-pill ${done?"done":""}">${TRACK_STAGES[idx].title}</span></div>
  <p class="muted-copy">${asArray(o.items).map(i=>`${escapeHTML(i.name)} × ${i.qty}`).join(" • ")}<br>Total <strong style="color:var(--brown)">${money(o.total)}</strong> · ${escapeHTML(o.payment||"")}<br>Dikirim ke: ${escapeHTML(o.name||"")}${o.city?", "+escapeHTML(o.city):""}</p>
  ${timelineHTML(o)}
  <div class="notice">Status ini <b>simulasi otomatis</b> berdasarkan waktu sejak pesanan dibuat, bukan data kurir sungguhan. Untuk status resmi, hubungi admin toko.</div>${wa?`<p style="margin-bottom:0">${wa}</p>`:""}</section>`;
  clearInterval(timer);if(!done)timer=setInterval(draw,15000);
 };
 const lookup=raw=>{
  const o=findOrder(raw);shown=o||null;clearInterval(timer);
  if(!String(raw||"").trim()){out.innerHTML="";return}
  if(!o){out.innerHTML=`<div class="panel empty"><strong>Pesanan tidak ditemukan</strong>Kode <b>${escapeHTML(normalizeCode(raw)||raw)}</b> tidak ada di browser ini. Periksa kembali kodenya (contoh: RK-12345678). Pesanan hanya dapat dilacak dari perangkat yang digunakan saat memesan.</div>`;return}
  draw();
 };
 const orders=getOrders();
 recent.innerHTML=orders.length?`<span class="muted-copy">Pesanan terakhir:</span> ${orders.slice(0,4).map(o=>`<button type="button" class="chip" data-code="${escapeHTML(o.id)}">${escapeHTML(o.id)}</button>`).join("")}`:"";
 recent.addEventListener("click",e=>{const b=e.target.closest("[data-code]");if(b){input.value=b.dataset.code;lookup(b.dataset.code);history.replaceState(null,"","?kode="+b.dataset.code)}});
 form.addEventListener("submit",e=>{e.preventDefault();const c=input.value;lookup(c);try{history.replaceState(null,"","?kode="+encodeURIComponent(normalizeCode(c)||c))}catch{}});
 const q=new URLSearchParams(location.search).get("kode");
 if(q){input.value=q;lookup(q)}
}

/* ============================================================
   10. KONTROL PREMIUM (wishlist, tema)
   ============================================================ */
function initPremiumControls(){
 const header=document.querySelector(".nav");
 if(header&&!document.getElementById("premium-controls")){
  const box=document.createElement("div");box.id="premium-controls";box.className="premium-controls";
  box.innerHTML=`<a class="mini-action" href="wishlist.html" aria-label="Wishlist" title="Wishlist">♡ <span class="wishlist-count">0</span></a><button class="mini-action theme-toggle" type="button" aria-label="Ganti tema" title="Ganti tema">☾</button>`;
  header.appendChild(box);
 }
 if(safeRead("rumahKueTheme","light")==="dark")document.body.classList.add("dark-mode");
 document.querySelector(".theme-toggle")?.addEventListener("click",()=>{
  document.body.classList.toggle("dark-mode");
  safeWrite("rumahKueTheme",document.body.classList.contains("dark-mode")?"dark":"light");
  toast(document.body.classList.contains("dark-mode")?"Mode gelap aktif":"Mode terang aktif");
 });
 updateBadges();
}

document.addEventListener("DOMContentLoaded",()=>{
 initPremiumControls();renderHome();renderShop();renderDetail();renderCheckout();
 renderHistory();renderTracking();renderWishlist();initReviewForms();renderReviews();
});
