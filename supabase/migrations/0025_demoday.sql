-- 데모데이 작업 공간
--
-- 15기 데모데이(2027-01-23) 까지 여덟 주 동안 여섯 팀이 매주 위클리 트래커를
-- 쓰고, 운영진이 평가해 격주로 한 팀을 뽑는다. 지금까지는 노션 한 장에서 했는데
-- 세 가지가 안 됐다.
--
--   * 평가가 끝나기 전에는 다른 팀 글이 보이면 안 되는데, 노션은 한 번 열면
--     전부 열린다.
--   * 마감 전 알림, 평가자 지정, 결과 공개가 전부 손으로 돌아간다.
--   * 발표 자료와 X배너 같은 제출물이 카톡으로 흩어진다.
--
-- 이 파일 하나가 그 공간의 표와 권한을 만든다. 기존 표는 건드리지 않는다.
--
-- 읽는 권한을 세 단계로 나눈 것이 설계의 중심이다.
--
--   작성 중(draft)      그 팀만
--   제출됨(submitted)   그 팀 + 그 회차 평가자 + 운영진
--   공개됨(published)   승인된 학회원 전원. 평가와 평가자 이름도 이때 열린다.
--
-- 화면이 가려주는 것으로는 부족하다. publishable key 는 브라우저에 그대로 나가는
-- 공개 키이므로, 아래 정책이 막지 않으면 주소만 알아도 읽힌다.
--
-- 마감(일요일 밤 12시)이 지나도 글은 고칠 수 있다. 대신 마감 뒤에 고친 것은
-- 버전으로 전부 남고, 누가 언제 고쳤는지가 운영진과 학회원에게 보이며, 점수에서
-- 자동으로 빠진다. 막는 것보다 남기는 편이 실제 운영에 맞다 - 오타 하나 고치려는
-- 팀을 막을 이유는 없고, 평가자는 무엇이 바뀌었는지만 알면 된다.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. 시즌
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 행사 정보와 운영 설정을 코드가 아니라 표에 둔다. 알림 시각 하나 바꾸자고
-- 배포할 수는 없다.

create table if not exists public.demoday_seasons (
  season        smallint primary key,
  title         text not null,
  concept       text,
  -- 준비 기간이 시작된 날. 표지의 눈금자가 여기서 시작한다.
  starts_on     date not null,
  event_at      timestamptz not null,
  venue         text,
  -- 마감 몇 시간 전에 알림을 보낼지. 큰 값부터 적는다.
  remind_hours  integer[] not null default array[54, 12],
  -- 공개할 때 팀별 점수와 순위까지 보여줄지. 끄면 선정 팀과 코멘트만 나간다.
  show_ranking  boolean not null default true,
  /*
     자동 감점. 4점 만점의 평균에서 뺀다. 글 하나에 각각 한 번씩만 적용한다 -
     고친 횟수만큼 빼면 오타를 세 번 고친 팀이 내용을 갈아엎은 팀보다 더 깎인다.
  */
  late_penalty      numeric(3,2) not null default 0.5,   -- 마감을 넘겨 냄
  late_edit_penalty numeric(3,2) not null default 0.5,   -- 마감 뒤에 고침
  created_at    timestamptz not null default now()
);

comment on table public.demoday_seasons is
  '데모데이 한 번. 행사 일시·장소와 운영 설정.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. 팀
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.demoday_teams (
  id           uuid primary key default gen_random_uuid(),
  season       smallint not null references public.demoday_seasons(season) on delete cascade,
  number       smallint not null,
  -- 팀명과 서비스명은 팀이 정해서 채운다. 비어 있으면 화면이 "팀 3" 으로 부른다.
  name         text,
  service_name text,
  tagline      text,
  logo_url     text,
  links        jsonb not null default '[]'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (season, number)
);

create table if not exists public.demoday_team_members (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references public.demoday_teams(id) on delete cascade,
  /*
     사람을 두 가지로 잇는다.

     아직 가입하지 않은 팀원이 있다. 프로필이 생기기 전에는 가리킬 행이 없으므로
     메일을 적어 두고, 그 메일로 들어오면 팀원으로 본다. 가입한 뒤에는
     profile_id 가 채워져 메일이 바뀌어도 끊기지 않는다.
  */
  profile_id uuid references public.profiles(id) on delete set null,
  email      text,
  name       text not null,
  is_lead    boolean not null default false,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (team_id, name)
);

create index if not exists demoday_team_members_profile_idx
  on public.demoday_team_members (profile_id);
create index if not exists demoday_team_members_email_idx
  on public.demoday_team_members (lower(email));

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. 회차
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.demoday_rounds (
  id               uuid primary key default gen_random_uuid(),
  season           smallint not null references public.demoday_seasons(season) on delete cascade,
  number           smallint not null,
  due_at           timestamptz not null,
  -- 이 회차까지 본 뒤 우수 팀을 뽑는가. 2회마다 한 번이다.
  is_selection     boolean not null default false,
  -- manual: 평가자가 공개를 누른다. auto: 마지막 평가가 끝나는 순간 열린다.
  publish_mode     text not null default 'manual'
                   check (publish_mode in ('manual', 'auto')),
  published_at     timestamptz,
  published_by     uuid references public.profiles(id) on delete set null,
  selected_team_id uuid references public.demoday_teams(id) on delete set null,
  selection_note   text,
  created_at       timestamptz not null default now(),
  unique (season, number)
);

