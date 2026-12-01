-- ─────────────────────────────────────────────────────────────────────────────
-- 0030 학회원 카드: 승인된 학회원끼리 메일 · 학과 · 프로필 사진을 볼 수 있게
-- ─────────────────────────────────────────────────────────────────────────────
--
-- 지금까지 다른 학회원에 대해 볼 수 있는 것은 이름, 기수, 직책뿐이었다
-- (member_public). 메일과 학과는 본인과 운영진만 읽었다.
--
-- 이 파일은 그 범위를 넓힌다. 승인된 학회원이면 다른 승인된 학회원의 메일, 학과,
-- 구글 프로필 사진 주소를 읽을 수 있게 된다. 이름을 누르면 뜨는 프로필 카드에
-- 메일과 학과를 보여 달라는 요청이 있었다(2026-12-02, 저장소 소유자).
--
-- 범위를 좁게 지키는 장치.
--   - 표나 뷰가 아니라 함수 하나로 연다. 내보내는 칸이 아래에 적힌 여덟 개로 못
--     박힌다. auth.users 에서는 사진 주소 한 칸만 꺼내고, 그 표의 나머지(전화번호,
--     로그인 수단, 마지막 로그인 시각 등)는 건드리지 않는다.
--   - 부르는 사람이 승인된 학회원일 때만 줄을 돌려준다. 가입만 하고 승인받지 않은
--     사람에게는 한 줄도 가지 않고, 로그인하지 않은 사람은 부를 수조차 없다.
--   - 승인 전이거나 거절된 계정은 목록에 나오지 않는다.
--   - 사진 주소는 구글 프로필 사진 서버의 것만 내보낸다. 이 값은 본인이 바꿀 수 있는
--     계정 정보(user metadata)에서 온다. 아무 주소나 내보내면 자기 서버의 그림을
--     걸어 두고 누가 언제 자기 카드를 열었는지 볼 수 있다.
--
-- 여러 번 실행해도 같은 결과가 되도록 썼다.

create or replace function public.member_cards()
returns table (
  id               uuid,
  name             text,
  generation       smallint,
  title            text,
  staff_generation smallint,
  department       text,
  email            text,
  avatar_url       text
)
language sql
security definer
set search_path = public
stable
as $$
  select p.id,
         p.name,
         p.generation,
         p.title,
         p.staff_generation,
         p.department,
         p.email,
         (select case when a.url ~ '^https://lh[0-9]+\.googleusercontent\.com/' then a.url end
            from (select nullif(btrim(coalesce(u.raw_user_meta_data ->> 'avatar_url',
                                               u.raw_user_meta_data ->> 'picture',
                                               '')), '') as url) a) as avatar_url
    from public.profiles p
    left join auth.users u on u.id = p.id
   where p.status = 'approved'
     and public.is_approved();
$$;

comment on function public.member_cards() is
  '승인된 학회원에게만: 승인된 학회원의 이름, 기수, 직책, 학과, 메일, 프로필 사진 주소.';

-- 새 함수는 기본 권한으로 anon 에게도 실행이 열린다. 둘 다 거둔 뒤 로그인한 사람에게만 준다.
revoke all on function public.member_cards() from public;
revoke all on function public.member_cards() from anon;
grant execute on function public.member_cards() to authenticated;
