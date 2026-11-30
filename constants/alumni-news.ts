import { ALUMNI_NEWS_INFORMATION_TYPE } from './../types/people/alumni-news-information';

export const GENERATIONS = {
    ONE: 1,
    TWO: 2,
    THREE: 3,
    FOUR: 4,
    FIVE: 5,
    SIX: 6,
    SEVEN: 7,
    EIGHT: 8,
    NINE: 9,
    TEN: 10,
    ELEVEN: 11,
    TWELVE: 12,
    THIRTEEN: 13,
};

// 미사용
// export enum OCCUPATIONS {
//     DEVELOPER = '개발자',
//     ENTREPRENEUR = '창업가',
//     PM = 'PM',
//     CONSULTANT = '컨설턴트',
// }

/*
 * 순서는 기수나 게시일이 아니라 눈에 띄는 정도다.
 * 창업 기업의 기업가치·인지도가 큰 순 → 재직 기업의 인지도 → 초기 단계 팀.
 * 새 인터뷰는 맨 뒤에 붙이지 말고 이 기준에 맞는 자리에 끼워 넣는다.
 */
export const ALUMNI_NEWS_INFORMATION: ALUMNI_NEWS_INFORMATION_TYPE[] = [
    {
        gen: GENERATIONS.TWELVE,
        thumbnailImgSrc: '/images/alumni/cardnews/임도현.png',
        comment: '창업의 꿈을 현실로 만든 인연과 혁신의 장',
        url: 'https://www.instagram.com/p/DbipMweE323/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '임도현',
    },
    {
        gen: GENERATIONS.FOUR,
        thumbnailImgSrc: '/images/alumni/cardnews/조동근.png',
        comment: '아이디어를 현실로 구현하는 크리에이티브 허브',
        url: 'https://www.instagram.com/p/DUQBbKDAdf5/',
        name: '조동근',
    },
    {
        // 인터뷰는 없다. 카드를 누르면 회사 홈페이지로 간다.
        // 사진은 10기 명단의 프로필 사진에 회사 로고를 붙여 만든 것이다. 본인에게 받은 사진이 생기면 파일만 바꾼다.
        gen: GENERATIONS.TEN,
        thumbnailImgSrc: '/images/alumni/cardnews/김하경.jpg',
        comment: '초기 스타트업 투자사 지디벤처스(ZDVC) 대표',
        url: 'https://zd.vc',
        name: '김하경',
        link: 'company',
    },
    {
        // 인터뷰는 없다. 카드를 누르면 테르밋의 서비스(크리에이지) 홈페이지로 간다.
        // 사진은 본인 프로필 사진에 회사 로고를 붙여 만든 것이다.
        gen: GENERATIONS.NINE,
        thumbnailImgSrc: '/images/alumni/cardnews/김지성.jpg',
        comment: 'AI 커머스 스타트업 테르밋(Thermit) 대표',
        url: 'https://creazy.app',
        name: '김지성',
        link: 'company',
    },
    {
        // 인터뷰는 없다. 카드를 누르면 바카티오 홈페이지로 간다. 9기로 활동했고 10기 운영진을 했다.
        gen: GENERATIONS.NINE,
        thumbnailImgSrc: '/images/alumni/cardnews/서인재.jpg',
        comment: '숙박 솔루션 스타트업 바카티오(Vacatio) 창립 멤버',
        url: 'https://vacatio.us',
        name: '서인재',
        link: 'company',
    },
    {
        // 인터뷰는 없다. 카드를 누르면 대봉유통 홈페이지로 간다.
        gen: GENERATIONS.TEN,
        thumbnailImgSrc: '/images/alumni/cardnews/백민기.jpg',
        comment: '농산물 중개 플랫폼 대봉유통 CTO',
        url: 'https://www.daebong.net',
        name: '백민기',
        link: 'company',
    },
    {
        gen: GENERATIONS.SIX,
        thumbnailImgSrc: '/images/alumni/cardnews/유현재.png',
        comment: '미래를 함께 설계하는 최고의 인재풀',
        url: 'https://www.instagram.com/p/DFmnzw6hHvC/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '유현재',
    },
    {
        gen: GENERATIONS.SEVEN,
        thumbnailImgSrc: '/images/alumni/cardnews/최주원.png',
        comment: '창업을 결심하게 된 든든한 발판',
        url: 'https://www.instagram.com/p/DFmnxRwBdaH/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '최주원',
    },
    {
        gen: GENERATIONS.THIRTEEN,
        thumbnailImgSrc: '/images/alumni/cardnews/배상일.png',
        comment: 'NEXT는 나만의 답으로 세상을 바꾸는 인재들의 모임',
        url: 'https://www.instagram.com/p/DUQaxMsARRe/',
        name: '배상일',
    },
    {
        gen: GENERATIONS.EIGHT,
        thumbnailImgSrc: '/images/alumni/cardnews/류지현.png',
        comment: 'NEXT는 새로운 도약을 위한 디딤돌',
        url: 'https://www.instagram.com/p/DFmn1B7hOB_/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '류지현',
    },
    {
        gen: GENERATIONS.THREE,
        thumbnailImgSrc: '/images/alumni/cardnews/이강희.png',
        comment: '주체적인 삶의 방향성을 가르쳐준 곳',
        url: 'https://www.instagram.com/p/DFmoZbdBFWO/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '이강희',
    },
    {
        gen: GENERATIONS.EIGHT,
        thumbnailImgSrc: '/images/alumni/cardnews/김범진.png',
        comment: '창업이라는 막연한 꿈이 개발이라는 실천의 기회로',
        url: 'https://www.instagram.com/p/DFmoNsJBcwo/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '김범진',
    },
    {
        gen: GENERATIONS.TWO,
        thumbnailImgSrc: '/images/alumni/cardnews/최예빈.png',
        comment: 'NEXT는 스스로의 가능성을 확장하는 곳',
        url: 'https://www.instagram.com/p/DFmoRvvhX5_/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '최예빈',
    },
    {
        gen: GENERATIONS.THIRTEEN,
        thumbnailImgSrc: '/images/alumni/cardnews/홍지우.png',
        comment: '창업을 행동으로 옮기게 해준 시작점',
        url: 'https://www.instagram.com/p/DUQB5O6AaEf/',
        name: '홍지우',
    },
    {
        gen: GENERATIONS.THIRTEEN,
        thumbnailImgSrc: '/images/alumni/cardnews/김재완.png',
        comment: '더 큰 꿈을 향해 나아가는 도약의 발판',
        url: 'https://www.instagram.com/p/DUQBvUxgS0Z/',
        name: '김재완',
    },
    {
        gen: GENERATIONS.ELEVEN,
        thumbnailImgSrc: '/images/alumni/cardnews/최성호.png',
        comment: '도전과 성장으로 빛난 창업 여정의 출발점',
        url: 'https://www.instagram.com/p/DFmoGOfhEPm/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '최성호',
    },
    {
        gen: GENERATIONS.TWELVE,
        thumbnailImgSrc: '/images/alumni/cardnews/김정현.png',
        comment: 'NEXT는 폭발적 성장을 위한 로켓',
        url: 'https://www.instagram.com/p/DFmn2QqhfBp/?utm_source=ig_web_copy_link&igsh=MzRlODBiNWFlZA==',
        name: '김정현',
    },
];
