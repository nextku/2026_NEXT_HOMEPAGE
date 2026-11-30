import * as S from 'styles/components/cardnews/style';
import Image from 'next/image';
import React from 'react';

import { ALUMNI_NEWS_INFORMATION } from 'constants/alumni-news';
import { ALUMNI_NEWS_INFORMATION_TYPE } from 'types/people/alumni-news-information';

/*
 * 넓은 화면에서는 인스타그램 게시물을 작은 창으로 띄운다. 보던 페이지를 떠나지
 * 않고 인터뷰만 보고 닫을 수 있다. 좁은 화면에는 창을 띄울 자리가 없으므로
 * 링크가 하던 대로 그 게시물로 간다.
 *
 * 카드는 <a href> 다. 전에는 클릭 이벤트만 달린 div 여서, 화면 폭을 잰 뒤에야
 * 그려졌고 검색엔진은 어느 게시물로 이어지는지 알 수 없었다.
 */
function openInPopup(event: React.MouseEvent<HTMLAnchorElement>, url: string) {
    // 새 탭으로 열려는 클릭(⌘·Ctrl·가운데 버튼)은 브라우저에 맡긴다.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    if (!window.matchMedia('(min-width: 821px)').matches) return;

    const width = 600;
    const height = 800;
    const left = window.innerWidth / 2 - width / 2;
    const top = window.innerHeight / 2 - height / 2;
    const popup = window.open(
        url,
        'InstagramPopup',
        `width=${width}, height=${height}, left=${left}, top=${top}`
    );

    // 창이 막히면 링크가 그대로 동작하게 둔다.
    if (popup) event.preventDefault();
}

const Cardnews = () => {
    return (
        <S.Container2 className="mount">
            {ALUMNI_NEWS_INFORMATION.map((item: ALUMNI_NEWS_INFORMATION_TYPE) => {
                /*
                 * 인터뷰가 없는 알럼나이는 회사 홈페이지로 간다. 인스타그램 게시물이
                 * 아니므로 작은 창에 띄우지 않고 새 탭으로 연다.
                 */
                const company = item.link === 'company';

                return (
                    <S.CardDiv
                        as="a"
                        key={item.url}
                        href={item.url}
                        rel="noopener noreferrer"
                        target={company ? '_blank' : undefined}
                        aria-label={
                            company
                                ? `${item.gen}기 ${item.name}, ${item.comment}. 회사 홈페이지 열기`
                                : `${item.gen}기 ${item.name} 인터뷰 인스타그램에서 보기`
                        }
                        onClick={
                            company
                                ? undefined
                                : (event: React.MouseEvent<HTMLAnchorElement>) =>
                                      openInPopup(event, item.url)
                        }
                    >
                        <S.ThumbnailImgDiv>
                            {item.thumbnailImgSrc ? (
                                <Image
                                    src={item.thumbnailImgSrc}
                                    alt=""
                                    fill
                                    sizes="(max-width: 700px) 100vw, 380px"
                                    style={{ objectFit: 'cover' }}
                                />
                            ) : null}
                            {/* 이 카드가 어디로 나가는지 알리는 표시 */}
                            <S.InstaHint aria-hidden="true">
                                {company ? (
                                    '홈페이지 보기'
                                ) : (
                                    <>
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.9"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <rect x="3" y="3" width="18" height="18" rx="5" />
                                            <circle cx="12" cy="12" r="3.8" />
                                            <path d="M17.3 6.8v.01" />
                                        </svg>
                                        인터뷰 보기
                                    </>
                                )}
                            </S.InstaHint>
                        </S.ThumbnailImgDiv>

                        <S.CardMeta>
                            {`${item.gen}기`}
                            <span aria-hidden="true">·</span>
                            <b>{item.name}</b>
                        </S.CardMeta>
                        <S.CommentDiv>{item.comment}</S.CommentDiv>
                    </S.CardDiv>
                );
            })}
        </S.Container2>
    );
};

export default Cardnews;
