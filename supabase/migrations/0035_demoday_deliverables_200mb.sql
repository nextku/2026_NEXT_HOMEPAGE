-- 제출물 파일을 200MB 까지 받는다
--
-- 0025 에서 제출물 보관함(demoday-deliverables)의 파일 크기를 50MB 로 잡았다.
-- 발표 자료와 X배너 인쇄 파일은 그보다 큰 것이 흔하다(영상이 든 발표 자료, 실제
-- 크기로 만든 인쇄용 PDF). 2026-12-02 에 대표가 제출물은 전부 200MB 까지 받기로 했다.
--
-- 바꾸는 것은 제출물 보관함 하나다. 글에 넣는 사진 · 첨부(demoday-files)는 그대로
-- 50MB 다 - 글을 여는 사람마다 내려받는 파일이라 크면 글이 느려진다.
--
-- 이 설정만으로 200MB 가 되는 것은 아니다. Storage 는 "보관함의 한도" 와 "프로젝트
-- 전체의 한도" 가운데 작은 쪽을 쓴다. 전체 한도는 대시보드(Storage 설정)에서 정하고,
-- 무료 요금제에서는 50MB 를 넘길 수 없다. 전체 한도가 200MB 보다 낮으면 그보다 큰
-- 파일은 여전히 거절된다(화면은 그때 한도가 낮게 잡혀 있다고 알려 준다).
--
-- 화면의 값(lib/demoday/resumable.ts 의 DELIVERABLE_MAX_BYTES)과 같아야 한다.
-- 여러 번 실행해도 같은 결과다.

update storage.buckets
   set file_size_limit = 209715200  -- 200 * 1024 * 1024
 where id = 'demoday-deliverables'
   and file_size_limit is distinct from 209715200;
