(function(){
  var box=document.getElementById('pf-box'); if(!box) return;
  var img=box.querySelector('.pf-stage img'), h=box.querySelector('.pf-cap h3'), dots=box.querySelector('.pf-dots');
  var list=[], i=0, title='';
  function show(n){
    i=(n+list.length)%list.length; img.src=list[i]; img.alt=title+', view '+(i+1)+' of '+list.length;
    [].forEach.call(dots.children,function(d,k){d.classList.toggle('on',k===i)});
  }
  document.querySelectorAll('.pf-img').forEach(function(b){
    b.addEventListener('click',function(){
      list=b.dataset.slides.split('|'); title=b.dataset.title; h.textContent=title;
      dots.innerHTML=list.map(function(_,k){return '<button type="button" aria-label="View '+(k+1)+'"></button>'}).join('');
      [].forEach.call(dots.children,function(d,k){d.addEventListener('click',function(e){e.stopPropagation();show(k)})});
      list.forEach(function(u){var p=new Image();p.src=u});
      show(0); box.showModal();
      window.dataLayer&&dataLayer.push({event:'portfolio_view',card:title});
    });
  });
  box.querySelector('.pv').addEventListener('click',function(e){e.stopPropagation();show(i-1)});
  box.querySelector('.nx').addEventListener('click',function(e){e.stopPropagation();show(i+1)});
  img.addEventListener('click',function(e){e.stopPropagation();show(i+1)});
  box.addEventListener('click',function(e){ if(e.target===box||e.target.classList.contains('x')) box.close(); });
  document.addEventListener('keydown',function(e){ if(!box.open) return; if(e.key==='ArrowRight') show(i+1); if(e.key==='ArrowLeft') show(i-1); });
  var sx=null; img.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
  img.addEventListener('touchend',function(e){ if(sx===null) return; var d=e.changedTouches[0].clientX-sx; if(Math.abs(d)>40) show(d<0?i+1:i-1); sx=null; });
  document.querySelectorAll('a[href^="https://wa.me"]').forEach(function(a){a.addEventListener('click',function(){window.dataLayer&&dataLayer.push({event:'whatsapp_click'})})});
  document.querySelectorAll('a[href^="tel:"]').forEach(function(a){a.addEventListener('click',function(){window.dataLayer&&dataLayer.push({event:'phone_click'})})});
})();
