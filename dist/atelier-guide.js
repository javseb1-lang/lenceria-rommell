document.addEventListener('DOMContentLoaded', () => {
  const guide = document.querySelector('#muestrario');
  const samples = [
    {title:'El dibujo del encaje', note:'El motivo floral se dibuja sobre el fondo claro. Explora cómo cambia de escala entre un conjunto y un body.', alt:'Detalle del borde floral de encaje negro sobre papel marfil', pieces:[0,1]},
    {title:'La caída del satén', note:'La luz recorre los pliegues y acentúa el brillo. Mira este acabado en una camisa de pijama y en un sostén.', alt:'Pliegues de satén rosa iluminados de lado', pieces:[2,7]},
    {title:'Líneas de corsetería', note:'Costuras, paneles y cordones marcan el contorno. Descubre dos interpretaciones en vino y carmesí.', alt:'Detalle de cordones y ojales de un corsé vino', pieces:[3,4]}
  ];
  const buttons=guide.querySelectorAll('[data-sample]');
  function show(index) {
    const sample=samples[index];
    for(const button of buttons) button.setAttribute('aria-pressed', Number(button.dataset.sample)===index);
    const image=guide.querySelector('#sample-image');
    image.src='assets/muestra-'+index+'.webp';
    image.alt=sample.alt;
    guide.querySelector('#sample-result h3').textContent=sample.title;
    guide.querySelector('#sample-result p').textContent=sample.note;
    const list=guide.querySelector('.sample-pieces');
    list.replaceChildren(...sample.pieces.map(id=>{
      const button=document.createElement('button');
      button.dataset.item=id;
      const thumb=new Image();
      thumb.src=catalogPhoto(id);
      thumb.alt='';
      button.append(thumb,products[id][0]);
      return button;
    }));
  }
  buttons.forEach(button=>button.addEventListener('click',()=>show(Number(button.dataset.sample))));
  show(0);
});
