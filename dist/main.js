const records = window.ROMMELL_CATALOG.products;
const activeRecords=records.filter(p=>!p.deleted);
const products=records.map(p=>p.deleted?null:[p.name,p.category,p.description]);
const productCodes=records.map(p=>p.code || 'RM-'+(101+p.id));
const types=records.map(p=>p.type);
const tienda = opcionesTienda(window.ROMMELL_CATALOG);
const categories = ['Todos', ...tienda.categorias];
const portada = document.querySelector('.portada-foto');
const portadaPredeterminada='assets/rommell-cover-photo.webp';
const portadaActual=['assets/rommell-cover.webp','assets/portada-rommell.webp','assets/rommell-cover-brand.webp'].includes(tienda.portada)?portadaPredeterminada:tienda.portada;
portada.src = portadaActual;
document.querySelector('.portada-mobile').srcset=portadaActual===portadaPredeterminada?'assets/rommell-cover-mobile-photo.webp':portadaActual;
portada.alt = 'Portada de Lencería Rommell';
const redes = document.querySelector('#redes-rommell');
const whatsappNumber=String(tienda.telefono||'').replace(/\D/g,'');
const socialItems=[
  ['WhatsApp',tienda.whatsappLink || (whatsappNumber.length>=7?'https://wa.me/'+whatsappNumber:''),'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2a9.7 9.7 0 0 0-8.3 14.7L2.4 22l5.3-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.8.9-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-1.9-1.2 7.2 7.2 0 0 1-1.3-1.6c-.1-.2 0-.3.1-.5l.4-.4.2-.4v-.4l-.7-1.7c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2 1 2.4c.1.2 1.6 2.5 3.9 3.4.5.2.9.3 1.2.4.5.2 1 .1 1.4.1.4-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.3-.2-.5-.3Z"/></svg>'],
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
  if(typeof record.price!=='number' || !Number.isFinite(record.price))return '';
  return 'Bs '+record.price.toLocaleString('es-BO',{maximumFractionDigits:2})+' / unidad';
}
function colorsFor(item) {
  const variants=records[item].variants || [];
  if(variants.length)return [...new Set(variants.map(v=>v.color || ''))];
  return variantPrefix[item] && records[item].image === 'assets/p'+item+'.webp' ? tones : [''];
}
function sizesFor(item) {
  const variants=records[item].variants || [];
  if(!variants.length)return sizeOptions;
  return [...new Set(['',...variants.map(v=>v.size || '')])];
}
function saleable(item,color,size) {
  const variants=records[item].variants || [];
  return !variants.length || variants.some(v=>v.available && (!color || v.color===color) && (!size || v.size===size));
}
const chosenTone = {};
const setPieces = [
  {name:products[7]?.[0],code:productCodes[7]},
  {name:'Panty de encaje',code:'AT-I01'},
  {name:'Panty floral',code:'AT-I02'}
];
function catalogPhoto(id,color=currentTone(id),size='') {
  const record=records[id],variants=record.variants || [];
  const photo=variants.find(v=>v.color===color && (!size || v.size===size) && v.image);
  if(photo)return photo.image;
  const chosenIllustration=record.image==='assets/p'+id+'.webp' && variantPrefix[id] && tones.includes(color);
  return chosenIllustration ? 'assets/'+variantPrefix[id]+'-'+tones.indexOf(color)+'.webp' : record.image;
}
function currentTone(id) {
  return chosenTone[id] ?? colorsFor(id)[0] ?? '';
}
const seasonalCategory = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function applySeasonalCollection() {
  const name=tienda.coleccionTemporada || (tienda.categorias.includes('Colección navideña')?'Colección navideña':tienda.categorias[0]);
  const items=activeRecords.filter(p=>seasonalCategory(p.category)===seasonalCategory(name));
  const gallery=$('.season-gallery'), card=$('.season-photo'), controls=$('.season-controls');
  $('#seasonal-title').textContent=name;
  gallery.dataset.christmas=String(temaColeccion(name,tienda)==='navidad');
  gallery.dataset.theme=temaColeccion(name,tienda);
  if(!items.length){
    $('.season-stage').textContent='Próximamente habrá prendas en esta colección.';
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
  let page=0, paused=motion.matches, timer;
  const play=$('#season-play');
  function display(step=0){
    clearTimeout(timer);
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
      tile.querySelector('span').textContent=item.name;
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
  display();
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
  for(const opt of size.options)opt.disabled=!saleable(id,tone,opt.value);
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
materialSelect.addEventListener('change', () => {visibleLimit=10;render();});
let visibleLimit=10;
function render() {
  $('.filters').innerHTML = categories.map(c => '<button data-cat="'+esc(c)+'" aria-pressed="'+(c===category)+'">'+esc(c)+'</button>').join('');
  const available = [...new Set(activeRecords.filter(p=>category==='Todos' || p.category===category).map(p=>p.type))];
  $('.styles').innerHTML = '<label>Tipo de prenda <select id="garment"><option value="">Todas las prendas</option>'+available.map(t=>'<option'+(t===garment?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
  $('#collection-nav').innerHTML='<a class="temporada-movil" href="#temporada">Temporada</a>'+categories.map(c=>'<a href="#catalogo" data-cat="'+esc(c)+'">'+(c==='Todos'?'Catálogo':esc(c))+'</a>').join('');
  const query = normalize($('#q').value.trim());
  const ordered = activeRecords.slice().sort((a,b)=>Number(b.featured)-Number(a.featured));
  const matches=ordered.filter(record=>{
    const i=record.id;
    return !(materialSelect.value && materialOf(record)!==materialSelect.value) && !(category!=='Todos' && record.category!==category) && !(garment && types[i]!==garment) && normalize([record.name,record.category,record.description,materialOf(record),types[i],productCodes[i]].join(' ')).includes(query);
  });
  const grid=$('.products');
  grid.innerHTML=matches.slice(0,visibleLimit).map(record=>{
    const i=record.id;
    return '<article class="card"><button class="item" data-item="'+i+'"><span class="photo"><img loading="lazy" alt="'+esc(record.name)+'" data-colored="'+i+'" src="'+esc(catalogPhoto(i,currentTone(i)))+'"><span class="view">Ver prenda</span></span><span class="meta">'+esc(record.category)+' · '+esc(productCodes[i])+'</span><strong>'+esc(record.name)+'</strong></button>'+toneSelector(i)+'<button class="fav" data-fav="'+i+'" aria-label="Favorito: '+esc(record.name)+'" aria-pressed="'+saved.includes(i)+'"><svg><use href="#heart"/></svg></button></article>';
  }).join('') || '<p>Sin modelos disponibles para esta selección.</p>';
  const shown = Math.min(visibleLimit, matches.length);
  const nextCount = Math.min(10, matches.length - shown);
  if (nextCount > 0) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'load-more';
    more.textContent = nextCount === 1 ? 'Ver 1 prenda más' : 'Ver '+nextCount+' prendas más';
    more.addEventListener('click', () => {
      visibleLimit += nextCount;
      render();
      grid.querySelectorAll('.card .item')[shown]?.focus();
    });
    grid.append(more);
  }
  $('.catalog-count').textContent = shown < matches.length
    ? shown+' de '+matches.length+' prendas'
    : shown+(shown === 1 ? ' prenda' : ' prendas');
  $('#count').textContent = saved.length || '';
}
function trackActivity(kind,ids){
  if(!ids.length)return;
  fetch('/api/actividad',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({kind,ids:[...new Set(ids)]}),keepalive:true}).catch(()=>{});
}
function whatsapp(message) {
  return 'https://wa.me/'+tienda.telefono+'?text='+encodeURIComponent(message);
}
const sizeOptions = ['', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'Surtidas'];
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
      parts.push({piece:part.piece,color:part.color,size:part.size});
    }
    return {kind:'set',parts,qty:row.qty};
  }
  if ((row.kind && row.kind !== 'piece') || !Number.isInteger(row.item) ||
      !products[row.item] || typeof row.size !== 'string' || row.size.length>100) return null;
  const color = row.color ?? '';
  if (typeof color!=='string' || color.length>100) return null;
  return {item:row.item,size:row.size,color,qty:row.qty};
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
        !sizesFor(validated.item).includes(validated.size) || !saleable(validated.item,validated.color,validated.size)) return false;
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
  return piece.code+' '+piece.name+' · '+formatVariant(part.color,part.size);
}

