-- 팀에 속한 운영진은 위클리 트래커를 쓰지 않는다
--
-- 운영진 가운데 팀에 속해 데모데이에 참여하는 사람이 있다. 지금까지는 이들도
-- 팀원으로서 자기 팀 글을 고치고 낼 수 있었다. 2026-12-07 에 대표가 "참여하는
-- 운영진은 위클리를 쓸 수 없게" 로 정했다. 글은 운영진이 아닌 팀원이 쓰고 낸다.
--
-- 읽는 것은 그대로다. 자기 팀 글과 버전 기록을 팀원으로서 읽는다.
--
-- 막는 것(자기 팀 글에 대해):
--   - 저장, 함께 쓰기의 변경분, 변경 기록 뭉치기, 제출
--       모두 demoday_can_edit_report 를 거치므로 이 함수 하나를 바꾼다.
--   - 제출 취소
--       이 함수만 "팀원인가" 를 따로 보았다. 여기서 함께 고친다.
--   - 팀 채널(doc:<글 id>)
--       들어올 수 있으면 팀원의 편집기에 변경분을 보낼 수 있고, 받은 쪽이 그것을
--       자기 이름으로 저장한다. 저장만 막으면 이 길이 남는다.
--
-- 그대로 두는 것: 팀 메모(댓글), 제출물 올리기, 팀 정보 고치기. 위클리 트래커만 막는다.
--
-- "운영진" 은 is_admin() 이다(승인된 계정 가운데 role 이 admin 이거나 대표, 0010).
-- 화면도 같은 규칙으로 쓰는 화면을 세우지 않는다. 화면만 막으면 API 를 직접 불러
-- 쓸 수 있으므로 여기서 막는다.
--
-- 마감 때의 자동 제출(0037)은 누가 쓴 글인지 보지 않는다. 이 규칙 전에 운영진이
-- 쓴 글도 그대로 남고 그대로 제출된다. 앞으로 쓰는 것만 막는다.
--
-- 여러 번 실행해도 같은 결과가 되도록 썼다.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. 고칠 수 있는가: 운영진이면 아니다
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 나머지 조건은 0032 와 같다(공개 전, 열린 회차, 그 팀의 팀원).

create or replace function public.demoday_can_edit_report(p_report uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select not public.is_admin()
     and exists (
       select 1
         from public.demoday_reports r
         join public.demoday_rounds  o on o.id = r.round_id
        where r.id = p_report
          and o.published_at is null
          and public.demoday_round_is_open(o.id)
          and public.demoday_is_member_of(r.team_id)
     );
$$;

revoke all on function public.demoday_can_edit_report(uuid) from public, anon;
grant execute on function public.demoday_can_edit_report(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. 제출 취소: 운영진이면 못 한다
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 까닭을 따로 말해 준다. 나머지는 0025 와 같다.

create or replace function public.demoday_unsubmit_report(p_report uuid)
returns public.demoday_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.demoday_reports;
begin
  if public.is_admin() then
    raise exception '운영진은 위클리 트래커를 쓰거나 낼 수 없습니다';
  end if;

  if not exists (
    select 1
      from public.demoday_reports r
      join public.demoday_rounds  o on o.id = r.round_id
     where r.id = p_report
       and r.status = 'submitted'
       and o.published_at is null
       and now() <= o.due_at
       and public.demoday_is_member_of(r.team_id)
  ) then
    raise exception '마감이 지나 제출을 취소할 수 없습니다';
  end if;

  update public.demoday_reports
     set status = 'draft', submitted_at = null, submitted_by = null, updated_at = now()
   where id = p_report
  returning * into row;

  return row;
end;
$$;

revoke all on function public.demoday_unsubmit_report(uuid) from public, anon;
grant execute on function public.demoday_unsubmit_report(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. 팀 채널: 쓰는 사람만 들어온다
-- ─────────────────────────────────────────────────────────────────────────────
--
-- doc:<글 id> 는 함께 쓰는 사람들이 변경분과 커서 자리를 주고받는 곳이다. 읽기만
-- 하는 사람(평가자, 다른 팀)은 지금도 들어오지 못한다. 팀에 속한 운영진도 이제
-- 읽기만 하므로 같은 쪽에 둔다. 시즌 채널(demoday:<기수>)은 그대로다.

create or replace function public.demoday_can_join(p_topic text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select case
    when p_topic ~ '^doc:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
      not public.is_admin()
      and exists (
        select 1 from public.demoday_reports r
         where r.id = substring(p_topic from 5)::uuid
           and public.demoday_is_member_of(r.team_id))
    when p_topic ~ '^demoday:[0-9]+$' then public.is_approved()
    else false
  end;
$$;

revoke all on function public.demoday_can_join(text) from public, anon;
grant execute on function public.demoday_can_join(text) to authenticated;
