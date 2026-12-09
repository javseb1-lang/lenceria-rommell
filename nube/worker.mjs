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
  async fetch(request,env) {
    const url=new URL(request.url), path=url.pathname;
    if (path==='/') return Response.redirect(new URL('/dist/',url),302);
    const catalogue=path==='/dist/catalog-data.js', op=api[request.method+' '+path];
    const admin=['/admin','/admin/','/admin.html','/admin.css','/admin.js'].includes(path);
    if (!catalogue && !op && !admin) {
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
    try {
      if (catalogue || op==='leer') {
        const read=catalogue?'publico':'leer';
        let result=await rpc(read);
        if (!result) {
          const seed=await env.ASSETS.fetch(new Request(new URL('/semilla.json',url)));
          if (!seed.ok) return json({error:'Falta el catálogo inicial.'},503);
          await rpc('iniciar',await seed.json());
          result=await rpc(read);
        }
        if (!catalogue) return json(result);
        return new Response('window.ROMMELL_CATALOG = '+JSON.stringify(result)+';',{
          headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
        });
      }
      let payload={};
      if (request.method==='POST') {
        if (op==='actividad' && Number(request.headers.get('content-length'))>16000) return json({error:'Actividad demasiado grande'},413);
        try { payload=await request.json(); } catch { return json({error:'JSON inválido'},400); }
        if (op==='actividad' && (!['consulta','favorito'].includes(payload?.kind) || !Array.isArray(payload.ids) ||
          !payload.ids.length || payload.ids.length>2000 || !payload.ids.every(i=>Number.isInteger(i)&&i>=0&&i<2000)))
          return json({error:'Actividad inválida'},400);
      } else if (op==='reportes') payload.dias=url.searchParams.get('dias');
      return json(await rpc(op,payload));
    } catch (error) {
      return error instanceof Response ? error : json({error:'No se pudo conectar con Supabase.'},503);
    }
  }
};
