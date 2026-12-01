-- 쓰는 중인 글은 그 팀만 본다 · 승인되면 팀에 이어진다
--
-- 0025 를 적용한 뒤 실제 계정으로 확인하다가 두 가지를 찾았다.
--
-- 1) 운영진에게 남의 팀 초안이 보였다
--
--    demoday_reports 에 "admins manage reports" 를 for all 로 걸어 둔 탓이다.
--    for all 에는 읽기도 들어 있어서, 단계별로 가리려던 정책(read reports by
--    stage)을 운영진에게는 통째로 열어 버렸다. 운영진 열 명이 모두 관리자이고
--    그중 셋은 팀에 속해 있으므로, 경쟁하는 팀의 쓰는 중인 글을 볼 수 있었다.
--
--    운영진도 읽기는 단계 정책만 따른다(제출된 뒤부터). 운영진이 글에 대해 하는
--    일(감점 빼기, 공개)은 이미 함수로 하고 있어서 표를 직접 고칠 일이 없다.
--
-- 2) 명단과 다른 메일로 들어온 사람은 팀에 이어지지 않았다
--
--    팀원 자리는 명단의 메일로 잇는데, 다른 메일로 가입해 운영진이 승인한 사람은
--    맞는 메일이 없어 자기 팀 글을 열지 못한다. 승인되는 순간 이름으로 잇는다.
--    이름이 같은 팀원 자리가 하나뿐이고 아직 비어 있을 때만이다. 운영진의 승인이
--    "이 사람이 그 사람이다" 라는 확인이므로 그때 잇는 것이 맞다.

drop policy if exists "admins manage reports" on public.demoday_reports;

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
  after insert or update of status, name on public.profiles
  for each row execute function public.demoday_link_profile();
