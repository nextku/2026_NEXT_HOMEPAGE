-- 가입 승인 메일: 보낸 기록
--
-- 두 가지 메일을 새로 보낸다(pages/api/members/mail.ts).
--   request  - 누군가 학회원 승인을 신청하면 운영진에게 한 통
--   approved - 운영진이 승인하면 본인에게 한 통
--
-- 지금까지는 둘 다 없었다. 신청이 들어와도 운영진은 사이트에 들어와 봐야 알았고,
-- 승인된 사람은 다시 들어와 봐야 알았다(2026-12-02, 대표가 물었다).
--
-- 같은 메일이 두 번 나가지 않게, 보내기 전에 이 표에 먼저 적는다. (사람, 종류)가
-- 겹치지 못하므로 동시에 두 번 불려도 적는 데 성공한 쪽만 보낸다. 보내다 실패하면
-- 적은 줄을 지워 다음에 다시 보낸다. 거절된 뒤 다시 신청하면 운영진에게 다시
-- 알려야 하므로, 대기가 끝난 사람의 request 줄은 서버가 지운다.
--
-- 서버 역할만 읽고 쓴다. 학회원과 운영진에게는 열지 않는다(정책을 두지 않는다).
--
-- 여러 번 실행해도 같은 결과가 되도록 썼다.

create table if not exists public.member_mail_log (
  id         bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('request', 'approved')),
  created_at timestamptz not null default now(),
  unique (profile_id, kind)
);

comment on table public.member_mail_log is
  '가입 승인 메일을 보낸 기록. 같은 메일이 두 번 나가지 않게 하는 데만 쓴다.';

alter table public.member_mail_log enable row level security;

-- 0007 이 새 표에 로그인한 사람의 읽기 · 쓰기를 기본으로 준다. 전부 거둔다.
revoke all on public.member_mail_log from public, anon, authenticated;
grant select, insert, delete on public.member_mail_log to service_role;
