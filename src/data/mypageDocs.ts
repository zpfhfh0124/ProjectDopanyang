import { LEGAL_DOCS } from "./legalDocs";

export const MYPAGE_DOCS = {
  contact: { title: "문의하기", desc: "1:1 문의와 자주 묻는 질문이 들어올 자리예요." },
  terms: { title: "이용약관", content: LEGAL_DOCS.terms },
  privacy: { title: "개인정보처리방침", content: LEGAL_DOCS.privacy },
} as const;

export type MypageDocId = keyof typeof MYPAGE_DOCS;
