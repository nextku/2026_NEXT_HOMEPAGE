-- ─────────────────────────────────────────────────────────────────────────────
-- 0042 데모데이 공개 사이트의 방문·스크롤·클릭 기록
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 데모데이 공개 사이트(이 레포의 demoday/, www.next-ku.com/demoday)는 홈페이지와
-- 따로 빌드되지만, 운영진이 숫자를 보는 곳은 /admin 하나로 둔다. 홈커밍 사이트
-- (0024)와 같은 방식이다: 표를 따로 두고, 함수 하나로만 쓰고, 운영진만 읽는다.
--
-- 무엇을 남기나
--   page_view     방문 한 번(기기, 들어온 곳, utm 캠페인)
--   section_view  어느 구역까지 봤나(place = hero, keynote, program, teams ...)
--   scroll_depth  페이지를 얼마나 내렸나(detail = p25, p50, p75, p100)
--   stay          화면을 보고 있던 시간(detail = t10, t30, t60, t120, t300 초)
--   signup_click  참관 신청 버튼(place = 누른 자리)
--   link_click    밖으로 나가는 링크(detail = instagram, map, mail ...)
--   nav_click     페이지 안에서 옮겨 가는 링크(detail = 가는 구역)
--   ui_click      그 밖의 버튼(detail = photo_prev, photo_next ...)
--
-- 기록이 들어오는 길
--   브라우저 → 홈페이지의 /api/demoday/visit → 이 함수. 데모데이 사이트는
--   Supabase 키를 갖지 않는다. 같은 주소(www.next-ku.com) 아래라 홈페이지의
--   API 를 그대로 부를 수 있다.
--
-- 개인정보
--   누가 했는지는 담지 않는다. session_id 는 브라우저가 만든 난수이고(홈페이지의
--   events 와 같은 값), 이름·전화번호·IP 는 받지도 저장하지도 않는다.

create table if not exists public.demoday_site_events (
  id         bigserial primary key,
  name       text not null,
  session_id text,
  -- mobile / tablet / desktop
  device     text,
  -- 들어온 곳: utm_source 가 있으면 그것, 없으면 다른 사이트의 호스트. 직접 방문은 비운다.
  source     text,
  -- utm_campaign (없으면 utm_medium)
  campaign   text,
  -- 어디서 일어났나 (nav, hero, keynote, program, teams, closing, footer ...)
  place      text,
  -- 무엇이었나 (p50, t60, instagram, photo_next ...)
  detail     text,
  -- 학회 내부 사람의 브라우저에서 온 기록. 집계에서 뺀다(0009 와 같은 뜻).
  internal   boolean not null default false,
  created_at timestamptz not null default now(),

  constraint demoday_site_events_name_check check (
    name in (
      'page_view', 'section_view', 'scroll_depth', 'stay',
      'signup_click', 'link_click', 'nav_click', 'ui_click'
    )
  ),
  constraint demoday_site_events_device_check check (
    device is null or device in ('mobile', 'tablet', 'desktop')
  )
);

comment on table public.demoday_site_events is
  '데모데이 공개 사이트의 익명 방문·스크롤·클릭 기록. log_demoday_site() 로만 쓰고 운영진만 읽는다.';

create index if not exists demoday_site_events_recent_idx  on public.demoday_site_events (created_at desc);
create index if not exists demoday_site_events_name_idx    on public.demoday_site_events (name, created_at desc);
create index if not exists demoday_site_events_session_idx on public.demoday_site_events (session_id, created_at desc);

alter table public.demoday_site_events enable row level security;

-- 0007 의 기본 권한이 새 표마다 authenticated 에 쓰기 권한을 준다. 여기는 함수로만
-- 쓰는 표라 그 권한을 거둔다. 읽기 권한만 남기고, 실제로 읽는 사람은 정책이 정한다.
revoke all on public.demoday_site_events from anon, authenticated;
grant select on public.demoday_site_events to authenticated;

drop policy if exists "admins read demoday site events" on public.demoday_site_events;
create policy "admins read demoday site events"
  on public.demoday_site_events for select
  using (public.is_admin());

-- ─────────────────────────────────────────────────────────────────────────────
-- 기록 한 묶음
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 사이트는 기록을 몇 초씩 모아 한 번에 보낸다(스크롤과 구역 진입은 잇달아 생긴다).
-- p_events 는 [{"n": 이름, "p": 자리, "d": 내용}, ...] 이다.
--
-- 잘못된 값은 거절하지 않고 비운다. 기록은 부가 기능이라, 사이트 쪽 코드가 조금
-- 어긋나도 오류를 돌려주기보다 남길 수 있는 만큼 남기는 편이 낫다. 이름이 목록에
-- 없는 줄만 버린다.

