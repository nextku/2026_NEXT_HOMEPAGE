-- 회차는 앞 회차의 마감이 지난 뒤에 열린다
--
-- 0025 에서는 "공개되기 전까지 그 팀이 고칠 수 있다" 만 보았다. 그래서 1회차를
-- 쓰는 주에 2회차 · 3회차 글도 미리 쓸 수 있었다. 한 주에 쓰는 글은 한 장이다 -
-- 다음 장을 미리 채워 두면 "이번 주에 한 일" 이 아니라 계획을 옮겨 적은 글이 되고,
-- 앞 회차의 "다음 주 계획" 과 비교하는 뜻도 사라진다.
--
-- 열리는 때는 앞 회차의 제출 마감이다. 평가가 끝났는지, 공개됐는지는 보지 않는다.
-- 평가가 늦어진다고 팀이 다음 주 글을 쓰지 못하면 안 된다.
--
-- 화면의 규칙(lib/demoday/time.ts 의 phaseOf)과 같은 식이다. 화면만 막으면 주소를
-- 직접 치거나 API 를 불러 쓸 수 있으므로 여기서도 막는다. 고치기 · 제출 · 함께 쓰기
-- (변경 기록) 가 모두 demoday_can_edit_report 를 거치므로 이 함수 하나만 바꾼다.

create or replace function public.demoday_round_is_open(p_round uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  -- 앞 회차가 없으면(1회차) 처음부터 열려 있다.
  select not exists (
    select 1
      from public.demoday_rounds o
      join public.demoday_rounds p
        on p.season = o.season and p.number = o.number - 1
     where o.id = p_round
       and now() <= p.due_at
  );
$$;

revoke all on function public.demoday_round_is_open(uuid) from public;
grant execute on function public.demoday_round_is_open(uuid) to authenticated;

create or replace function public.demoday_can_edit_report(p_report uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
      from public.demoday_reports r
      join public.demoday_rounds  o on o.id = r.round_id
     where r.id = p_report
       and o.published_at is null
       and public.demoday_round_is_open(o.id)
       and public.demoday_is_member_of(r.team_id)
  );
$$;

-- 제출이 막힌 까닭을 구분해서 알려 준다. 나머지는 0025 와 같다.
create or replace function public.demoday_submit_report(p_report uuid)
returns public.demoday_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.demoday_reports;
begin
  if exists (
    select 1 from public.demoday_reports r
     where r.id = p_report and not public.demoday_round_is_open(r.round_id)
  ) then
    raise exception '아직 열리지 않은 회차입니다. 앞 회차의 마감이 지나면 열립니다';
  end if;
  if not public.demoday_can_edit_report(p_report) then
    raise exception '지금은 제출할 수 없습니다';
  end if;
  if exists (select 1 from public.demoday_reports where id = p_report and status = 'submitted') then
    raise exception '이미 제출했습니다';
  end if;

  -- 팀원 둘이 동시에 누르면 위의 확인을 둘 다 지나온다. 아직 작성 중인 줄만 바꾼다.
  update public.demoday_reports
     set status = 'submitted',
         submitted_at = now(),
         submitted_by = auth.uid(),
         updated_at = now()
   where id = p_report and status = 'draft'
  returning * into row;
  if row.id is null then
    raise exception '이미 제출했습니다';
  end if;

  insert into public.demoday_report_versions
    (report_id, kind, late, content, char_count, author_id)
  select row.id, 'submit', now() > o.due_at, row.content, row.char_count, auth.uid()
    from public.demoday_rounds o where o.id = row.round_id;

  return row;
end;
$$;

revoke all on function public.demoday_submit_report(uuid) from public;
grant execute on function public.demoday_submit_report(uuid) to authenticated;
