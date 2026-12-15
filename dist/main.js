const records = window.ROMMELL_CATALOG.products;
const activeRecords=records.filter(p=>!p.deleted);
const products=records.map(p=>p.deleted?null:[p.name,p.category,p.description]);
const productCodes=records.map(p=>p.code || 'RM-'+(101+p.id));
const types=records.map(p=>p.type);
const tienda = opcionesTienda(window.ROMMELL_CATALOG);
const categoriasConPrendas=new Set(activeRecords.map(p=>p.category));
const categories = ['Todos', ...tienda.categorias.filter(c=>categoriasConPrendas.has(c))];
// La portada pública vive en /, el editor local sigue en /dist/.
function storeAsset(src){
  return src?.startsWith('assets/') && location.pathname==='/' ? '/dist/'+src : src;
}
const portada = document.querySelector('.portada-foto');
const portadaPredeterminada='assets/rommell-cover-photo.webp';
const portadaActual=['assets/rommell-cover.webp','assets/portada-rommell.webp','assets/rommell-cover-brand.webp'].includes(tienda.portada)?portadaPredeterminada:tienda.portada;
const hero=portada.closest('#inicio');
if(portadaActual!==portadaPredeterminada){
  hero.classList.remove('campana-oro');
  hero.querySelector('.oro-luz')?.remove();
  document.querySelector('.portada-mobile').srcset=storeAsset(portadaActual);
  portada.src=storeAsset(portadaActual);
}else{
  function iluminar(event){
    const bounds=hero.getBoundingClientRect();
    hero.style.setProperty('--reflejo',(event.clientX-bounds.left)/bounds.width*100+'%');
  }
  hero.addEventListener('pointermove',iluminar);
  hero.addEventListener('pointerdown',iluminar);
}
if(portadaActual!==portadaPredeterminada)portada.alt='Portada de Lencería Rommell';
const redes = document.querySelector('#redes-rommell');
const whatsappNumber=String(tienda.telefono||'').replace(/\D/g,'');
const socialItems=[
  ['WhatsApp','https://wa.me/'+whatsappNumber,'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2a9.7 9.7 0 0 0-8.3 14.7L2.4 22l5.3-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.8.9-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-1.9-1.2 7.2 7.2 0 0 1-1.3-1.6c-.1-.2 0-.3.1-.5l.4-.4.2-.4v-.4l-.7-1.7c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2 1 2.4c.1.2 1.6 2.5 3.9 3.4.5.2.9.3 1.2.4.5.2 1 .1 1.4.1.4-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.3-.2-.5-.3Z"/></svg>'],
  ['TikTok',tienda.tiktok,'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 7.2a6.9 6.9 0 0 1-4.2-1.4v8.4a6.1 6.1 0 1 1-5.3-6v3.2a2.9 2.9 0 1 0 2.1 2.8V2.5h3.2c.2 2 1.7 3.7 4.2 4.1v.6Z"/></svg>'],
  ['Facebook',tienda.facebook,'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.4 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V10H7.6v3h2.7v8h3.1Z"/></svg>'],
  ['Instagram',tienda.instagram,'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.7" r="1.2"/></svg>']
];
for(const [label,url,icon] of socialItems){
  const href=url && /^https:\/\//i.test(url)?url:'';
  const item=document.createElement(href?'a':'span');
  item.className='social-link'+(href?'':' is-pending');
  item.setAttribute('aria-label',href?label:label+'; enlace pendiente');
  item.title=href?label:label+' — agrega el enlace desde el panel de administración';
  if(href){item.href=href;item.target='_blank';item.rel='noopener noreferrer';}
  else item.setAttribute('aria-disabled','true');
  item.innerHTML=icon;
  item.append(document.createTextNode(label));
  if(!href)item.title=label+' · Próximamente';
  redes.append(item);
}
const $ = selector => document.querySelector(selector);
const dialog = $('dialog');
const inside = $('.inside');
const tones = ['Vino','Negro','Marfil'];
const variantPrefix = {3:'corse',7:'set-0'};
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function priceText(record) {
  const {unidad,docena}=tarifas(record);
  if (!Number.isFinite(unidad)) return '';
  return ['Bs '+unidad+' por unidad','Bs '+(3*unidad)+' por 3 prendas',
    Number.isFinite(docena)?'Bs '+docena+' por docena':'Docena a consultar'].join(' · ');
}
function colorsFor(item) {
  const variants=records[item].variants || [];
  if(variants.length)return [...new Set(variants.map(v=>v.color || ''))];
  return variantPrefix[item] && records[item].image === 'assets/p'+item+'.webp' ? tones : [''];
}
function saleable(item,color,size) {
  const variants=records[item].variants || [];
  return !variants.length || variants.some(v=>v.available && (!color || v.color===color));
}
const chosenTone = {};
const setPieces = [
  {name:products[7]?.[0],code:productCodes[7]},
  {name:'Panty de encaje',code:'AT-I01'},
  {name:'Panty floral',code:'AT-I02'}
];
function catalogPhoto(id,color=currentTone(id),size='') {
  const record=records[id],variants=record.variants || [];
  const photo=variants.find(v=>v.color===color && v.image);
  if(photo)return storeAsset(photo.image);
  const chosenIllustration=record.image==='assets/p'+id+'.webp' && variantPrefix[id] && tones.includes(color);
  return storeAsset(chosenIllustration ? 'assets/'+variantPrefix[id]+'-'+tones.indexOf(color)+'.webp' : record.image);
}
function currentTone(id) {
  return chosenTone[id] ?? colorsFor(id)[0] ?? '';
}
const seasonalCategory = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function applySeasonalCollection() {
  const name=temporadaActiva(tienda);
  const mamanuela=esNavidad(name);
  const items=activeRecords.filter(p=>mamanuela ? esMamanuela(p.category) : seasonalCategory(p.category)===seasonalCategory(name));
  const gallery=$('.season-gallery'), card=$('.season-photo'), controls=$('.season-controls');
  $('#seasonal-title').textContent=mamanuela?'Colección navideña':name;
  gallery.dataset.christmas=String(mamanuela || temaColeccion(name,tienda)==='navidad');
  gallery.dataset.theme=mamanuela?'navidad':temaColeccion(name,tienda);
  if(!items.length){
    gallery.hidden=true;
    controls.hidden=true;
    return;
  }
  const wide=matchMedia('(min-width: 760px)');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const second=card.cloneNode(true);
  card.after(second);
  for(const tile of [card,second]){
    const frame=document.createElement('div');
    frame.className='season-image-window';
    const img=tile.querySelector('img');
    img.before(frame);frame.append(img);
    img.onload=()=>frame.classList.toggle('tall-source',img.naturalWidth/img.naturalHeight<0.61);
  }
  let nearby=false;
  let page=0, paused=motion.matches, timer;
  const play=$('#season-play');
  function display(step=0){
    clearTimeout(timer);
    if(!nearby)return;
    const perPage=wide.matches?2:1;
    const pages=Math.ceil(items.length/perPage);
    page=(page+step+pages)%pages;
    const start=page*perPage;
    [card,second].forEach((tile,slot)=>{
      const item=slot<perPage && items[start+slot];
      tile.hidden=!item;
      if(!item)return;
      const img=tile.querySelector('img');
      img.src=catalogPhoto(item.id);
      tile.dataset.item=item.id;
      img.alt='Ver '+item.name;
      if(step && !motion.matches)tile.animate([{opacity:.55,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:660});
    });
    $('#season-count').textContent=(page+1)+' / '+pages;
    controls.hidden=pages<2;
    play.textContent=paused?'Reproducir':'Pausar';
    if(!paused && !document.hidden && !dialog.open && pages>1)timer=setTimeout(()=>display(1),6500);
  }
  $('#season-prev').onclick=()=>display(-1);
  $('#season-next').onclick=()=>display(1);
  play.onclick=()=>{paused=!paused;display();};
  wide.addEventListener('change',()=>{page=0;display();});
  motion.addEventListener('change',()=>{paused=motion.matches;display();});
  document.addEventListener('visibilitychange',()=>display());
  new MutationObserver(()=>display()).observe(dialog,{attributes:true,attributeFilter:['open']});
  new IntersectionObserver(([entry])=>{
    nearby=entry.isIntersecting;
    display();
  },{rootMargin:'320px 0px'}).observe(gallery);
}
applySeasonalCollection();
function toneSelector(id) {
  const list=colorsFor(id);
  if(!list.some(Boolean))return '';
  return '<label class="catalog-tone">Tono de referencia<select data-tone="'+id+'">'+list.map(color=>
    '<option value="'+esc(color)+'"'+(currentTone(id)===color?' selected':'')+'>'+esc(color || 'Por definir')+'</option>').join('')+'</select></label>';
}
function updateAvailability(id) {
  const form=inside.querySelector('form[data-add="'+id+'"]');
  if(!form)return;
  const tone=currentTone(id);
  const size=form.elements.size;
  const qty=form.elements.qty;

  const enabled=saleable(id,tone,size.value);
  form.querySelector('[type="submit"]').disabled=!enabled;
  qty.disabled=!enabled;
  const status=inside.querySelector('.variant-status');
  if(records[id].variants?.length)status.textContent=enabled?'Disponible según la variante indicada.':'Sin disponibilidad para esta combinación.';
  const photo=inside.querySelector('.piece-image img');
  photo.src=catalogPhoto(id,tone,size.value);
}
document.addEventListener('change',event=>{
  const field=event.target;
  if(field.name==='size' && field.closest('[data-add]')) {
    updateAvailability(Number(field.closest('[data-add]').dataset.add));
    return;
  }
  if(field.dataset.tone===undefined)return;
  const id=Number(field.dataset.tone);
  chosenTone[id]=field.value;
  document.querySelectorAll('[data-tone="'+id+'"]').forEach(el=>el.value=field.value);
  document.querySelectorAll('img[data-colored="'+id+'"]').forEach(el=>el.src=catalogPhoto(id,field.value));
  updateAvailability(id);
});
let category = 'Todos';
let garment = '';
let saved = [];
try {
  const previous = JSON.parse(localStorage.getItem('rommell-favoritos'));
  if (Array.isArray(previous)) saved = previous.filter(i => Number.isInteger(i) && !!products[i]);
} catch {}
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function materialOf(record) {
  if (record.material !== undefined) return String(record.material).trim();
  const known = ['Encaje','Satén'];
  return known.find(value => normalize(record.description).includes(normalize(value))) || '';
}
const materialSelect = $('#material');
for (const material of [...new Set(activeRecords.map(materialOf).filter(Boolean))].sort()) {
  materialSelect.add(new Option(material, material));
}
materialSelect.addEventListener('change', () => {pageIndex=0;render();});
let pageIndex=0;
const pageSize=10;
const gridPhotos=new IntersectionObserver(entries=>{
  for(const {target:img,isIntersecting} of entries){
    if(!isIntersecting || !img.isConnected)continue;
    gridPhotos.unobserve(img);
    img.fetchPriority=img.getBoundingClientRect().top<innerHeight?'auto':'low';
    if(!img.hasAttribute('src'))img.src=catalogPhoto(Number(img.dataset.colored));
    if(img.complete)img.removeAttribute('data-pending');
    else img.onload=img.onerror=()=>img.removeAttribute('data-pending');
  }
},{rootMargin:'300px 0px'});
function render() {
  $('.filters').innerHTML = categories.map(c => '<button data-cat="'+esc(c)+'" aria-pressed="'+(c===category)+'">'+esc(c)+'</button>').join('');
  const available = [...new Set(activeRecords.filter(p=>category==='Todos' || p.category===category).map(p=>p.type))];
  $('.styles').innerHTML = '<label>Tipo de prenda <select id="garment"><option value="">Todas las prendas</option>'+available.map(t=>'<option'+(t===garment?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
  $('#collection-nav').innerHTML=($('#temporada').hidden?'':'<a class="temporada-movil" href="#temporada">Temporada</a>')+categories.map(c=>'<a href="#catalogo" data-cat="'+esc(c)+'">'+(c==='Todos'?'Catálogo':esc(c))+'</a>').join('');
  const query = normalize($('#q').value.trim());
  const ordered = activeRecords.slice().sort((a,b)=>Number(b.featured)-Number(a.featured));
  const matches=ordered.filter(record=>{
    const i=record.id;
    return !(materialSelect.value && materialOf(record)!==materialSelect.value) && !(category!=='Todos' && record.category!==category) && !(garment && types[i]!==garment) && normalize([record.name,record.category,record.description,materialOf(record),types[i],productCodes[i]].join(' ')).includes(query);
  });
  const grid=$('.products');
  const pages=Math.max(1,Math.ceil(matches.length/pageSize));
  pageIndex=Math.min(pageIndex,pages-1);
  const first=pageIndex*pageSize;
  gridPhotos.disconnect();
  grid.innerHTML=matches.slice(first,first+pageSize).map(record=>{
    const i=record.id;
    return '<article class="card"><a class="item" href="/p/'+i+'" aria-haspopup="dialog" data-item="'+i+'"><span class="photo"><img decoding="async" data-pending alt="'+esc(record.name)+'" data-colored="'+i+'"><span class="view">Ver prenda</span></span><span class="meta">'+esc(record.category)+' · '+esc(productCodes[i])+'</span><strong>'+esc(record.name)+'</strong></a>'+toneSelector(i)+'<button class="fav" data-fav="'+i+'" aria-label="Favorito: '+esc(record.name)+'" aria-pressed="'+saved.includes(i)+'"><svg><use href="#heart"/></svg></button></article>';
  }).join('') || '<p>Sin modelos disponibles para esta selección.</p>';
  grid.querySelectorAll('img[data-pending]').forEach(img=>gridPhotos.observe(img));
  if(pages>1){
    const pager=document.createElement('div');
    pager.className='catalog-pages';
    pager.innerHTML='<button type="button" data-step="-1">Anterior</button><span aria-live="polite">Página '+(pageIndex+1)+' de '+pages+'</span><button type="button" data-step="1">Siguiente</button>';
    for(const button of pager.querySelectorAll('button')){
      const step=Number(button.dataset.step);
      button.disabled=pageIndex+step<0 || pageIndex+step>=pages;
      button.onclick=()=>{
        const top=pager.getBoundingClientRect().top;
        pageIndex+=step;
        render();
        const controls=grid.querySelector('.catalog-pages');
        window.scrollBy({top:controls.getBoundingClientRect().top-top,behavior:'instant'});
        const active=controls.querySelector('[data-step="'+step+'"]:enabled') || controls.querySelector('button:enabled');
        active?.focus({preventScroll:true});
      };
    }
    grid.append(pager);
  }
  $('.catalog-count').textContent=matches.length ? (first+1)+'–'+Math.min(first+pageSize,matches.length)+' de '+matches.length+' prendas' : '0 prendas';
  $('#count').textContent = saved.length || '';
}
function trackActivity(kind,ids){
  if(!ids.length)return;
  fetch('/api/actividad',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({kind,ids:[...new Set(ids)]}),keepalive:true}).catch(()=>{});
}
function whatsapp(message) {
  return 'https://wa.me/'+whatsappNumber+'?text='+encodeURIComponent(message);
}
const sizeOptions = ['', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'Surtidas', 'Estándar'];
const selectionKey = 'rommell-consulta-v1';

function validQuantity(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function cleanRow(row) {
  if (!row || !validQuantity(row.qty)) return null;
  if (row.kind === 'set') {
    if (!products[7])return null;
    if (!Array.isArray(row.parts) || row.parts.length !== 2) return null;
    const parts = [];
    for (const [index,part] of row.parts.entries()) {
      if (!part || !Number.isInteger(part.piece) || !setPieces[part.piece] ||
          (index === 0) !== (part.piece === 0) ||
          !tones.includes(part.color) || !sizeOptions.includes(part.size)) return null;
      parts.push({piece:part.piece,color:part.color,size:"Estándar"});
    }
    return {kind:'set',parts,qty:row.qty};
  }
  if ((row.kind && row.kind !== 'piece') || !Number.isInteger(row.item) ||
      !products[row.item] || typeof row.size !== 'string' || row.size.length>100) return null;
  const color = row.color ?? '';
  if (typeof color!=='string' || color.length>100) return null;
  return {item:row.item,size:"Estándar",color,qty:row.qty};
}

function loadSelection() {
  try {
    const stored = JSON.parse(localStorage.getItem(selectionKey));
    if (Array.isArray(stored)) return stored.map(cleanRow).filter(Boolean);
  } catch {}
  return [];
}

let selection = loadSelection();
const mobileSelection = document.createElement('button');
mobileSelection.type = 'button';
mobileSelection.className = 'mobile-selection';
mobileSelection.dataset.action = 'order';
document.body.append(mobileSelection);

function totalUnits() {
  return selection.reduce((sum,row) => sum + BigInt(row.qty)*(row.kind==='set'?2n:1n),0n);
}
function updateSelectionCount() {
  const qty = totalUnits().toString();
  const count = document.getElementById('order-count');
  if (count) count.textContent = selection.length ? qty : '';
  mobileSelection.hidden = !selection.length;
  mobileSelection.textContent = 'Mi selección · ' + qty;
  mobileSelection.setAttribute('aria-label','Abrir mi selección mayorista, total de piezas: '+qty);
}

function writeSelection() {
  try { localStorage.setItem(selectionKey, JSON.stringify(selection)); } catch {}
  updateSelectionCount();
}

function rowKey(row) {
  return row.kind === 'set' ? JSON.stringify(row.parts) : JSON.stringify([row.item,row.size,row.color || '']);
}

function addRows(rows) {
  if (!rows.length) return false;
  const next = selection.map(row => ({...row}));
  for (const row of rows) {
    const validated = cleanRow(row);
    if (!validated) return false;
    if (validated.kind === 'set') {
      if (!saleable(7,validated.parts[0].color,validated.parts[0].size)) return false;
    } else if (!colorsFor(validated.item).includes(validated.color) ||
        !saleable(validated.item,validated.color,validated.size)) return false;
    const key = rowKey(validated);
    const match = next.find(entry=>rowKey(entry) === key);
    if (match) {
      if (!validQuantity(match.qty + validated.qty)) return false;
      match.qty += validated.qty;
    } else next.push(validated);
  }
  selection = next;
  writeSelection();
  return true;
}

function addSelection(item, size, qty) {
  return addRows([{item,size,qty,color:currentTone(item)}]);
}

function formatVariant(color,size) {
  return [color,size ? 'Talla '+size : 'Talla por definir'].filter(Boolean).join(' · ');
}

function componentText(part) {
  const piece = setPieces[part.piece];
  return piece.name+' · '+formatVariant(part.color,part.size);
}

function enlaceFoto(id,color='') {
  const url=new URL('/p/'+id,location.origin);
  if(color)url.searchParams.set('color',color);
  return url.href;
}
function consultationText(rows) {
  const money=value=>'Bs '+value.toLocaleString('es-BO',{maximumFractionDigits:2});
  let total=0, complete=true;
  const lines=rows.map(row=>{
    if(row.kind==='set'){
      complete=false;
      return row.qty+' × Conjunto personalizado\n'+row.parts.map(componentText).join('\n')+'\nPrecio a consultar';
    }
    const p=records[row.item];
    const {unidad:price,docena}=tarifas(p);
    const details=[row.qty+' × '+p.name,
      formatVariant(row.color,row.size), p.material && 'Material: '+p.material, 'Foto: '+enlaceFoto(row.item,row.color)];
    if(Number.isFinite(price)){
      const packs=Math.floor(row.qty/12);
      if(packs && !Number.isFinite(docena)){
        complete=false;
        details.push(money(price)+' por unidad · Confirmar precio por docena');
        return details.filter(Boolean).join('\n');
      }
      const subtotal=packs*(docena || 0)+(row.qty%12)*price;
      total+=subtotal;
      details.push('Importe: '+money(subtotal));
    }else{complete=false;details.push('Precio a consultar');}
    return details.filter(Boolean).join('\n');
  });
  return ['¡Hola, Rommell! Me gustaría pedir:',...lines,
    complete?'Total: '+money(total):'¿Me confirman el precio?', '¿Tienen disponibilidad? ¡Gracias!'].join('\n\n');
}
function consultationLink(){return whatsapp(consultationText(selection));}

function offerPhoto(container,row,getMessage,permitir=()=>true){
  if(!row || row.kind==='set')return;
  const src=catalogPhoto(row.item,row.color,row.size);
  const link=document.createElement('a');
  link.href=src;
  const extension=src.match(/^data:image\/(jpeg|png|webp)/i)?.[1] || src.split('.').pop();
  link.download=productCodes[row.item]+'.'+extension;
  link.className='order-back';link.textContent='Descargar foto para WhatsApp';
  container.append(link);
  const hint=document.createElement('small');
  hint.setAttribute('role','status');
  hint.textContent='Puedes adjuntar esta foto en el chat de Rommell.';
  container.append(hint);
  if(navigator.clipboard?.writeText){
    const copy=document.createElement('button');
    copy.type='button';copy.className='order-back';copy.textContent='Copiar detalle';
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(getMessage());hint.textContent='Detalle copiado para pegarlo en WhatsApp.';}
      catch{hint.textContent=getMessage();}
    };
    container.insertBefore(copy,hint);
  }
  if(!navigator.canShare || !navigator.share)return;
  fetch(src).then(response=>response.blob()).then(blob=>{
    const file=new File([blob],link.download,{type:blob.type});
    if(!container.isConnected || !navigator.canShare({files:[file]}))return;
    const share=document.createElement('button');
    share.type='button';share.className='order-primary';share.textContent='Compartir foto y detalle';
    share.onclick=async()=>{
      if(!permitir())return;
      try{await navigator.share({files:[file],text:getMessage()});}
      catch(error){if(error.name!=='AbortError')hint.textContent='Descarga la foto y adjúntala en el chat de Rommell.';}
    };
    container.prepend(share);
    hint.textContent='Al compartir, elige WhatsApp y el chat de Rommell (+'+whatsappNumber+').';
  }).catch(()=>{});
}

function openPanel(content, kind = 'saved') {
  const alreadyOpen = dialog.open;
  dialog.dataset.panel = kind;
  inside.innerHTML = content;
  if (!alreadyOpen) dialog.showModal();
  inside.scrollTop = 0;
  dialog.scrollTop = 0;
  const heading = inside.querySelector('h2');
  if (heading) {
    heading.id = 'panel-title';
    heading.tabIndex = -1;
    dialog.setAttribute('aria-labelledby',heading.id);
    heading.focus({preventScroll:true});
  }
}

function abrirFotoCompleta(boton) {
  const original=boton.querySelector('img');
  const visor=document.createElement('dialog');
  visor.className='visor-prenda';
  visor.setAttribute('aria-label','Foto completa de '+original.alt);
  const foto=new Image();
  foto.alt=original.alt;foto.src=original.currentSrc || original.src;
  const cerrar=document.createElement('button');
  cerrar.type='button';cerrar.textContent='Volver a la prenda';
  cerrar.onclick=()=>visor.close();
  visor.addEventListener('close',()=>{
    visor.remove();
    if(boton.isConnected)boton.focus({preventScroll:true});
  },{once:true});
  visor.append(foto,cerrar);
  document.body.append(visor);
  visor.showModal();
}

function relatedItems(item) {
  const options = activeRecords.map(p=>p.id).filter(index=>index!==item);
  const category = products[item][1];
  options.sort((a,b) => Number(products[b][1] === category) - Number(products[a][1] === category));
  return options.slice(0,2).map(i => `
    <button class="related-item" data-item="${i}">
      <img src="${esc(catalogPhoto(i,currentTone(i)))}" alt="" loading="lazy">
      <span>${esc(products[i][0])}</span>
    </button>`).join('');
}

function showItem(i) {
  const [name,cat,description] = products[i];
  openPanel(`
    <div class="piece-layout">
      <button class="zoom piece-image" aria-haspopup="dialog" aria-label="Ampliar detalle de ${esc(name)}">
        <img alt="${esc(name)}" data-colored="${i}" src="${esc(catalogPhoto(i,currentTone(i)))}">
        <span class="zoom-label">Ampliar detalle</span>
      </button>
      <div class="piece-copy">
        <span class="meta">${esc(cat)} / ${esc(productCodes[i])}</span>
        <h2>${esc(name)}</h2><p class="piece-description">${esc(description)}</p>
        <dl class="precios-prenda">${[
          ['Unidad',tarifas(records[i]).unidad],['Cuarta · 3 prendas',Number.isFinite(tarifas(records[i]).unidad)?3*tarifas(records[i]).unidad:null],
          ['Docena · 12 prendas',tarifas(records[i]).docena]
        ].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+(Number.isFinite(value)?'Bs '+value.toLocaleString('es-BO'):'A consultar')+'</dd></div>').join('')}</dl>
        <form class="selection-form" data-add="${i}">
          <fieldset><legend>Pedido mayorista · mínimo 3 prendas</legend>${toneSelector(i)}
            <div class="order-fields">
              <label>Talla<input name="size" readonly value="Estándar"></label>
              <label>Unidades<input type="number" name="qty" min="1" step="1" value="1" required></label>
            </div>
            <button class="order-primary" type="submit">Añadir a mi consulta</button><button type="button" class="order-back" data-single-consult>Consultar esta prenda por WhatsApp</button>
          </fieldset>
        </form>
        <p class="variant-status" aria-live="polite"></p><p class="note">${records[i].illustrative ? "Modelo ilustrativo. " : ""}Rommell confirma tu pedido por WhatsApp.</p>
      </div>
    </div>
    <section class="related-pieces"><h3>Otras prendas</h3><div>${relatedItems(i)}</div></section>`, 'piece');
  updateAvailability(i);
  const form=inside.querySelector('[data-add]');
  const actions=document.createElement('div');
  actions.className='photo-actions';form.after(actions);
  function actualizarFoto(){
    // La preparación anterior puede seguir descargando una foto de otro tono.
    const grupo=document.createElement('div');grupo.className='photo-actions';
    actions.replaceChildren(grupo);
    const row=()=>({item:i,color:currentTone(i),size:form.elements.size.value,qty:form.elements.qty.valueAsNumber});
    offerPhoto(grupo,row(),()=>consultationText([row()]),()=>{
      if(!form.reportValidity() || !saleable(i,currentTone(i),form.elements.size.value))return false;
      if(row().qty>=3)return true;
      inside.querySelector('.variant-status').textContent='El pedido mínimo es de 3 prendas.';form.elements.qty.focus();return false;
    });
  }
  form.addEventListener('change',e=>{if(e.target.matches('[data-tone]'))queueMicrotask(actualizarFoto);});
  actualizarFoto();
}

function updateOrderMinimum() {
  const remaining = 3n - totalUnits();
  const send = inside.querySelector('[data-send-order]');
  if (!send) return;
  const photos=inside.querySelector('.photo-actions');
  if(photos)photos.hidden=remaining>0n;
  const note = inside.querySelector('[data-minimum]');
  note.textContent = remaining > 0n ? 'Faltan '+remaining+' '+(remaining===1n?'unidad':'unidades')+' para el mínimo de 3.' : 'Pedido mínimo de 3 unidades alcanzado.';
  if (remaining > 0n) send.removeAttribute('href');
  else send.href = consultationLink();
  send.setAttribute('aria-disabled', String(remaining > 0n));
}
function showOrder() {
  const rows = selection.map((row,index) => {
    const isSet = row.kind === 'set';
    const name = isSet ? 'Conjunto personalizado' : products[row.item][0];
    const thumb = isSet ? `<span class="order-set-thumb">${row.parts.map(part=>`
      <img alt="" src="${storeAsset('assets/set-'+part.piece+'-'+tones.indexOf(part.color)+'.webp')}">`).join('')}</span>` :
      `<button class="order-thumb" aria-label="Ver ${esc(name)}" data-item="${row.item}"><img src="${esc(catalogPhoto(row.item,row.color,row.size))}" alt=""></button>`;
    return `<article class="order-line">${thumb}
      <div class="order-line-detail">
        ${isSet ? '<strong class="order-name">'+esc(name)+'</strong>' : '<button class="order-name" data-item="'+row.item+'">'+esc(name)+'</button>'}
        ${isSet ? row.parts.map(part=>'<span>'+esc(componentText(part))+'</span>').join('') :
          '<span>'+esc(productCodes[row.item])+' · '+esc(formatVariant(row.color,row.size))+'</span>'}
        <button class="order-remove" data-remove="${index}" aria-label="Quitar ${esc(name)}">Quitar</button>
      </div>
      <label class="row-qty">${isSet ? 'Conjuntos' : 'Unidades'}<input type="number" min="1" step="1" required value="${row.qty}" data-quantity="${index}" aria-label="Cantidad de ${esc(name)}"></label>
    </article>`;
  }).join('');
  openPanel(`<div class="order-sheet"><span class="meta">Rommell · Mayoristas</span><h2>Mi consulta</h2>
    ${rows || '<p>Abre una prenda y elige «Añadir a mi consulta» para preparar tu selección.</p>'}
    ${rows ? `<p class="note" data-minimum role="status"></p><a class="order-primary" data-send-order target="_blank" rel="noopener" href="${consultationLink()}">Consultar por WhatsApp</a>` : ''}
    <button class="order-back" data-action="continue">Seguir explorando</button></div>`, 'order');
  updateOrderMinimum();
  if(selection.length===1){
    const actions=document.createElement('div');actions.className='photo-actions';actions.hidden=totalUnits()<3n;
    inside.querySelector('.order-sheet').append(actions);
    offerPhoto(actions,selection[0],()=>consultationText(selection));
  }

}

inside.addEventListener('submit', event => {
  const form = event.target.closest('[data-add]');
  if (!form) return;
  event.preventDefault();
  const qty = form.elements.qty;
  if (!validQuantity(qty.valueAsNumber)) {
    qty.setCustomValidity('Introduce un número entero válido.');
    qty.reportValidity();
    return;
  }
  if (addSelection(Number(form.dataset.add), form.elements.size.value, qty.valueAsNumber)) showOrder();
  else {
    qty.setCustomValidity('Revisa la cantidad total de esta prenda.');
    qty.reportValidity();
  }
});

inside.addEventListener('input', event => {
  const field = event.target;
  if (field.type !== 'number') return;
  const feedback = field.closest('[data-assort]')?.querySelector('.assort-feedback');
  if (feedback) feedback.textContent='';
  field.setCustomValidity('');
  if (field.dataset.quantity === undefined) return;
  if (validQuantity(field.valueAsNumber)) {
    selection[Number(field.dataset.quantity)].qty = field.valueAsNumber;
    writeSelection();
    updateOrderMinimum();
  }
});

inside.addEventListener('focusout', event => {
  const field = event.target;
  if (field.dataset.quantity !== undefined && !validQuantity(field.valueAsNumber)) {
    field.value = selection[Number(field.dataset.quantity)].qty;
  }
});

updateSelectionCount();
function showSaved() {
  let list = saved.map(i=>'<div class="savedrow"><button data-item="'+i+'">'+esc(products[i][0])+'</button><button data-fav="'+i+'" aria-label="Quitar '+esc(products[i][0])+' de favoritos">Quitar</button></div>').join('');
  const names=saved.map(i=>'• '+products[i][0]+'\n'+enlaceFoto(i,currentTone(i))).join('\n');
  openPanel('<h2>Mis favoritos</h2>'+(list || '<p>Guarda los modelos que te gustan tocando el corazón en el catálogo.</p>')+(list?'<a class="cta" data-consulta-favoritos target="_blank" rel="noopener" href="'+whatsapp('¡Hola, Rommell! Me gustaron estos modelos:\n'+names+'\n¿Los tienen disponibles? ¡Gracias!')+'">Consultar mi selección</a>':''));
}
document.addEventListener('click', event => {
  const el = event.target.closest('button,a');
  if (!el) return;
  if(el.matches('a[data-send-order][href]'))trackActivity('consulta',selection.filter(row=>row.kind!=='set').map(row=>row.item));
  if(el.hasAttribute('data-consulta-id'))trackActivity('consulta',[Number(el.dataset.consultaId)]);
  if(el.hasAttribute('data-consulta-favoritos'))trackActivity('consulta',saved);
  if(el.hasAttribute('data-single-consult')){
    const form=el.closest('form');
    if(!form.reportValidity())return;
    const item=Number(form.dataset.add);
    const row={item,color:currentTone(item),size:form.elements.size.value,qty:form.elements.qty.valueAsNumber};
    if(!saleable(item,row.color,row.size))return;
    if(row.qty<3){
      inside.querySelector('.variant-status').textContent='Para pedir solo este modelo, elige al menos 3 unidades. También puedes añadir una al carrito y combinarla con otras prendas.';
      form.elements.qty.focus();return;
    }
    const message=consultationText([row]);
    trackActivity('consulta',[item]);
    window.open(whatsapp(message),'_blank','noopener');
    return;
  }
  if (el.dataset.cat) {
    materialSelect.value=''; garment=''; category = el.dataset.cat; pageIndex=0; $('#q').value=''; render();
  } else if (el.dataset.item!==undefined) {
    if(el.matches('a.item')){
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
      event.preventDefault();
    }
    showItem(Number(el.dataset.item));
  } else if (el.dataset.fav!==undefined) {
    const i=Number(el.dataset.fav);
    if(!saved.includes(i))trackActivity('favorito',[i]);
    saved=saved.includes(i)?saved.filter(item=>item!==i):[...saved,i];
    try {localStorage.setItem('rommell-favoritos',JSON.stringify(saved))} catch {}
    render();
    if(dialog.open) showSaved();
    else document.querySelector('[data-fav="'+i+'"]')?.focus({preventScroll:true});
  } else if (el.dataset.action==='search') {
    materialSelect.value='';garment='';category='Todos';pageIndex=0;render();$('#searchbox').hidden=false;$('#catalogo').scrollIntoView();$('#q').focus({preventScroll:true});
  } else if (el.dataset.action==='order') showOrder();
  else if (el.dataset.action==='continue') {
    dialog.close();
    $('#catalogo').scrollIntoView();
    document.querySelector('.filters button')?.focus({preventScroll:true});
  } else if (el.dataset.remove !== undefined) {
    selection.splice(Number(el.dataset.remove),1);
    writeSelection();
    showOrder();
  } else if (el.dataset.action==='saved') showSaved();
  else if (el.classList.contains('zoom')) abrirFotoCompleta(el);
  else if (el.classList.contains('close')) dialog.close();
});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
$('.styles').addEventListener('change', event => {
  garment=event.target.value;
  pageIndex=0;
  render();
  $('#garment').focus({preventScroll:true});
});
$('#q').addEventListener('input', () => {pageIndex=0;render();});
render();
// El enlace de una ficha compartida abre el mismo detalle que la tarjeta.
const initialProduct=/^#prenda-(\d{1,4})$/.exec(location.hash);
if(initialProduct && products[Number(initialProduct[1])])showItem(Number(initialProduct[1]));

// Las tiendas abiertas en otras pestañas deben mostrar el catálogo recién confirmado.
window.addEventListener('storage', event => {
  if (event.key === 'rommell-publicacion' && event.newValue) window.location.reload();
});
