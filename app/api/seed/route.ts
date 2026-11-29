import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { devOnly, requireAdmin } from "@/lib/guards";

// POST: 데이터베이스 시드 — 공지·기업·프로그램·협력기관을 모두 지우고 샘플로 채운다.
// 운영 환경에서는 없는 주소처럼 막고(404), 개발 환경에서도 관리자만 실행할 수 있다.
export async function POST(request: NextRequest) {
  const blocked = devOnly() ?? (await requireAdmin(request));
  if (blocked) return blocked;
  try {
    // 기존 데이터
    const programCards = [
      {
        title: "기초 창업 이해 과정",
        desc: "중장년 예비창업자를 위한 아이템 발굴, 시장 이해, 비즈니스 모델 기초까지 단계별로 안내하는 입문형 프로그램입니다.",
        gradient: "linear-gradient(145deg, #7AB8FF40, #FF8DB240)",
      },
      {
        title: "기술·디지털 전환 과정",
        desc: "AI, 디지털 전환, 기술창업에 특화된 교육을 통해 기존 경력과 기술을 연결해 새로운 비즈니스 기회를 설계합니다.",
        gradient: "linear-gradient(145deg, #FFC77840, #8AFFC740)",
      },
      {
        title: "멘토링·코칭 프로그램",
        desc: "전문 멘토와 1:1 또는 소규모 코칭을 통해 사업계획서, 피칭, 실행 전략까지 실전형 피드백을 제공합니다.",
        gradient: "linear-gradient(145deg, #B788FF40, #78FFE340)",
      },
      {
        title: "네트워크 & 밋업",
        desc: "투자사, 협력기관, 선배 창업자와의 연결을 통해 실질적인 파트너십과 확장 기회를 만들어 가는 네트워크 프로그램입니다.",
        gradient: "linear-gradient(145deg, #FF7A7A40, #7AE0FF40)",
      },
    ];

    const residentCompanies = [
      {
        name: "입주기업 A",
        tag: "제조·기술",
        desc: "기존 제조 경험을 기반으로 스마트팩토리 솔루션을 개발하며, 센터의 기술·멘토링 지원을 통해 고도화를 진행 중입니다.",
        detailedDesc:
          "30년간 제조업에 종사한 대표가 4차 산업혁명 시대에 맞춰 스마트팩토리 솔루션 개발에 도전했습니다. 센터의 기술 멘토링과 디지털 전환 교육을 통해 IoT 센서 기반 생산 모니터링 시스템을 개발하고 있으며, 중소 제조사를 대상으로 시범 사업을 진행하고 있습니다.",
        year: "2024년 입주",
        achievements: JSON.stringify([
          "스마트팩토리 IoT 플랫폼 프로토타입 개발",
          "중소기업청 기술개발사업 선정",
          "제조사 3곳과 MOU 체결",
          "특허 출원 1건 진행 중",
        ]),
        website: "www.company-a.com",
      },
      {
        name: "입주기업 B",
        tag: "서비스·플랫폼",
        desc: "중장년의 경력 전환을 돕는 O2O 플랫폼으로, 교육 프로그램과 네트워크를 활용해 초기 시장을 검증하고 있습니다.",
        detailedDesc:
          "중장년 재취업 및 경력 전환의 어려움을 직접 겪은 대표가 만든 O2O 매칭 플랫폼입니다. 센터의 창업 교육과 네트워킹 프로그램을 통해 초기 고객을 확보하고, 중장년 전문 인력풀과 기업을 연결하는 서비스를 운영하고 있습니다.",
        year: "2023년 입주",
        achievements: JSON.stringify([
          "누적 회원 1,200명 달성",
          "기업 파트너사 50개 확보",
          "월평균 매칭 건수 80건",
          "시리즈 A 투자 유치 준비 중",
        ]),
        website: "www.company-b.com",
      },
      {
        name: "졸업기업 C",
        tag: "성장 사례",
        desc: "센터 입주 후 3년간 매출과 고용을 확대하며, 투자 유치와 외부 보육공간으로 확장한 대표 졸업 사례입니다.",
        detailedDesc:
          "2021년 센터에 입주하여 3년간 집중 성장을 이룬 대표적인 졸업 사례입니다. 건강기능식품 유통 플랫폼으로 시작해 센터의 멘토링, 투자 연계, 판로 지원 등을 통해 급속도로 성장했으며, 현재는 독립 사무실로 이전하여 사업을 확장하고 있습니다.",
        year: "2021년 입주 → 2024년 졸업",
        achievements: JSON.stringify([
          "연매출 30억 원 달성",
          "임직원 15명으로 확대",
          "시리즈 A 투자 20억 원 유치",
          "온라인몰 및 오프라인 매장 3곳 운영",
          "성북구 우수 창업기업 선정",
        ]),
        website: "www.company-c.com",
      },
    ];

    const notices = [
      {
        title: "2025년 상반기 중장년 기술창업 교육 모집 공고",
        date: "2025.03.10",
        category: "교육모집",
        author: "성북구 중장년 기술창업센터",
        views: 342,
        content: `2025년 상반기 중장년 기술창업 교육 프로그램 참가자를 모집합니다.

📌 모집 개요
- 모집 대상: 만 40세 이상 예비 창업자 및 초기 창업자
- 모집 인원: 30명 (선착순)
- 교육 기간: 2025년 4월 1일 ~ 5월 31일 (총 8주)
- 교육 시간: 매주 화, 목 14:00~17:00
- 교육 장소: 성북구 중장년 기술창업센터 교육장

📌 교육 내용
1주차: 창업 아이템 발굴 및 시장 분석
2주차: 비즈니스 모델 설계
3~4주차: 기술 기반 제품/서비스 개발
5~6주차: 마케팅 및 고객 확보 전략
7주차: 투자 유치 및 재무 관리
8주차: 사업계획서 작성 및 최종 발표

📌 교육 혜택
- 전문 멘토 1:1 매칭
- 센터 입주 우선권 제공
- 창업 지원금 신청 기회
- 우수 수료자 인큐베이팅 지원

📌 신청 방법
센터 홈페이지 또는 방문 접수
문의: 02-000-0000

많은 관심과 참여 부탁드립니다.`,
      },
      {
        title: "입주기업 모집 안내 – 성북구 중장년 기술창업센터",
        date: "2025.02.28",
        category: "입주모집",
        author: "성북구 중장년 기술창업센터",
        views: 521,
        content: `성북구 중장년 기술창업센터 입주기업을 모집합니다.

📌 모집 대상
- 만 40세 이상 대표자가 운영하는 기술 기반 스타트업
- 창업 3년 이내 초기 기업
- 기술 혁신성 및 성장 가능성이 있는 기업

📌 입주 혜택
✓ 독립 사무 공간 제공 (1년간 무상)
✓ 회의실, 세미나실 등 공용 공간 이용
✓ 전문 멘토링 및 컨설팅 지원
✓ 투자 연계 및 판로 개척 지원
✓ 각종 창업 지원 사업 우선 추천
✓ 네트워킹 및 교육 프로그램 참여

📌 입주 기간
- 최초 1년 (심사 후 최대 2년 연장 가능)

📌 선정 절차
1. 서류 접수 (~ 3월 20일)
2. 1차 서류 심사 (3월 21일 ~ 25일)
3. 2차 발표 심사 (3월 28일)
4. 최종 선정 발표 (4월 1일)
5. 입주 계약 및 입주 (4월 8일)

📌 제출 서류
- 입주 신청서
- 사업자등록증 사본
- 사업계획서
- 대표자 이력서

📌 신청 및 문의
- 이메일: sssc@hs.ac.kr
- 전화: 02-000-0000
- 방문 접수 가능

여러분의 도전을 응원합니다!`,
      },
      {
        title: "IP 디딤돌 특화 교육 수료 및 후속 프로그램 안내",
        date: "2025.01.15",
        category: "교육안내",
        author: "성북구 중장년 기술창업센터",
        views: 198,
        content: `IP 디딤돌 특화 교육 과정을 성공적으로 수료하신 것을 축하드립니다!

📌 수료 현황
- 교육 기간: 2024년 11월 ~ 2025년 1월
- 참여 인원: 25명
- 수료 인원: 23명
- 수료율: 92%

📌 교육 성과
✓ 특허 출원: 5건
✓ 상표 등록: 8건
✓ 디자인 등록: 3건
✓ 기술 이전 상담: 12건

📌 우수 수료자 특전
- 특허 출원 비용 50% 지원
- 전문 변리사 1:1 컨설팅 (3회)
- 후속 심화 교육 무료 참여

📌 후속 프로그램 안내

[IP 활용 심화 과정]
- 일정: 2025년 2월 10일 ~ 3월 15일
- 내용: 지식재산권 활용 전략, 기술 사업화, 라이센싱 등
- 신청: 선착순 15명

[IP 보호 실무 워크숍]
- 일정: 2025년 2월 22일 (목) 14:00~17:00
- 내용: 특허 침해 대응, 분쟁 해결 사례
- 신청: 수료자 전원 참여 가능

📌 수료증 수령
- 일시: 2025년 1월 20일 (월) ~ 24일 (금)
- 장소: 센터 2층 사무실
- 방문 수령 또는 우편 발송 가능

앞으로도 센터의 다양한 프로그램에 많은 관심과 참여 부탁드립니다.`,
      },
    ];

    const partners = [
      "한성대학교 산학협력단",
      "성북구청",
      "서울신용보증재단",
      "서울지식재산센터",
      "노사발전재단",
      "50플러스 재단",
    ];

    // 기존 데이터 삭제
    await prisma.partner.deleteMany();
    await prisma.notice.deleteMany();
    await prisma.company.deleteMany();
    await prisma.program.deleteMany();

    // 프로그램 생성
    for (const program of programCards) {
      await prisma.program.create({
        data: program,
      });
    }

    // 입주기업 생성
    for (const company of residentCompanies) {
      await prisma.company.create({
        data: company,
      });
    }

    // 공지사항 생성
    for (const notice of notices) {
      await prisma.notice.create({
        data: notice,
      });
    }

    // 협력기관 생성
    for (const partnerName of partners) {
      await prisma.partner.create({
        data: { name: partnerName },
      });
    }

    return NextResponse.json({
      message: "데이터베이스 시드가 완료되었습니다.",
      data: {
        programs: programCards.length,
        companies: residentCompanies.length,
        notices: notices.length,
        partners: partners.length,
      },
    });
  } catch (error) {
    console.error("Error seeding database:", error);
    return NextResponse.json(
      { error: "데이터베이스 시드에 실패했습니다." },
      { status: 500 }
    );
  }
}
