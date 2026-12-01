-- 평가 · 공개 규칙을 화면이 아니라 DB 가 지키게 한다
--
-- 배포 전 점검에서 "화면에서는 막지만 요청을 직접 보내면 되는 것" 들을 찾았다.
--
--   1) 점수에 아무 값이나 들어갔다({"numbers": 400}). 한 사람이 팀 평균을 뒤집는다.
--   2) 마감 전에도 공개할 수 있었다. 낸 글이 하나도 없으면 "평가가 다 끝난 것" 으로
--      세기 때문이다. 공개하는 순간 쓰는 중인 글이 모두에게 열리고 잠긴다.
--   3) 선정 팀을 아무 값으로나 넘길 수 있었다. 자기 팀도 됐다.
--   4) 마지막 두 평가가 동시에 끝나면 자동 공개가 서로를 못 보고 둘 다 넘어갔다.
--   5) 운영진이 자기 팀의 감점을 뺄 수 있었다.
--   6) 물러난 평가자의 평가와 제출을 취소한 글의 평가가 점수에 들어갔다.
--   7) 운영진이 남의 댓글 내용을 고칠 수 있었다(지우는 것만 하려던 권한이다).
--
-- 여러 번 실행해도 같은 결과가 되도록 썼다.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. 점수의 모양
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 기준 네 개, 값은 1 · 2 · 3 · 4. 쓰는 중에는 일부만 있어도 되고, 끝낸 평가는 넷이
-- 모두 있어야 한다. "네 기준을 다 골라야 끝낼 수 있다" 는 화면에만 있었다.

