// 신청 누계 세는 법 — 서버(관리 화면·엑셀)와 브라우저(마이페이지)가 같은 기준을 쓴다.
//   신청: 취소를 뺀 모든 신청
//   검토 중 / 반려 / 취소: 그 상태인 신청
//   승인: 한 번이라도 승인된 신청 (승인·참석·수료·불참)
//   참석: 참석 + 수료,  수료: 수료,  불참: 불참
export interface Tally {
  applied: number;
  pending: number;
  rejected: number;
  canceled: number;
  approved: number;
  attended: number;
  completed: number;
  noShow: number;
}

export const emptyTally = (): Tally => ({ applied: 0, pending: 0, rejected: 0, canceled: 0, approved: 0, attended: 0, completed: 0, noShow: 0 });

export function addToTally(t: Tally, status: string, n = 1) {
  if (status !== "CANCELED") t.applied += n;
  if (status === "PENDING") t.pending += n;
  if (status === "REJECTED") t.rejected += n;
  if (status === "CANCELED") t.canceled += n;
  if (["APPROVED", "ATTENDED", "COMPLETED", "NO_SHOW"].includes(status)) t.approved += n;
  if (status === "ATTENDED" || status === "COMPLETED") t.attended += n;
  if (status === "COMPLETED") t.completed += n;
  if (status === "NO_SHOW") t.noShow += n;
}

