-- ─────────────────────────────────────────────────────────────────────────────
-- 0041 데모데이 제출물: 중간 발표 자료를 따로 받는다
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 발표 자료는 두 번 낸다: 중간 발표 때 한 번, 데모데이 당일 발표 때 한 번
-- (대표가 정함, 2026-12-28). 지금까지는 key 가 'deck' 인 "발표 자료" 한 줄뿐이라
-- 중간 발표 자료를 올리면 데모데이 발표 자료 자리에 쌓였다.
--
-- 하는 일
--   1) 'deck' 줄은 그대로 두고 데모데이 발표 자료로 쓴다. id 도 key 도 바뀌지
--      않으므로 이 줄에 이미 올린 파일(demoday_submissions.deliverable_id)은 그대로
--      붙어 있다. 제목과 설명만 어느 발표의 것인지 드러나게 고친다.
--   2) 'deck-interim' 줄을 더한다. 받는 형식은 'deck' 줄의 것을 물려받고, 순서는
--      X배너(20)와 데모데이 발표 자료(30) 사이(25)다. 마감(due_at)은 비워 둔다 -
--      두 발표의 날짜가 다르므로 'deck' 의 마감을 물려받지 않는다.
--
-- 지우는 것은 없다. 여러 번 돌려도 결과가 같다:
--   - 1) 은 제목이 처음 값('발표 자료')일 때만 고친다. 운영진이 뒤에 고친 제목과
--     설명을 다시 돌렸다고 덮어쓰지 않는다.
--   - 2) 는 (season, key) 가 이미 있으면 건너뛴다.
--
-- 화면은 제출물 줄을 받은 순서대로 그리기만 한다(components/demoday/submit).
-- 고칠 코드는 없다.

update public.demoday_deliverables
   set title       = '데모데이 발표 자료',
       description = '데모데이 당일 7분 발표에 쓰는 자료입니다.'
 where key = 'deck'
   and title = '발표 자료';

insert into public.demoday_deliverables (season, key, title, description, accept, sort_order)
select d.season,
       'deck-interim',
       '중간 발표 자료',
       '중간 발표에 쓰는 자료입니다.',
       d.accept,
       25
  from public.demoday_deliverables d
 where d.key = 'deck'
on conflict (season, key) do nothing;