function consultationText(rows) {
  const money=value=>'Bs '+value.toLocaleString('es-BO',{maximumFractionDigits:2});
  let total=0, complete=true;
  const lines=rows.map(row=>{
    if(row.kind==='set'){
      complete=false;
      return row.qty+' × Conjunto personalizado\n'+row.parts.map(componentText).join('\n')+'\nPrecio a consultar';
    }
    const p=records[row.item], price=p.price;
    const details=[row.qty+' × '+p.name+' ('+productCodes[row.item]+')', p.category,
      formatVariant(row.color,row.size), p.material && 'Material: '+p.material];
    if(Number.isFinite(price)){
      total+=row.qty*price;
      details.push(money(price)+' por unidad · Subtotal '+money(row.qty*price));
    }else{complete=false;details.push('Precio a consultar');}
    return details.filter(Boolean).join('\n');
  });
  return ['Hola, Lencería Rommell. Quisiera consultar disponibilidad:',...lines,
    complete?'Total de referencia: '+money(total):'¿Me confirman el precio final?'].join('\n\n');
}
function consultationLink(){return whatsapp(consultationText(selection));}

function offerPhoto(container,row,getMessage){
  if(!row || row.kind==='set')return;
  const src=catalogPhoto(row.item,row.color,row.size);
  const link=document.createElement('a');
  link.href=src;
  const extension=src.match(/^data:image\/(jpeg|png|webp)/i)?.[1] || src.split('.').pop();
  link.download=productCodes[row.item]+'.'+extension;
  link.className='order-back';link.textContent='Descargar foto para WhatsApp';
  container.append(link);
  if(!navigator.canShare || !navigator.share)return;
  fetch(src).then(response=>response.blob()).then(blob=>{
    const file=new File([blob],link.download,{type:blob.type});
    if(!container.isConnected || !navigator.canShare({files:[file]}))return;
    const share=document.createElement('button');
    share.type='button';share.className='order-back';share.textContent='Compartir foto y detalle';
    share.onclick=async()=>{
      try{await navigator.share({files:[file],text:getMessage()});}
      catch(error){if(error.name!=='AbortError')share.textContent='Usa Descargar foto y adjúntala en WhatsApp';}
    };
    container.append(share);
  }).catch(()=>{});
}

