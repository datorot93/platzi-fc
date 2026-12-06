-- Recalcula la clasificación de una temporada a partir de los partidos terminados (plan-cc A.5.2).
-- Desempate: puntos, diferencia de goles, goles a favor y nombre.
create function sports.recalculate_standings(p_season_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from sports.standings where season_id = p_season_id and group_name = '';

  with teams as (
    select home_team_id as team_id from sports.matches where season_id = p_season_id
    union
    select away_team_id from sports.matches where season_id = p_season_id
  ),
  results as (
    select m.home_team_id as team_id, m.kickoff_at, m.home_score as gf, m.away_score as ga
    from sports.matches m where m.season_id = p_season_id and m.status = 'finished'
    union all
    select m.away_team_id, m.kickoff_at, m.away_score, m.home_score
    from sports.matches m where m.season_id = p_season_id and m.status = 'finished'
  ),
  totals as (
    select t.team_id,
      count(r.team_id)::smallint as played,
      count(*) filter (where r.gf > r.ga)::smallint as won,
      count(*) filter (where r.gf = r.ga)::smallint as drawn,
      count(*) filter (where r.gf < r.ga)::smallint as lost,
      coalesce(sum(r.gf), 0)::smallint as goals_for,
      coalesce(sum(r.ga), 0)::smallint as goals_against
    from teams t left join results r on r.team_id = t.team_id
    group by t.team_id
  ),
  forms as (
    select team_id, string_agg(letter, '' order by kickoff_at) as form
    from (
      select team_id, kickoff_at,
        case when gf > ga then 'W' when gf = ga then 'D' else 'L' end as letter,
        row_number() over (partition by team_id order by kickoff_at desc) as rn
      from results
    ) x
    where rn <= 5
    group by team_id
  )
  insert into sports.standings (season_id, group_name, team_id, position, played, won, drawn, lost, goals_for, goals_against, points, form)
  select p_season_id, '', t.team_id,
    row_number() over (order by (3 * t.won + t.drawn) desc, (t.goals_for - t.goals_against) desc, t.goals_for desc, tm.name asc)::smallint,
    t.played, t.won, t.drawn, t.lost, t.goals_for, t.goals_against,
    (3 * t.won + t.drawn)::smallint, f.form
  from totals t
  join sports.teams tm on tm.id = t.team_id
  left join forms f on f.team_id = t.team_id;
end $$;

revoke execute on function sports.recalculate_standings(uuid) from public, anon, authenticated;
grant execute on function sports.recalculate_standings(uuid) to service_role;
