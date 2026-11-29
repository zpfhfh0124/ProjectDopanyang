// 마이페이지 아래 메뉴로 여는 화면들. 지금은 모두 준비 중 화면이고, 내용이 생기면 desc 대신 실제 화면으로 바꾼다.
export const MYPAGE_DOCS = {
  settings: { title: "뽑기 설정", desc: "연출 건너뛰기 같은 뽑기 설정이 들어올 자리예요." },
  contact: { title: "문의하기", desc: "1:1 문의와 자주 묻는 질문이 들어올 자리예요." },
  terms: { title: "이용약관", desc: "서비스 이용약관이 들어올 자리예요." },
  privacy: { title: "개인정보처리방침", desc: "개인정보처리방침이 들어올 자리예요." },
  commerce: { title: "특정상거래법 안내", desc: "판매자 정보와 거래 조건 안내가 들어올 자리예요." },
} as const;

export type MypageDocId = keyof typeof MYPAGE_DOCS;
