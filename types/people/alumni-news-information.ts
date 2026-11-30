import { StaticImageData } from 'next/image';

export interface ALUMNI_NEWS_INFORMATION_TYPE {
    //typescript에서 item의 타입을 지정하는데 사용된다. 각 요소가 가진 속성을 정확히 타입 체킹 가능하다.
    gen: number;
    // occupation: string;
    thumbnailImgSrc: string;
    comment: string;
    url: string;
    name: string;
    /**
     * 인터뷰가 없는 알럼나이에게만 적는다. 이때 url 은 인스타그램 게시물이 아니라
     * 그 사람의 회사 홈페이지이고, comment 는 한 말이 아니라 하는 일이다.
     */
    link?: 'company';
}
