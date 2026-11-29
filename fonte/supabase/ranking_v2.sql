-- Ranking v2 (ng-modular-78): Treinos e XP por período (semana e mês). Migração só aditiva e compatível com o app antigo.
-- Aplicada no projeto NG+ (gjoxrgnkwmjvcfiywtcs) como a migração "ranking_v2_treinos_periodos". Para desfazer: ranking_v2_desfazer.sql.
-- Decisões (Gabriel, 28/nov): o ranking mantém só Treinos; o Volume (kg) deixa de ser usado.
--  * Colunas novas na tabela ranking, todas com padrão 0/nulo: nada que o app antigo escreve ou lê muda.
--  * A semana vai de segunda a domingo e o mês é o calendário. O aparelho manda a segunda-feira (semana_ref) e o mês (mes_ref) a que os valores
--    se referem; quem lê trata referência diferente da atual como zero. Assim ninguém precisa de rotina agendada para zerar a semana.
--  * publicar_ranking ganha uma segunda assinatura (10 parâmetros). A antiga (4 parâmetros, com volume) continua existindo para quem ainda
--    tem o app em cache; sai numa migração de limpeza (ranking_v3) junto com a coluna volume_kg.
--  * A nova função NÃO grava volume: zera volume_kg da própria linha. Mesmas regras de elegibilidade da antiga (adulto, sem pedido de menor).
--  * Leitura segue pela política ranking_le_todos (authenticated). Os números novos têm o mesmo nível de exposição do XP.

alter table public.ranking
  add column if not exists treinos integer not null default 0,
  add column if not exists treinos_semana integer not null default 0,
  add column if not exists treinos_mes integer not null default 0,
  add column if not exists xp_semana integer not null default 0,
  add column if not exists xp_mes integer not null default 0,
  add column if not exists semana_ref date,
  add column if not exists mes_ref text;

create or replace function public.publicar_ranking(
  p_xp integer, p_nivel integer, p_sequencia integer,
  p_treinos integer, p_treinos_semana integer, p_treinos_mes integer,
  p_xp_semana integer, p_xp_mes integer, p_semana_ref date, p_mes_ref text)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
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

  -- referências de período: a segunda-feira precisa ser recente e o mês precisa ter o formato AAAA-MM; senão, os valores do período valem zero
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
end; $$;

revoke all on function public.publicar_ranking(integer, integer, integer, integer, integer, integer, integer, integer, date, text) from public, anon;
grant execute on function public.publicar_ranking(integer, integer, integer, integer, integer, integer, integer, integer, date, text) to authenticated, service_role;
