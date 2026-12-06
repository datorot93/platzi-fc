-- Consultas de coherencia de los datos deportivos. Cada una devuelve filas SOLO si hay una violación.
-- Ejecutar cada bloque por separado (MCP execute_sql) tras la ingesta.

-- 1. Marcador distinto de los goles registrados en match_events (own_goal suma al team_id del evento: el beneficiado).
select m.id, m.provider_id, m.home_score, m.away_score, g.home_goals, g.away_goals
from sports.matches m
left join lateral (
  select count(*) filter (where e.team_id = m.home_team_id) as home_goals,
         count(*) filter (where e.team_id = m.away_team_id) as away_goals
  from sports.match_events e
  where e.match_id = m.id and e.type in ('goal', 'penalty_goal', 'own_goal')
) g on true
where m.status = 'finished'
  and (m.home_score is distinct from g.home_goals or m.away_score is distinct from g.away_goals);

-- 2. Autor de un gol o tarjeta que no está en la alineación del partido.
select e.id, e.match_id, e.type, e.player_id
from sports.match_events e
where e.type in ('goal', 'penalty_goal', 'own_goal', 'yellow_card', 'red_card')
  and e.player_id is not null
  and not exists (select 1 from sports.lineups l where l.match_id = e.match_id and l.player_id = e.player_id);

-- 3. Clasificación que no cuadra con los resultados.
select s.team_id, s.played, s.won, s.drawn, s.lost, s.points, f.finished
from sports.standings s
left join lateral (
  select count(*) as finished from sports.matches m
  where m.season_id = s.season_id and m.status = 'finished'
    and (m.home_team_id = s.team_id or m.away_team_id = s.team_id)
) f on true
where s.points <> 3 * s.won + s.drawn
   or s.won + s.drawn + s.lost <> s.played
   or s.played <> f.finished;

-- 4. Dorsales repetidos en la plantilla activa.
select team_id, season_id, shirt_number, count(*)
from sports.squad_memberships
where status = 'active' and shirt_number is not null
group by team_id, season_id, shirt_number
having count(*) > 1;
