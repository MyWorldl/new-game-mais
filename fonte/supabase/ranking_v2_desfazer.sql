-- Desfaz ranking_v2.sql. O app antigo continua funcionando (usa a função de 4 parâmetros, que nunca foi alterada).
-- Atenção: apagar as colunas descarta os treinos e os XP por período já publicados; eles voltam a ser publicados pelo app quando a v2 for reaplicada.
drop function if exists public.publicar_ranking(integer, integer, integer, integer, integer, integer, integer, integer, date, text);
alter table public.ranking
  drop column if exists treinos,
  drop column if exists treinos_semana,
  drop column if exists treinos_mes,
  drop column if exists xp_semana,
  drop column if exists xp_mes,
  drop column if exists semana_ref,
  drop column if exists mes_ref;
