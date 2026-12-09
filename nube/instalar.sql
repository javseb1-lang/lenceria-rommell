begin;
create schema if not exists rommell;
revoke all on schema rommell from public, anon, authenticated;
create table if not exists rommell.catalogo (
  id boolean primary key check(id), draft jsonb not null, live jsonb not null,
  revision uuid not null default gen_random_uuid()
);
create table if not exists rommell.cupo (mes text primary key, usadas int not null);
create table if not exists rommell.actividad (
  dia date not null, producto int not null check(producto between 0 and 1999),
  tipo text not null check(tipo in ('favorito','consulta')), cantidad bigint not null check(cantidad>=0),
  primary key(dia,producto,tipo)
);
create table if not exists rommell.prendas_pendientes (
  id integer primary key check (id between 0 and 1999), ficha jsonb not null
);
revoke all on rommell.prendas_pendientes from public, anon, authenticated;

create or replace function rommell.con_prendas(base jsonb)
returns jsonb language sql stable set search_path=pg_catalog,rommell as $merge$
  select case when exists(select 1 from prendas_pendientes) then
    jsonb_set(base,'{products}',(
      select jsonb_agg(coalesce(p.ficha,original.ficha) order by coalesce(p.id,original.id))
      from (select (n-1)::int id,v ficha from jsonb_array_elements(base->'products') with ordinality t(v,n)) original
      full join prendas_pendientes p using(id)
    )) else base end
