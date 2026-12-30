import type { StaticImageData } from "next/image";
import ailo from "public/images/startups/ailo.png";
import chunmyung from "public/images/startups/chunmyung.png";
import corona from "public/images/startups/corona.png";
import donkey from "public/images/startups/donkey.png";
import dreamary from "public/images/startups/dreamary.png";
import gochin from "public/images/startups/gochin.png";
import hau from "public/images/startups/hau.png";
import jocoding from "public/images/startups/jocoding.png";
import mask from "public/images/startups/mask.png";
import mesher from "public/images/startups/mesher.png";
import sugang from "public/images/startups/sugang.png";
import taling from "public/images/startups/taling.png";
import yeongoring from "public/images/startups/yeongoring.png";
import zd from "public/images/startups/zd.png";
import timebomb from "public/images/startups/timebomb.png";
import petmorning from "public/images/startups/petmorning.jpg";
import au from "public/images/startups/au.png";
import abovetech from "public/images/startups/abovetech.png";
import lucktime from "public/images/startups/lucktime.png";
import loanfra from "public/images/startups/loanfra.svg";
import sume from "public/images/startups/sume.png";
import vacatio from "public/images/startups/vacatio.png";
import daebong from "public/images/startups/daebong.png";
// 아래 둘은 파트너 로고로 이미 받아 둔 파일을 같이 쓴다.
import thermit from "public/images/partners/thermit.svg";
import spacejump from "public/images/partners/spacejump.png";

/*
 * name 은 파일을 가리키는 이름이고 label 은 로고 아래에 적히는 이름이다.
 * 아이콘만 있는 로고가 여럿이라 이름을 글자로 함께 적는다.
 *
 * fact 는 투자나 성과 한 줄, article 은 그 근거가 되는 기사다.
 * 기사나 연혁(constants/about.ts)에서 확인한 것만 적는다. 확인하지 못한 곳은
 * 이름만 둔다. 이용자 수처럼 우리 자료에만 있는 숫자는 적지 않는다.
 * 순서는 fact 가 있는 회사, 제품, 이름만 있는 곳이다.
 */
export type Startup = {
    name: string;
    label: string;
    src: StaticImageData;
    fact?: string;
    article?: { press: string; date: string; url: string };
    /** 기사 대신 거는 제품 사이트. label 은 화면에 보이는 주소다. */
    site?: { label: string; url: string };
};