function assortmentForm(item) {
  const colors = colorsFor(item);
  const sizes = sizesFor(item).filter(size=>size && size !== 'Surtidas');
  if(!sizes.length)return '';
  return `<details class="assortment"><summary>Preparar un surtido por talla</summary>
    <form data-assort="${item}"><div class="assort-scroll"><table><caption>Unidades deseadas por talla</caption>
    <thead><tr><th scope="col">Tono</th>${sizes.map(size=>'<th scope="col">'+esc(size)+'</th>').join('')}</tr></thead><tbody>
    ${colors.map(color=>`<tr><th scope="row">${esc(color || 'Modelo')}</th>${sizes.map(size=>`
      <td><input type="number" min="0" step="1" placeholder="0" data-size="${esc(size)}" data-color="${esc(color)}" ${saleable(item,color,size)?"":"disabled"}
        aria-label="Unidades de ${esc(products[item][0])}, ${esc(color)} talla ${esc(size)}"></td>`).join('')}</tr>`).join('')}
    </tbody></table></div><button class="order-primary">Añadir surtido a mi consulta</button>
    <p class="assort-feedback" role="status"></p></form></details>`;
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
  const sizes = sizesFor(i).map(size => `<option value="${esc(size)}">${esc(size || 'Por definir')}</option>`).join('');
  openPanel(`
    <div class="piece-layout">
      <button class="zoom piece-image" aria-pressed="false" aria-label="Ampliar detalle de ${esc(name)}">
        <img alt="${esc(name)}" data-colored="${i}" src="${esc(catalogPhoto(i,currentTone(i)))}">
        <span class="zoom-label">Ampliar detalle</span>
      </button>
      <div class="piece-copy">
        <span class="meta">${esc(cat)} / ${esc(productCodes[i])}</span>
        <h2>${esc(name)}</h2><p class="piece-description">${esc(description)}</p>
        <p class="piece-price">${esc(priceText(records[i]) || "Precio mayorista a consultar")}</p>
        <form class="selection-form" data-add="${i}">
          <fieldset><legend>Consulta al por mayor</legend>${toneSelector(i)}
            <div class="order-fields">
              <label>Talla deseada<select name="size">${sizes}</select></label>
              <label>Unidades<input type="number" name="qty" min="1" step="1" value="1" required></label>
            </div>
            <button class="order-primary" type="submit">Añadir a mi consulta</button><button type="button" class="order-back" data-single-consult>Consultar esta prenda por WhatsApp</button>
          </fieldset>
        </form>
        ${assortmentForm(i)}
        <p class="variant-status" aria-live="polite"></p><p class="note">${records[i].illustrative ? "Modelo ilustrativo. " : ""}Rommell confirma tu pedido por WhatsApp.</p>
      </div>
    </div>
    <section class="related-pieces"><h3>Otras prendas</h3><div>${relatedItems(i)}</div></section>`, 'piece');
  updateAvailability(i);
}

