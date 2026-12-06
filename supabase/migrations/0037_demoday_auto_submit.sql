-- 마감이 지나면 쓰던 글이 그대로 제출된다
--
-- 지금까지는 "제출" 을 눌러야만 낸 것이 되었다. 다 써 놓고 누르는 것을 잊은 팀은
-- 미제출로 남았고, 마감 뒤에 누르면 지각이 되었다(2026-12-07, 1회차에서 한 팀이
-- 그랬다. 대표가 정함).
--
-- 바꾸는 것:
--   - 마감 때 쓴 글이 있으면 그 글이 마감 시각에 제출된 것으로 친다. 누르지 않아도
--     된다. 제출 시각은 누른 때가 아니라 마감 시각이다(지각이 아니다).
--   - 그 뒤에 고치면 지금까지와 같다. 마감 시점의 글이 버전으로 남고, 고친 묶음이
--     "마감 뒤 수정" 으로 쌓이며, 감점의 근거가 된다(0025 의 demoday_keep_version).
--   - 마감 때 쓴 글이 없었으면 자동으로 내지 않는다. 그 팀이 나중에 내면 지금처럼
--     지각이다.
--
-- "마감 때 쓴 글" 은 이렇게 안다. 마감 뒤에 한 번이라도 고쳤으면 0025 의 트리거가
-- 고치기 전 모습을 'deadline' 버전으로 남겨 두었다. 그것이 없으면 마감 뒤에 고친
-- 적이 없으므로 지금 글이 곧 마감 때의 글이다. 글자 수가 0 이면 쓴 글이 없는 것으로
-- 본다(목록의 "작성 중" 과 같은 기준이다).
--
-- 마감 시각에 맞춰 도는 것이 없으므로, 마감 뒤에 처음 불릴 때 바꾼다. 부르는 곳은
-- 셋이다. 언제 불려도 결과가 같다 - 제출 시각을 마감 시각으로 적기 때문이다.
--   - 알림 메일을 챙기는 서버(pages/api/demoday/mail.ts). 예약 작업과, 학회원이
--     화면을 열었을 때
--   - 팀원이 마감 뒤에 "제출" 을 눌렀을 때(demoday_submit_report)
--   - 평가가 끝나 자동 공개를 확인할 때(demoday_auto_publish). 바뀌지 않은 글을 둔 채
--     공개되면 그 팀은 평가 없이 닫힌다
--
-- 여러 번 실행해도 같은 결과가 되도록 썼다.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. 자동 제출
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.demoday_auto_submit(p_report uuid default null)
returns setof public.demoday_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  cand        record;
  r           public.demoday_reports;
  at_deadline integer;
begin
  for cand in
    select x.id, o.due_at
      from public.demoday_reports x
      join public.demoday_rounds  o on o.id = x.round_id
     where x.status = 'draft'
       and (p_report is null or x.id = p_report)
       and o.published_at is null
       and now() > o.due_at
  loop
    /*
       줄을 먼저 잡는다. 같은 순간에 팀원이 글을 저장하고 있으면 그 저장과 버전
       남기기가 끝난 뒤에 본다. 잡지 않고 한 번에 바꾸면, 방금 생긴 'deadline' 버전을
       못 보고 고친 뒤의 글을 마감 시점으로 한 번 더 남길 수 있다.
    */
    select * into r
      from public.demoday_reports
     where id = cand.id and status = 'draft'
       for update;
    if not found then continue; end if;

    select v.char_count into at_deadline
      from public.demoday_report_versions v
     where v.report_id = r.id and v.kind = 'deadline'
     order by v.id
     limit 1;

    if not found then
      -- 마감 뒤에 고친 적이 없다. 지금 글이 마감 때의 글이다.
      if r.char_count <= 0 then continue; end if;
      insert into public.demoday_report_versions
        (report_id, kind, late, content, char_count, author_id, created_at, updated_at)
      values
        (r.id, 'deadline', false, r.content, r.char_count, r.last_edited_by, cand.due_at, cand.due_at);
    elsif at_deadline <= 0 then
      -- 마감 때는 비어 있었다. 그 뒤에 쓴 글은 팀이 직접 내야 하고, 지각이다.
      continue;
    end if;

    -- 누가 눌러서 낸 것이 아니므로 submitted_by 는 비운다. 고친 시각(updated_at)도 그대로 둔다.
    update public.demoday_reports
       set status = 'submitted',
           submitted_at = cand.due_at,
           submitted_by = null
     where id = r.id
    returning * into r;

    return next r;
  end loop;
end;
$$;

comment on function public.demoday_auto_submit(uuid) is
  '마감이 지난 회차에서, 마감 때 쓴 글이 있는 작성 중인 글을 마감 시각에 제출된 것으로 바꾼다. 바꾼 글을 돌려준다.';

-- 0007 이 새 함수를 로그인한 사람에게 기본으로 연다. 서버 역할만 부른다.
revoke all on function public.demoday_auto_submit(uuid) from public, anon, authenticated;
grant execute on function public.demoday_auto_submit(uuid) to service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. 제출: 마감 뒤에 눌러도, 마감 때 쓴 글이 있었으면 마감 시각에 낸 것이다
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 자동 제출이 아직 불리지 않은 몇 분 사이에 팀원이 먼저 "제출" 을 누를 수 있다.
-- 그때 누른 시각으로 적으면, 몇 분 더 기다린 팀은 제시간이고 바로 누른 팀은 지각이
-- 된다. 같은 글에 같은 결과가 나오게 여기서도 자동 제출을 먼저 본다.
-- 나머지는 0032 와 같다.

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

  -- 마감이 지났고 마감 때 쓴 글이 있었다면 이것으로 끝난다.
  select * into row from public.demoday_auto_submit(p_report);
  if row.id is not null then
    return row;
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

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. 자동 공개: 확인하기 전에 자동 제출부터
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 마지막 평가가 끝나면 회차가 자동으로 공개된다. "다 끝났는가" 는 낸 글만 센다.
-- 마감 직후, 자동 제출이 불리기 전에 평가가 모두 끝나면 쓰던 글을 둔 채 공개된다.
-- 실제로는 몇 분 사이의 일이라 거의 없지만, 한 번 공개되면 되돌리지 못하므로 막는다.
-- 나머지는 0034 와 같다.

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

  if o.publish_mode = 'auto' and o.published_at is null then
    begin
      perform public.demoday_auto_submit();
    exception when others then
      -- 자동 제출이 실패해도 평가 저장까지 실패시키지 않는다.
      null;
    end;
  end if;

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
