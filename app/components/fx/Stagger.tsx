// 글자 순차 등장 (NoraVale "stag" 방식). 화면 읽기 프로그램에는 한 덩어리 문장으로 읽히게
// 실제 문장은 숨김 텍스트로 두고, 움직이는 글자들은 aria-hidden 처리한다.
import React from "react";

export function Stagger({ text, step = 0.028, start = 0.1 }: { text: string; step?: number; start?: number }) {
  let i = 0;
  const lines = text.split("\n");
  return (
    <span className="sb-stagger">
      <span className="sb-sr">{text.replace(/\n/g, " ")}</span>
      <span aria-hidden="true">
        {lines.map((line, li) => (
          <React.Fragment key={li}>
            {li > 0 && <br />}
            {line.split(" ").map((word, wi) => (
              <React.Fragment key={wi}>
                {wi > 0 && " "}
                <span className="w">
                  {Array.from(word).map((ch, ci) => (
                    <span key={ci} className="ch" style={{ ["--dl" as string]: `${(start + i++ * step).toFixed(3)}s` }}>
                      {ch}
                    </span>
                  ))}
                </span>
              </React.Fragment>
            ))}
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}
