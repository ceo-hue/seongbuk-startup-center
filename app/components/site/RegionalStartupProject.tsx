const AGENCIES = [
  {
    name: "중소벤처기업부",
    logo: "mss.png",
    href: "https://www.mss.go.kr/site/smba/ex/bbs/View.do?bcIdx=1064197&cbIdx=310&parentSeq=1064197",
  },
  {
    name: "창업진흥원",
    logo: "kised.png",
    href: "https://www.kised.or.kr/board.es?act=view&bid=0004&list_no=4398&mid=a10301000000&nPage=1",
  },
  {
    name: "한국창업보육협회",
    logo: "kobia.png",
    href: "http://www.kobia.or.kr/kobia/kolocal.do",
  },
  {
    name: "성북구청",
    logo: "seongbuk.png",
    href: "https://www.sb.go.kr/www/index.do",
  },
  {
    name: "한성대학교",
    logo: "hansung.png",
    href: "https://hansung.ac.kr/rnd/4441/subview.do",
  },
] as const;

export function RegionalStartupProject() {
  return (
    <section className="sb-sec sb-regional-project" id="regional-startup" aria-labelledby="regional-startup-title">
      <div className="sb-sechead">
        <h2 id="regional-startup-title">성북구 중장년 기술창업센터는 중소벤처기업부의 지역창업특화지원사업입니다.</h2>
      </div>
      <p className="sb-regional-summary">
        지역의 1인 창조기업과 중장년 창업자를 지원하는 중소벤처기업부 사업입니다.
        성북구 중장년 기술창업센터는 기술창업을 준비하는 중장년과 초기 창업기업에 입주공간, 창업교육, 전문가 멘토링과 교류 기회를 제공합니다.
      </p>
      <ol className="sb-regional-agencies" aria-label="사업 참여기관">
        {AGENCIES.map((agency) => (
          <li key={agency.logo}>
            <a href={agency.href} target="_blank" rel="noopener noreferrer">
              <span className="sb-regional-logo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/brand/regional-startup/${agency.logo}`} alt="" loading="lazy" />
              </span>
              <strong>{agency.name}</strong>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
