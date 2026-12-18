/* Tanya AI Rumah Kue
   Asisten chat di semua halaman. Jawaban dibuat dari data toko di app.js
   (produk, harga, stok, voucher, ongkir, ulasan, pesanan di browser ini).

   Opsional: sambungkan ke AI sungguhan lewat server Anda sendiri.
   Isi AI_ENDPOINT dengan URL backend (JANGAN taruh API key di file ini).
   Backend menerima POST JSON {message, history} dan membalas {reply:"..."}.
   Jika kosong/gagal, asisten memakai jawaban bawaan di bawah. */
(function(){
 const AI_ENDPOINT = "";
 const STORE_KEY = "rumahKueChat";
 const QUICK = ["Harga produk","Tips menyimpan kue","Perbedaan jenis kue","Rekomendasi hadiah","Promo & voucher","Cara pesan"];

 const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g," ").replace(/[^a-z0-9\s\-]/g," ").replace(/\s+/g," ").trim();
 const has = (t,...w) => w.some(x=>t.includes(x));
 const ALIASES = {1:["nastar"],2:["kastengel","kastangel","keju"],3:["cookies","cookie","kuki","cokelat","coklat","choco"],4:["putri salju","salju","putri"],5:["kue kacang","kacang","kacang tanah"]};
 const NUMWORDS = {satu:1,dua:2,tiga:3,empat:4,lima:5,enam:6,tujuh:7,delapan:8,sembilan:9,sepuluh:10};

 const mentioned = t => PRODUCTS.filter(p=>ALIASES[p.id].some(a=>t.includes(a)));
 const stockLine = p => {const s=getStock(p.id);return s<=0?"stok habis":s<=LOW_STOCK_LIMIT?`stok menipis (sisa ${s})`:`stok tersedia (${s})`};
 const productLine = p => `• **${p.name}** — ${money(p.price)}/toples, ${stockLine(p)}`;

 function parseQty(t){
  const s=t.replace(/\b(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\b/g,m=>NUMWORDS[m]);
  const out=[];
  PRODUCTS.forEach(p=>{
   for(const a of ALIASES[p.id]){
    const m=s.match(new RegExp(`(\\d{1,2})\\s*(?:toples|pcs|buah|pak|jar)?\\s*(?:x\\s*)?${a}`))||s.match(new RegExp(`${a}\\s*(?:x|sebanyak)?\\s*(\\d{1,2})\\b(?!\\d)`));
    if(m){out.push({id:p.id,qty:Math.min(99,Math.max(1,Number(m[1])))});break}
   }
  });
  return out;
 }
 const codeIn = t => Object.keys(VOUCHERS).find(k=>t.includes(k.toLowerCase()));

 function answer(raw){
  const t=norm(raw);
   const reply=(text,o={})=>({text,links:o.links||[],chips:o.chips||[]});

  // 1. kode pesanan
  const oc=raw.toUpperCase().match(/RK-?\s?\d{8}/);
  if(oc){
   const o=findOrder(oc[0]);
   if(!o)return reply(`Saya tidak menemukan pesanan **${normalizeCode(oc[0])}** di browser ini. Pesanan hanya bisa dilacak dari perangkat yang dipakai saat memesan. Coba cek ulang kodenya.`,{links:[{label:"Buka halaman lacak",href:"lacak.html"}]});
   return reply(`Pesanan **${o.id}** — status saat ini: **${trackLabel(o)}**.\nTotal ${money(o.total)}. (Status ini simulasi otomatis berdasarkan waktu, untuk status resmi hubungi admin.)`,{links:[{label:"Lihat timeline lengkap",href:"lacak.html?kode="+o.id}]});
  }

  // 2. hitung belanja
  const qty=parseQty(t);
  if(qty.length&&has(t,"berapa","total","hitung","jadi","beli","pesan","mau","order","bayar")){
   const vc=codeIn(t)||"";
   const tot=calcTotals(qty,vc);
   const lines=qty.map(x=>{const p=productById(x.id);return `• ${p.name} × ${x.qty} = ${money(p.price*x.qty)}`}).join("\n");
   const over=qty.filter(x=>x.qty>getStock(x.id)).map(x=>productById(x.id).name);
   let txt=`Perkiraan belanjamu:\n${lines}\nSubtotal: ${money(tot.sub)}`;
   if(tot.voucher)txt+=`\nDiskon ${tot.voucher.code}: ${tot.discount?"−"+money(tot.discount):"gratis ongkir"}`;
   else if(vc&&tot.error)txt+=`\n(${tot.error})`;
   txt+=`\nOngkir: ${tot.ship?money(tot.ship):"Gratis"}\n**Total: ${money(tot.total)}**`;
   if(over.length)txt+=`\n\nCatatan: stok ${over.join(", ")} tidak cukup untuk jumlah itu.`;
   return reply(txt,{links:[{label:"Ke keranjang & checkout",href:"checkout.html"}]});
  }

  // 3. voucher / promo
  const vc=codeIn(t);
  if(vc||has(t,"promo","voucher","diskon","potongan","hemat","gratis ongkir","kupon")||(has(t,"kode")&&!has(t,"pesanan","order"))){
   if(vc){
    const v=VOUCHERS[vc],cart=getCart(),sub=calcTotals(cart,"").sub;
    let txt=`**${vc}** — ${v.desc}. Satu voucher per pesanan, masukkan di halaman checkout.`;
    if(sub>0){const c=calcTotals(cart,vc);txt+=c.voucher?`\nUntuk keranjangmu saat ini (${money(sub)}), voucher ini bisa dipakai dan total jadi ${money(c.total)}.`:`\nUntuk keranjangmu saat ini: ${c.error}`}
    return reply(txt,{links:[{label:"Pakai di checkout",href:"checkout.html"}]});
   }
   const lines=Object.entries(VOUCHERS).map(([k,v])=>`• **${k}** — ${v.desc}`).join("\n");
   return reply(`Voucher yang tersedia:\n${lines}\n\nGratis ongkir otomatis untuk belanja minimal ${money(FREE_SHIPPING_MIN)}. Hanya satu voucher yang bisa dipakai per pesanan.`,{links:[{label:"Pakai di checkout",href:"checkout.html"}]});
  }

  // 4. lacak
  if(has(t,"lacak","tracking","resi","status pesanan","status order","pesanan saya","dimana pesanan","sampai mana")){
   const last=getOrders()[0];
   return reply(`Untuk melacak pesanan, buka halaman Lacak Pesanan dan masukkan kode pesanan (format **RK-12345678**), atau tulis kodenya di sini.`+(last?`\nPesanan terakhirmu di browser ini: **${last.id}** (${trackLabel(last)}).`:""),{links:[{label:"Lacak pesanan",href:"lacak.html"+(last?"?kode="+last.id:"")}]});
  }

  // 5. cara pesan / bayar
  if(has(t,"cara pesan","cara order","cara beli","cara checkout","gimana pesan","bagaimana pesan","cara memesan","pembayaran","bayar","payment","transfer","qris","cod")){
   return reply(`Cara pesan:\n1. Pilih kue di Katalog, tekan **+** atau buka Detail Produk.\n2. Buka Keranjang & Checkout, atur jumlah, dan pakai voucher bila ada.\n3. Isi data penerima dan alamat lengkap.\n4. Pilih pembayaran: Transfer Bank, COD, atau QRIS/E-Wallet.\n5. Periksa ringkasan lalu konfirmasi — kamu akan mendapat **kode pesanan**.\n6. ${WHATSAPP_NUMBER?"Kirim detail ke WhatsApp toko untuk konfirmasi dan instruksi pembayaran.":"Admin akan mengonfirmasi pesanan dan instruksi pembayaran."}`,{links:[{label:"Mulai belanja",href:"produk.html"},{label:"Checkout",href:"checkout.html"}]});
  }

  // 6. ongkir / kirim
  if(has(t,"ongkir","ongkos","kirim","pengiriman","ekspedisi","kurir","alamat","jangkauan","estimasi")){
   return reply(`Ongkos kirim standar **${money(SHIPPING_FEE)}**, dan **gratis** untuk belanja minimal ${money(FREE_SHIPPING_MIN)}. Voucher **ONGKIR** juga bisa menggratiskan ongkir untuk belanja di bawah ${money(FREE_SHIPPING_MIN)}.\nInfo jangkauan dan lama pengiriman belum tercantum di website, jadi silakan tanyakan ke admin sebelum membayar.`,{links:[{label:"Kontak admin",href:"kontak.html"}]});
  }

  // 7. stok
  if(has(t,"stok","stock","tersedia","ready","habis","sisa")){
   const ps=mentioned(t);
   return reply((ps.length?ps:PRODUCTS).map(productLine).join("\n"),{links:[{label:"Lihat katalog",href:"produk.html"}]});
  }

  // 8. ulasan
  if(has(t,"ulasan","review","rating","testimoni","bintang")){
   const ps=mentioned(t),st=reviewStats(ps[0]?ps[0].id:0);
   const who=ps[0]?ps[0].name:"Rumah Kue";
   return reply(st.count?`Rating **${who}**: ★ ${st.avg.toFixed(1).replace(".",",")} dari ${st.count} ulasan.`:`Belum ada ulasan untuk **${who}**. Kamu bisa jadi yang pertama menulis ulasan!`,{links:[{label:ps[0]?"Tulis ulasan":"Lihat ulasan",href:ps[0]?`detail.html?id=${ps[0].id}#ulasan`:"index.html#ulasan"}]});
  }

  // 9. rekomendasi / hadiah
  if(has(t,"rekomendasi","rekomen","saran","hadiah","hampers","bingkisan","kado","lebaran","natal","imlek","oleh oleh","bingung","enak","favorit","terlaris","best seller")){
   const sum=PRODUCTS.reduce((s,p)=>s+p.price,0),min=Math.min(...PRODUCTS.map(p=>p.price));
   let txt=`Panduan memilih:\n• Suka yang **manis & lembut** → ${productById(1).name}\n• Suka yang **gurih & keju** → ${productById(2).name}\n• Suka **cokelat** → ${productById(3).name}\n\nUntuk hadiah, coba satu toples tiap varian: ${money(sum)}`;
   if(sum<FREE_SHIPPING_MIN&&sum+min>=FREE_SHIPPING_MIN)txt+=`. Tambah 1 toples lagi, belanjamu lewat ${money(FREE_SHIPPING_MIN)} dan ongkir gratis.`;
   else txt+=".";
   return reply(txt+"\n(Saya belum punya data produk terlaris, jadi saran ini berdasarkan selera.)",{links:[{label:"Lihat katalog",href:"produk.html"}]});
  }

  // 10. harga / produk
  const ps=mentioned(t);
  if(has(t,"harga","berapa","price","biaya")&&!ps.length)return reply(`Daftar harga:\n${PRODUCTS.map(productLine).join("\n")}`,{links:[{label:"Lihat katalog",href:"produk.html"}]});
  if(ps.length){
   return reply(ps.map(p=>{const st=reviewStats(p.id);return `**${p.name}** — ${money(p.price)}/${p.weight.toLowerCase()}, ${stockLine(p)}.\n${p.desc}${st.count?`\nRating ★ ${st.avg.toFixed(1).replace(".",",")} (${st.count} ulasan)`:""}`}).join("\n\n"),{links:ps.slice(0,2).map(p=>({label:"Detail "+p.name,href:"detail.html?id="+p.id}))});
  }
  if(has(t,"produk","katalog","menu","jual","varian","apa saja","ada apa"))return reply(`Rumah Kue menjual kue kering homemade:\n${PRODUCTS.map(productLine).join("\n")}`,{links:[{label:"Lihat katalog",href:"produk.html"}]});

  // 11. tentang / kontak
  if(has(t,"tentang","cerita","brand","profil","siapa","sejarah"))return reply("Rumah Kue adalah toko kue kering homemade yang menghadirkan nastar, kastengel, cookies cokelat, putri salju, dan kue kacang dengan perhatian pada rasa, kualitas, dan kemasan toples yang rapi.",{links:[{label:"Baca cerita kami",href:"tentang.html"}]});
  if(has(t,"kontak","admin","whatsapp","wa ","hubungi","jam","buka","telepon","customer service"))return reply(`Jam layanan: **Senin–Sabtu, 08.00–17.00 WIB**.\n`+(WHATSAPP_NUMBER?`WhatsApp admin: ${WHATSAPP_NUMBER.replace(/^62/,"0")}`:"Nomor WhatsApp admin belum dicantumkan di website."),{links:[{label:"Halaman kontak",href:"kontak.html"}]});

  // 12. info yang tidak ada datanya
  if(has(t,"halal","bahan","komposisi","alergi","alergen","kadaluarsa","expired","tahan","awet","pengawet","kalori","custom","request","grosir","minimal order"))
   return reply("Informasi itu belum tercantum di website, jadi saya tidak mau menebak. Yang tertera: kue dibuat dengan bahan pilihan, dikemas dalam toples, dan sebaiknya disimpan di tempat sejuk dan kering. Untuk detail lain, silakan tanya admin.",{links:[{label:"Kontak admin",href:"kontak.html"}]});

  // 13. Pengetahuan umum seputar kue kering (informasi umum, bukan klaim komposisi produk Rumah Kue)
  if(has(t,"beda","perbedaan","bedanya","dibandingkan","apa itu") && has(t,"nastar","kastengel","kastangel","putri salju","cookies","kue kacang")){
   return reply("Perbedaannya secara umum:\n• **Nastar**: kue kecil berisi selai nanas, biasanya bercita rasa manis dan sedikit asam.\n• **Kastengel**: kue kering gurih dengan rasa keju yang dominan.\n• **Putri salju**: kue bertekstur rapuh/lembut yang biasanya dilapisi gula halus.\n• **Cookies cokelat**: kue dengan rasa cokelat, teksturnya bisa renyah atau chewy tergantung resep.\n• **Kue kacang**: kue kering dengan cita rasa khas kacang dan umumnya bertekstur renyah.\n\nCiri tersebut adalah gambaran umum jenis kue, bukan rincian resep khusus Rumah Kue.",{links:[{label:"Lihat katalog Rumah Kue",href:"produk.html"}]});
  }
  if(has(t,"simpan","penyimpanan","menyimpan","agar awet","biar awet","melempem","melembek","renyah","tahan lama")){
   return reply("Tips menyimpan kue kering:\n1. Pastikan kue sudah benar-benar dingin sebelum ditutup rapat.\n2. Simpan dalam wadah kedap udara dan gunakan sendok/tangan yang kering.\n3. Jauhkan dari sinar matahari langsung, panas, dan tempat lembap.\n4. Pisahkan jenis kue yang aromanya kuat agar aroma tidak bercampur.\n5. Ikuti tanggal kedaluwarsa dan petunjuk penyimpanan pada kemasan.\n\nLama ketahanan berbeda-beda tergantung resep, bahan, proses pembuatan, dan kemasan. Saya belum memiliki data masa simpan resmi tiap produk Rumah Kue.");
  }
  if(has(t,"oven","panggang","memanggang","adonan","adonan kue","baking","bikin kue","membuat kue","kue gagal","gosong","keras","retak","melebar")){
   return reply("Beberapa tips umum membuat kue kering:\n• Ikuti takaran resep dan timbang bahan agar hasil lebih konsisten.\n• Gunakan bahan bersuhu sesuai petunjuk resep.\n• Panaskan oven terlebih dahulu bila resep memerlukannya.\n• Beri jarak antaradonan karena sebagian kue dapat melebar saat dipanggang.\n• Perhatikan warna dan tekstur, karena suhu tiap oven bisa berbeda.\n\nKalau kamu ceritakan masalah yang terjadi—misalnya kue melebar, keras, atau gosong—saya bisa bantu menelusuri kemungkinan penyebabnya.");
  }
  if(has(t,"acara","lebaran","idul fitri","natal","tahun baru","arisan","ulang tahun","pernikahan","tamu","oleh oleh","buah tangan","hampers","bingkisan","hadiah")){
   let txt="Ide memilih kue untuk acara:\n• **Lebaran atau kumpul keluarga**: kombinasikan rasa manis dan gurih, misalnya nastar, kastengel, dan putri salju.\n• **Hadiah atau hampers**: pilih beberapa varian agar penerima bisa mencoba rasa berbeda.\n• **Teman minum teh/kopi**: cookies cokelat atau kue kacang bisa menjadi pilihan.\n\nSesuaikan jumlah toples dengan jumlah tamu dan anggaran. Untuk melihat harga serta stok yang tersedia, cek katalog Rumah Kue.";
   return reply(txt,{links:[{label:"Lihat katalog",href:"produk.html"}]});
  }
  if(has(t,"alergi","alergen","gluten","susu","telur","kacang","bahan","komposisi","halal","sertifikat","bpom")){
   return reply("Untuk informasi bahan, alergen, status sertifikasi halal, atau izin edar, saya tidak ingin menebak karena rincian resmi produk belum tersedia di data website. Jika kamu memiliki alergi atau pantangan makanan, sebaiknya konfirmasi langsung kepada admin sebelum membeli.",{links:[{label:"Hubungi Rumah Kue",href:"kontak.html"}]});
  }
  if(has(t,"kalori","gizi","nutrisi","karbohidrat","protein","lemak","diet")){
   return reply("Informasi kalori dan nilai gizi tiap produk belum tersedia di katalog Rumah Kue. Nilainya bergantung pada resep dan ukuran sajian, jadi saya tidak akan memberikan angka perkiraan seolah-olah itu data resmi. Silakan tanyakan rincian bahan dan nilai gizi kepada admin.",{links:[{label:"Hubungi admin",href:"kontak.html"}]});
  }
  if(has(t,"pedas","manis","gurih","rasa","tekstur","cocok dengan","teman kopi","teman teh")){
   return reply("Kalau kamu suka rasa **manis**, coba nastar atau putri salju. Kalau lebih suka rasa **gurih**, kastengel bisa jadi pilihan. Untuk rasa cokelat, pilih cookies cokelat; sedangkan kue kacang punya rasa khas kacang.\n\nPreferensi rasa setiap orang berbeda. Kamu lebih suka manis, gurih, atau cokelat?",{links:[{label:"Lihat pilihan kue",href:"produk.html"}]});
  }
  if(has(t,"toples","berat","gram","ukuran","isi berapa","berapa isi","porsi")){
   const ps=mentioned(t);
   if(ps.length)return reply(ps.map(p=>`**${p.name}**: informasi kemasan yang tercantum adalah ${p.weight}. Untuk jumlah keping/gram bersih yang lebih rinci, silakan konfirmasi kepada admin.`).join("\n\n"),{links:[{label:"Detail produk",href:"detail.html?id="+ps[0].id}]});
   return reply("Ukuran/berat kemasan dapat dilihat pada detail masing-masing produk. Untuk jumlah keping atau berat bersih yang belum tercantum, silakan konfirmasi kepada admin.",{links:[{label:"Buka katalog",href:"produk.html"}]});
  }

  // 14. sapaan
  if(/^(halo|hai|hi|hello|hey|selamat|permisi|assalamualaikum|pagi|siang|sore|malam)/.test(t)&&t.split(" ").length<=4)return reply("Halo! Saya asisten Rumah Kue 🍪 Saya bisa membantu soal produk dan belanja, juga berbagi pengetahuan umum tentang kue kering, tips penyimpanan, ide hampers, dan tips memanggang. Mau mulai dari mana?");
  if(has(t,"terima kasih","makasih","thanks","thank you","trims"))return reply("Sama-sama! Kalau ada yang ingin ditanyakan lagi, saya siap bantu. 🍪");

  return reply("Maaf, saya belum paham pertanyaan itu. Saya bisa membantu soal **produk, harga, stok, promo, pemesanan, dan pesanan**, serta pengetahuan umum tentang **jenis kue kering, tips penyimpanan, tips memanggang, dan ide hampers**. Untuk komposisi, alergen, sertifikasi, atau informasi resmi yang belum tercantum, silakan konfirmasi kepada admin.",{links:[{label:"Kontak admin",href:"kontak.html"}]});
 }

 async function ask(message,history){
  if(AI_ENDPOINT){
   try{
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),12000);
    const res=await fetch(AI_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,history:history.slice(-6)}),signal:ctl.signal});
    clearTimeout(to);
    if(res.ok){const d=await res.json();if(d&&typeof d.reply==="string"&&d.reply.trim())return {text:d.reply,links:[],chips:[]}}
   }catch{}
  }
  return answer(message);
 }

 /* ---------- UI ---------- */
 const fmt = s => escapeHTML(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>");
 const load = () => {try{return JSON.parse(sessionStorage.getItem(STORE_KEY)||"null")||{open:false,msgs:[]}}catch{return {open:false,msgs:[]}}};
 const save = s => {try{sessionStorage.setItem(STORE_KEY,JSON.stringify({open:s.open,msgs:s.msgs.slice(-30)}))}catch{}};

 function init(){
  const state=load();
  const wrap=document.createElement("div");
  wrap.innerHTML=`<button type="button" id="ai-fab" class="ai-fab" aria-label="Buka Tanya AI Rumah Kue" aria-expanded="false" aria-controls="ai-panel"><span aria-hidden="true">💬</span><span class="ai-fab-text">Tanya AI</span></button>
  <section id="ai-panel" class="ai-panel" role="dialog" aria-label="Tanya AI Rumah Kue" hidden>
   <header class="ai-head"><div class="ai-avatar" aria-hidden="true">🍪</div><div><strong>Tanya AI Rumah Kue</strong><small>Asisten otomatis · jawaban dari data toko</small></div><button type="button" class="ai-close" aria-label="Tutup chat">×</button></header>
   <div class="ai-messages" id="ai-messages" role="log" aria-live="polite"></div>
   <div class="ai-chips" id="ai-chips"></div>
   <form class="ai-form" id="ai-form"><input id="ai-input" type="text" maxlength="200" autocomplete="off" placeholder="Tulis pertanyaanmu..." aria-label="Pertanyaan"><button type="submit" aria-label="Kirim">➤</button></form>
  </section>`;
  document.body.append(...wrap.children);
  const fab=document.getElementById("ai-fab"),panel=document.getElementById("ai-panel"),box=document.getElementById("ai-messages"),chips=document.getElementById("ai-chips"),form=document.getElementById("ai-form"),input=document.getElementById("ai-input");

  const render=m=>{
   const d=document.createElement("div");d.className="ai-msg "+m.role;
   d.innerHTML=`<div class="ai-bubble">${fmt(m.text)}</div>`+(m.links&&m.links.length?`<div class="ai-links">${m.links.map(l=>`<a href="${l.href}">${escapeHTML(l.label)} →</a>`).join("")}</div>`:"");
   box.appendChild(d);box.scrollTop=box.scrollHeight;
  };
  const push=m=>{state.msgs.push(m);render(m);save(state)};
  const setChips=list=>{chips.innerHTML=list.map(c=>`<button type="button" class="chip">${escapeHTML(c)}</button>`).join("")};
  const setOpen=o=>{
   state.open=o;panel.hidden=!o;fab.setAttribute("aria-expanded",o);fab.classList.toggle("hide",o);save(state);
   if(o){if(!state.msgs.length)push({role:"bot",text:"Halo! Saya asisten Rumah Kue 🍪\nTanya soal produk, harga, promo, atau cara pemesanan. Kamu juga bisa bertanya tentang jenis kue, tips menyimpan, dan ide sajian."});box.scrollTop=box.scrollHeight;setTimeout(()=>input.focus(),50)}
  };
  state.msgs.forEach(render);setChips(QUICK);

  const send=async text=>{
   text=text.trim();if(!text)return;
   push({role:"user",text});input.value="";
   const typing=document.createElement("div");typing.className="ai-msg bot";typing.innerHTML='<div class="ai-bubble ai-typing" aria-label="Mengetik"><i></i><i></i><i></i></div>';
   box.appendChild(typing);box.scrollTop=box.scrollHeight;
   const [res]=await Promise.all([ask(text,state.msgs),new Promise(r=>setTimeout(r,450))]);
   typing.remove();push({role:"bot",text:res.text,links:res.links});
  };

  fab.addEventListener("click",()=>setOpen(true));
  panel.querySelector(".ai-close").addEventListener("click",()=>{setOpen(false);fab.focus()});
  panel.addEventListener("keydown",e=>{if(e.key==="Escape"){setOpen(false);fab.focus()}});
  form.addEventListener("submit",e=>{e.preventDefault();send(input.value)});
  chips.addEventListener("click",e=>{const b=e.target.closest(".chip");if(b)send(b.textContent)});
  document.addEventListener("click",e=>{if(e.target.closest("[data-open-ai]")){e.preventDefault();setOpen(true)}});
  if(state.open){panel.hidden=false;fab.classList.add("hide");fab.setAttribute("aria-expanded","true")}
 }
 document.addEventListener("DOMContentLoaded",init);
 window.rkAnswer=answer; // untuk pengujian
})();
