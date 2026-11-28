// 사이트 메뉴 정의 — 상단 메뉴, 모바일 전체 메뉴·탭 바, 푸터가 함께 쓴다.

export interface NavItem {
  label: string;
  href: string;
  // 현재 메뉴 표시(aria-current)에 쓰는 경로
  path: string;
}

export const MAIN_NAV: NavItem[] = [
  { label: "센터소개", href: "/about", path: "/about" },
  { label: "프로그램", href: "/programs", path: "/programs" },
  { label: "입주기업", href: "/companies", path: "/companies" },
  { label: "소식", href: "/news", path: "/news" },
  { label: "문의", href: "/contact", path: "/contact" },
];

export const EXTRA_NAV: NavItem[] = [{ label: "협력기관", href: "/about#partners", path: "/about#partners" }];

export function isCurrent(pathname: string, path: string) {
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(path + "/");
}

export const CENTER = {
  name: "성북구 중장년 기술창업센터",
  tagline: "경력과 경험이 새로운 비즈니스가 되는 공간",
  address: "서울특별시 성북구 화랑로 211 성북구벤처창업지원센터 B104·B105",
  addressShort: "서울특별시 성북구 화랑로 211",
  room: "성북구벤처창업지원센터 B104·B105",
  transit: ["6호선 상월곡역 2번 출구", "6호선 돌곶이역 1번 출구 (도보 5분)"],
  bus: ["1111번, 163번, 120번", "새석관시장 하차 (도보 3분)"],
  phone: "02-941-7257",
  email: "senior@hansung.ac.kr",
  since: "2014년 6월 1일 개소",
  mapUrl: "https://map.naver.com/p/search/서울특별시%20성북구%20화랑로%20211",
};