$merge$;
revoke all on function rommell.con_prendas(jsonb) from public, anon, authenticated;
-- Solo la función del servidor puede acceder a este esquema.
create or replace function public.rommell_api(op text, p jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = pg_catalog, rommell as $$
declare
  c rommell.catalogo; siguiente int; nueva_ficha jsonb; posicion int; hoy date := (now() at time zone 'America/La_Paz')::date;
  mes_actual text := to_char(hoy,'YYYY-MM'); usadas int; resultado jsonb; filas jsonb; historico jsonb;
begin
  if op='iniciar' then
    insert into catalogo(id,draft,live) values(true,p,p) on conflict do nothing;
    return 'true';
  end if;
  if op='publico' then return (select live from catalogo where id); end if;
  if op='actividad' then
    if p->>'kind' not in ('favorito','consulta') or jsonb_array_length(p->'ids') not between 1 and 2000 then raise exception 'Actividad inválida'; end if;
    insert into actividad select distinct hoy,i::int,p->>'kind',1 from jsonb_array_elements_text(p->'ids') x(i)
    on conflict(dia,producto,tipo) do update set cantidad=actividad.cantidad+1;
    return 'true';
  end if;
  if op in ('guardar','confirmar','restaurar','categorias','ajustes','prendas') then
    select * into c from catalogo where id for update;
    if (p->>'revision') is distinct from c.revision::text then raise sqlstate 'PT409' using message='Otra ventana guardó cambios. Recarga el panel.'; end if;
    if op='prendas' then
      if jsonb_typeof(p->'prendas') is distinct from 'array' then raise exception 'Faltan las fichas'; end if;
      if jsonb_array_length(p->'prendas') not between 1 and 2000 then raise exception 'Cantidad de fichas inválida'; end if;
      select greatest(jsonb_array_length(c.draft->'products'),coalesce(max(id)+1,0)) into siguiente from prendas_pendientes;
      for nueva_ficha in select value from jsonb_array_elements(p->'prendas') loop
        if coalesce(nueva_ficha->>'id','') !~ '^[0-9]{1,4}$' then raise exception 'Ficha inválida'; end if;
        posicion:=(nueva_ficha->>'id')::int;
        if posicion>siguiente or posicion>=2000 then raise exception 'Orden de fichas inválido'; end if;
        insert into prendas_pendientes(id,ficha) values(posicion,nueva_ficha)
          on conflict(id) do update set ficha=excluded.ficha;
        siguiente:=greatest(siguiente,posicion+1);
      end loop;
      update catalogo set revision=gen_random_uuid() where id;
    elsif op='ajustes' then
      if jsonb_typeof(p->'ajustes') is distinct from 'object' then raise exception 'Ajustes inválidos'; end if;
      if coalesce(p->'ajustes'->>'telefono','') !~ '^[1-9][0-9]{6,14}$' or exists(
        select 1 from jsonb_object_keys(p->'ajustes') k where k not in
        ('telefono','whatsappLink','contactoUnificado','temporadaElegidaV3','coleccionTemporada','instagram','facebook','tiktok','portada')
      ) then raise exception 'Ajustes inválidos'; end if;
      update catalogo set draft=jsonb_set(draft,'{tienda}',coalesce(nullif(draft->'tienda','null'::jsonb),'{}'::jsonb) || (p->'ajustes')),
        revision=gen_random_uuid() where id;
    elsif op='categorias' then
      if jsonb_typeof(p->'categorias') is distinct from 'array' then raise exception 'Se requiere una lista de categorías'; end if;
      if jsonb_array_length(p->'categorias')=0 or exists (
        select 1 from jsonb_array_elements(p->'categorias') e(value)
        where jsonb_typeof(value)<>'string' or length(trim(value #>> '{}')) not between 1 and 80
      ) then raise exception 'Nombre de categoría inválido'; end if;
      update catalogo set draft=jsonb_set(draft,'{tienda}',
        coalesce(nullif(draft->'tienda','null'::jsonb),'{}'::jsonb) ||
        jsonb_build_object('categorias',p->'categorias','categoriasTemporadaV2',true)),revision=gen_random_uuid() where id;
    elsif op='confirmar' and (exists(select 1 from prendas_pendientes) or c.live<>c.draft) then
      insert into cupo values(mes_actual,1) on conflict(mes) do update set usadas=cupo.usadas+1 where cupo.usadas<500;
      if not found then raise sqlstate 'PT409' using message='Alcanzaste las 500 publicaciones del mes.'; end if;
      c.draft:=rommell.con_prendas(c.draft);
      update catalogo set live=c.draft,draft=c.draft where id;
      delete from prendas_pendientes;
    elsif op in ('guardar','restaurar') then
      if coalesce(p->'model'->>'version','')<>'1' or coalesce(jsonb_array_length(p->'model'->'products'),0) not between 9 and 2000 or exists (
        select 1 from jsonb_array_elements(p->'model'->'products') with ordinality as prod(v,n)
        where (v->>'id')::bigint is distinct from n-1
      ) then raise exception 'Catálogo inválido'; end if;
      update catalogo set draft=p->'model',revision=gen_random_uuid() where id and (exists(select 1 from prendas_pendientes) or draft<>p->'model');
      delete from prendas_pendientes;
      if op='restaurar' then
        if coalesce(p->'backup'->>'formato','')<>'rommell-1' or coalesce(jsonb_typeof(p->'backup'->'daily'),'')<>'array' or coalesce(jsonb_typeof(p->'backup'->'metric'),'')<>'array' then raise exception 'Respaldo inválido'; end if;
        delete from actividad;
        insert into actividad select (r->>0)::date,(r->>1)::int,r->>2,(r->>3)::bigint from jsonb_array_elements(p->'backup'->'daily') t(r);
        -- La versión local también guarda totales anteriores a los reportes diarios.
        insert into actividad select date '0001-01-01',(r->>0)::int,r->>1,(r->>2)::bigint-coalesce(sum(a.cantidad),0)
          from jsonb_array_elements(p->'backup'->'metric') t(r) left join actividad a on a.producto=(r->>0)::int and a.tipo=r->>1
          group by r having (r->>2)::bigint>coalesce(sum(a.cantidad),0);
      end if;
    end if;
  end if;
  if op in ('reportes','respaldo') then
    select coalesce(jsonb_agg(jsonb_build_array(producto,tipo,total) order by total desc,producto),'[]') into filas
      from (select producto,tipo,sum(cantidad) total from actividad where
        case p->>'dias' when '7' then dia between hoy-6 and hoy when '30' then dia between hoy-29 and hoy else true end group by producto,tipo) q;
    if op='reportes' then return filas; end if;
    select coalesce(jsonb_agg(jsonb_build_array(dia,producto,tipo,cantidad)),'[]') into historico from actividad where dia<>date '0001-01-01';
    return (select jsonb_build_object('formato','rommell-1','model',rommell.con_prendas(draft),'publicado',live,'metric',filas,'daily',historico) from catalogo where id);
  end if;
  select * into c from catalogo where id;
  if not found then return null; end if;
  select coalesce((select q.usadas from cupo q where mes=mes_actual),0) into usadas;
  resultado:=jsonb_build_object('revision',c.revision,'production',true,'month',mes_actual,'published',usadas,'publicationLimit',500,'quotaReached',usadas>=500,'pending',case when op='prendas' or exists(select 1 from prendas_pendientes) then true else c.live<>c.draft end);
  if op='leer' then resultado:=resultado||jsonb_build_object('model',rommell.con_prendas(c.draft)); end if;
  return resultado;
end $$;
revoke all on function public.rommell_api(text,jsonb) from public,anon,authenticated;
grant execute on function public.rommell_api(text,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