create or replace function public.demoday_scores_ok(p_scores jsonb, p_status text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select jsonb_typeof(p_scores) = 'object'
     and not exists (
       select 1
         from jsonb_each(p_scores) kv
        where kv.key not in ('numbers', 'honesty', 'cause', 'plan')
           or jsonb_typeof(kv.value) <> 'number'
           or kv.value::text not in ('1', '2', '3', '4')
     )
     and (
       p_status <> 'done'
       or p_scores ?& array['numbers', 'honesty', 'cause', 'plan']
     );
$$;

alter table public.demoday_evaluations
  drop constraint if exists demoday_evaluations_scores_ok;
alter table public.demoday_evaluations
  add constraint demoday_evaluations_scores_ok
  check (public.demoday_scores_ok(scores, status)) not valid;

-- 감점은 0 에서 만점(4) 사이.
alter table public.demoday_seasons
  drop constraint if exists demoday_seasons_penalty_range;
alter table public.demoday_seasons
  add constraint demoday_seasons_penalty_range
  check (late_penalty between 0 and 4 and late_edit_penalty between 0 and 4) not valid;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. 점수 집계: 낸 글, 지금의 평가자만
-- ─────────────────────────────────────────────────────────────────────────────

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
     where r.round_id in (select id from win)
       and v.status = 'done'
       -- 제출을 취소한 글에 남은 평가는 세지 않는다. 다시 내면 다시 평가한다.
       and r.status = 'submitted'
       -- 그 회차의 평가자에서 빠진 사람의 평가는 세지 않는다(완료 판정과 같은 기준).
       and exists (
         select 1 from public.demoday_round_evaluators e
          where e.round_id = r.round_id and e.profile_id = v.evaluator_id
       )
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

-- 안에서만 부른다(demoday_round_scores, demoday_publish_round). 밖에서 직접 부르면
-- 공개 전 점수가 그대로 나간다.
revoke all on function public.demoday_window_scores(uuid) from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. 공개
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.demoday_publish_round(
  p_round    uuid,
  p_selected uuid default null,
  p_note     text default null,
  p_force    boolean default false
)
returns public.demoday_rounds
language plpgsql
security definer
set search_path = public
as $$
declare
  o       public.demoday_rounds;
  picked  uuid := p_selected;
  top     numeric;
  ties    integer;
  forced  boolean := p_force and public.is_admin();
begin
  select * into o from public.demoday_rounds where id = p_round for update;
  if o.id is null then raise exception '회차를 찾을 수 없습니다'; end if;
  if o.published_at is not null then return o; end if;

  if not (public.is_admin() or public.demoday_is_evaluator_of(p_round)) then
    raise exception '평가자만 공개할 수 있습니다';
  end if;

  /*
     마감 전에는 열지 않는다. 낸 글이 없으면 평가할 것도 없어서 "다 끝났다" 가
     참이 되는데, 그 상태로 열면 쓰는 중인 글이 모두에게 보이고 더 고칠 수 없게 된다.
  */
  if now() <= o.due_at and not forced then
    raise exception '마감 전에는 공개할 수 없습니다';
  end if;

  if not public.demoday_round_complete(p_round) and not forced then
    raise exception '아직 끝나지 않은 평가가 있습니다';
  end if;

  if o.is_selection then
    select max(w.score) into top from public.demoday_window_scores(p_round) w;

    if picked is null then
      select count(*) into ties
        from public.demoday_window_scores(p_round) w where w.score = top;
      if top is null then
        raise exception '점수가 없어 선정 팀을 정할 수 없습니다';
      end if;
      if ties > 1 then
        raise exception '동점입니다. 선정 팀을 골라 주세요';
      end if;
      select w.team_id into picked
        from public.demoday_window_scores(p_round) w where w.score = top;
    else
      if not exists (
        select 1 from public.demoday_teams t where t.id = picked and t.season = o.season
      ) then
        raise exception '선정 팀을 찾을 수 없습니다';
      end if;
      -- 자기 팀을 고르는 것은 그 팀이 점수 1위(동점 포함)일 때만.
      if public.demoday_is_member_of(picked) and not exists (
        select 1 from public.demoday_window_scores(p_round) w
         where w.team_id = picked and w.score = top
      ) then
        raise exception '자기 팀은 점수가 가장 높을 때만 선정할 수 있습니다';
      end if;
    end if;
  end if;

  update public.demoday_rounds
     set published_at     = now(),
         published_by     = auth.uid(),
         selected_team_id = case when o.is_selection then picked else null end,
         selection_note   = nullif(btrim(coalesce(p_note, '')), '')
   where id = p_round
  returning * into o;

  return o;
end;
$$;

revoke all on function public.demoday_publish_round(uuid, uuid, text, boolean) from public, anon;
grant execute on function public.demoday_publish_round(uuid, uuid, text, boolean) to authenticated;

/*
   자동 공개.

   회차 줄을 먼저 잡는다. 마지막 두 평가가 동시에 끝나면 서로의 줄이 아직 보이지
   않아 둘 다 "덜 끝났다" 고 보고 넘어갔고, 그 뒤로는 아무도 다시 확인하지 않았다.
   줄을 잡으면 뒤에 온 쪽이 앞의 것이 끝날 때까지 기다렸다가 확인한다.
*/
create or replace function public.demoday_auto_publish()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rid uuid;
  o   public.demoday_rounds;
begin
  if new.status <> 'done' then return new; end if;

  select r.round_id into rid from public.demoday_reports r where r.id = new.report_id;
  select * into o from public.demoday_rounds where id = rid for update;

  if o.publish_mode = 'auto'
     and o.published_at is null
     and public.demoday_round_complete(rid) then
    begin
      perform public.demoday_publish_round(rid);
    exception when others then
      -- 동점이거나 마감 전이면 사람이 눌러야 한다. 평가 저장까지 실패시키지 않는다.
      null;
    end;
  end if;

  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. 감점 빼기: 자기 팀 것은 못 한다
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.demoday_waive_penalty(p_report uuid, p_waived boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  if exists (
    select 1 from public.demoday_reports r
      join public.demoday_rounds o on o.id = r.round_id
     where r.id = p_report and o.published_at is not null
  ) then
    raise exception '공개된 회차의 감점은 바꿀 수 없습니다';
  end if;
  if exists (
    select 1 from public.demoday_reports r
     where r.id = p_report and public.demoday_is_member_of(r.team_id)
  ) then
    raise exception '자기 팀의 감점은 바꿀 수 없습니다';
  end if;
  update public.demoday_reports set penalty_waived = p_waived where id = p_report;
end;
$$;

revoke all on function public.demoday_waive_penalty(uuid, boolean) from public, anon;
grant execute on function public.demoday_waive_penalty(uuid, boolean) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. 댓글 내용은 쓴 사람만 고친다
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 운영진은 남의 댓글을 지울 수 있다(deleted_at). 내용을 바꾸는 것은 지우는 것과
-- 다르다 - 남이 쓴 말이 바뀐다.

create or replace function public.demoday_guard_comment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.body is distinct from old.body
     and current_user in ('authenticated', 'anon')
     and old.author_id is distinct from auth.uid() then
    raise exception '댓글 내용은 쓴 사람만 고칠 수 있습니다';
  end if;
  return new;
end;
$$;

drop trigger if exists demoday_comments_guard on public.demoday_comments;
create trigger demoday_comments_guard
  before update of body on public.demoday_comments
  for each row execute function public.demoday_guard_comment();
