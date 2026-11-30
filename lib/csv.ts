// 엑셀에서 바로 열리는 CSV 파일 내려받기 (브라우저 전용). 한글이 깨지지 않도록 UTF-8 BOM을 붙인다.
export type CsvCell = string | number | boolean | null | undefined;

const cell = (v: CsvCell) => {
  const s = v === null || v === undefined ? "" : String(v);
  // 수식으로 해석되는 값(=, +, -, @ 로 시작)은 앞에 '를 붙여 글자로 남긴다
  const safe = /^[=+\-@]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function toCsv(headers: string[], rows: CsvCell[][]): string {
  return [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

export function downloadCsv(filename: string, headers: string[], rows: CsvCell[][]) {
  const blob = new Blob(["﻿" + toCsv(headers, rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 파일 이름에 붙일 오늘 날짜 (YYYYMMDD) */
export const stamp = () => new Date().toLocaleDateString("sv-SE").replaceAll("-", "");
