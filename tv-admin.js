(() => {
 const root=document.getElementById("tv-admin-root");if(!root)return;
 const {CATS,read,write,esc,money,putMedia,getMedia,delMedia,product}=RKTV;
 let editing=null;
 const products=PRODUCTS||[];
 const pin="rumahkue-admin";
 function login(){root.innerHTML=`<section class="tv-admin-panel tv-login"><h2>Masuk Admin</h2><p>Masukkan PIN admin untuk mengelola konten Rumah Kue TV.</p><form id="tv-login-form"><label>PIN Admin<input id="tv-pin" type="password" autocomplete="current-password" required></label><button class="btn" type="submit">Masuk Dashboard</button><p class="tv-admin-note">PIN awal mengikuti konfigurasi Mini Games di games.js. Ganti sebelum website dipublikasikan.</p></form></section>`;
 root.querySelector("form").onsubmit=e=>{e.preventDefault();if(root.querySelector("#tv-pin").value===pin){sessionStorage.rkTvAdmin="1";dashboard()}else alert("PIN tidak sesuai.")}}
 function dashboard(){
 const vids=read().sort((a,b)=>(a.order||999)-(b.order||999));
 root.innerHTML=`<div class="tv-admin-layout"><section class="tv-admin-panel"><h2>${editing?"Edit Video":"Tambah Video Baru"}</h2><form id="tv-form">
 <label>Judul video<input name="title" maxlength="100" required></label><label>Deskripsi<textarea name="description" rows="3" maxlength="500"></textarea></label>
 <div class="tv-admin-grid"><label>Kategori<select name="category">${CATS.map(c=>`<option>${c}</option>`).join("")}</select></label><label>Produk terkait<select name="productId"><option value="">Tidak dihubungkan</option>${products.map(p=>`<option value="${p.id}">${esc(p.name)} — ${money(p.price)}</option>`).join("")}</select></label></div>
 <label>Sumber video<select name="srcType" id="tv-source-type"><option value="file">Upload MP4</option><option value="url">URL video langsung</option></select></label>
 <label id="tv-file-field">File video MP4<input name="videoFile" type="file" accept="video/mp4,video/*"></label><label id="tv-url-field" hidden>URL MP4 / video langsung<input name="url" type="url" placeholder="https://contoh.com/video.mp4"></label>
 <label>Thumbnail (opsional)<input name="thumbFile" type="file" accept="image/*"></label><label>Atau URL thumbnail<input name="thumbnail" type="url" placeholder="https://contoh.com/thumbnail.jpg"></label>
 <div class="tv-admin-grid"><label>Urutan tampilan<input name="order" type="number" min="1" value="${vids.length+1}"></label><label class="tv-check-label"><input name="featured" type="checkbox"> Jadikan video unggulan</label></div>
 <div class="tv-form-actions"><button class="btn" type="submit">${editing?"Simpan Perubahan":"Tambah Video"}</button><button class="btn btn-outline" type="button" id="tv-reset">Kosongkan Form</button></div><p class="tv-admin-note">Video unggahan disimpan di IndexedDB browser ini. URL harus berupa tautan file video langsung yang dapat diputar di browser (misalnya MP4), bukan halaman YouTube.</p></form></section>
 <section class="tv-admin-panel"><div class="tv-admin-list-head"><h2>Daftar Video (${vids.length})</h2><a href="rumah-kue-tv.html">Lihat halaman TV ↗</a></div><div class="tv-admin-list">${vids.map(v=>`<article class="tv-admin-item"><div><b>${esc(v.title)}</b><small>${esc(v.category)} · Urutan ${v.order||"-"} ${v.featured?"· ✦ Unggulan":""}</small></div><div class="tv-admin-actions"><button data-edit="${esc(v.id)}">Edit</button><button data-feature="${esc(v.id)}">${v.featured?"Lepas unggulan":"Unggulkan"}</button><button data-delete="${esc(v.id)}" class="danger">Hapus</button></div></article>`).join("")||'<p class="tv-empty-inline">Belum ada video. Tambahkan video pertama melalui formulir.</p>'}</div></section></div>`;
 const form=root.querySelector("#tv-form"),type=form.elements.srcType;
 type.onchange=()=>{root.querySelector("#tv-file-field").hidden=type.value!=="file";root.querySelector("#tv-url-field").hidden=type.value!=="url"};
 if(editing){const v=vids.find(x=>x.id===editing);if(v){for(const k of ["title","description","category","productId","srcType","url","thumbnail","order"])if(form.elements[k])form.elements[k].value=v[k]??"";form.elements.featured.checked=!!v.featured;type.dispatchEvent(new Event("change"))}}
 form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form),old=read().find(x=>x.id===editing)||{},srcType=f.get("srcType");let mediaId=old.mediaId||"",url=String(f.get("url")||"").trim(),thumbMediaId=old.thumbMediaId||"",thumbnail=String(f.get("thumbnail")||"").trim();
 const videoFile=form.elements.videoFile.files[0],thumbFile=form.elements.thumbFile.files[0];
 if(srcType==="file"&&videoFile){mediaId=old.mediaId||("video_"+Date.now()+"_"+Math.random().toString(36).slice(2));await putMedia(mediaId,videoFile);url=""}
 else if(srcType==="file"&&!mediaId){alert("Pilih file video terlebih dahulu.");return}
 else if(srcType==="url"&&!url){alert("Masukkan URL video langsung.");return}
 if(thumbFile){thumbMediaId=old.thumbMediaId||("thumb_"+Date.now()+"_"+Math.random().toString(36).slice(2));await putMedia(thumbMediaId,thumbFile);thumbnail=""}
 const v={...old,id:old.id||("tv_"+Date.now()+"_"+Math.random().toString(36).slice(2)),title:String(f.get("title")).trim(),description:String(f.get("description")||"").trim(),category:String(f.get("category")),productId:Number(f.get("productId"))||null,srcType,mediaId:srcType==="file"?mediaId:"",url:srcType==="url"?url:"",thumbMediaId,thumbnail,order:Number(f.get("order"))||999,featured:form.elements.featured.checked,createdAt:old.createdAt||Date.now()};
 let all=read().filter(x=>x.id!==v.id);if(v.featured)all=all.map(x=>({...x,featured:false}));all.push(v);if(!write(all)){alert("Penyimpanan penuh. Coba video lebih kecil atau gunakan URL video.");return}editing=null;dashboard();alert("Video berhasil disimpan di browser ini.")};
 root.querySelector("#tv-reset").onclick=()=>{editing=null;dashboard()};
 root.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{editing=b.dataset.edit;dashboard()});
 root.querySelectorAll("[data-feature]").forEach(b=>b.onclick=()=>{const all=read().map(v=>({...v,featured:v.id===b.dataset.feature?!v.featured:false}));write(all);dashboard()});
 root.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(!confirm("Hapus video ini?"))return;const v=read().find(x=>x.id===b.dataset.delete);if(v){await delMedia(v.mediaId);await delMedia(v.thumbMediaId)}write(read().filter(x=>x.id!==b.dataset.delete));dashboard()});
 }
 sessionStorage.rkTvAdmin==="1"?dashboard():login();
})();