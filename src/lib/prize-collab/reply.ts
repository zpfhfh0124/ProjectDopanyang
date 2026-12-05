import type { PrizeWorkspace } from "./types";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const price = (value: number | null) => value === null ? "" : `${value.toLocaleString("ko-KR")}원`;

export function prizeReply({ version, category, items }: PrizeWorkspace) {
  const products = items.map(({ id, name, image, cost, sale_price }) => ({ id, name, image, cost, sale_price }));
  const data = JSON.stringify({ version, category, items: products }).replaceAll("<", "\\u003c");
  const rows = products.map((item) =>
    `<tr><td><img alt="" loading="lazy" src="${escape(item.image)}"></td><td><a href="https://kream.co.kr/products/${item.id}">${escape(item.name)}</a></td><td>${price(item.cost)}</td><td>${price(item.sale_price)}</td></tr>`,
  ).join("\n");
  return new Response(`<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>포켓몬 팩 설정가 회신</title>
<style>body{margin:24px auto;max-width:900px;padding:0 16px;font:16px system-ui}table{width:100%;border-collapse:collapse}th,td{padding:8px;text-align:left;border-bottom:1px solid #ddd}td:nth-last-child(-n+2){white-space:nowrap}img{width:64px;height:64px;object-fit:contain}</style>
<h1>포켓몬 팩 설정가 회신</h1><p>상품 ${items.length}개</p>
<table><thead><tr><th>이미지</th><th>상품명</th><th>원가</th><th>설정가</th></tr></thead><tbody>${rows}</tbody></table>
<script type="application/json" id="dopanyang-prize-reply">${data}</script></html>`, {
    headers: {
      ...headers,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": "attachment; filename=prize-reply.html",
      "Content-Security-Policy": "default-src 'none'; img-src https://kream-phinf.pstatic.net; style-src 'unsafe-inline'",
    },
  });
}

