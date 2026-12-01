-- 권한 구멍 세 개를 닫는다
--
-- 배포 전 점검에서 찾았고, 실제 DB 에서 되돌리는 트랜잭션으로 재현했다(2026-12-02).
--
-- 1) 이름표 창(member_public)으로 profiles 를 고칠 수 있었다
--
--    0007 이 "앞으로 만들 표" 에 authenticated 의 insert · update · delete 를 기본으로
--    주는데, 뷰도 여기에 들어간다. 0015 는 public 과 anon 에게서만 거두었다. 이 뷰는
--    표 하나짜리라 그대로 쓰기가 되고, 정의자 권한으로 돌아서(security_invoker =
--    false) profiles 의 정책과 칸 권한을 모두 지나친다.
--
--    승인된 학회원 누구나 남의 이름 · 직책을 고치고, is_owner 를 자기에게 옮겨 최고
--    권한을 얻을 수 있었다. 뷰는 읽는 창이다. 쓰기 권한을 전부 거둔다.
--
--    같은 실수가 다음 뷰에서 반복돼도 최고 권한만은 넘어가지 않게, is_owner 는
--    이전 함수(transfer_ownership) 밖에서 바뀌지 않도록 표에도 잠금을 건다.
--
-- 2) 이름을 바꾸면 남의 팀 자리에 이어졌다
--
--    0026 의 트리거가 "승인되는 순간" 뿐 아니라 이름이 바뀔 때에도 돌았다. 이름은
--    본인이 고칠 수 있으므로, 팀이 없는 학회원이 아직 가입하지 않은 팀원의 이름으로
--    바꾸면 그 팀원 자리에 이어져 그 팀의 글을 읽고 고칠 수 있었다. 동명이인이 내
--    정보를 저장하기만 해도 같은 일이 난다.
--
--    잇는 것은 승인되는 순간 한 번뿐이다. 운영진의 승인이 "이 사람이 그 사람이다" 라는
--    확인이고, 그 뒤의 이름 변경은 아무것도 확인해 주지 않는다.
--
-- 3) 운영진이 표를 직접 고쳐 규칙을 지나칠 수 있었다
--
--    공개 · 선정은 함수(demoday_publish_round)로만 하게 해 두었지만 demoday_rounds 에
--    for all 정책이 있어서, published_at 을 직접 넣었다 빼면 그 사이 모든 팀의 쓰는
--    중인 글이 열렸다. 팀원 표에 자기 줄을 넣거나 지우면 남의 팀 글이나 자기 팀의
--    평가가 보였다. 화면이 쓰지 않는 쓰기 권한을 거둔다. 팀 명단은 SQL 로만 고친다.
--
-- 여러 번 실행해도 같은 결과가 되도록 썼다.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. 뷰는 읽기만
-- ─────────────────────────────────────────────────────────────────────────────

revoke all on public.member_public        from public, anon, authenticated;
revoke all on public.member_current       from public, anon, authenticated;
revoke all on public.post_list            from public, anon, authenticated;
revoke all on public.demoday_team_roster  from public, anon, authenticated;
revoke all on public.demoday_report_board from public, anon, authenticated;

grant select on public.member_public        to authenticated;
grant select on public.member_current       to authenticated;
grant select on public.post_list            to authenticated;
grant select on public.demoday_team_roster  to authenticated;
grant select on public.demoday_report_board to authenticated;

/*
   is_owner 는 transfer_ownership 으로만 옮긴다.

   그 함수는 정의자 권한으로 돌아서 그 안에서는 current_user 가 표의 주인이다.
   학회원의 요청이 표에 직접 닿을 때(뷰를 거치든 아니든)는 authenticated 다.
   대시보드나 마이그레이션에서 고치는 것은 막지 않는다.
*/
create or replace function public.guard_owner_flag()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' and new.is_owner then
      raise exception 'is_owner can only be set through transfer_ownership';
    end if;
    if tg_op = 'UPDATE' and new.is_owner is distinct from old.is_owner then
      raise exception 'is_owner can only be set through transfer_ownership';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_owner_flag on public.profiles;
create trigger profiles_guard_owner_flag
  before insert or update of is_owner on public.profiles
  for each row execute function public.guard_owner_flag();

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. 팀 자리는 승인되는 순간에만 잇는다
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.demoday_link_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status <> 'approved' then
    return new;
  end if;
  -- 이미 승인된 사람의 줄이 바뀐 것이면 잇지 않는다. 이름을 바꿔 남의 자리에 앉는 길이었다.
  if tg_op = 'UPDATE' and old.status = 'approved' then
    return new;
  end if;

  -- 메일이 같으면 그 자리다.
  update public.demoday_team_members m
     set profile_id = new.id
   where m.profile_id is null
     and lower(m.email) = lower(new.email);

  -- 메일이 다르면 이름으로. 같은 이름의 빈 자리가 하나뿐일 때만.
  update public.demoday_team_members m
     set profile_id = new.id
   where m.profile_id is null
     and coalesce(btrim(new.name), '') <> ''
     and m.name = btrim(new.name)
     and (select count(*) from public.demoday_team_members x where x.name = m.name) = 1
     and not exists (
       select 1 from public.demoday_team_members y where y.profile_id = new.id
     );

  return new;
end;
$$;

drop trigger if exists demoday_link_on_approval on public.profiles;
create trigger demoday_link_on_approval
  after insert or update of status on public.profiles
  for each row execute function public.demoday_link_profile();

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. 화면이 쓰지 않는 쓰기 권한을 거둔다
-- ─────────────────────────────────────────────────────────────────────────────

-- 팀 명단: 읽기만. 잇는 것은 위 트리거가, 고치는 것은 SQL 로 한다.
revoke insert, update, delete on public.demoday_team_members from authenticated, anon;

-- 회차: 운영진이 화면에서 바꾸는 것은 마감과 공개 방식뿐이다.
revoke insert, update, delete on public.demoday_rounds from authenticated, anon;
grant update (due_at, publish_mode) on public.demoday_rounds to authenticated;

-- 팀 · 글 · 시즌 줄을 만들거나 지우는 일은 화면에 없다(지우면 글이 함께 사라진다).
revoke insert, delete on public.demoday_teams   from authenticated, anon;
revoke insert, delete on public.demoday_reports from authenticated, anon;
revoke insert, delete on public.demoday_seasons from authenticated, anon;

-- 공개된 회차의 마감은 옮기지 못한다. 옮기면 이미 모두가 본 지각 감점이 바뀐다.
create or replace function public.demoday_guard_round()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.due_at is distinct from old.due_at and old.published_at is not null then
    raise exception '공개된 회차의 마감은 옮길 수 없습니다';
  end if;
  return new;
end;
$$;

drop trigger if exists demoday_rounds_guard on public.demoday_rounds;
create trigger demoday_rounds_guard
  before update of due_at on public.demoday_rounds
  for each row execute function public.demoday_guard_round();
