import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { fetchLegalPage, LEGAL_SOURCES, publishLegalSnapshot } from "@/lib/notion/legal";

const hash = (value: string) => createHash("sha256").update(value).digest();
let publishing = false;

export async function POST(request: Request) {
  const secret = process.env.LEGAL_PUBLISH_SECRET;
  const token = process.env.NOTION_TOKEN;
  if (!secret || !token) {
    return Response.json({ error: "서버에 LEGAL_PUBLISH_SECRET과 NOTION_TOKEN을 설정해 주세요." }, { status: 503 });
  }
  const supplied = request.headers.get("x-legal-publish-secret") ?? "";
  if (!timingSafeEqual(hash(supplied), hash(encodeURIComponent(secret)))) {
    return Response.json({ error: "게시 키를 확인해 주세요." }, { status: 401 });
  }
  if (publishing) return Response.json({ error: "이미 게시 중이에요. 잠시 후 다시 시도해 주세요." }, { status: 409 });
  publishing = true;
  try {
    const signal = AbortSignal.timeout(30_000);
    const terms = await fetchLegalPage(LEGAL_SOURCES.terms, token, signal);
    const privacy = await fetchLegalPage(LEGAL_SOURCES.privacy, token, signal);
    const publishedAt = await publishLegalSnapshot(terms, privacy);
    revalidatePath("/mypage/terms");
    revalidatePath("/mypage/privacy");
    return Response.json({ publishedAt });
  } catch (error) {
    const message = error instanceof Error && /^(노션|지원하지)/.test(error.message) ? error.message : "정책 문서를 게시하지 못했어요. 노션 연결과 서버 저장소를 확인해 주세요.";
    return Response.json({ error: message }, { status: 502 });
  } finally {
    publishing = false;
  }
}