function updateOrderMinimum() {
  const remaining = 6n - totalUnits();
  const send = inside.querySelector('[data-send-order]');
  if (!send) return;
  const note = inside.querySelector('[data-minimum]');
  note.textContent = remaining > 0n ? 'Faltan '+remaining+' '+(remaining===1n?'unidad':'unidades')+' para el mínimo de 6.' : 'Pedido mínimo de 6 unidades alcanzado.';
  if (remaining > 0n) send.removeAttribute('href');
  else send.href = consultationLink();
  send.setAttribute('aria-disabled', String(remaining > 0n));
}
function showOrder() {
  const rows = selection.map((row,index) => {
    const isSet = row.kind === 'set';
    const name = isSet ? 'Conjunto personalizado' : products[row.item][0];
    const thumb = isSet ? `<span class="order-set-thumb">${row.parts.map(part=>`
      <img alt="" src="assets/set-${part.piece}-${tones.indexOf(part.color)}.webp">`).join('')}</span>` :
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
    const actions=document.createElement('div');actions.className='photo-actions';
    inside.querySelector('.order-sheet').append(actions);
    offerPhoto(actions,selection[0],()=>consultationText(selection));
  }
}

inside.addEventListener('submit', event => {
  const assortment = event.target.closest('[data-assort]');
  if (assortment) {
    event.preventDefault();
    const fields = Array.from(assortment.querySelectorAll('input'));
    const rows = fields.filter(input=>input.value && input.valueAsNumber !== 0).map(input=>({
      item:Number(assortment.dataset.assort),color:input.dataset.color,size:input.dataset.size,qty:input.valueAsNumber
    }));
    if (addRows(rows)) showOrder();
    else assortment.querySelector('.assort-feedback').textContent = rows.length ?
      'Revisa las cantidades del surtido.' : 'Indica al menos una unidad en la tabla.';
    return;
  }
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
  const names = saved.map(i=>productCodes[i]+' '+products[i][0]+' · '+records[i].category+' · '+(priceText(records[i]) || 'Precio a consultar')).join('\n');
  openPanel('<h2>Mis favoritos</h2>'+(list || '<p>Guarda los modelos que te gustan tocando el corazón en el catálogo.</p>')+(list?'<a class="cta" data-consulta-favoritos target="_blank" rel="noopener" href="'+whatsapp('Hola, Rommell. Me interesan estos estilos: '+names+'. ¿Podrían enviarme opciones al por mayor?')+'">Consultar mi selección</a>':''));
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
    const message=consultationText([row]);
    openPanel('<h2>'+esc(products[item][0])+'</h2><p style="white-space:pre-line">'+esc(message)+'</p><a class="order-primary" data-consulta-id="'+item+'" target="_blank" rel="noopener" href="'+esc(whatsapp(message))+'">Abrir WhatsApp de Rommell</a><div class="photo-actions"></div>');
    offerPhoto(inside.querySelector('.photo-actions'),row,()=>message);
    return;
  }
  if (el.dataset.cat) {
    materialSelect.value=''; garment=''; category = el.dataset.cat; visibleLimit=10; $('#q').value=''; render();
  } else if (el.dataset.item!==undefined) {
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
    materialSelect.value='';garment='';category='Todos';visibleLimit=10;render();$('#searchbox').hidden=false;$('#catalogo').scrollIntoView();$('#q').focus({preventScroll:true});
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
  else if (el.classList.contains('zoom')) {
    const zoomed = el.getAttribute('aria-pressed') !== 'true';
    const label = zoomed ? 'Ver prenda completa' : 'Ampliar detalle';
    el.setAttribute('aria-pressed',String(zoomed));
    el.setAttribute('aria-label',label);
    el.querySelector('.zoom-label').textContent=label;
  }
  else if (el.classList.contains('close')) dialog.close();
});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
$('.styles').addEventListener('change', event => {
  garment=event.target.value;
  visibleLimit=10;
  render();
  $('#garment').focus({preventScroll:true});
});
$('#q').addEventListener('input', () => {visibleLimit=10;render();});
render();


// Las tiendas abiertas en otras pestañas deben mostrar el catálogo recién confirmado.
window.addEventListener('storage', event => {
  if (event.key === 'rommell-publicacion' && event.newValue) window.location.reload();
});
