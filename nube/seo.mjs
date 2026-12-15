import config from '../dist/tienda-config.js';

export const origin='https://lenceriarommell.com';
const brand='Lencería Rommell';
const hosts=new Set([new URL(origin).hostname,'www.lenceriarommell.com','lenceria-rommell.lenceriarommell.workers.dev']);
const homePaths=new Set(['/','/index.html','/dist','/dist/','/dist/index.html']);
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const output=(request,body,type,age=30)=>new Response(request.method==='HEAD'?null:body,{
  headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'public, max-age=0, s-maxage='+age,'X-Content-Type-Options':'nosniff'}
});

export function publicRoute(request,url,env){
  const path=url.pathname;
  const home=homePaths.has(path);
  const known=hosts.has(url.hostname);
  const publicPage=home || path.startsWith('/p/') || ['/robots.txt','/sitemap.xml'].includes(path);
  if(!['GET','HEAD'].includes(request.method))return;
  // No redirigir el API ni enviar credenciales entre dominios.
  if((known && (url.protocol==='http:' || (publicPage && url.origin!==origin))) || (home && path!=='/')){
    const target=new URL(known?origin:url.origin);
    target.pathname=home?'/':path;
    target.search=url.search;
    return Response.redirect(target.href,308);
  }
  if(home){
    const asset=new URL(url);
    asset.pathname='/dist/';
    return env.ASSETS.fetch(new Request(asset,request));
  }
  if(path==='/robots.txt'){
    return output(request,[
      'User-agent: *','Disallow: /admin','Disallow: /api/','',
      'Sitemap: '+origin+'/sitemap.xml',''
    ].join('\n'),'text/plain',300);
  }
}

export function published(model){
  if(!Array.isArray(model?.products))throw new Error('Catálogo temporalmente no disponible');
  return model.products.filter((p,i)=>p && !p.deleted && p.id===i && i<2000 && p.name?.trim() && p.image);
}

export function sitemap(request,items){
  const urls=['/',...items.map(p=>'/p/'+p.id)];
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
    urls.map(path=>'  <url><loc>'+origin+path+'</loc></url>').join('\n')+'\n</urlset>\n';
  return output(request,xml,'application/xml');
}

export function productPage(request,items,id,color){
  const index=items.findIndex(item=>item.id===id);
  if(index<0)return new Response('Prenda no disponible',{status:404,headers:{'Cache-Control':'no-store'}});
  const p=items[index], canonical=origin+'/p/'+id;
  const variant=color && p.variants?.find(v=>v.color===color && v.image);
  const special=['Vino','Negro','Marfil'].includes(color) && [3,7].includes(id) && p.image==='assets/p'+id+'.webp';
  const current=variant || special?color:'';
  const photo=canonical+'/imagen'+(current?'?color='+encodeURIComponent(current):'');
  const title=p.name+' · '+brand+' Bolivia';
  const category=String(p.category||'');
  const text=[p.description?.trim(),p.material?'Material: '+p.material+'.':'',
    'Talla estándar. Pedido mayorista desde 3 prendas en Bolivia.'].filter(Boolean).join(' ');
  const summary=p.name+' · '+category+'. '+text;
  const alt=p.name+(current?' en color '+current:'')+' · '+brand;
  const {unidad,docena}=config.tarifas(p);
  const prices=[['Unidad',unidad],['3 prendas',Number.isFinite(unidad)?3*unidad:null],['Docena',docena]];
  const product={'@type':'Product','@id':canonical+'#producto',url:canonical,name:p.name,
    description:summary,image:canonical+'/imagen',category,size:'Estándar'};
  if(p.code)product.sku=p.code;
  // Se publica el importe del lote mínimo solo si la tarifa de la ficha es conocida.
  if(Number.isFinite(unidad) && unidad>0 && (!p.variants?.length || p.variants.some(v=>v.available))){
    product.offers={'@type':'Offer',url:canonical,priceCurrency:'BOB',price:Number((3*unidad).toFixed(2)),
      name:'3 prendas',eligibleQuantity:{'@type':'QuantitativeValue',value:3,unitCode:'C62'},
      seller:{'@type':'OnlineStore','@id':origin+'/#tienda',name:brand}};
  }
  const schema={'@context':'https://schema.org','@graph':[product,
    {'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:brand,item:origin+'/'},
      {'@type':'ListItem',position:2,name:p.name,item:canonical}]}]};
  const related=[...new Set([items[index-1],items[index+1]])].filter(Boolean)
    .map(v=>'<a href="/p/'+v.id+'">'+escape(v.name)+'</a>').join(' · ');
  const html=`<!doctype html><html lang="es-BO"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(summary)}">
<link rel="canonical" href="${canonical}"><link rel="icon" href="/dist/assets/crown.png">
<meta property="og:type" content="product"><meta property="og:locale" content="es_BO">
<meta property="og:site_name" content="${brand}"><meta property="og:url" content="${canonical}">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(summary)}">
<meta property="og:image" content="${escape(photo)}"><meta property="og:image:alt" content="${escape(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${escape(photo)}">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>
<style>
*{box-sizing:border-box}body{margin:0;background:#201016;color:#fff8f2;font:1rem/1.55 system-ui,sans-serif}
main{max-width:960px;padding:16px;margin:auto}a{color:#f2d197}nav{padding:8px 0 18px}
article{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(16px,4vw,48px);align-items:center}
img{display:block;width:100%;max-height:76vh;object-fit:contain;border-radius:16px}
h1{font:normal clamp(2rem,5vw,3.4rem)/1.1 Georgia,serif;margin:.2em 0;color:#ffdfa4}
section,nav{overflow-wrap:anywhere}dl div{display:flex;justify-content:space-between;border-bottom:1px solid #795460;padding:6px 0}
dd{margin:0}.cta{display:inline-block;padding:12px 20px;color:#fff;background:#a21332;border-radius:24px;text-decoration:none}
@media(max-width:650px){article{grid-template-columns:1fr}img{max-height:56vh}}
</style></head><body><main>
<nav aria-label="Ruta"><a href="/">${brand}</a> › ${escape(p.name)}</nav>
<article><a href="${escape(photo)}"><img src="${escape(photo)}" alt="${escape(alt)}" fetchpriority="high"></a>
<section><small>${escape(category)}${current?' · '+escape(current):''}</small><h1>${escape(p.name)}</h1>
<p>${escape(text)}</p><dl>${prices.map(([label,n])=>'<div><dt>'+label+'</dt><dd>'+(Number.isFinite(n)?'Bs '+n.toLocaleString('es-BO'):'A consultar')+'</dd></div>').join('')}</dl>
<a class="cta" href="/#prenda-${id}">Ver opciones y consultar</a> · <a href="/#catalogo">Ver catálogo</a>
</section></article>${related?'<nav aria-label="Otras prendas">'+related+'</nav>':''}
</main></body></html>`;
  return output(request,html,'text/html');
}