export const Startups: Startup[] = [
    {
        // 국내 기사에는 회사 이름이 "숨랩스" 로 나온다.
        name: "sume", label: "Sume", src: sume,
        fact: "프리시드 투자 유치, 기업가치 200억 원 이상",
        article: { press: "벤처스퀘어", date: "2026.8", url: "https://www.venturesquare.net/1108299/" },
    },
    {
        name: "vacatio", label: "바카티오", src: vacatio,
        fact: "시리즈A 60억 원, 라구나인베스트먼트 주도",
        article: { press: "유니콘팩토리", date: "2024.10", url: "https://www.unicornfactory.co.kr/article/2024102309415733026" },
    },
    {
        name: "thermit", label: "테르밋", src: thermit,
        fact: "매쉬업벤처스 시드 투자",
        article: { press: "벤처스퀘어", date: "2026.11", url: "https://www.venturesquare.net/1125512" },
    },
    {
        name: "spacejump", label: "스페이스점프", src: spacejump,
        fact: "중소벤처기업부 TIPS 선정",
        article: { press: "뉴스핌", date: "2026.8", url: "https://www.newspim.com/news/view/20260810000123" },
    },
    {
        name: "ailo", label: "아일로", src: ailo,
        fact: "디지털 굿즈 플랫폼 하플, 포스텍홀딩스 시드 투자",
        article: { press: "한경잡앤조이", date: "2023.7", url: "https://plus.hankyung.com/apps/newsinside.view?aid=202307312951d&sns=y" },
    },
    {
        name: "chunmyung", label: "천명", src: chunmyung,
        fact: "시리즈A 50억 원, 알토스벤처스 주도",
        article: { press: "MTN", date: "2022.4", url: "https://news.mtn.co.kr/news-detail/2022041909412085412" },
    },
    {
        name: "taling", label: "탈잉", src: taling,
        fact: "시리즈B 147억 원, 누적 투자 190억 원",
        article: { press: "벤처스퀘어", date: "2021.2", url: "https://venturesquare.net/824273/" },
    },
    {
        name: "abovetech", label: "어보브테크", src: abovetech,
        fact: "7기 최주원 공동대표, 크릿벤처스USA 시드 투자",
        article: { press: "벤처스퀘어", date: "2025.7", url: "https://www.venturesquare.net/993234" },
    },
    {
        name: "mesher", label: "메셔", src: mesher,
        fact: "이더리움 샌프란시스코 2022 해커톤 공동 우승",
        article: { press: "테크42", date: "2022.11", url: "https://www.tech42.co.kr/?p=60665" },
    },
    {
        // TIPS 는 벤처스퀘어 947526(2024.11) 에서 확인했다.
        name: "loanfra", label: "론프라", src: loanfra,
        fact: "더벤처스 투자, TIPS 선정",
        article: { press: "데이터넷", date: "2024.4", url: "https://www.datanet.co.kr/news/articleView.html?idxno=192770" },
    },
    {
        name: "daebong", label: "대봉유통", src: daebong,
        fact: "매쉬업벤처스와 지디벤처스 시드 투자, TIPS 선정",
        article: { press: "유니콘팩토리", date: "2025.9", url: "https://www.unicornfactory.co.kr/article/2025090109531473666" },
    },
    {
        name: "zd", label: "지디벤처스(ZDVC)", src: zd,
        fact: "1호 펀드 43억 6천만 원 결성, 약 28개사 투자",
        article: { press: "유니콘팩토리", date: "2026.5", url: "https://www.unicornfactory.co.kr/article/2026052608320156314" },
    },
    {
        name: "jocoding", label: "조코딩", src: jocoding,
        fact: "프라이머 크리에이터 펀드의 첫 투자처",
        article: { press: "와우테일", date: "2026.3", url: "https://wowtale.net/2026/03/24/256051/" },
    },
    {
        // 기사는 찾지 못했다. 연혁(2022)에 있는 내용이다.
        name: "hau", label: "하우", src: hau,
        fact: "도전! K-스타트업 2021 왕중왕전 장관상",
    },
    {
        name: "corona", label: "코로나 알리미", src: corona,
        fact: "7기 최주원 등 고려대생 4명이 개발, 실시간 검색어 1위",
        article: { press: "고대신문", date: "2020.3", url: "http://www.kunews.ac.kr/news/articleView.html?idxno=31265" },
    },
    {
        name: "mask", label: "마스크 알리미", src: mask,
        fact: "코로나 알리미 팀이 만든 마스크 재고 안내",
        article: { press: "엑스포츠뉴스", date: "2020.3", url: "https://www.xportsnews.com/article/1250263" },
    },
    {
        // 숫자의 출처는 운영한 학회원(8기)이 GitHub 에 공개한 기록이다. 개인 페이지라 걸지 않는다.
        name: "sugang", label: "수강신청 알리미", src: sugang,
        fact: "과목별 잔여석 안내, 누적 조회 332만 회(2023년 기준)",
    },
    {
        name: "lucktime", label: "lucktime", src: lucktime,
        site: { label: "luckti.me", url: "https://www.luckti.me/" },
    },
    { name: "yeongoring", label: "연고링", src: yeongoring },
    { name: "timebomb", label: "Timebomb", src: timebomb },
    { name: "petmorning", label: "펫모닝", src: petmorning },
    // { name: "donkey", src: donkey },
    // { name: "dreamary", src: dreamary },
    // { name: "gochin", src: gochin },
    // { name: "au", src: au },
];
