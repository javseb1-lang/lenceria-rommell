(() => {
 const studio=document.querySelector('#estudio');
 const colors=['Vino','Negro','Marfil'];
 const options=values=>values.map(v=>'<option>'+esc(v)+'</option>').join('');
 const colorButtons=studio.querySelector('.tones');
 let tone=0;
 colors.forEach((v,i)=>{
   const b=document.createElement('button'); b.textContent=v;
   b.style.setProperty('--chip',['#79283e','#292528','#ebddc2'][i]);
   b.onclick=()=>{tone=i;if(compare.value===v)compare.value=colors[(i+1)%3];update()};
   colorButtons.append(b);
 });
 const compare=studio.querySelector('#other-tone'),range=studio.querySelector('#split'),toggle=studio.querySelector('#compare-mode');
 compare.innerHTML=options(colors);compare.value='Negro';
 function update(){
   const active=colors[tone];
   [...colorButtons.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===tone));
   for(const o of compare.options)o.disabled=o.value===active;
   const frame=studio.querySelector('.compare-photo');
   const on=toggle.checked;
   studio.querySelector('.comparison').hidden=!on;
   frame.dataset.compare=on;
   const [base,overlay]=frame.querySelectorAll('img');
   base.src='assets/corse-'+tone+'.webp';base.alt='Corsé Bordeaux en '+active;
   overlay.src='assets/corse-'+colors.indexOf(compare.value)+'.webp';overlay.alt='';
   frame.style.setProperty('--split',range.value+'%');
   studio.querySelector('.tone-caption').textContent=on?compare.value+' / '+active:active;
   const link=whatsapp;
   studio.querySelector('.consult-tone').href=link('Hola, Rommell. Quisiera consultar el Corsé Bordeaux en '+active+'. ¿Hay disponibilidad?');

 }
 studio.addEventListener('change',update);range.addEventListener('input',update);update();
})();
