-- ─────────────────────────────────────────────────────────────────────────────
-- 0039 데모데이 평가: 공개된 평가가 학회원에게 보이지 않던 것을 고친다
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 0027 이 "read evaluations" 정책을 다시 쓰면서 `status = 'done'` 을 exists 안으로
-- 옮겼다. 그 안에는 demoday_reports r 이 있고 그 표에도 status 열이 있다(draft ·
-- submitted). 이름만 적은 열은 안쪽 표부터 찾으므로, 이 조건은 평가의 status 가
-- 아니라 글의 status 를 봤다. 글의 status 는 'done' 이 될 수 없어서 "공개 뒤에는
-- 승인된 학회원 모두가 읽는다" 는 가지가 한 번도 참이 되지 않았다.
--
-- 그래서 공개 뒤에도 평가는 쓴 사람과 운영진에게만 보였다. 학회원의 결과 화면에는
-- "평가 n개" 가 빠지고, 글 아래에는 "이 글에는 평가가 없습니다" 가 나왔다.
--
-- 평가의 status 를 보는 조건을 exists 밖으로 꺼낸다. 나머지 규칙은 0027 그대로다.
-- 여러 번 실행해도 같은 결과가 된다.

drop policy if exists "read evaluations" on public.demoday_evaluations;
create policy "read evaluations" on public.demoday_evaluations
  for select using (
    evaluator_id = auth.uid()
    -- 공개 뒤: 끝난 평가는 승인된 학회원 모두가 읽는다.
    or (
      demoday_evaluations.status = 'done'
      and public.is_approved()
      and exists (
        select 1 from public.demoday_reports r
          join public.demoday_rounds o on o.id = r.round_id
         where r.id = demoday_evaluations.report_id
           and o.published_at is not null
      )
    )
    -- 운영진: 공개 뒤에는 쓰다 만 것까지 모두(왜 빠졌는지 알아야 한다),
    -- 공개 전에는 자기 팀 글에 달린 것을 빼고.
    or (
      public.is_admin()
      and exists (
        select 1 from public.demoday_reports r
          join public.demoday_rounds o on o.id = r.round_id
         where r.id = demoday_evaluations.report_id
           and (o.published_at is not null
                or not public.demoday_is_member_of(r.team_id))
      )
    )
  );
