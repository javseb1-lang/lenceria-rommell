const categoriasIniciales = ['Trajes de fantasía','Colección navideña','Policías','Babydoll','Lencería','Ropa interior','Corsetería','Pijamas'];
function opcionesTienda(model) {
  return {
    telefono: '59169934240', portada: 'assets/rommell-cover-photo.webp', facebook: '', instagram: '', tiktok: '',
    ...model.tienda,
    categorias: [...new Set([...(model.tienda?.categorias ?? categoriasIniciales), ...model.products.filter(p=>!p.deleted).map(p => p.category)])]
  };
}

function temaColeccion(nombre,tienda){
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
