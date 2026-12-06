-- Test de sports.recalculate_standings. Se ejecuta por MCP (execute_sql).
-- Éxito = el único error es 'standings-test-ok' (la excepción deshace todos los datos de prueba).
do $$
declare
  v_comp uuid; v_season uuid; v_a uuid; v_b uuid; v_c uuid;
  r record;
begin
  insert into sports.competitions (name, type) values ('Test', 'league') returning id into v_comp;
  insert into sports.seasons (competition_id, name, starts_on, ends_on) values (v_comp, 'T', '2026-01-01', '2026-12-31') returning id into v_season;
  insert into sports.teams (name, slug) values ('A', 'test-a') returning id into v_a;
  insert into sports.teams (name, slug) values ('B', 'test-b') returning id into v_b;
  insert into sports.teams (name, slug) values ('C', 'test-c') returning id into v_c;
  insert into sports.matches (competition_id, season_id, home_team_id, away_team_id, kickoff_at, status, home_score, away_score)
  values (v_comp, v_season, v_a, v_b, '2026-02-01 18:00+01', 'finished', 2, 0),
         (v_comp, v_season, v_b, v_c, '2026-02-08 18:00+01', 'finished', 1, 1);

  perform sports.recalculate_standings(v_season);

  select * into r from sports.standings where season_id = v_season and team_id = v_a;
  if r.position <> 1 or r.points <> 3 or r.form <> 'W' then raise exception 'A incorrecto: %', row_to_json(r); end if;
  select * into r from sports.standings where season_id = v_season and team_id = v_c;
  if r.position <> 2 or r.points <> 1 or r.goal_diff <> 0 then raise exception 'C incorrecto: %', row_to_json(r); end if;
  select * into r from sports.standings where season_id = v_season and team_id = v_b;
  if r.position <> 3 or r.points <> 1 or r.goal_diff <> -2 or r.played <> 2 or r.form <> 'LD' then raise exception 'B incorrecto: %', row_to_json(r); end if;

  raise exception 'standings-test-ok';
end $$;
