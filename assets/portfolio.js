(function(){
  var box=document.getElementById('pf-box'), inner=box&&box.querySelector('.in');
  if(!box) return;
  document.querySelectorAll('.pf-img').forEach(function(b){
    b.addEventListener('click',function(){
      var f=b.dataset.front, k=b.dataset.back, t=b.dataset.title, L=(b.dataset.labels||'Front,Back').split(','), st=b.dataset.stack?' stack':'';
      inner.innerHTML = k
        ? '<div class="row'+st+'"><figure><img src="'+f+'" alt="'+t+', '+L[0].toLowerCase()+'">'+L[0]+'</figure><figure><img src="'+k+'" alt="'+t+', '+L[1].toLowerCase()+'">'+L[1]+'</figure></div><h3>'+t+'</h3>'
        : '<img src="'+f+'" alt="'+t+' business card"><h3>'+t+'</h3>';
      box.showModal();
      window.dataLayer&&dataLayer.push({event:'portfolio_view',card:t});
    });
  });
  box.addEventListener('click',function(e){ if(e.target===box||e.target.classList.contains('x')||e.target.closest('.in')) box.close(); });
  document.querySelectorAll('a[href^="https://wa.me"]').forEach(function(a){a.addEventListener('click',function(){window.dataLayer&&dataLayer.push({event:'whatsapp_click'})})});
  document.querySelectorAll('a[href^="tel:"]').forEach(function(a){a.addEventListener('click',function(){window.dataLayer&&dataLayer.push({event:'phone_click'})})});
})();
