const categoriasIniciales = ['Trajes de fantasía','Colección navideña','Policías','Babydoll','Lencería','Ropa interior','Corsetería','Pijamas'];
function opcionesTienda(model) {
  return {
    portada: 'assets/rommell-cover-photo.webp', facebook: '', instagram: '', tiktok: '',
    ...model.tienda,
    telefono:model.tienda?.contactoUnificado && /^[1-9]\d{6,14}$/.test(model.tienda.telefono) ? model.tienda.telefono : '59169934240',
    coleccionTemporada:model.tienda?.temporadaElegidaV3 ? model.tienda.coleccionTemporada : 'Colección navideña',
    categoriasTemporadaV2: true,
    categorias: [...new Set([...(model.tienda?.categorias ?? categoriasIniciales), ...(model.tienda?.categoriasTemporadaV2 ? [] : ["Bata","Hallowen"].filter(c=>!(model.tienda?.categorias || []).some(v=>v.localeCompare(c,"es",{sensitivity:"base"})===0))), ...model.products.filter(p=>!p.deleted).map(p => p.category)])]
  };
}

function esMamanuela(nombre) {
  return /\bmama[\s-]*nuelas?\b/i.test(String(nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim());
}
function esNavidad(nombre) {
  return esMamanuela(nombre) || /navid/i.test(nombre || '');
}
function temporadaActiva(tienda) {
  const elegida=tienda.coleccionTemporada;
  if (elegida && !esNavidad(elegida)) return elegida;
  return tienda.categorias.find(esMamanuela) || elegida || tienda.categorias.find(esNavidad) || tienda.categorias[0];
}

function temaColeccion(nombre,tienda){
  if(esMamanuela(nombre))return 'navidad';
  const guardado=(tienda.temas || []).find(t=>t.categoria===nombre);
  if(guardado)return guardado.tema;
  const n=String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/navid/.test(n))return 'navidad';
  if(/bomber|incendio/.test(n))return 'bombera';
  if(/coleg|escol/.test(n))return 'colegial';
  if(/polic/.test(n))return 'policial';
  if(/fantas/.test(n))return 'fantasia';
  if(/baby.*doll/.test(n))return 'babydoll';
  if(/lencer/.test(n))return 'lenceria';
  if(/ropa interior|pant[iy]|calzon/.test(n))return 'interior';
  if(/cors[eé]/.test(n))return 'corseteria';
  if(/pijama|piyama|camison/.test(n))return 'pijamas';
  return 'clasico';
}

function tarifas(prenda) {
  if (prenda.tarifaEditada) return {unidad:prenda.price, docena:prenda.docena};
  const normalizar = valor => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  for (const texto of [prenda.name, prenda.type, prenda.category].map(normalizar)) {
    if (/\bbatas?\b/.test(texto)) return {unidad:110,docena:900};
    if (/\bhallowe{1,2}n\b/.test(texto)) return {unidad:100,docena:850};
    if (/\b(arabes?|bella genio)\b/.test(texto)) return {unidad:180,docena:null};
    if (/\b(policias?|colegialas?|conejitas?|marineras?|gatas?|enfermeras?|militar(?:es)?|mucamas?|caperucita roja|mamanuelas?)\b/.test(texto)) return {unidad:100,docena:850};
  }
  return {unidad:prenda.price,docena:prenda.docena};
}

// El Worker y el navegador usan las mismas tarifas públicas.
if(typeof module!=='undefined' && module.exports)module.exports={tarifas};
