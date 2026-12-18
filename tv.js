/* Rumah Kue TV — metadata di localStorage, file media di IndexedDB (per browser). */
(() => {
  const KEY="rkTvVideos", DB="rkTvMediaDB", STORE="media";
  const CATS=["Nastar","Putri Salju","Kue Kacang","Kastengel","Hampers","Promo"];
  const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v:[]}catch{return []}};
  const write=v=>{try{localStorage.setItem(KEY,JSON.stringify(v));return true}catch{return false}};
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money=n=>"Rp"+Number(n||0).toLocaleString("id-ID");
  const db=()=>new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  const putMedia=async(id,blob)=>{const d=await db();return new Promise((res,rej)=>{const tx=d.transaction(STORE,"readwrite");tx.objectStore(STORE).put(blob,id);tx.oncomplete=()=>res(true);tx.onerror=()=>rej(tx.error)})};
  const getMedia=async id=>{if(!id)return "";try{const d=await db();return await new Promise((res,rej)=>{const r=d.transaction(STORE).objectStore(STORE).get(id);r.onsuccess=()=>res(r.result?URL.createObjectURL(r.result):"");r.onerror=()=>rej(r.error)})}catch{return ""}};
  const delMedia=async id=>{if(!id)return;try{const d=await db();d.transaction(STORE,"readwrite").objectStore(STORE).delete(id)}catch{}};
  const mediaUrl=async v=>v.srcType==="file"?await getMedia(v.mediaId):(v.url||"");
  window.RKTV={CATS,read,write,esc,money,putMedia,getMedia,delMedia,mediaUrl,product:id=>typeof productById==="function"?productById(id):null};

  const featuredEl=document.getElementById("tv-featured"),grid=document.getElementById("tv-grid");
  if(!featuredEl||!grid)return;
  let active="Semua",search="";
  const cats=document.getElementById("tv-categories"),searchEl=document.getElementById("tv-search");
  const ordered=()=>read().slice().sort((a,b)=>(Number(b.featured)-Number(a.featured))||(Number(a.order||999)-Number(b.order||999))||Number(b.createdAt)-Number(a.createdAt));
  const thumb=async v=>v.thumbMediaId?await getMedia(v.thumbMediaId):(v.thumbnail||"");
  async function render(){
    const videos=ordered(),featured=videos.find(v=>v.featured)||videos[0];
    if(featured){
      const src=await mediaUrl(featured),th=await thumb(featured),p=RKTV.product(featured.productId);
      featuredEl.innerHTML=`<div class="tv-featured-copy"><span class="tv-gold-label">✦ VIDEO UNGGULAN</span><h2>${esc(featured.title)}</h2><p>${esc(featured.description||"Temukan cerita manis dari Rumah Kue.")}</p>${p?`<div class="tv-featured-product"><b>${esc(p.name)}</b><strong>${money(p.price)}</strong><a class="btn" href="detail.html?id=${p.id}">Beli Sekarang →</a></div>`:""}</div><div class="tv-featured-media">${src?`<video src="${esc(src)}" poster="${esc(th)}" controls playsinline preload="metadata" muted></video>`:`<div class="tv-no-media">Video belum tersedia</div>`}</div>`;
    }else featuredEl.innerHTML=`<div class="tv-featured-empty"><span class="tv-gold-label">✦ RUMAH KUE TV</span><h2>Video promosi segera hadir.</h2><p>Admin dapat menambahkan video melalui dashboard.</p><a class="btn" href="admin-video.html">Kelola Video</a></div>`;
    cats.innerHTML=["Semua",...CATS].map(c=>`<button class="tv-cat ${active===c?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
    let list=videos.filter(v=>(active==="Semua"||v.category===active)&&(`${v.title} ${v.description} ${v.category}`.toLowerCase().includes(search)));
    if(!list.length){grid.innerHTML='<div class="tv-empty"><div>🍪</div><h3>Belum ada video di kategori ini</h3><p>Coba kategori lain atau ubah kata pencarian.</p></div>';return}
    const cards=await Promise.all(list.map(async v=>{const t=await thumb(v),p=RKTV.product(v.productId);return `<article class="tv-card"><button class="tv-card-open" data-play="${esc(v.id)}" aria-label="Putar ${esc(v.title)}"><span class="tv-thumb">${t?`<img src="${esc(t)}" alt="">`:"<span class='tv-thumb-placeholder'>🍪</span>"}<i>▶</i></span></button><div class="tv-card-body"><span class="tv-card-cat">${esc(v.category)}</span><h3>${esc(v.title)}</h3><p>${esc(v.description||"")}</p>${p?`<div class="tv-card-product"><span>${esc(p.name)}</span><b>${money(p.price)}</b></div><a class="tv-buy-link" href="detail.html?id=${p.id}">Beli Sekarang →</a>`:""}</div></article>`}));grid.innerHTML=cards.join("");
    grid.querySelectorAll("[data-play]").forEach(b=>b.addEventListener("click",()=>openPlayer(b.dataset.play)));
  }
  async function openPlayer(id){
    const v=read().find(x=>x.id===id);if(!v)return;const src=await mediaUrl(v),t=await thumb(v),p=RKTV.product(v.productId);
    const dlg=document.createElement("dialog");dlg.className="tv-dialog";dlg.innerHTML=`<div class="tv-dialog-head"><div><span class="tv-card-cat">${esc(v.category)}</span><h2>${esc(v.title)}</h2></div><button class="tv-close" aria-label="Tutup">×</button></div><div class="tv-dialog-video">${src?`<video src="${esc(src)}" poster="${esc(t)}" controls playsinline preload="metadata" muted></video>`:'<div class="tv-no-media">Sumber video tidak dapat dimuat.</div>'}</div><p>${esc(v.description||"")}</p>${p?`<div class="tv-dialog-product"><div><b>${esc(p.name)}</b><strong>${money(p.price)}</strong></div><a class="btn" href="detail.html?id=${p.id}">Beli Sekarang →</a></div>`:""}`;
    document.body.appendChild(dlg);dlg.querySelector(".tv-close").onclick=()=>dlg.close();dlg.addEventListener("close",()=>dlg.remove());dlg.showModal();
  }
  cats.addEventListener("click",e=>{const b=e.target.closest("[data-cat]");if(b){active=b.dataset.cat;render()}});
  searchEl.addEventListener("input",()=>{search=searchEl.value.trim().toLowerCase();render()});
  window.addEventListener("storage",e=>{if(e.key===KEY)render()});
  render();
})();