-- ─────────────────────────────────────────────────────────────────────────────
-- 0029 데모데이: 사람이 넣는 글의 길이 한도, 공개 뒤 감점 고정
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 화면은 길이를 제한하지만(팀 이름 20자 등) DB 는 제한이 없었다. 화면을 거치지
-- 않고 API 로 직접 쓰면 몇 MB 짜리 댓글이나 팀 이름을 넣을 수 있고, 그 값은 모든
-- 학회원의 화면과 알림 메일 제목에 실린다. 화면의 한도보다 넉넉하게 잡아 DB 에서도
-- 막는다.
--
-- 한도는 not valid 로 건다. 이미 들어 있는 줄은 검사하지 않고 앞으로 쓰는 것만
-- 막는다 - 기존 자료 때문에 이 파일이 실패하는 일이 없게.
--
-- 여러 번 실행해도 같은 결과가 되도록 썼다.

alter table public.demoday_comments
  drop constraint if exists demoday_comments_body_len;
alter table public.demoday_comments
  add constraint demoday_comments_body_len
  check (char_length(body) between 1 and 4000) not valid;

alter table public.demoday_evaluations
  drop constraint if exists demoday_evaluations_comment_len;
alter table public.demoday_evaluations
  add constraint demoday_evaluations_comment_len
  check (char_length(comment) <= 8000) not valid;

alter table public.demoday_teams
  drop constraint if exists demoday_teams_text_len;
alter table public.demoday_teams
  add constraint demoday_teams_text_len
  check (
    coalesce(char_length(name), 0) <= 40
    and coalesce(char_length(service_name), 0) <= 60
    and coalesce(char_length(tagline), 0) <= 120
    and coalesce(char_length(logo_url), 0) <= 600
    -- 링크는 이름과 주소의 목록이다. 통째로 재서 지나치게 긴 것만 막는다.
    and pg_column_size(links) <= 4000
  ) not valid;

alter table public.demoday_rounds
  drop constraint if exists demoday_rounds_note_len;
alter table public.demoday_rounds
  add constraint demoday_rounds_note_len
  check (coalesce(char_length(selection_note), 0) <= 1000) not valid;

/*
   감점 빼기는 공개 전까지만.

   공개된 뒤에 감점을 빼거나 되돌리면 이미 모두가 본 점수가 바뀐다. 화면은 공개된
   회차의 단추를 숨기지만 함수는 막지 않고 있었다.
*/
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
  update public.demoday_reports set penalty_waived = p_waived where id = p_report;
end;
$$;

revoke all on function public.demoday_waive_penalty(uuid, boolean) from public;
grant execute on function public.demoday_waive_penalty(uuid, boolean) to authenticated;
