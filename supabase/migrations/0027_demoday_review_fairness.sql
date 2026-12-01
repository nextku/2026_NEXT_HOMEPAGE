-- ─────────────────────────────────────────────────────────────────────────────
-- 0027 데모데이 평가: 자기 팀 것은 공개 전에 못 보게, 점수 구간 바로잡기
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 0025 를 쓴 뒤 평가 화면을 만들면서 찾은 두 가지를 고친다.
--
-- 1) 운영진 가운데 팀에 속한 사람이 있다(15기는 세 명). 0025 의 정책은 운영진이면
--    모든 평가를 읽게 해서, 이 사람들이 자기 팀 글에 달린 평가와 자기 팀 점수를
--    공개 전에 볼 수 있었다. 평가는 공개될 때 함께 열려야 한다. 운영진이라도
--    자기 팀 것은 공개 전에 못 보게 한다.
--
-- 2) 점수 구간. 우수 팀은 두 회차(홀수, 짝수)를 묶어 뽑는다. 0025 는 어느 회차든
--    "이 회차와 바로 앞 회차" 를 묶어서, 3회차 점수에 이미 끝난 구간인 2회차가
--    섞였다. 선정 회차일 때만 앞 회차를 묶고, 아니면 그 회차만 본다.
--
-- 여러 번 실행해도 같은 결과가 되도록 썼다.

-- 1-a) 평가 읽기
drop policy if exists "read evaluations" on public.demoday_evaluations;
create policy "read evaluations" on public.demoday_evaluations
  for select using (
    evaluator_id = auth.uid()
    or exists (
      select 1 from public.demoday_reports r
        join public.demoday_rounds o on o.id = r.round_id
       where r.id = report_id
         and (
           -- 공개 뒤: 끝난 평가는 승인된 학회원 모두가 읽는다.
           (o.published_at is not null and status = 'done' and public.is_approved())
           -- 공개 전: 운영진만, 그리고 자기 팀 글에 달린 것은 뺀다.
           or (o.published_at is null
               and public.is_admin()
               and not public.demoday_is_member_of(r.team_id))
           -- 공개 뒤의 쓰다 만 평가는 운영진만 본다(왜 빠졌는지 알아야 한다).
           or (o.published_at is not null and public.is_admin())
         )
    )
  );

-- 2) 점수 구간
create or replace function public.demoday_window_scores(p_round uuid)
returns table (team_id uuid, score numeric, evaluations integer, penalty numeric)
language sql
security definer
set search_path = public
stable
as $$
  with target as (
    select season, number, is_selection from public.demoday_rounds where id = p_round
  ),
  win as (
    select o.id
      from public.demoday_rounds o, target t
     where o.season = t.season
       and (o.number = t.number or (t.is_selection and o.number = t.number - 1))
  ),
  per_eval as (
    select v.report_id,
           (select avg((kv.value)::numeric)
              from jsonb_each_text(v.scores) kv
             where kv.value ~ '^[0-9]+(\.[0-9]+)?$') as s
      from public.demoday_evaluations v
      join public.demoday_reports r on r.id = v.report_id
     where r.round_id in (select id from win) and v.status = 'done'
  ),
  per_report as (
    select r.id,
           r.team_id,
           avg(e.s)  as base,
           count(*)  as n,
           case when r.penalty_waived then 0 else
             (case when r.submitted_at > o.due_at then se.late_penalty else 0 end)
             + (case when exists (
                       select 1 from public.demoday_report_versions x
                        where x.report_id = r.id and x.kind = 'edit' and x.late)
                     then se.late_edit_penalty else 0 end)
           end       as pen
      from per_eval e
      join public.demoday_reports r  on r.id = e.report_id
      join public.demoday_rounds  o  on o.id = r.round_id
      join public.demoday_seasons se on se.season = o.season
     where e.s is not null
     group by r.id, r.team_id, r.penalty_waived, r.submitted_at, o.due_at,
              se.late_penalty, se.late_edit_penalty
  )
  select pr.team_id,
         round(avg(greatest(pr.base - pr.pen, 0)), 3) as score,
         sum(pr.n)::integer                            as evaluations,
         round(sum(pr.pen), 2)                         as penalty
    from per_report pr
   group by pr.team_id;
$$;

revoke all on function public.demoday_window_scores(uuid) from public;

-- 1-b) 점수 창구: 공개 전에는 자기 팀 줄을 빼고 돌려준다.
create or replace function public.demoday_round_scores(p_round uuid)
returns table (team_id uuid, score numeric, evaluations integer, penalty numeric)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  o public.demoday_rounds;
  open_to_all boolean;
begin
  select * into o from public.demoday_rounds where id = p_round;
  if o.id is null then return; end if;

  select s.show_ranking into open_to_all
    from public.demoday_seasons s where s.season = o.season;

  if o.published_at is not null then
    -- 공개 뒤: 운영진과 평가자는 늘, 학회원은 시즌이 순위를 보여주기로 했을 때만.
    if public.is_admin()
       or public.demoday_is_evaluator_of(p_round)
       or (coalesce(open_to_all, false) and public.is_approved())
    then
      return query select * from public.demoday_window_scores(p_round);
    end if;
  elsif public.is_admin() or public.demoday_is_evaluator_of(p_round) then
    return query
      select w.* from public.demoday_window_scores(p_round) w
       where not public.demoday_is_member_of(w.team_id);
  end if;
end;
$$;

revoke all on function public.demoday_round_scores(uuid) from public;
grant execute on function public.demoday_round_scores(uuid) to authenticated;
