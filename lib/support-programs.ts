export const RESIDENCY_NOTICES_HREF = `/news?tag=${encodeURIComponent("입주 모집")}`;

export const SUPPORT_PROGRAMS = [
  {
    id: "office-space",
    title: "입주 사무 공간 지원",
    summary: "선정된 입주기업에 사업을 운영할 수 있는 사무 공간을 제공합니다.",
    audience: "센터 입주기업 모집 공고에 신청해 선정된 기업",
    topics: [
      "센터 입주실의 업무 좌석과 공용 회의실 이용",
      "입주 기간, 연장 기준과 이용 조건은 입주기업 모집 공고에서 확인",
    ],
    art: "residency",
  },
  {
    id: "startup-education",
    title: "창업교육",
    summary: "중장년의 경력과 아이디어를 바탕으로 사업 방향을 정하고, 창업에 필요한 준비를 돕습니다.",
    audience: "중장년 예비창업자 중심. 일부 교육은 입주기업 등도 참여할 수 있습니다.",
    topics: [
      "생성형 AI를 활용한 사업계획서 작성과 비즈니스 모델 설계",
      "창업자금과 신용보증 제도 안내",
      "투자유치 준비와 벤처기업 확인 절차",
    ],
    art: "rings",
  },
  {
    id: "vibe-coding-and-ip",
    title: "바이브 코딩·지식재산 특화 지원",
    summary: "생성형 AI로 아이디어를 시제품으로 구현하고, 기술과 아이디어를 보호하는 방법을 배웁니다.",
    audience: "센터 입주·졸업기업 중심. 세부 자격은 과정별 공고에서 확인할 수 있습니다.",
    topics: [
      "바이브 코딩으로 초기 제품(MVP)을 만들고 시장 반응 확인",
      "특허 등 지식재산권을 확보해 사업화에 활용하는 방법",
    ],
    art: "bars",
  },
  {
    id: "commercialization",
    title: "선택형 사업화 지원",
    summary: "선정된 기업이 제품 개발과 판로 개척에 필요한 분야를 선택하면 관련 비용을 지원합니다.",
    audience: "센터 입주기업과 해당 연도 졸업기업 중 공고를 통해 선정된 기업",
    topics: [
      "시제품 제작, 제품 디자인과 브랜드 개발",
      "홍보·마케팅, 시장 조사와 전시회 참가",
      "지식재산권 취득에 필요한 비용",
    ],
    art: "steps",
  },
  {
    id: "network-and-investment",
    title: "기업 교류·투자 연계",
    summary: "창업기업과 협업 기회를 찾고, 투자자에게 사업을 소개해 피드백을 받을 수 있도록 돕습니다.",
    audience: "센터 입주·졸업기업 중심. 행사에 따라 참여 대상이 달라집니다.",
    topics: [
      "입주·졸업기업 간담회와 창업클럽을 통한 기업 교류",
      "성과공유회와 유관기관 공동 행사",
      "투자사와의 만남 및 투자유치 상담",
    ],
    art: "dots",
  },
  {
    id: "expert-mentoring",
    title: "맞춤형 전문가 멘토링",
    summary: "기업이 겪는 어려움에 맞춰 관련 분야 전문가를 연결하고 해결 방안을 함께 찾습니다.",
    audience: "센터 입주·졸업기업",
    topics: [
      "분야별 전문가와 일대일 또는 그룹 멘토링",
      "사업계획, 정부 지원사업, 홍보·마케팅, 지식재산, 투자, 세무·회계 자문",
    ],
    art: "arch",
  },
] as const;