create or replace function public.log_demoday_site(
  p_session  text    default null,
  p_device   text    default null,
  p_source   text    default null,
  p_campaign text    default null,
  p_internal boolean default false,
  p_events   jsonb   default '[]'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  sid text := case
    when p_session ~ '^[A-Za-z0-9_-]{8,64}$' then p_session
  end;
begin
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    return;
  end if;

  -- 한 브라우저가 일 분에 이백 줄 넘게 보내면 사람이 누른 것이 아니다. 더 받지 않는다.
  if sid is not null and (
    select count(*) from public.demoday_site_events
     where session_id = sid and created_at > now() - interval '1 minute'
  ) >= 200 then
    return;
  end if;

  insert into public.demoday_site_events
    (name, session_id, device, source, campaign, place, detail, internal)
  select
    e.item ->> 'n',
    sid,
    case when p_device in ('mobile', 'tablet', 'desktop') then p_device end,
    nullif(left(lower(trim(coalesce(p_source, ''))), 120), ''),
    nullif(left(trim(coalesce(p_campaign, '')), 120), ''),
    case when e.item ->> 'p' ~ '^[a-z0-9_]{1,24}$' then e.item ->> 'p' end,
    case when e.item ->> 'd' ~ '^[a-z0-9_]{1,24}$' then e.item ->> 'd' end,
    coalesce(p_internal, false)
  from jsonb_array_elements(p_events) with ordinality as e(item, ord)
  where e.ord <= 40
    and jsonb_typeof(e.item) = 'object'
    and e.item ->> 'n' in (
      'page_view', 'section_view', 'scroll_depth', 'stay',
      'signup_click', 'link_click', 'nav_click', 'ui_click'
    );
end;
$$;

revoke all on function public.log_demoday_site(text, text, text, text, boolean, jsonb) from public;
grant execute on function public.log_demoday_site(text, text, text, text, boolean, jsonb) to anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 집계
-- ─────────────────────────────────────────────────────────────────────────────
--
-- admin_stats, admin_homecoming_stats 와 같다: 세는 일은 DB 가 하고 결과만 보낸다.
-- 사람 수는 세션 수로 센다. 학회 내부 사람의 방문은 뺀다(따로 한 줄로만 알린다).

create or replace function public.admin_demoday_site_stats(p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  since timestamptz := now() - make_interval(days => greatest(p_days, 1));
  result jsonb;
begin
  -- null 이 와도 통과하지 않게 한다(not null 은 null 이라 if 를 그냥 지나친다)
  if not coalesce(public.is_admin(), false) then
    raise exception 'admin only';
  end if;

  with ev as (
    select * from public.demoday_site_events
     where created_at >= since and not internal
  )
  select jsonb_build_object(
    'days', greatest(p_days, 1),
    'events', (select count(*) from ev),

    -- 방문에서 신청 클릭까지. 절반을 내린 사람, 마무리 구역(신청 안내)까지 간 사람이 중간 단계다.
    'funnel', jsonb_build_object(
      'visitors', (select count(distinct session_id) from ev where name = 'page_view'),
      'half',     (select count(distinct session_id) from ev
                    where name = 'scroll_depth' and detail in ('p50', 'p75', 'p100')),
      'closing',  (select count(distinct session_id) from ev
                    where name = 'section_view' and place = 'closing'),
      'signup',   (select count(distinct session_id) from ev where name = 'signup_click')
    ),

    'views', (select count(*) from ev where name = 'page_view'),

    'internal_visitors', (
      select count(distinct session_id) from public.demoday_site_events
       where created_at >= since and internal and name = 'page_view'
    ),

    'devices', coalesce((
      select jsonb_agg(x order by x.visitors desc)
        from (
          select coalesce(device, 'unknown') as device,
                 count(distinct session_id)  as visitors
            from ev where name = 'page_view'
           group by 1
        ) x
    ), '[]'::jsonb),

    'sources', coalesce((
      select jsonb_agg(x order by x.visitors desc)
        from (
          select coalesce(source, '직접 방문') as source,
                 count(distinct session_id)    as visitors
            from ev where name = 'page_view'
           group by 1
        ) x
    ), '[]'::jsonb),

    'campaigns', coalesce((
      select jsonb_agg(x order by x.visitors desc)
        from (
          select campaign, count(distinct session_id) as visitors
            from ev where name = 'page_view' and campaign is not null
           group by 1
        ) x
    ), '[]'::jsonb),

    -- 어느 구역까지 봤나
    'sections', coalesce((
      select jsonb_agg(x order by x.people desc)
        from (
          select place, count(distinct session_id) as people
            from ev where name = 'section_view' and place is not null
           group by place
        ) x
    ), '[]'::jsonb),

    -- 얼마나 내렸나, 얼마나 머물렀나. 단계 이름은 화면이 읽는 말로 바꾼다.
    'scroll', coalesce((
      select jsonb_agg(x order by x.detail)
        from (
          select detail, count(distinct session_id) as people
            from ev where name = 'scroll_depth' and detail is not null
           group by detail
        ) x
    ), '[]'::jsonb),

    'stay', coalesce((
      select jsonb_agg(x order by x.detail)
        from (
          select detail, count(distinct session_id) as people
            from ev where name = 'stay' and detail is not null
           group by detail
        ) x
    ), '[]'::jsonb),

    -- 버튼과 링크. 화면이 이름·자리·내용을 한국어로 바꿔 보여준다.
    'actions', coalesce((
      select jsonb_agg(x order by x.count desc)
        from (
          select name, place, detail,
                 count(*)                   as count,
                 count(distinct session_id) as people
            from ev
           where name in ('signup_click', 'link_click', 'nav_click', 'ui_click')
           group by name, place, detail
        ) x
    ), '[]'::jsonb),

    'daily', coalesce((
      select jsonb_agg(x order by x.day)
        from (
          select (created_at at time zone 'Asia/Seoul')::date as day,
                 count(distinct session_id)                   as visitors
            from ev where name = 'page_view'
           group by 1
        ) x
    ), '[]'::jsonb),

    'daily_signup', coalesce((
      select jsonb_agg(x order by x.day)
        from (
          select (created_at at time zone 'Asia/Seoul')::date as day,
                 count(distinct session_id)                   as visitors
            from ev where name = 'signup_click'
           group by 1
        ) x
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_demoday_site_stats(integer) from public;
grant execute on function public.admin_demoday_site_stats(integer) to authenticated;
