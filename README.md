This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 상품 관리 (운영자)

`/admin` 주소로 열어요. 팩과 등수별 경품을 등록·수정하고, 지금은 이 브라우저(localStorage)에 저장해요. JSON으로 내보내기/불러오기할 수 있어요.

### 노션 경품 가져오기

팩 수정 화면의 "노션에서 고르기"는 노션 `도파냥 > 경품 목록` 데이터베이스를 읽어요. 처음 한 번만 설정하면 돼요.

1. https://www.notion.so/profile/integrations 에서 **새 내부 연동(Internal integration)** 을 만들고 비밀 키(`ntn_...`)를 복사해요.
2. 노션 `경품 목록` 페이지 오른쪽 위 `···` > **연결(Connections)** 에서 방금 만든 연동을 추가해요.
3. 프로젝트 폴더(`D:\Projects\oripa-web`)에 `.env.local` 파일을 만들고 한 줄 넣어요. 이 파일은 git에 올라가지 않아요.
   ```
   NOTION_TOKEN=ntn_여기에_복사한_키
   ```
4. 개발 서버를 다시 켜요 (`restart-dev.bat`).

가져온 경품 사진은 노션 주소가 1시간 뒤 만료되기 때문에 `public/prizes/notion/` 에 내려받아요. 이 폴더는 git에 올리지 않아요.
