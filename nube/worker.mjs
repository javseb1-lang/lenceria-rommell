const project = 'https://vofdddiwdswmliurzhtq.supabase.co';
const api = {
  'GET /api/catalogo':'leer', 'GET /api/respaldo':'respaldo', 'GET /api/reportes':'reportes',
  'POST /api/prendas':'prendas', 'POST /api/ajustes':'ajustes', 'POST /api/categorias':'categorias', 'POST /api/catalogo':'guardar', 'POST /api/confirmar':'confirmar',
  'POST /api/restaurar':'restaurar', 'POST /api/actividad':'actividad'
};
const json = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
async function authorized(request, password) {
  const auth=request.headers.get('Authorization') || '';
  if (!password || !auth.startsWith('Basic ')) return false;
  let supplied;
  try { supplied=Uint8Array.from(atob(auth.slice(6)), c=>c.charCodeAt(0)); } catch { return false; }
  const digest = input=>crypto.subtle.digest('SHA-256',input);
  const [a,b]=await Promise.all([digest(supplied),digest(new TextEncoder().encode('admin:'+password))]);
  return crypto.subtle.timingSafeEqual(a,b);
}
export default {
  async fetch(request,env,ctx) {
    const url=new URL(request.url), path=url.pathname;
    if (path==='/') return Response.redirect(new URL('/dist/',url),302);
    const media=/^\/dist\/fotos\/([a-f0-9]{64})\/(p|c|0|[1-9]\d{0,7})\.(jpeg|png|webp)$/.exec(path);
    if(media && !['GET','HEAD'].includes(request.method))return json({error:'Método inválido'},405);
    const photo=/^\/p\/(0|[1-9]\d{0,3})(\/imagen)?$/.exec(path);
    if(photo && (!['GET','HEAD'].includes(request.method) || Number(photo[1])>=2000))return json({error:'Ruta desconocida'},404);
    const catalogue=path==='/dist/catalog-data.js', op=api[request.method+' '+path];
    const admin=['/admin','/admin/','/admin.html','/admin.css','/admin.js'].includes(path);
    if (!media && !photo && !catalogue && !op && !admin) {
      if (!path.startsWith('/dist/')) return json({error:'Ruta desconocida'},404);
      return env.ASSETS.fetch(request);
    }
    if (request.method==='POST' && request.headers.get('Origin')!==url.origin)
      return json({error:'Origen inválido'},403);
    if (admin || (op && op!=='actividad')) {
      if (!env.ROMMELL_ADMIN_PASSWORD) return json({error:'Configura la contraseña del panel en Cloudflare.'},503);
      if (!await authorized(request,env.ROMMELL_ADMIN_PASSWORD))
        return new Response('Accede con el usuario admin.',{status:401,headers:{'WWW-Authenticate':'Basic realm="Rommell", charset="UTF-8"','Cache-Control':'no-store'}});
    }
    if (admin) return env.ASSETS.fetch(request);
    if (!env.SUPABASE_SECRET_KEY) return json({error:'Falta configurar Supabase en Cloudflare.'},503);
    async function rpc(operation,payload={}) {
      const response=await fetch(project+'/rest/v1/rpc/rommell_api',{
        method:'POST', headers:{apikey:env.SUPABASE_SECRET_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({op:operation,p:payload})
      });
      if (!response.ok) {
        if (response.status===409) throw json({error:(await response.json()).message},409);
        const problem=await response.json().catch(()=>({}));
        const code=String(problem.code || response.status).replace(/[^A-Za-z0-9_-]/g,'').slice(0,24);
        const known={PGRST202:'Instala la función actualizada de Rommell en el SQL Editor.', '57014':'Se agotó el tiempo de guardado.', '42501':'Revisa los permisos de la función de Rommell.', '413':'La solicitud supera el tamaño admitido.'};
        throw json({error:(known[code] || 'No se pudo completar la operación '+operation+'.')+' Código: '+code},response.status>=500?503:400);
      }
      const text=await response.text();
      return text?JSON.parse(text):null;
    }
    // Solo la vitrina pública tiene caché breve. El panel siempre consulta el original.
    const edge=globalThis.caches?.default;
    const publicKey=new Request(url.origin+'/dist/catalog-data.js?ligero=1');
    try {
      if(media){
        const cache=globalThis.caches?.default;
        const key=new Request(url.origin+path);
        const head=request.method==='HEAD';
        const hit=await cache?.match(key).catch(()=>null);
        if(hit)return head?new Response(null,{headers:hit.headers}):hit;
        const src=await rpc('imagen_web',{key:media[1],slot:media[2]});
        const prefix='data:image/'+media[3]+';base64,';
        if(typeof src!=='string'||src.slice(0,prefix.length).toLowerCase()!==prefix)return json({error:'Foto no disponible'},404);
        let bytes=null;
        if(!head){
          const binary=atob(src.slice(prefix.length));
          bytes=new Uint8Array(binary.length);
          for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
        }
        const response=new Response(bytes,{headers:{'Content-Type':'image/'+media[3],
          'Cache-Control':'public, max-age=86400, s-maxage=3600, immutable','X-Content-Type-Options':'nosniff'}});
        if(!head && cache && ctx)ctx.waitUntil(cache.put(key,response.clone()).catch(()=>{}));
        return response;
      }
      if(photo){
        const id=Number(photo[1]), color=(url.searchParams.get('color') || '').slice(0,100);
        const record=await rpc('foto_publica',{id,color});
        if(!record?.image)return json({error:'Foto no disponible'},404);
        let src=record.image;
        const tone=['Vino','Negro','Marfil'].indexOf(color);
        if(tone>=0 && [3,7].includes(id) && src==='assets/p'+id+'.webp')src='assets/'+(id===3?'corse':'set-0')+'-'+tone+'.webp';
        if(photo[2]){
          if(/^assets\/[a-z\d_-]+\.(png|webp|jpe?g)$/i.test(src))
            return env.ASSETS.fetch(new Request(new URL('/dist/'+src,url),{method:request.method}));
          const match=/^data:image\/(jpeg|png|webp);base64,/.exec(src);
          if(!match)return json({error:'Foto no disponible'},404);
          const bytes=request.method==='HEAD'?null:Uint8Array.from(atob(src.slice(match[0].length)),c=>c.charCodeAt(0));
          return new Response(bytes,{headers:{'Content-Type':'image/'+match[1],'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=120'}});
        }
        const escape=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
        const image=new URL(url);image.pathname+='/imagen';
        const source=escape(image.href), title=escape(record.name+' · Lencería Rommell');
        const html='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><meta property="og:type" content="website"><meta property="og:title" content="'+title+'"><meta property="og:image" content="'+source+'"></head><body style="background:#201016;color:white;text-align:center;font:18px Georgia"><h1>'+title+'</h1><img style="max-width:100%;max-height:78vh" src="'+source+'" alt="'+title+'"><p><a style="color:white" href="/dist/">Ver catálogo</a></p></body></html>';
        return new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=120'}});
      }
      if (catalogue || op==='leer') {
        const read=catalogue?(url.searchParams.get('ligero')==='1'?'vitrina':'publico'):'leer';
        const compact=read==='vitrina' && request.method==='GET';
        if(compact && edge && !/no-cache|max-age=0/.test(request.headers.get('Cache-Control')||'')){
          const cached=await edge.match(publicKey).catch(()=>null);
          if(cached)return cached;
        }
        let result=await rpc(read);
        if (!result) {
          const seed=await env.ASSETS.fetch(new Request(new URL('/semilla.json',url)));
          if (!seed.ok) return json({error:'Falta el catálogo inicial.'},503);
          await rpc('iniciar',await seed.json());
          result=await rpc(read);
        }
        if (!catalogue) return json(result);
        if(read==='vitrina' && !Array.isArray(result?.products))result=await rpc('publico');
        const cacheable=compact && Array.isArray(result?.products) && !result.products.some(p=>p.image?.startsWith('data:'));
        const output=new Response('window.ROMMELL_CATALOG = '+JSON.stringify(result)+';',{
          headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':cacheable?'public, max-age=0, s-maxage=30, must-revalidate':'no-store','X-Content-Type-Options':'nosniff'}
        });
        if(cacheable && edge && ctx)ctx.waitUntil(edge.put(publicKey,output.clone()).catch(()=>{}));
        return output;
      }
      let payload={};
      if (request.method==='POST') {
        if (op==='actividad' && Number(request.headers.get('content-length'))>16000) return json({error:'Actividad demasiado grande'},413);
        try { payload=await request.json(); } catch { return json({error:'JSON inválido'},400); }
        if (op==='actividad' && (!['consulta','favorito'].includes(payload?.kind) || !Array.isArray(payload.ids) ||
          !payload.ids.length || payload.ids.length>2000 || !payload.ids.every(i=>Number.isInteger(i)&&i>=0&&i<2000)))
          return json({error:'Actividad inválida'},400);
      } else if (op==='reportes') payload.dias=url.searchParams.get('dias');
      const result=await rpc(op,payload);
      if(op==='confirmar' && edge)await edge.delete(publicKey).catch(()=>{});
      return json(result);
    } catch (error) {
      return error instanceof Response ? error : json({error:'No se pudo conectar con Supabase.'},503);
    }
  }
};
