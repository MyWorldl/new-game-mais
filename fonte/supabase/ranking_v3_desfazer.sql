-- desfazer ranking_v3: volta ao estado anterior (versão de 10 argumentos sem teto de crescimento de XP + versão antiga de 4 argumentos)
create or replace function public.publicar_ranking(p_xp integer, p_nivel integer, p_sequencia integer, p_treinos integer, p_treinos_semana integer, p_treinos_mes integer, p_xp_semana integer, p_xp_mes integer, p_semana_ref date, p_mes_ref text)
 returns text
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare
  uid uuid := auth.uid();
  perfil jsonb; idade numeric; nome text; menor_no_pedido boolean;
  sref date; mref text;
  ts int := 0; xs int := 0; tm int := 0; xm int := 0;
begin
  if uid is null then return 'sem_login'; end if;

  select exists (
    select 1 from public.pedidos_acesso p join auth.users u on lower(u.email) = lower(p.email)
    where u.id = uid and (p.menor is true or (p.nascimento is not null and p.nascimento > (current_date - interval '18 years')))
  ) into menor_no_pedido;
  if menor_no_pedido then
    delete from public.ranking where user_id = uid;
    return 'menor_ou_sem_idade';
  end if;

  select data into perfil from public.user_docs where user_id = uid and path = 'config/perfil';
  if perfil is null then return 'sem_perfil'; end if;
  begin idade := (perfil->>'idade')::numeric; exception when others then idade := null; end;
  if idade is null or idade < 18 then
    delete from public.ranking where user_id = uid;
    return 'menor_ou_sem_idade';
  end if;

  nome := btrim(regexp_replace(coalesce(perfil->>'nomeUsuario', ''), '^@+', ''));
  nome := left(regexp_replace(nome, '[[:cntrl:]]', '', 'g'), 24);
  if char_length(nome) < 2 then nome := 'Atleta ' || substr(replace(uid::text, '-', ''), 1, 4); end if;

  if p_semana_ref is not null and extract(isodow from p_semana_ref) = 1
     and p_semana_ref between current_date - 9 and current_date + 1 then
    sref := p_semana_ref;
    ts := greatest(0, least(coalesce(p_treinos_semana, 0), 7));
    xs := greatest(0, least(coalesce(p_xp_semana, 0), 5000));
  end if;
  if p_mes_ref ~ '^\d{4}-(0[1-9]|1[0-2])$'
     and p_mes_ref between to_char(current_date - 35, 'YYYY-MM') and to_char(current_date + 2, 'YYYY-MM') then
    mref := p_mes_ref;
    tm := greatest(0, least(coalesce(p_treinos_mes, 0), 31));
    xm := greatest(0, least(coalesce(p_xp_mes, 0), 20000));
  end if;

  insert into public.ranking as r (user_id, apelido, xp, nivel, sequencia, volume_kg, treinos, treinos_semana, treinos_mes,
                                   xp_semana, xp_mes, semana_ref, mes_ref, atualizado_em)
  values (uid, nome, greatest(0, least(coalesce(p_xp, 0), 1000000)), greatest(1, least(coalesce(p_nivel, 1), 10)),
          greatest(0, least(coalesce(p_sequencia, 0), 5000)), 0,
          greatest(0, least(coalesce(p_treinos, 0), 100000)), ts, tm, xs, xm, sref, mref, now())
  on conflict (user_id) do update set apelido = excluded.apelido, xp = excluded.xp, nivel = excluded.nivel,
    sequencia = excluded.sequencia, volume_kg = 0, treinos = excluded.treinos, treinos_semana = excluded.treinos_semana,
    treinos_mes = excluded.treinos_mes, xp_semana = excluded.xp_semana, xp_mes = excluded.xp_mes,
    semana_ref = excluded.semana_ref, mes_ref = excluded.mes_ref, atualizado_em = now();
  return 'ok';
end; $function$;

create or replace function public.publicar_ranking(p_xp integer, p_nivel integer, p_sequencia integer, p_volume_kg bigint)
 returns text
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare
  uid uuid := auth.uid();
  perfil jsonb;
  idade numeric;
  nome text;
  menor_no_pedido boolean;
begin
  if uid is null then return 'sem_login'; end if;
  select exists (
    select 1 from public.pedidos_acesso p join auth.users u on lower(u.email) = lower(p.email)
    where u.id = uid and (p.menor is true or (p.nascimento is not null and p.nascimento > (current_date - interval '18 years')))
  ) into menor_no_pedido;
  if menor_no_pedido then
    delete from public.ranking where user_id = uid;
    return 'menor_ou_sem_idade';
  end if;
  select data into perfil from public.user_docs where user_id = uid and path = 'config/perfil';
  if perfil is null then return 'sem_perfil'; end if;
  begin idade := (perfil->>'idade')::numeric; exception when others then idade := null; end;
  if idade is null or idade < 18 then
    delete from public.ranking where user_id = uid;
    return 'menor_ou_sem_idade';
  end if;
  nome := btrim(regexp_replace(coalesce(perfil->>'nomeUsuario', ''), '^@+', ''));
  nome := left(regexp_replace(nome, '[[:cntrl:]]', '', 'g'), 24);
  if char_length(nome) < 2 then nome := 'Atleta ' || substr(replace(uid::text, '-', ''), 1, 4); end if;
  insert into public.ranking as r (user_id, apelido, xp, nivel, sequencia, volume_kg, atualizado_em)
  values (uid, nome, greatest(0, least(coalesce(p_xp, 0), 1000000)), greatest(1, least(coalesce(p_nivel, 1), 10)),
          greatest(0, least(coalesce(p_sequencia, 0), 5000)), greatest(0, least(coalesce(p_volume_kg, 0), 100000000)), now())
  on conflict (user_id) do update set apelido = excluded.apelido, xp = excluded.xp, nivel = excluded.nivel,
    sequencia = excluded.sequencia, volume_kg = excluded.volume_kg, atualizado_em = now();
  return 'ok';
end;
$function$;

grant execute on function public.publicar_ranking(integer, integer, integer, bigint) to authenticated;