-- 회차마다 평가할 운영진을 미리 정해 둔다.
create table if not exists public.demoday_round_evaluators (
  round_id   uuid not null references public.demoday_rounds(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (round_id, profile_id)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. 트래커
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 팀과 회차마다 한 장. 글은 두 군데에 있다.
--
--   demoday_doc_updates   여럿이 동시에 고치기 위한 변경 기록(Yjs). 쓰는 사람만 읽는다.
--   demoday_reports.content   읽는 화면용 문서(JSON). 평가자와 학회원이 이것을 읽는다.
--
-- 둘로 나눈 이유는 읽는 사람까지 변경 기록을 내려받아 조립하게 할 수는 없고,
-- 메일과 검색도 완성된 문서가 필요하기 때문이다.

create table if not exists public.demoday_reports (
  id             uuid primary key default gen_random_uuid(),
  team_id        uuid not null references public.demoday_teams(id) on delete cascade,
  round_id       uuid not null references public.demoday_rounds(id) on delete cascade,
  status         text not null default 'draft'
                 check (status in ('draft', 'submitted')),
  submitted_at   timestamptz,
  submitted_by   uuid references public.profiles(id) on delete set null,
  -- 다섯 항목. { done, lesson, kpi, plan, help } 각각이 문서다.
  content        jsonb not null default '{}'::jsonb,
  excerpt        text,
  char_count     integer not null default 0,
  last_edited_by uuid references public.profiles(id) on delete set null,
  -- 사정이 있어 운영진이 감점을 빼 준 글.
  penalty_waived boolean not null default false,
  view_count     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (team_id, round_id)
);

create index if not exists demoday_reports_round_idx
  on public.demoday_reports (round_id);

create table if not exists public.demoday_doc_updates (
  id         bigint generated always as identity primary key,
  report_id  uuid not null references public.demoday_reports(id) on delete cascade,
  -- Yjs 변경분. base64 로 담는다. bytea 는 PostgREST 를 오갈 때 표기가 번거롭다.
  payload    text not null,
  author_id  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists demoday_doc_updates_report_idx
  on public.demoday_doc_updates (report_id, id);

-- 변경 기록이 쌓이면 여는 데 오래 걸린다. 한 덩어리로 뭉쳐 둔 것.
create table if not exists public.demoday_doc_snapshots (
  report_id  uuid primary key references public.demoday_reports(id) on delete cascade,
  state      text not null,
  -- 뭉칠 때마다 1 씩 오른다. 내가 읽은 뒤에 남이 먼저 뭉쳤는지 알아보는 데 쓴다.
  version    integer not null default 1,
  updated_at timestamptz not null default now()
);

/*
   버전 기록.

   글이 저장될 때마다 아래 트리거가 남긴다. 세 가지가 있다.

     deadline  마감 순간의 글. 마감 뒤 처음 고칠 때 그 직전 모습을 담는다.
     submit    제출한 순간의 글.
     edit      고친 묶음. 같은 사람이 이어서 고친 것은 한 묶음으로 본다
               (마감 전 30분, 마감 뒤 10분). 글쇠마다 버전을 만들면 목록이
               수백 줄이 되어 아무도 읽지 못한다.

   late 가 참인 것이 "마감 뒤에 고친 것" 이다.
*/
create table if not exists public.demoday_report_versions (
  id         bigint generated always as identity primary key,
  report_id  uuid not null references public.demoday_reports(id) on delete cascade,
  kind       text not null check (kind in ('deadline', 'submit', 'edit')),
  late       boolean not null default false,
  content    jsonb not null,
  char_count integer not null default 0,
  author_id  uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists demoday_report_versions_report_idx
  on public.demoday_report_versions (report_id, id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. 평가
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.demoday_evaluations (
  id           uuid primary key default gen_random_uuid(),
  report_id    uuid not null references public.demoday_reports(id) on delete cascade,
  evaluator_id uuid not null references public.profiles(id) on delete cascade,
  -- { numbers, honesty, cause, plan } 각 1~4. 노션에 적어 둔 평가 기준 네 가지다.
  scores       jsonb not null default '{}'::jsonb,
  comment      text not null default '',
  status       text not null default 'draft' check (status in ('draft', 'done')),
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (report_id, evaluator_id)
);

create index if not exists demoday_evaluations_report_idx
  on public.demoday_evaluations (report_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. 댓글 · 조회
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.demoday_comments (
  id         uuid primary key default gen_random_uuid(),
  report_id  uuid not null references public.demoday_reports(id) on delete cascade,
  parent_id  uuid references public.demoday_comments(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  /*
     공개 전에 팀 안에서 주고받은 말은 공개 뒤에도 팀만 본다.
     쓰는 동안의 메모가 어느 날 전체에 열리면 아무도 편하게 적지 못한다.
  */
  scope      text not null default 'team' check (scope in ('team', 'all')),
  -- 어느 항목에 단 말인지. 비어 있으면 글 전체에 단 것이다.
  section    text,
  body       text not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists demoday_comments_report_idx
  on public.demoday_comments (report_id, created_at);

-- 한 사람이 하루에 몇 번을 열어도 한 번으로 센다.
create table if not exists public.demoday_report_views (
  report_id uuid not null references public.demoday_reports(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_on date not null default (now() at time zone 'Asia/Seoul')::date,
  primary key (report_id, viewer_id, viewed_on)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. 제출물 (팀 로고 · X배너 · 발표 자료)
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.demoday_deliverables (
  id          uuid primary key default gen_random_uuid(),
  season      smallint not null references public.demoday_seasons(season) on delete cascade,
  key         text not null,
  title       text not null,
  description text,
  due_at      timestamptz,
  -- 받는 확장자. 비어 있으면 가리지 않는다.
  accept      text[] not null default '{}',
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now(),
  unique (season, key)
);

-- 다시 올리면 행이 하나 더 생긴다. 가장 나중 것이 지금 제출본이다.
create table if not exists public.demoday_submissions (
  id             uuid primary key default gen_random_uuid(),
  deliverable_id uuid not null references public.demoday_deliverables(id) on delete cascade,
  team_id        uuid not null references public.demoday_teams(id) on delete cascade,
  path           text not null,
  file_name      text not null,
  size_bytes     bigint not null default 0,
  mime           text,
  note           text,
  uploaded_by    uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists demoday_submissions_team_idx
  on public.demoday_submissions (team_id, deliverable_id, created_at desc);

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. 보낸 알림
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 같은 알림이 두 번 나가지 않게 보낸 것을 적는다. 서버만 쓴다.

create table if not exists public.demoday_mail_log (
  id           bigint generated always as identity primary key,
  season       smallint not null,
  round_number smallint not null,
  kind         text not null,
  to_email     text not null,
  sent_at      timestamptz not null default now(),
  unique (season, round_number, kind, to_email)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. 권한 판별
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 정책 안에서 다른 표를 조회하면 그 표의 정책이 다시 돌고, 서로 물리면 무한
-- 재귀가 된다. security definer 함수로 끊는다. search_path 고정은 필수 방어다.

create or replace function public.demoday_is_member_of(p_team uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.is_approved() and exists (
    select 1
      from public.demoday_team_members m
     where m.team_id = p_team
       and (
         m.profile_id = auth.uid()
         or lower(m.email) = (select lower(email) from public.profiles where id = auth.uid())
       )
  );
$$;

create or replace function public.demoday_is_evaluator_of(p_round uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.is_approved() and exists (
    select 1 from public.demoday_round_evaluators e
     where e.round_id = p_round and e.profile_id = auth.uid()
  );
$$;

create or replace function public.demoday_can_read_report(p_report uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.is_approved() and exists (
    select 1
      from public.demoday_reports r
      join public.demoday_rounds  o on o.id = r.round_id
     where r.id = p_report
       and (
         o.published_at is not null
         or public.demoday_is_member_of(r.team_id)
         or (r.status = 'submitted'
             and (public.is_admin() or public.demoday_is_evaluator_of(r.round_id)))
       )
  );
$$;

/*
   고칠 수 있는 때.

   공개되기 전까지다. 마감이 지나도 고칠 수 있지만 그때부터는 고친 것이 전부
   버전으로 남는다(아래 demoday_keep_version). 공개된 뒤에는 못 고친다 - 평가와
   함께 열린 글이 그 뒤에 바뀌면 평가가 무엇을 보고 쓴 것인지 알 수 없다.
*/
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
       and public.demoday_is_member_of(r.team_id)
  );
$$;

revoke all on function public.demoday_is_member_of(uuid)     from public;
revoke all on function public.demoday_is_evaluator_of(uuid)  from public;
revoke all on function public.demoday_can_read_report(uuid)  from public;
revoke all on function public.demoday_can_edit_report(uuid)  from public;
grant execute on function public.demoday_is_member_of(uuid)    to authenticated;
grant execute on function public.demoday_is_evaluator_of(uuid) to authenticated;
grant execute on function public.demoday_can_read_report(uuid) to authenticated;
grant execute on function public.demoday_can_edit_report(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. 정책
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.demoday_seasons          enable row level security;
alter table public.demoday_teams            enable row level security;
alter table public.demoday_team_members     enable row level security;
alter table public.demoday_rounds           enable row level security;
alter table public.demoday_round_evaluators enable row level security;
alter table public.demoday_reports          enable row level security;
alter table public.demoday_doc_updates      enable row level security;
alter table public.demoday_doc_snapshots    enable row level security;
alter table public.demoday_report_versions  enable row level security;
alter table public.demoday_evaluations      enable row level security;
alter table public.demoday_comments         enable row level security;
alter table public.demoday_report_views     enable row level security;
alter table public.demoday_deliverables     enable row level security;
alter table public.demoday_submissions      enable row level security;
alter table public.demoday_mail_log         enable row level security;

-- 시즌 · 팀 · 회차 · 평가자 명단: 승인된 학회원이면 읽는다. 누가 어느 팀인지,
-- 언제가 마감인지, 누가 평가하는지는 숨길 것이 아니다.
drop policy if exists "members read seasons" on public.demoday_seasons;
create policy "members read seasons" on public.demoday_seasons
  for select using (public.is_approved());
drop policy if exists "admins write seasons" on public.demoday_seasons;
create policy "admins write seasons" on public.demoday_seasons
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "members read teams" on public.demoday_teams;
create policy "members read teams" on public.demoday_teams
  for select using (public.is_approved());
-- 팀 이름과 로고는 그 팀이 직접 고친다.
drop policy if exists "team edits itself" on public.demoday_teams;
create policy "team edits itself" on public.demoday_teams
  for update using (public.demoday_is_member_of(id) or public.is_admin())
  with check (public.demoday_is_member_of(id) or public.is_admin());
drop policy if exists "admins manage teams" on public.demoday_teams;
create policy "admins manage teams" on public.demoday_teams
  for all using (public.is_admin()) with check (public.is_admin());

/*
   팀원 표에는 메일 주소가 있다. 표를 통째로 열지 않고, 운영진만 읽는다.
   학회원은 아래 demoday_team_roster 창으로 이름만 본다.
*/
drop policy if exists "admins manage team members" on public.demoday_team_members;
create policy "admins manage team members" on public.demoday_team_members
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "members read rounds" on public.demoday_rounds;
create policy "members read rounds" on public.demoday_rounds
  for select using (public.is_approved());
drop policy if exists "admins manage rounds" on public.demoday_rounds;
create policy "admins manage rounds" on public.demoday_rounds
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "members read evaluators" on public.demoday_round_evaluators;
create policy "members read evaluators" on public.demoday_round_evaluators
  for select using (public.is_approved());
drop policy if exists "admins manage evaluators" on public.demoday_round_evaluators;
create policy "admins manage evaluators" on public.demoday_round_evaluators
  for all using (public.is_admin()) with check (public.is_admin());

-- 트래커
drop policy if exists "read reports by stage" on public.demoday_reports;
create policy "read reports by stage" on public.demoday_reports
  for select using (public.demoday_can_read_report(id));
drop policy if exists "team saves its report" on public.demoday_reports;
create policy "team saves its report" on public.demoday_reports
  for update using (public.demoday_can_edit_report(id))
  with check (public.demoday_can_edit_report(id));
drop policy if exists "admins manage reports" on public.demoday_reports;
create policy "admins manage reports" on public.demoday_reports
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "team reads its updates" on public.demoday_doc_updates;
create policy "team reads its updates" on public.demoday_doc_updates
  for select using (
    exists (select 1 from public.demoday_reports r
             where r.id = report_id and public.demoday_is_member_of(r.team_id))
  );
drop policy if exists "team writes its updates" on public.demoday_doc_updates;
create policy "team writes its updates" on public.demoday_doc_updates
  for insert with check (public.demoday_can_edit_report(report_id));

drop policy if exists "team reads its snapshot" on public.demoday_doc_snapshots;
create policy "team reads its snapshot" on public.demoday_doc_snapshots
  for select using (
    exists (select 1 from public.demoday_reports r
             where r.id = report_id and public.demoday_is_member_of(r.team_id))
  );

/*
   버전을 읽는 사람.

   마감 전의 고친 묶음은 쓰는 중의 메모와 같아서 그 팀만 본다. 마감 순간의 글,
   제출한 순간의 글, 마감 뒤에 고친 것은 그 글을 읽을 수 있는 사람이면 누구나
   본다 - 평가자는 제출된 때부터, 학회원은 공개된 때부터.
*/
drop policy if exists "read versions by stage" on public.demoday_report_versions;
create policy "read versions by stage" on public.demoday_report_versions
  for select using (
    case
      when kind = 'edit' and not late then exists (
        select 1 from public.demoday_reports r
         where r.id = report_id and public.demoday_is_member_of(r.team_id))
      else public.demoday_can_read_report(report_id)
    end
  );

-- 평가
drop policy if exists "read evaluations" on public.demoday_evaluations;
create policy "read evaluations" on public.demoday_evaluations
  for select using (
    evaluator_id = auth.uid()
    or public.is_admin()
    or (
      status = 'done'
      and public.is_approved()
      and exists (
        select 1 from public.demoday_reports r
          join public.demoday_rounds o on o.id = r.round_id
         where r.id = report_id and o.published_at is not null
      )
    )
  );

/*
   평가를 쓸 수 있는 사람: 그 회차 평가자이고, 자기 팀 글이 아니고, 아직 공개 전.
   자기 팀을 평가하지 못하게 하는 것은 화면이 아니라 여기서 막는다.
*/
drop policy if exists "evaluators write evaluations" on public.demoday_evaluations;
create policy "evaluators write evaluations" on public.demoday_evaluations
  for insert with check (
    evaluator_id = auth.uid()
    and exists (
      select 1 from public.demoday_reports r
        join public.demoday_rounds o on o.id = r.round_id
       where r.id = report_id
         and r.status = 'submitted'
         and o.published_at is null
         and public.demoday_is_evaluator_of(r.round_id)
         and not public.demoday_is_member_of(r.team_id)
    )
  );
drop policy if exists "evaluators edit own evaluations" on public.demoday_evaluations;
create policy "evaluators edit own evaluations" on public.demoday_evaluations
  for update using (
    evaluator_id = auth.uid()
    and exists (
      select 1 from public.demoday_reports r
        join public.demoday_rounds o on o.id = r.round_id
       where r.id = report_id and o.published_at is null
    )
  )
  with check (evaluator_id = auth.uid());

-- 댓글
drop policy if exists "read comments" on public.demoday_comments;
create policy "read comments" on public.demoday_comments
  for select using (
    case scope
      when 'all' then public.demoday_can_read_report(report_id)
      else exists (select 1 from public.demoday_reports r
                    where r.id = report_id and public.demoday_is_member_of(r.team_id))
    end
  );
drop policy if exists "write comments" on public.demoday_comments;
create policy "write comments" on public.demoday_comments
  for insert with check (
    author_id = auth.uid()
    and public.demoday_can_read_report(report_id)
    and exists (
      select 1 from public.demoday_reports r
        join public.demoday_rounds o on o.id = r.round_id
       where r.id = report_id
         and (
           -- 공개 뒤에는 누구나 전체 공개 댓글을 단다.
           (scope = 'all' and o.published_at is not null)
           -- 공개 전에는 팀 안에서만.
           or (scope = 'team' and public.demoday_is_member_of(r.team_id))
         )
    )
  );
drop policy if exists "edit own comments" on public.demoday_comments;
create policy "edit own comments" on public.demoday_comments
  for update using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());

-- 조회 기록은 함수만 쓴다. 표에는 정책을 두지 않아 직접 읽고 쓸 수 없다.

-- 제출물
drop policy if exists "members read deliverables" on public.demoday_deliverables;
create policy "members read deliverables" on public.demoday_deliverables
  for select using (public.is_approved());
drop policy if exists "admins manage deliverables" on public.demoday_deliverables;
create policy "admins manage deliverables" on public.demoday_deliverables
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "team reads its submissions" on public.demoday_submissions;
create policy "team reads its submissions" on public.demoday_submissions
  for select using (public.demoday_is_member_of(team_id) or public.is_admin());
drop policy if exists "team submits files" on public.demoday_submissions;
create policy "team submits files" on public.demoday_submissions
  for insert with check (
    public.demoday_is_member_of(team_id) and uploaded_by = auth.uid()
  );
drop policy if exists "admins remove submissions" on public.demoday_submissions;
create policy "admins remove submissions" on public.demoday_submissions
  for delete using (public.is_admin());

drop policy if exists "admins read mail log" on public.demoday_mail_log;
create policy "admins read mail log" on public.demoday_mail_log
  for select using (public.is_admin());

-- ─────────────────────────────────────────────────────────────────────────────
-- 11. 칸 단위 권한
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 팀이 자기 글을 저장할 수 있어야 하지만, 같은 update 로 status 나 view_count 를
-- 바꿀 수 있으면 제출 규칙과 조회수가 무의미해진다. 저장에 필요한 칸만 연다.
-- 나머지는 아래 함수를 거친다.

revoke update on public.demoday_reports from authenticated;
grant update (content, excerpt, char_count, last_edited_by, updated_at)
  on public.demoday_reports to authenticated;

revoke update on public.demoday_teams from authenticated;
grant update (name, service_name, tagline, logo_url, links, updated_at)
  on public.demoday_teams to authenticated;

-- 평가는 공개 여부와 무관한 칸만.
revoke update on public.demoday_evaluations from authenticated;
grant update (scores, comment, status, completed_at, updated_at)
  on public.demoday_evaluations to authenticated;

revoke update on public.demoday_comments from authenticated;
grant update (body, deleted_at, updated_at)
  on public.demoday_comments to authenticated;

-- 조회 기록과 메일 기록은 클라이언트가 직접 만지지 않는다.
revoke all on public.demoday_report_views from authenticated, anon;
revoke all on public.demoday_mail_log     from anon;
revoke insert, update, delete on public.demoday_mail_log from authenticated;
revoke insert, update, delete on public.demoday_doc_snapshots from authenticated;
-- 버전은 트리거만 쓴다. 지우거나 고칠 수 있으면 기록이 아니다.
revoke insert, update, delete on public.demoday_report_versions from authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 12. 팀원 이름 창
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 팀 구성은 모두가 보지만 메일 주소는 내보내지 않는다. member_public 과 같은 방식.

create or replace view public.demoday_team_roster as
  select m.id,
         m.team_id,
         coalesce(m.profile_id, p.id) as profile_id,
         m.name,
         m.is_lead,
         m.sort_order
    from public.demoday_team_members m
    left join public.profiles p
           on m.profile_id is null and lower(p.email) = lower(m.email)
   where public.is_approved();

alter view public.demoday_team_roster set (security_invoker = false);
revoke all on public.demoday_team_roster from public, anon;
grant select on public.demoday_team_roster to authenticated;

/*
   모두가 보는 진행판.

   글 자체는 단계에 따라 가려지지만 "어느 팀이 냈는가" 는 처음부터 모두가 본다.
   마감을 넘겨 냈는지, 마감 뒤에 고쳤는지도 여기서 나간다 - 내용은 없고 사실만.
*/
create or replace view public.demoday_report_board as
  select r.id,
         r.team_id,
         r.round_id,
         r.status,
         r.submitted_at,
         (r.char_count > 0)                                            as started,
         r.view_count,
         (r.submitted_at is not null and r.submitted_at > o.due_at)    as late_submit,
         (select count(*) from public.demoday_report_versions v
           where v.report_id = r.id and v.kind = 'edit' and v.late)    as late_edits,
         r.penalty_waived
    from public.demoday_reports r
    join public.demoday_rounds  o on o.id = r.round_id
   where public.is_approved();

alter view public.demoday_report_board set (security_invoker = false);
revoke all on public.demoday_report_board from public, anon;
grant select on public.demoday_report_board to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 12-1. 버전 남기기
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.demoday_keep_version()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  due     timestamptz;
  is_late boolean;
  mine    bigint;
begin
  select o.due_at into due from public.demoday_rounds o where o.id = new.round_id;
  is_late := now() > due;

  -- 마감 뒤 처음 고치는 순간, 고치기 전 모습을 "마감 시점" 으로 남긴다.
  if is_late and not exists (
    select 1 from public.demoday_report_versions v
     where v.report_id = new.id and v.kind = 'deadline'
  ) then
    insert into public.demoday_report_versions
      (report_id, kind, late, content, char_count, author_id, created_at, updated_at)
    values (new.id, 'deadline', false, old.content, old.char_count, old.last_edited_by, due, due);
  end if;

  /*
     같은 사람이 방금까지 고치던 묶음이 있으면 거기에 이어 담는다. 둘이 함께
     쓰는 동안에는 저장이 번갈아 오므로 "가장 최근 버전" 이 아니라 "이 사람의
     최근 묶음" 을 찾는다.
  */
  select v.id into mine
    from public.demoday_report_versions v
   where v.report_id = new.id
     and v.kind = 'edit'
     and v.late = is_late
     and v.author_id is not distinct from auth.uid()
     and v.updated_at > now() - case when is_late then interval '10 minutes'
                                     else interval '30 minutes' end
   order by v.id desc
   limit 1;

  if mine is not null then
    update public.demoday_report_versions
       set content = new.content, char_count = new.char_count, updated_at = now()
     where id = mine;
  else
    insert into public.demoday_report_versions
      (report_id, kind, late, content, char_count, author_id)
    values (new.id, 'edit', is_late, new.content, new.char_count, auth.uid());
  end if;

  return new;
end;
$$;

drop trigger if exists demoday_reports_keep_version on public.demoday_reports;
create trigger demoday_reports_keep_version
  before update of content on public.demoday_reports
  for each row
  when (new.content is distinct from old.content)
  execute function public.demoday_keep_version();

-- ─────────────────────────────────────────────────────────────────────────────
-- 13. 제출 · 제출 취소
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.demoday_submit_report(p_report uuid)
returns public.demoday_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.demoday_reports;
begin
  if not public.demoday_can_edit_report(p_report) then
    raise exception '지금은 제출할 수 없습니다';
  end if;
  if exists (select 1 from public.demoday_reports where id = p_report and status = 'submitted') then
    raise exception '이미 제출했습니다';
  end if;

  update public.demoday_reports
     set status = 'submitted',
         submitted_at = now(),
         submitted_by = auth.uid(),
         updated_at = now()
   where id = p_report
  returning * into row;

  insert into public.demoday_report_versions
    (report_id, kind, late, content, char_count, author_id)
  select row.id, 'submit', now() > o.due_at, row.content, row.char_count, auth.uid()
    from public.demoday_rounds o where o.id = row.round_id;

  return row;
end;
$$;

-- 마감 전에는 다시 작성 중으로 돌릴 수 있다. 마감 뒤에는 취소하지 못한다.
create or replace function public.demoday_unsubmit_report(p_report uuid)
returns public.demoday_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.demoday_reports;
begin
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

revoke all on function public.demoday_submit_report(uuid)   from public;
revoke all on function public.demoday_unsubmit_report(uuid) from public;
grant execute on function public.demoday_submit_report(uuid)   to authenticated;
grant execute on function public.demoday_unsubmit_report(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 14. 변경 기록 뭉치기
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 합친 상태와 "내가 합친 변경분의 번호" 를 함께 받는다. 번호 범위로 지우지
-- 않는 이유: 번호는 넣는 순서대로 매겨지지만 커밋은 순서가 뒤바뀔 수 있어서,
-- "여기까지 지워라" 로 하면 내가 못 본 변경분이 같이 지워질 수 있다.
--
-- 내가 읽은 뒤에 남이 먼저 뭉쳤다면 아무것도 하지 않는다(p_expected 가 다르다).
-- 그대로 덮으면 남이 뭉쳐 넣은 변경분 가운데 내가 못 받은 것이 영영 사라진다.
-- 0 을 보내면 "아직 뭉친 적이 없다" 는 뜻이다.

create or replace function public.demoday_compact_doc(
  p_report   uuid,
  p_state    text,
  p_merged   bigint[],
  p_expected integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  changed integer;
begin
  if not public.demoday_can_edit_report(p_report) then
    raise exception 'team only';
  end if;

  if p_expected = 0 then
    insert into public.demoday_doc_snapshots (report_id, state)
    values (p_report, p_state)
    on conflict (report_id) do nothing;
  else
    update public.demoday_doc_snapshots
       set state = p_state, version = version + 1, updated_at = now()
     where report_id = p_report and version = p_expected;
  end if;
  get diagnostics changed = row_count;
  if changed = 0 then
    return false;
  end if;

  delete from public.demoday_doc_updates
   where report_id = p_report and id = any(p_merged);
  return true;
end;
$$;

revoke all on function public.demoday_compact_doc(uuid, text, bigint[], integer) from public;
grant execute on function public.demoday_compact_doc(uuid, text, bigint[], integer) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 15. 조회수
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 공개된 글을 다른 팀 사람이 읽었을 때만 센다. 자기 팀이 쓰느라 연 것과
-- 평가자가 평가하느라 연 것까지 세면 숫자가 관심을 뜻하지 않게 된다.

create or replace function public.demoday_mark_viewed(p_report uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  fresh integer;
begin
  if not exists (
    select 1
      from public.demoday_reports r
      join public.demoday_rounds  o on o.id = r.round_id
     where r.id = p_report
       and o.published_at is not null
       and public.is_approved()
       and not public.demoday_is_member_of(r.team_id)
  ) then
    return;
  end if;

  insert into public.demoday_report_views (report_id, viewer_id)
  values (p_report, auth.uid())
  on conflict do nothing;
  get diagnostics fresh = row_count;

  if fresh > 0 then
    update public.demoday_reports set view_count = view_count + 1 where id = p_report;
  end if;
end;
$$;

revoke all on function public.demoday_mark_viewed(uuid) from public;
grant execute on function public.demoday_mark_viewed(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 16. 평가 집계와 공개
-- ─────────────────────────────────────────────────────────────────────────────

/*
   이 회차 평가가 다 끝났는가.

   평가자마다 "낸 글 중 자기 팀이 아닌 것" 을 모두 마쳐야 한다. 내지 않은 팀은
   평가할 것이 없으므로 기다리지 않는다.
*/
create or replace function public.demoday_round_complete(p_round uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.demoday_round_evaluators where round_id = p_round)
     and not exists (
       select 1
         from public.demoday_round_evaluators e
         join public.demoday_reports r
           on r.round_id = e.round_id and r.status = 'submitted'
        where e.round_id = p_round
          and not exists (
            select 1 from public.demoday_team_members m
             where m.team_id = r.team_id
               and (m.profile_id = e.profile_id
                    or lower(m.email) = (select lower(email) from public.profiles
                                          where id = e.profile_id))
          )
          and not exists (
            select 1 from public.demoday_evaluations v
             where v.report_id = r.id
               and v.evaluator_id = e.profile_id
               and v.status = 'done'
          )
     );
$$;

/*
   선정 구간의 팀별 점수.

   우수 팀은 두 회차를 묶어 뽑으므로 이 회차와 바로 앞 회차를 함께 본다.
   글 하나의 점수는 받은 평가들의 평균(한 평가는 네 기준의 평균)에서 감점을 뺀
   값이고, 팀 점수는 구간 안 글들의 평균이다. 감점은 시즌 설정을 따른다.
*/
create or replace function public.demoday_window_scores(p_round uuid)
returns table (team_id uuid, score numeric, evaluations integer, penalty numeric)
language sql
security definer
set search_path = public
stable
as $$
  with target as (
    select season, number from public.demoday_rounds where id = p_round
  ),
  win as (
    select o.id
      from public.demoday_rounds o, target t
     where o.season = t.season and o.number in (t.number, t.number - 1)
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

revoke all on function public.demoday_round_complete(uuid) from public;
revoke all on function public.demoday_window_scores(uuid)  from public;
grant execute on function public.demoday_round_complete(uuid) to authenticated;

/*
   점수 창구.

   공개 전에는 운영진과 그 회차 평가자만 본다. 공개 뒤에는 시즌 설정이 순위를
   보여주기로 되어 있을 때만 학회원에게 나간다.
*/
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

  if public.is_admin()
     or public.demoday_is_evaluator_of(p_round)
     or (o.published_at is not null and coalesce(open_to_all, false) and public.is_approved())
  then
    return query select * from public.demoday_window_scores(p_round);
  end if;
end;
$$;

revoke all on function public.demoday_round_scores(uuid) from public;
grant execute on function public.demoday_round_scores(uuid) to authenticated;

-- 사정이 있는 글의 감점을 빼거나 되돌린다. 운영진만.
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
  update public.demoday_reports set penalty_waived = p_waived where id = p_report;
end;
$$;

revoke all on function public.demoday_waive_penalty(uuid, boolean) from public;
grant execute on function public.demoday_waive_penalty(uuid, boolean) to authenticated;

/*
   공개.

   평가자나 운영진이 부른다. 평가가 덜 끝났으면 막는다 - 운영진은 p_force 로
   넘길 수 있다(평가자 한 명이 끝내 못 쓰는 주가 생긴다).
   선정 회차인데 팀을 안 골랐으면 점수가 가장 높은 팀으로 한다. 동점이면
   고르라고 돌려보낸다.
*/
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
begin
  select * into o from public.demoday_rounds where id = p_round for update;
  if o.id is null then raise exception '회차를 찾을 수 없습니다'; end if;
  if o.published_at is not null then return o; end if;

  if not (public.is_admin() or public.demoday_is_evaluator_of(p_round)) then
    raise exception '평가자만 공개할 수 있습니다';
  end if;

  if not public.demoday_round_complete(p_round)
     and not (p_force and public.is_admin()) then
    raise exception '아직 끝나지 않은 평가가 있습니다';
  end if;

  if o.is_selection and picked is null then
    select max(w.score) into top from public.demoday_window_scores(p_round) w;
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

revoke all on function public.demoday_publish_round(uuid, uuid, text, boolean) from public;
grant execute on function public.demoday_publish_round(uuid, uuid, text, boolean) to authenticated;

/*
   자동 공개.

   회차가 auto 이면 마지막 평가가 '완료' 가 되는 순간 연다. 동점이라 팀을 못
   정하면 조용히 넘어간다 - 그때는 사람이 골라서 눌러야 한다. 평가 저장까지
   실패시키면 평가자가 쓴 글을 잃는다.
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
  select * into o from public.demoday_rounds where id = rid;

  if o.publish_mode = 'auto'
     and o.published_at is null
     and public.demoday_round_complete(rid) then
    begin
      perform public.demoday_publish_round(rid);
    exception when others then
      null;
    end;
  end if;

  return new;
end;
$$;

drop trigger if exists demoday_evaluations_auto_publish on public.demoday_evaluations;
create trigger demoday_evaluations_auto_publish
  after insert or update of status on public.demoday_evaluations
  for each row execute function public.demoday_auto_publish();

drop trigger if exists demoday_evaluations_touch on public.demoday_evaluations;
create trigger demoday_evaluations_touch
  before update on public.demoday_evaluations
  for each row execute function public.touch_updated_at();

drop trigger if exists demoday_teams_touch on public.demoday_teams;
create trigger demoday_teams_touch
  before update on public.demoday_teams
  for each row execute function public.touch_updated_at();

drop trigger if exists demoday_comments_touch on public.demoday_comments;
create trigger demoday_comments_touch
  before update on public.demoday_comments
  for each row execute function public.touch_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 17. 서버(알림 메일)가 읽는 것
-- ─────────────────────────────────────────────────────────────────────────────
--
-- service_role 은 RLS 를 지나가지만 GRANT 는 따로다(0019 에서 겪은 일).
-- 알림에 필요한 것만 연다.

grant select on public.demoday_seasons, public.demoday_teams,
                public.demoday_team_members, public.demoday_rounds,
                public.demoday_round_evaluators, public.demoday_reports
  to service_role;
grant select, insert on public.demoday_mail_log to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 18. 파일 보관함
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 글에 넣는 사진과 첨부는 post-images 와 같은 방식이다. 주소가 임의 문자열이라
-- 추측할 수 없고, 서명 주소를 매번 발급하면 글 하나 열 때마다 파일 수만큼
-- 요청이 는다. 사진이 아닌 파일도 받아야 해서 보관함을 따로 둔다.
--
-- 제출물(발표 자료·X배너 인쇄 파일)은 비공개다. 팀과 운영진만 받는다.

insert into storage.buckets (id, name, public, file_size_limit)
values ('demoday-files', 'demoday-files', true, 52428800)
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit;

insert into storage.buckets (id, name, public, file_size_limit)
values ('demoday-deliverables', 'demoday-deliverables', false, 52428800)
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit;

drop policy if exists "members upload demoday files" on storage.objects;
create policy "members upload demoday files"
  on storage.objects for insert
  with check (
    bucket_id = 'demoday-files'
    and public.is_approved()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

/*
   읽기 정책은 두지 않는다. 공개 보관함의 파일은 주소로 받을 때 정책을 거치지
   않으므로 필요가 없고, select 정책을 열어 두면 누구나 보관함 안의 파일 목록을
   훑을 수 있다(0014 에서 post-images 에 막아 둔 것과 같은 구멍).
*/
drop policy if exists "anyone reads demoday files" on storage.objects;

drop policy if exists "owners delete demoday files" on storage.objects;
create policy "owners delete demoday files"
  on storage.objects for delete
  using (
    bucket_id = 'demoday-files'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- 제출물 경로: <팀 id>/<제출물 key>/<파일>. 첫 폴더가 팀이다.
drop policy if exists "team uploads deliverables" on storage.objects;
create policy "team uploads deliverables"
  on storage.objects for insert
  with check (
    bucket_id = 'demoday-deliverables'
    and public.demoday_is_member_of(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "team reads deliverables" on storage.objects;
create policy "team reads deliverables"
  on storage.objects for select
  using (
    bucket_id = 'demoday-deliverables'
    and (
      public.is_admin()
      or public.demoday_is_member_of(((storage.foldername(name))[1])::uuid)
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 18-1. 실시간 채널
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 두 가지 채널을 쓴다.
--
--   doc:<트래커 id>      그 글을 함께 쓰는 팀원끼리. 글의 변경분과 커서가 오간다.
--   demoday:<시즌>       승인된 학회원 모두. "무언가 바뀌었다" 는 신호만 오간다.
--                        내용은 싣지 않고, 받은 쪽이 각자 권한대로 다시 읽는다.
--
-- 채널을 비공개로 열면(private) 아래 정책이 들어올 수 있는 사람을 가린다.
-- 대시보드 Realtime 설정의 "Allow public access" 를 꺼야 비공개가 실제로 강제된다.
--
-- realtime 스키마가 없는 곳(로컬 Postgres)에서도 이 파일이 돌도록 감싼다.

create or replace function public.demoday_can_join(p_topic text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select case
    when p_topic ~ '^doc:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then exists (
      select 1 from public.demoday_reports r
       where r.id = substring(p_topic from 5)::uuid
         and public.demoday_is_member_of(r.team_id))
    when p_topic ~ '^demoday:[0-9]+$' then public.is_approved()
    else false
  end;
$$;

revoke all on function public.demoday_can_join(text) from public;
grant execute on function public.demoday_can_join(text) to authenticated;

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'realtime') then
    execute 'drop policy if exists "demoday join" on realtime.messages';
    execute $p$
      create policy "demoday join" on realtime.messages
        for select to authenticated
        using (realtime.messages.extension in ('broadcast', 'presence')
               and public.demoday_can_join((select realtime.topic())))
    $p$;
    execute 'drop policy if exists "demoday send" on realtime.messages';
    execute $p$
      create policy "demoday send" on realtime.messages
        for insert to authenticated
        with check (realtime.messages.extension in ('broadcast', 'presence')
                    and public.demoday_can_join((select realtime.topic())))
    $p$;
  end if;
end
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 18-2. 명단에 권한을 함께 적는다
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 지금까지 명단은 "이 메일은 학회원이다" 까지만 말했다. 운영진은 가입한 뒤에
-- 누군가 손으로 관리자로 올려 줘야 했고, 그 사이에는 운영진 화면을 못 봤다.
-- 명단에 권한을 적어 두면 그 메일로 들어오는 순간 운영진으로 시작한다.
--
-- 명단은 운영진만 고칠 수 있으므로, 명단에서 권한을 받는 것은 운영진이 직접
-- 올려 주는 것과 같은 일이다.

alter table public.roster
  add column if not exists role public.member_role not null default 'member';

comment on column public.roster.role is
  '이 메일로 가입하면 받는 권한. admin 이면 운영진으로 시작한다.';

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_email constant text := 'nextku.contact@gmail.com';
  em    text := lower(new.email);
  entry public.roster%rowtype;
begin
  select * into entry from public.roster where email = em;

  insert into public.profiles
    (id, email, name, generation, title, staff_generation, status, role, is_owner)
  values (
    new.id,
    new.email,
    coalesce(nullif(entry.name, ''), nullif(new.raw_user_meta_data ->> 'full_name', ''), ''),
    entry.generation,
    entry.title,
    entry.staff_generation,
    case
      when entry.email is not null or em = owner_email
        then 'approved'::public.member_status
      else 'pending'::public.member_status
    end,
    case
      when em = owner_email or entry.role = 'admin' then 'admin'::public.member_role
      else 'member'::public.member_role
    end,
    em = owner_email and not exists (select 1 from public.profiles where is_owner)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

/*
   명단 등록도 권한을 받는다.

   권한을 안 적고 다시 올렸을 때 운영진이 학회원으로 내려가면 안 된다. 그래서
   올리는 쪽으로만 바꾼다 - 내리는 것은 운영진 화면에서 따로 한다.
*/
create or replace function public.upsert_roster(p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  saved integer;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;

  insert into public.roster (email, name, generation, title, staff_generation, role, added_by)
  select lower(trim(r ->> 'email')),
         trim(r ->> 'name'),
         (r ->> 'generation')::smallint,
         nullif(trim(coalesce(r ->> 'title', '')), ''),
         nullif(r ->> 'staff_generation', '')::smallint,
         case when r ->> 'role' = 'admin' then 'admin'::public.member_role
              else 'member'::public.member_role end,
         auth.uid()
    from jsonb_array_elements(p_rows) as r
   where coalesce(trim(r ->> 'email'), '') <> ''
  on conflict (email) do update
     set name             = excluded.name,
         generation       = excluded.generation,
         title            = excluded.title,
         staff_generation = excluded.staff_generation,
         role             = case when excluded.role = 'admin' then 'admin'::public.member_role
                                 else public.roster.role end;

  get diagnostics saved = row_count;

  update public.profiles p
     set status           = 'approved',
         name             = coalesce(nullif(p.name, ''), e.name),
         generation       = coalesce(p.generation, e.generation),
         title            = coalesce(p.title, e.title),
         staff_generation = coalesce(p.staff_generation, e.staff_generation),
         role             = case when e.role = 'admin' then 'admin'::public.member_role
                                 else p.role end,
         reviewed_by      = auth.uid(),
         reviewed_at      = now(),
         reject_note      = null
    from public.roster e
   where lower(p.email) = e.email
     and p.status <> 'approved';

  return saved;
end;
$$;

revoke all on function public.upsert_roster(jsonb) from public;
grant execute on function public.upsert_roster(jsonb) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 19. 15기 채우기
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.demoday_seasons (season, title, concept, starts_on, event_at, venue)
values (15, 'NEXT 15기 데모데이', '출항(SHIP)', '2026-11-28',
        '2027-01-23 12:30:00+09', '디캠프 선릉 6층 이벤트홀')
on conflict (season) do nothing;

insert into public.demoday_teams (season, number)
select 15, n from generate_series(1, 6) n
on conflict (season, number) do nothing;

/*
   팀 구성(누가 어느 팀인가)은 이 파일에 두지 않는다.

   이 저장소는 공개되어 있고, 학회원의 이름과 팀 배정은 공개할 것이 아니다.
   운영 DB 에는 따로 넣었다(저장소에 올리지 않는 supabase/private/ 의 파일).
   아래의 두 update 는 그 줄들이 들어온 뒤에 메일과 계정을 잇는다. 줄이 없으면
   아무 일도 하지 않는다.
*/

/*
   이름으로 메일과 계정을 잇는다.

   명단(roster)과 프로필에 같은 이름이 14·15기 안에 정확히 한 명일 때만 잇는다.
   동명이인이 있으면 비워 두고 운영진 화면에서 고르게 한다 - 엉뚱한 사람에게
   남의 팀 글이 열리는 것보다 비어 있는 편이 낫다.
*/
update public.demoday_team_members m
   set email = r.email
  from public.roster r
 where m.email is null
   and r.name = m.name
   and r.generation in (14, 15)
   and (select count(*) from public.roster x
         where x.name = m.name and x.generation in (14, 15)) = 1;

update public.demoday_team_members m
   set profile_id = p.id,
       email = coalesce(m.email, lower(p.email))
  from public.profiles p
 where m.profile_id is null
   and p.status = 'approved'
   and (
     lower(p.email) = lower(m.email)
     -- 명단의 메일과 가입한 메일이 다른 사람이 있다. 이름이 하나뿐이면 그 계정이다.
     or (p.name = m.name
         and coalesce(p.generation, 0) in (14, 15)
         and (select count(*) from public.profiles x
               where x.name = m.name and x.status = 'approved'
                 and coalesce(x.generation, 0) in (14, 15)) = 1)
   );

-- 회차. 마감은 일요일 밤. 12월 20일은 기말고사 주간이라 건너뛴다.
insert into public.demoday_rounds (season, number, due_at, is_selection)
values
  (15, 1, '2026-12-06 23:59:59+09', false),
  (15, 2, '2026-12-13 23:59:59+09', true),
  (15, 3, '2026-12-27 23:59:59+09', false),
  (15, 4, '2027-01-03 23:59:59+09', true),
  (15, 5, '2027-01-10 23:59:59+09', false),
  (15, 6, '2027-01-17 23:59:59+09', true)
on conflict (season, number) do nothing;

-- 팀과 회차마다 빈 트래커 한 장.
insert into public.demoday_reports (team_id, round_id)
select t.id, o.id
  from public.demoday_teams t
  join public.demoday_rounds o on o.season = t.season
 where t.season = 15
on conflict (team_id, round_id) do nothing;

insert into public.demoday_deliverables (season, key, title, description, accept, sort_order)
values
  (15, 'logo',    '팀 로고',      '부스와 발표 화면에 씁니다. 배경이 투명한 파일로 올려 주세요.',
   array['svg', 'png', 'ai', 'pdf'], 10),
  (15, 'xbanner', 'X배너 디자인', '부스에 세웁니다. 600 x 1800mm 인쇄용 파일로 올려 주세요.',
   array['pdf', 'ai', 'png', 'jpg'], 20),
  (15, 'deck',    '발표 자료',    '7분 발표에 쓰는 자료입니다.',
   array['pdf', 'pptx', 'key'], 30)
on conflict (season, key) do nothing;
