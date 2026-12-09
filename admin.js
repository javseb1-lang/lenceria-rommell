'use strict';
let catalogCategories = [];
const byId = id => document.getElementById(id);
const form = byId('product');
const fields = form.elements;
let revision;
let settings;
let settingsDirty = false;
let data = structuredClone(window.ROMMELL_CATALOG);
let current = 0;
let editing;
let dirty = false;
let busy = false;
const status = text => { byId('status').textContent = text; };
function safePhoto(value) {
  return typeof value === 'string' && (/^assets\/[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp)$/i.test(value) ||
    /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value));
}
function validate(model) {
  const fail = message => { throw new Error(message); };
  if (model?.version !== 1 || !Array.isArray(model.products) || model.products.length < 9 || model.products.length > 2000) fail('El catálogo debe conservar los modelos originales y usar la versión 1.');
  const codes = new Set();
  for (const [i, p] of model.products.entries()) {
    if(p?.deleted===true && p.id===i)continue;
    if (!p || p.id !== i || !safePhoto(p.image) || !catalogCategories.includes(p.category)) fail('Revisa la categoría, el orden o la foto del modelo '+(i+1)+'.');
    for (const key of ['name','code','type']) if (typeof p[key] !== 'string' || !p[key].trim()) fail('Completa nombre, código y tipo del modelo.');
    const code = p.code.trim().toLowerCase();
    if (codes.has(code)) fail('Cada modelo necesita un código distinto.');
    codes.add(code);
    if (typeof p.description !== 'string' || typeof p.illustrative !== 'boolean' || (p.price !== null && (!Number.isFinite(p.price) || p.price < 0))) fail('Revisa la descripción y el precio.');
    if (!Array.isArray(p.variants)) fail('Variantes no válidas.');
    const existing = new Set();
    for (const v of p.variants) {
      if (!v || typeof v.size !== 'string' || !v.size.trim() || typeof v.color !== 'string' || !v.color.trim() || typeof v.available !== 'boolean' || (v.image && !safePhoto(v.image))) fail('Cada combinación requiere talla, color y una imagen válida si se añadió.');
      const key = JSON.stringify([v.size.trim().toLowerCase(),v.color.trim().toLowerCase()]);
      if (existing.has(key)) fail('Ya existe esta combinación de talla y color.');
      existing.add(key);
    }
  }
}
function pathFor(src) { return src.startsWith('assets/') ? 'dist/'+src : src; }
function attachPhoto(img,link,src,name) {
  img.src = pathFor(src);
  link.href = img.src;
  const ext = src.startsWith('assets/') ? src.split('.').pop() : src.slice(11,src.indexOf(';')).replace('jpeg','jpg');
  link.download = name+'.'+ext;
}
function renderList() {
  const q=byId('find').value.trim().toLowerCase(), list=byId('items');
  list.replaceChildren();
  byId('product-count').textContent=data.products.filter(p=>!p.deleted).length+' en total';
  for (const p of data.products) {
    if(p.deleted)continue;
    if (!(p.code+' '+p.name).toLowerCase().includes(q)) continue;
    const b=document.createElement('button');
    const thumb=new Image();thumb.alt='';thumb.src=pathFor(p.image);
    const info=document.createElement('span');info.className='list-product-info';
    const name=document.createElement('span');name.textContent=p.name;
    const code=document.createElement('small');code.textContent=p.code;
    info.append(name,code);b.append(thumb,info);
    b.setAttribute('aria-current',String(current===p.id));
    b.onclick=()=>{ if (!busy && mayLeave()) show(p.id); };
    list.append(b);
  }
}
function labeled(text,control) {
  const l=document.createElement('label');
  l.append(text,control); return l;
}
async function convertPhoto(file) {
  if (!file || !['image/webp','image/jpeg','image/png'].includes(file.type) || file.size > 16*1024*1024) throw new Error('Usa una foto JPG, PNG o WebP de hasta 16 MB.');
  const img = new Image(), src = URL.createObjectURL(file);
  try {
    img.src=src; await img.decode();
    const scale=Math.min(1,1400/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale)); canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/webp',0.87);
  } finally { URL.revokeObjectURL(src); }
}
async function handlePhoto(input,set) {
  if (!input.files[0]) return;
  if (busy) {input.value='';return}
  busy=true;
  try { set(await convertPhoto(input.files[0])); dirty=true; status('Foto incorporada. Guarda la ficha para conservarla.'); }
  catch (e) { status(e.message); } finally { busy=false; input.value=''; }
}
function renderVariants() {
  const list=byId('variants'); list.replaceChildren();
  for (const [i,v] of editing.variants.entries()) {
    const row=document.createElement('div');row.className='variant';
    for (const [key,label] of [['color','Color']]) {
      const input=document.createElement('input');input.required=true;input.maxLength=40;input.value=v[key];
      input.oninput=()=>{v[key]=input.value.trim();};row.append(labeled(label,input));
    }
    const check=document.createElement('input'); check.type='checkbox';check.checked=v.available;
    check.onchange=()=>{v.available=check.checked;};
    const available=labeled('Disponible',check);available.className='checkbox';row.append(available);
    const file=document.createElement('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';
    file.onchange=()=>handlePhoto(file,image=>{v.image=image;renderVariants();});row.append(labeled('Foto opcional',file));
    if (v.image) {
      const img=document.createElement('img');img.alt='Foto de la combinación';const a=document.createElement('a');a.textContent='Descargar foto';
      attachPhoto(img,a,v.image,editing.code+'-'+(i+1));row.append(img,a);
      const removeImage=document.createElement('button');removeImage.type='button';removeImage.textContent='Quitar foto';
      removeImage.onclick=()=>{if(!busy){delete v.image;dirty=true;renderVariants();status('Foto de la combinación quitada. Guarda la prenda para conservar el cambio.');}};row.append(removeImage);
    }
    const remove=document.createElement('button');remove.type='button';remove.textContent='Quitar combinación';
    remove.onclick=()=>{if (!busy){editing.variants.splice(i,1);dirty=true;renderVariants();}};row.append(remove);list.append(row);
  }
}
function show(id) {
  if(data.products[id]?.deleted)id=data.products.find(p=>!p.deleted)?.id ?? data.products.length;
  byId('delete-product').hidden=!data.products[id];
  current=id;editing=structuredClone(data.products[id] || {id,code:'RM-'+(101+id),name:'',category:catalogCategories[0],type:'',description:'',image:'assets/p0.webp',price:null,variants:[],illustrative:false,featured:false});
  dirty=!data.products[id];
  if (dirty) {let n=101+id;while(data.products.some(p=>p.code?.toLowerCase()==='rm-'+n))n++;editing.code='RM-'+n;}
  for (const k of ['code','name','category','type','material','description','price']) fields.namedItem(k).value=editing[k]??'';
  const precios=tarifas(editing);
  fields.price.value=precios.unidad ?? '';
  fields.docena.value=precios.docena ?? '';
  fields.illustrative.checked=editing.illustrative;
  byId('heading').textContent=data.products[id]?editing.name:'Nueva prenda';
  byId('save-product').textContent=data.products[id]?'Guardar cambios':'Crear prenda';
  attachPhoto(byId('preview'),byId('download-photo'),editing.image,editing.code);
  const referencePhoto='assets/sin-foto.webp';
  byId('remove-photo').disabled=!data.products[id] || editing.image===referencePhoto;
  renderVariants();renderList();
}
byId('delete-product').onclick=async()=>{
  if(busy || !data.products[current] || !confirm('¿Eliminar «'+data.products[current].name+'» con todas sus fotos, tallas y variantes del borrador?'))return;
  const products=data.products.slice();
  products[current]={id:current,deleted:true};
  if(await publicar({...data,products})){
    dirty=false;categoriasUI();show(products.find(p=>!p.deleted)?.id ?? products.length);
    if(products.every(p=>p.deleted))dirty=false;
    status('Prenda eliminada del borrador. Confirma Actualizar catálogo para retirarla de la tienda.');
  }
};
function mayLeave() { return !dirty || confirm('¿Descartar los cambios de esta ficha?'); }
async function save() {
  if (busy) {status('Espera a que termine la carga de la foto.');return false;}
  if (!form.reportValidity()) return false;
  for (const k of ['code','name','category','type','material','description']) editing[k]=fields.namedItem(k).value.trim();
  editing.type ||= editing.category;
  if (!data.products[current] && editing.image === 'assets/p0.webp') { status('Elige una foto para la nueva prenda.');return false; }
  const unit=fields.price.value===''?null:Number(fields.price.value);
  const dozen=fields.docena.value===''?null:Number(fields.docena.value);
  const actual=tarifas(data.products[current] || {});
  if(unit!==(actual.unidad ?? null) || dozen!==(actual.docena ?? null)){
    editing.tarifaEditada=true;editing.price=unit;editing.docena=dozen;
  }
  editing.illustrative=fields.illustrative.checked;
  const next={...data,products:[...data.products]};next.products[current]=structuredClone(editing);
  try { validate(next); } catch (e) { status(e.message);return false; }
  if (await publicar(next)) {dirty=false;categoriasUI();show(current);status('Ficha guardada en el borrador.');return true;}
  return false;
}
form.oninput=()=>{dirty=true;};
form.onsubmit=e=>{e.preventDefault();save();};
byId('add').onclick=()=>{if (!busy && mayLeave()) show(data.products.length);};
byId('add-variant').onclick=()=>{if(!busy){editing.variants.push({size:'Estándar',color:'',available:true});dirty=true;renderVariants();}};
byId('find').oninput=renderList;
byId('photo').onchange=e=>handlePhoto(e.target,image=>{editing.image=image;byId('remove-photo').disabled=false;attachPhoto(byId('preview'),byId('download-photo'),image,editing.code);});
byId('remove-photo').onclick=()=>{
  if(busy || !data.products[current])return;
  if(!confirm('¿Eliminar la foto principal de esta ficha?'))return;
  editing.image='assets/sin-foto.webp';
  dirty=true;
  attachPhoto(byId('preview'),byId('download-photo'),editing.image,editing.code);
  byId('remove-photo').disabled=true;
  status('Foto eliminada. Guarda la ficha para conservar el cambio.');
};
function nextProductCode(products) {
  let number=101;
  const used=new Set(products.map(p=>p.code?.toLowerCase()));
  while(used.has('rm-'+number)) number++;
  return 'RM-'+number;
}
function productNameFromFile(file) {
  const stem=file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim();
  return (stem || 'Nueva prenda').slice(0,120);
}
byId('batch-photos').onchange=async e=>{
  const files=[...e.target.files];
  e.target.value='';
  if(!files.length)return;
  if(busy)return status('Espera a que termine la operación anterior.');
  if(dirty && !mayLeave())return;
  const category=byId('batch-category').value || catalogCategories[0];
  const newProducts=[];
  busy=true;
  status('Preparando '+files.length+' foto(s)…');
  try {
    for(const file of files) {
      const image=await convertPhoto(file);
      const all=[...data.products,...newProducts];
      newProducts.push({id:all.length,code:nextProductCode(all),name:productNameFromFile(file),category,type:category,description:'',image,price:null,variants:[],illustrative:false,featured:false});
    }
  } catch(err) {
    busy=false;
    return status(err.message || 'No se pudieron preparar las fotos.');
  }
  busy=false;
  const firstId=data.products.length;
  const next={...data,products:[...data.products,...newProducts]};
  if(await publicar(next)) {
    dirty=false;
    show(firstId);
    status(files.length+' ficha(s) creadas y guardadas. Revisa nombre, categoría y precio de cada prenda.');
  }
};
async function publicar(next) {
  if (busy || !revision) return false;
  busy=true;
  document.querySelector('main').inert=true;
  try {
    validate(next);
    const parcial=productionMode && next.tienda===data.tienda && next.products!==data.products;
    const payload=parcial
      ? {revision,prendas:next.products.filter((p,i)=>p!==data.products[i])}
      : {revision,model:next};
    if(parcial && !payload.prendas.length)return true;
    const response=await fetch(parcial?'/api/prendas':'/api/catalogo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const result=await response.json();
    if (!response.ok) throw new Error(result.error);
    if(parcial && result.revision===revision)throw Error('Actualiza la función SQL de Rommell para guardar fotos.');
    publicationState(result);revision=result.revision;
    data=next;
    return true;
  } catch (e) {status(e.message || 'No se pudo guardar.');return false;}
  finally {busy=false;document.querySelector('main').inert=false;}
}
function categoriasUI() {
  catalogCategories=settings.categorias;
  const currentCategory=fields.category.value;
  fields.category.replaceChildren(...catalogCategories.map(c=>new Option(c,c)));
  if(catalogCategories.includes(currentCategory)) fields.category.value=currentCategory;
  const batchCategory=byId('batch-category');
  const previousBatch=batchCategory.value;
  batchCategory.replaceChildren(...catalogCategories.map(c=>new Option(c,c)));
  if(catalogCategories.includes(previousBatch)) batchCategory.value=previousBatch;
  byId('category-list').replaceChildren(...catalogCategories.map(c=>{
    const li=document.createElement('li');
    const count=data.products.filter(p=>p.category===c).length;
    const title=document.createElement('strong');title.textContent=c+' · '+count;
    const theme=document.createElement('select');theme.setAttribute('aria-label','Temática de '+c);
    for(const [key,label] of Object.entries({navidad:'Navideña',bombera:'Bombera',colegial:'Colegial',policial:'Policial',fantasia:'Fantasía',babydoll:'Babydoll',lenceria:'Lencería',interior:'Ropa interior',corseteria:'Corsetería',pijamas:'Pijamas',clasico:'Clásica'}))theme.add(new Option(label,key));
    theme.value=temaColeccion(c,settings);
    theme.onchange=async()=>{
      const temas=[...(settings.temas || []).filter(t=>t.categoria!==c),{categoria:c,tema:theme.value}];
      const tienda={...settings,temas};
      if(await publicar({...data,tienda})){settings=tienda;status('Temática guardada en el borrador.');}
      theme.value=temaColeccion(c,settings);
    };
    const others=catalogCategories.filter(v=>v!==c);
    const destination=document.createElement('select');destination.setAttribute('aria-label','Mover prendas de '+c+' a');destination.add(new Option('Mover prendas a…',''));
    others.forEach(v=>destination.add(new Option(v,v)));
    const remove=document.createElement('button');remove.type='button';remove.textContent='Eliminar categoría';
    remove.onclick=async()=>{
      if(!others.length)return status('Crea otra categoría antes de eliminar la última.');
      if(count && !destination.value)return status('Elige dónde mover las prendas antes de eliminar esta categoría.');
      if(!confirm('¿Eliminar «'+c+'» del borrador?'+(count?' Sus '+count+' prendas pasarán a «'+destination.value+'».':'')))return;
      const replacement=destination.value || others[0];
      const tienda={...settings,categorias:others,temas:(settings.temas || []).filter(t=>t.categoria!==c)};
      if((temporadaActiva(settings))===c)tienda.coleccionTemporada=replacement;
      const products=data.products.map(p=>p.category===c?{...p,category:replacement}:p);
      if(await publicar({...data,products,tienda})){settings=tienda;categoriasUI();show(current);ajustesUI();status('Categoría eliminada del borrador.');}
    };
    li.append(title,theme);if(count)li.append(destination);li.append(remove);return li;
  }));
  const seasonSelect=byId('coleccion-temporada');
  const selectedSeason=temporadaActiva(settings);
  seasonSelect.replaceChildren(...catalogCategories.map(c=>new Option(c,c)));
  seasonSelect.value=catalogCategories.includes(selectedSeason)?selectedSeason:(catalogCategories.find(c=>c.toLowerCase().includes('navid')) || catalogCategories[0]);
}
function ajustesUI() {
  nuevaPortada=undefined;
  byId('coleccion-temporada').value=temporadaActiva(settings);
  for (const key of ['telefono','instagram','facebook','tiktok']) byId(key).value=settings[key] || '';
  byId('whatsapp-url').value='https://wa.me/'+settings.telefono;
  if(['assets/rommell-cover.webp','assets/portada-rommell.webp','assets/rommell-cover-brand.webp'].includes(settings.portada))settings.portada='assets/rommell-cover-photo.webp';
  byId('cover-preview').src=pathFor(settings.portada);
  byId('cover-file').value='';
  byId('restore-cover').disabled=settings.portada==='assets/rommell-cover-photo.webp';
  settingsDirty=false;
}
async function cargarReporte(){
  const status=byId('report-status');
  status.textContent='Cargando…';
  try{
    const response=await fetch('/api/reportes?dias='+byId('report-period').value,{cache:'no-store'});
    if(!response.ok)throw Error();
    const rows=await response.json();
    for(const kind of ['favorito','consulta']){
      const list=byId('rank-'+kind);
      list.replaceChildren();
      for(const [id,type,count] of rows){
        if(type!==kind || !data.products[id] || data.products[id].deleted)continue;
        const li=document.createElement('li');
        li.textContent=data.products[id].name+' · '+data.products[id].code+' — '+count;
        list.append(li);
      }
      if(!list.children.length)list.textContent='Todavía no hay actividad.';
    }
    status.textContent='Actualizado a las '+new Date().toLocaleTimeString('es-BO');
  }catch{status.textContent='No se pudo actualizar. Revisa que el servidor del panel esté en ejecución.';}
}
byId('report-period').onchange=cargarReporte;
byId('refresh-report').onclick=cargarReporte;
function abrir(tab) {
  if(tab==='reportes')cargarReporte();
  for(const b of byId('tabs').querySelectorAll('button')) {
    const active=b.dataset.tab===tab;
    byId(b.dataset.tab).hidden=!active;
    b.setAttribute('aria-pressed',String(active));
  }
}
byId('tabs').onclick=e=>{
  const tab=e.target.dataset.tab;
  if(!tab || !byId(tab).hidden || busy) return;
  if(dirty && !mayLeave())return;
  if(settingsDirty && !confirm('¿Salir sin guardar la portada y el contacto?'))return;
  show(data.products[current]?current:0);dirty=false;ajustesUI();abrir(tab);status('');
};
byId('category-form').onsubmit=async e=>{
  e.preventDefault();
  const name=byId('new-category').value.trim();
  const coincide=c=>c.localeCompare(name,'es',{sensitivity:'base'})===0;
  if(!name || coincide('Todos'))return status('Escribe un nombre de categoría distinto.');
  if(data.tienda?.categorias?.some(coincide))return status('Esta categoría ya está guardada. Puedes elegirla en la ficha de la prenda.');
  const categorias=catalogCategories.some(coincide)?catalogCategories:[...catalogCategories,name];
  const tienda={...settings,categorias};
  if(busy)return;
  if(productionMode){
    busy=true;
    try{
      await adminRequest('/api/categorias',{categorias:tienda.categorias});
      data={...data,tienda};
    }catch(error){status(error.message);return;}
    finally{busy=false;}
  }else if(!await publicar({...data,tienda}))return;
  settings=tienda;categoriasUI();e.target.reset();status('Categoría agregada al borrador.');
};
let nuevaPortada;
byId('settings-form').oninput=()=>{settingsDirty=true;byId('whatsapp-url').value='https://wa.me/'+byId('telefono').value.replace(/\D/g,'');};
byId('settings-form').onchange=()=>{settingsDirty=true;};
byId('restore-cover').onclick=()=>{
  nuevaPortada='assets/rommell-cover-photo.webp';
  byId('cover-preview').src=pathFor(nuevaPortada);
  byId('restore-cover').disabled=true;settingsDirty=true;
  status('Portada original restaurada. Presiona “Guardar portada y contacto” para conservarla.');
};
byId('cover-file').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  if(busy)return status('Espera a que termine la operación anterior.');
  busy=true;
  try {nuevaPortada=await convertPhoto(file);byId('cover-preview').src=nuevaPortada;byId('restore-cover').disabled=false;settingsDirty=true;status('Vista previa actualizada. Presiona “Guardar portada y contacto” para conservarla.');}
  catch(err){status(err.message);}
  finally{busy=false;e.target.value='';}
};
byId('settings-form').onsubmit=async e=>{
  e.preventDefault();
  if(busy)return status('Espera a que termine la carga de la foto.');
  const tienda={...settings,telefono:byId('telefono').value.replace(/[\s()+-]/g,''),contactoUnificado:true,temporadaElegidaV3:true,coleccionTemporada:byId('coleccion-temporada').value,portada:nuevaPortada || settings.portada};
  if(!/^[1-9]\d{6,14}$/.test(tienda.telefono))return status('Revisa el WhatsApp con código de país, por ejemplo +591 70000000.');
  tienda.whatsappLink='https://wa.me/'+tienda.telefono;
  for(const key of ['instagram','facebook','tiktok']) {
    tienda[key]=byId(key).value.trim();
    if(tienda[key] && !tienda[key].startsWith('https://'))return status('Usa un enlace que empiece con https:// para '+key+'.');
  }
  if(productionMode){
    const ajustes={};
    for(const key of ['telefono','whatsappLink','contactoUnificado','temporadaElegidaV3','coleccionTemporada','instagram','facebook','tiktok'])ajustes[key]=tienda[key];
    if(nuevaPortada)ajustes.portada=nuevaPortada;
    busy=true;
    try{await adminRequest('/api/ajustes',{ajustes});data={...data,tienda};}
    catch(error){status(error.message);return;}
    finally{busy=false;}
  }else if(!await publicar({...data,tienda}))return;
  settings=tienda;ajustesUI();status('Ajustes guardados en el borrador. Pulsa Actualizar catálogo para publicarlos.');
};
window.addEventListener('beforeunload',e=>{if(dirty || settingsDirty || busy){e.preventDefault();e.returnValue='';}});
async function iniciar() {
  document.querySelector('main').inert=true;
  try {
    const res=await fetch('/api/catalogo');
    if (!res.ok) throw new Error();
    const result=await res.json();
    data=result.model;publicationState(result);revision=result.revision;settings=opcionesTienda(data);
    categoriasUI();ajustesUI();show(0);abrir('prendas');
    document.querySelector('main').inert=false;
  } catch {status('Para editar, abre Abrir-panel.cmd desde la carpeta Rommell-Editor.');document.querySelector('main').inert=false;for(const el of document.querySelectorAll('button,input,select,textarea'))el.disabled=true;}
}
let productionMode = false;
function publicationState(info){
  productionMode = info.production;
  const state = info.pending ? 'Borrador con cambios pendientes.' : 'Catálogo al día.';
  const limit = info.quotaReached ? ' Ya alcanzaste el límite de este mes.' : '';
  const counter = `Publicaciones de Rommell en producción (${info.month}): ${info.published} de ${info.publicationLimit}.`;
  const local = info.production ? '' : ' Modo local: las pruebas no consumen cupo.';
  byId('publication-state').textContent = [state, counter].join(' ') + local + limit;
  byId('publish-now').disabled = !info.pending || info.quotaReached;
}
function readyForAction(){
  if(busy || dirty || settingsDirty){status('Primero guarda o descarta los cambios abiertos.');return false;}
  return true;
}
async function adminRequest(path,payload){
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,revision})});
  const info=await response.json();
  if(!response.ok)throw Error(info.error || 'La operación falló.');
  if(['/api/categorias','/api/ajustes'].includes(path) && (!info?.revision || info.revision===revision))throw Error('El cambio no se guardó. Revisa que la actualización SQL esté instalada.');
  publicationState(info);revision=info.revision;
}
byId('publish-now').onclick=async()=>{
  if(!readyForAction() || !confirm(productionMode ? '¿Publicar el borrador? Se sumará una publicación al contador del mes.' : '¿Actualizar el catálogo de prueba en esta computadora?'))return;
  busy=true;document.querySelector('main').inert=true;
  try{await adminRequest('/api/confirmar',{});
    try { localStorage.setItem('rommell-publicacion', revision); } catch {}
    status('Catálogo actualizado.');}
  catch(e){status(e.message);}
  finally{busy=false;document.querySelector('main').inert=false;}
};
byId('download-backup').onclick=async()=>{
  try{
    const response=await fetch('/api/respaldo');
    if(!response.ok)throw Error('No se pudo descargar el respaldo.');
    const url=URL.createObjectURL(await response.blob());
    const link=document.createElement('a');link.href=url;link.download='Rommell-respaldo-'+new Date().toISOString().slice(0,10)+'.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch(e){status(e.message);}
};
byId('restore-backup').onclick=async()=>{
  const file=byId('backup-file').files[0];
  if(!file)return status('Selecciona un archivo de respaldo.');
  if(!readyForAction())return;
  busy=true;document.querySelector('main').inert=true;
  try{
    const backup=JSON.parse(await file.text());
    if(backup.formato!=='rommell-1')throw Error('Formato de respaldo no válido.');
    const model=backup[byId('backup-version').value];
    const previous=catalogCategories;
    try{catalogCategories=opcionesTienda(model).categorias;validate(model);}finally{catalogCategories=previous;}
    if(!confirm('¿Reemplazar el borrador y las estadísticas por este respaldo de '+model.products.length+' prendas?'))return;
    await adminRequest('/api/restaurar',{model,backup:{formato:backup.formato,metric:backup.metric,daily:backup.daily}});
    data=model;settings=opcionesTienda(model);categoriasUI();ajustesUI();show(0);status('Respaldo restaurado. Revisa el borrador antes de actualizar.');
  }catch(e){status(e.message);}
  finally{busy=false;document.querySelector('main').inert=false;}
};
iniciar();
