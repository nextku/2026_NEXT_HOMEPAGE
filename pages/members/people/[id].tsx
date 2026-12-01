import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";

import Face from "components/demoday/people/Face";
import { loadMember, type Member } from "components/demoday/people/load";
import { CopyButton } from "components/demoday/people/PersonCard";
import MembersLayout from "components/members/Shell";
import { fetchPosts, whenText, type PostListItem } from "lib/community";
import { useAuth } from "lib/supabase/useAuth";
import * as S from "styles/demoday/people";

/**
 * 학회원 한 사람의 프로필.
 *
 * 이름을 누르면 뜨는 카드에서 "프로필 보기" 로 들어온다. 카드와 같은 것을 크게
 * 보여주고, 그 사람의 데모데이 팀과 게시판에 남긴 글을 붙인다.
 *
 * 승인된 학회원만 본다. 여기 나오는 메일과 학과는 학회원끼리만 보는 값이다.
 */
export default function PersonPage() {
  const router = useRouter();
  const { session, profile, loading, isApproved } = useAuth();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;

  // undefined: 읽는 중. null: 없는 사람.
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [posts, setPosts] = useState<PostListItem[] | null>(null);

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  useEffect(() => {
    if (!isApproved || !id) return;
    let alive = true;
    setMember(undefined);
    setPosts(null);

    loadMember(id)
      .then((m) => {
        if (alive) setMember(m);
      })
      .catch(() => {
        if (alive) setMember(null);
      });

    /*
       글은 게시판 목록과 같은 조회로 받아 여기서 그 사람 것만 고른다. 글쓴이로
       거르는 조회를 따로 만들지 않았다 - 최근 글 백 개 안에서 찾는 것이라
       아주 오래된 글은 빠질 수 있고, 그래서 제목을 "최근 글" 이라고 단다.
    */
    fetchPosts(null, 100)
      .then((rows) => {
        if (alive) setPosts(rows.filter((p) => p.author_id === id).slice(0, 10));
      })
      .catch(() => {
        if (alive) setPosts([]);
      });

    return () => {
      alive = false;
    };
  }, [isApproved, id]);

  const title = member ? `${member.name} | NEXT` : "학회원 | NEXT";

  return (
    <S.Page>
      <Head>
        <title>{title}</title>
      </Head>

      <Link href="/members" passHref legacyBehavior>
        <S.Back>
          <ArrowLeft size={16} weight="bold" />
          게시판
        </S.Back>
      </Link>

      {loading || !session ? (
        <Loading />
      ) : !isApproved ? (
        <S.Note>승인된 학회원만 볼 수 있는 화면입니다.</S.Note>
      ) : member === undefined ? (
        <Loading />
      ) : member === null ? (
        <S.Note>찾을 수 없는 학회원입니다. 아직 승인되지 않았거나 주소가 잘못되었을 수 있습니다.</S.Note>
      ) : (
        <>
          <S.Hero>
            <Face id={member.id} name={member.name} src={member.avatarUrl} size={88} />
            <div style={{ minWidth: 0 }}>
              <S.HeroName>{member.name}</S.HeroName>
              {member.label && <S.HeroLabel>{member.label}</S.HeroLabel>}
            </div>
          </S.Hero>

          <S.SectionHead>
            정보 <span>학회원끼리만 보는 내용입니다</span>
          </S.SectionHead>
          {member.department && (
            <S.Row>
              <span>학과</span>
              <b>{member.department}</b>
            </S.Row>
          )}
          {member.email && (
            <S.Row>
              <span>메일</span>
              <b>{member.email}</b>
              <CopyButton text={member.email} />
            </S.Row>
          )}
          {!member.department && !member.email && (
            <S.Note>학과와 메일은 아직 볼 수 없습니다.</S.Note>
          )}
          {profile?.id === member.id && (
            <Link href="/members?view=me" passHref legacyBehavior>
              <S.RowLink>
                <span>
                  <b>내 정보 고치기</b>
                  <small>이름, 학과, 비밀번호는 내 정보에서 바꿉니다</small>
                </span>
                <span>내 정보</span>
              </S.RowLink>
            </Link>
          )}

          {member.team && (
            <S.Section>
              <S.SectionHead>데모데이</S.SectionHead>
              <Link href={`/members/demoday/teams/${member.team.number}`} passHref legacyBehavior>
                <S.RowLink>
                  <span>
                    <b>{member.team.name}</b>
                    <small>{member.team.isLead ? "팀장" : "팀원"}</small>
                  </span>
                  <span>팀 화면</span>
                </S.RowLink>
              </Link>
            </S.Section>
          )}

          {posts && posts.length > 0 && (
            <S.Section>
              <S.SectionHead>
                최근 글 <span>게시판에 남긴 글</span>
              </S.SectionHead>
              {posts.map((p) => (
                <Link key={p.id} href={`/members/${p.id}`} passHref legacyBehavior>
                  <S.RowLink>
                    <span>
                      <b>{p.title}</b>
                      <small>{p.board_name}</small>
                    </span>
                    <span>{whenText(p.created_at)}</span>
                  </S.RowLink>
                </Link>
              ))}
            </S.Section>
          )}
        </>
      )}
    </S.Page>
  );
}

PersonPage.getLayout = (page: React.ReactElement) => <MembersLayout>{page}</MembersLayout>;

/** 실제와 같은 자리에 놓이는 자리 표시. 얼굴, 이름, 정보 두 줄. */
function Loading() {
  return (
    <div aria-busy="true">
      <S.Hero>
        <S.Skeleton $w="88px" $h={88} style={{ borderRadius: 24 }} />
        <div style={{ flex: 1 }}>
          <S.Skeleton $w="180px" $h={34} />
          <S.Skeleton $w="120px" $h={14} style={{ marginTop: 12 }} />
        </div>
      </S.Hero>
      <S.Skeleton $w="64px" $h={15} />
      <S.Skeleton $w="100%" $h={15} style={{ marginTop: 32 }} />
      <S.Skeleton $w="72%" $h={15} style={{ marginTop: 26 }} />
    </div>
  );
}
