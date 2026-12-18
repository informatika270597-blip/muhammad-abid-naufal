/* AI Rekomendasi Rumah Kue
   Mesin rekomendasi lokal berbasis preferensi dan data PRODUCTS.
   Tidak memerlukan API key atau koneksi AI eksternal. */
(function(){
  const moneyFmt = n => 'Rp' + Number(n).toLocaleString('id-ID');
  const tasteMap = {
    manis: [1,3,4], gurih: [2,5], cokelat: [3], klasik: [1,5], bebas: [1,2,3,4,5]
  };
  const occasionMap = {
    lebaran: [1,2,4,5], hadiah: [1,2,4,5], keluarga: [1,3,4,5], kantor: [1,2,3,5], ulangtahun: [3,1,4]
  };
  function init(){
    const root=document.getElementById('rk-recommendation');
    if(!root || typeof PRODUCTS === 'undefined' || !Array.isArray(PRODUCTS)) return;
    root.innerHTML=`
      <div class="rk-rec-intro"><span class="eyebrow">PILIHAN CERDAS</span><h2>Temukan kue yang cocok untukmu</h2><p>Jawab tiga pertanyaan singkat, dan kami akan mencarikan pilihan dari katalog Rumah Kue.</p></div>
      <form id="rk-rec-form" class="rk-rec-form">
        <div class="rk-rec-field"><label for="rk-rec-occasion">1. Untuk kebutuhan apa?</label><select id="rk-rec-occasion"><option value="keluarga">Camilan keluarga</option><option value="lebaran">Lebaran / hari raya</option><option value="hadiah">Hadiah atau hampers</option><option value="kantor">Acara kantor</option><option value="ulangtahun">Ulang tahun</option></select></div>
        <div class="rk-rec-field"><label for="rk-rec-taste">2. Rasa yang disukai?</label><select id="rk-rec-taste"><option value="bebas">Semua rasa</option><option value="manis">Manis</option><option value="gurih">Gurih</option><option value="cokelat">Cokelat</option><option value="klasik">Rasa klasik</option></select></div>
        <div class="rk-rec-field"><label for="rk-rec-budget">3. Anggaran per toples?</label><select id="rk-rec-budget"><option value="50000">Maksimal Rp50.000</option><option value="45000">Maksimal Rp45.000</option><option value="42000">Maksimal Rp42.000</option><option value="40000">Maksimal Rp40.000</option></select></div>
        <button class="btn rk-rec-submit" type="submit">✨ Cari Rekomendasi</button>
      </form>
      <div id="rk-rec-results" class="rk-rec-results" aria-live="polite"><div class="rk-rec-placeholder">Rekomendasi kue akan muncul di sini setelah kamu menjawab pertanyaan.</div></div>`;
    const form=root.querySelector('#rk-rec-form');
    form.addEventListener('submit',e=>{
      e.preventDefault();
      const occasion=root.querySelector('#rk-rec-occasion').value;
      const taste=root.querySelector('#rk-rec-taste').value;
      const budget=Number(root.querySelector('#rk-rec-budget').value);
      const ids=new Set([...(occasionMap[occasion]||[]),...(tasteMap[taste]||[])]);
      let items=PRODUCTS.filter(p=>ids.has(p.id)&&p.price<=budget&&(!window.getStock||getStock(p.id)>0));
      // Jika kombinasi terlalu ketat, tetap utamakan selera dan batas anggaran.
      if(!items.length) items=PRODUCTS.filter(p=>(tasteMap[taste]||[]).includes(p.id)&&p.price<=budget&&(!window.getStock||getStock(p.id)>0));
      if(!items.length) items=PRODUCTS.filter(p=>p.price<=budget&&(!window.getStock||getStock(p.id)>0));
      items.sort((a,b)=>{
        const aMatch=(occasionMap[occasion]||[]).includes(a.id)+(tasteMap[taste]||[]).includes(a.id);
        const bMatch=(occasionMap[occasion]||[]).includes(b.id)+(tasteMap[taste]||[]).includes(b.id);
        return bMatch-aMatch || a.price-b.price;
      });
      const results=root.querySelector('#rk-rec-results');
      if(!items.length){results.innerHTML='<div class="rk-rec-placeholder">Maaf, belum ada produk yang sesuai anggaran dan stok saat ini. Coba naikkan anggaran atau hubungi admin.</div>';return;}
      results.innerHTML=`<div class="rk-rec-result-head"><div><span class="eyebrow">HASIL UNTUKMU</span><h3>Kami merekomendasikan ${items.length} pilihan</h3><p>Disesuaikan dengan kebutuhan, selera, anggaran, dan stok yang tersedia.</p></div></div><div class="rk-rec-grid">${items.slice(0,3).map((p,i)=>`<article class="rk-rec-card"><a href="detail.html?id=${p.id}"><img src="${p.img}" alt="${p.name}" loading="lazy"></a><div class="rk-rec-card-body"><span class="rk-rec-rank">${i===0?'PILIHAN TERATAS':'REKOMENDASI'}</span><h4>${p.name}</h4><p>${p.desc}</p><div class="rk-rec-card-foot"><b>${moneyFmt(p.price)}</b><button type="button" class="btn rk-rec-add" data-product-id="${p.id}">+ Keranjang</button></div></div></article>`).join('')}</div>`;
      results.querySelectorAll('.rk-rec-add').forEach(btn=>btn.addEventListener('click',()=>{
        const id=Number(btn.dataset.productId);
        if(typeof window.addToCart==='function'){window.addToCart(id);if(typeof window.refreshProductViews==='function')window.refreshProductViews();}
      }));
    });
  }
  document.addEventListener('DOMContentLoaded',init);
})();
