// 마이페이지 아래 메뉴로 여는 화면들. 지금은 모두 준비 중 화면이고, 내용이 생기면 desc 대신 실제 화면으로 바꾼다.
export const MYPAGE_DOCS = {
  settings: { title: "뽑기 설정", desc: "연출 건너뛰기 같은 뽑기 설정이 들어올 자리예요." },
  contact: { title: "문의하기", desc: "1:1 문의와 자주 묻는 질문이 들어올 자리예요." },
  terms: { title: "이용약관", desc: "서비스 이용약관이 들어올 자리예요." },
  privacy: { title: "개인정보처리방침", desc: "개인정보처리방침이 들어올 자리예요." },
  business: { title: "사업자 정보", desc: "상호, 대표자, 사업자등록번호, 통신판매업 신고번호 같은 사업자 정보가 들어올 자리예요." },
} as const;

export type MypageDocId = keyof typeof MYPAGE_DOCS;
