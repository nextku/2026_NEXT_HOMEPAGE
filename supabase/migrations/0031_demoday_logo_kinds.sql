-- 0031_demoday_logo_kinds.sql
--
-- 팀 로고를 세 가지로 받는다: 심볼(그림만), 워드마크(글자만), 조합형(둘을 함께).
--
-- 지금까지는 demoday_deliverables 에 key 가 'logo' 인 줄 하나뿐이었다. 인쇄물과
-- 발표 화면은 자리마다 필요한 형태가 달라서, 한 파일만 받으면 운영진이 팀마다
-- 다시 물어봐야 한다.
--
-- 하는 일
--   1) 'logo' 줄은 그대로 두고 조합형으로 쓴다. id 도 key 도 바뀌지 않으므로
--      이 줄에 이미 올린 파일(demoday_submissions.deliverable_id)은 그대로 붙어 있다.
--      하나만 올렸던 "팀 로고" 는 대개 그림과 글자가 함께 있는 파일이라 조합형이 맞다.
--   2) 'logo-symbol', 'logo-wordmark' 두 줄을 더한다. 마감(due_at)과 받는 형식은
--      'logo' 줄의 것을 물려받는다.
--
-- 지우는 것은 없다. 여러 번 돌려도 결과가 같다:
--   - 1) 은 제목이 처음 값('팀 로고')일 때만 고친다. 운영진이 뒤에 고친 제목과 설명을
--     다시 돌렸다고 덮어쓰지 않는다.
--   - 2) 는 (season, key) 가 이미 있으면 건너뛴다.
--
-- 화면은 key 가 'logo' 이거나 'logo-' 로 시작하는 줄을 "팀 로고" 한 묶음으로 그린다.
-- 이 파일을 적용하기 전에는 묶음에 한 줄만 있고, 적용한 뒤에는 세 줄이 된다.
-- 어느 쪽에서도 화면은 그대로 돈다.

update public.demoday_deliverables
   set title       = '팀 로고 · 조합형',
       description = '심볼과 워드마크를 함께 놓은 로고입니다. 부스와 발표 자료 표지에 씁니다.',
       sort_order  = 12
 where key = 'logo'
   and title = '팀 로고';

insert into public.demoday_deliverables (season, key, title, description, due_at, accept, sort_order)
select d.season, v.key, v.title, v.description, d.due_at, d.accept, v.sort_order
  from public.demoday_deliverables d
 cross join (values
   ('logo-symbol',   '팀 로고 · 심볼',
    '글자 없이 그림만 있는 로고입니다. 명찰과 발표 화면의 팀 표시처럼 작은 자리에 씁니다.', 10),
   ('logo-wordmark', '팀 로고 · 워드마크',
    '서비스 이름을 글자로만 쓴 로고입니다. 현수막과 안내물처럼 가로로 긴 자리에 씁니다.', 11)
 ) as v(key, title, description, sort_order)
 where d.key = 'logo'
on conflict (season, key) do nothing;
