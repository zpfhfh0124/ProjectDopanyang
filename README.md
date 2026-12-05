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

### 노션에서 약관·개인정보처리방침 게시

노션 도파냥의 [이용 약관](https://app.notion.com/p/42b8b578a942806584b1f0f09c7b3465)과 [개인정보처리방침](https://app.notion.com/p/42b8b578a942808f9b9bfef582eab87f)이 원본입니다.

1. 두 문서 또는 상위 할 일 보드의 **연결**에 기존 Notion 연동을 추가합니다. 앱 서버에 `NOTION_TOKEN`을 설정하고, 별도의 게시 키를 생성해 `LEGAL_PUBLISH_SECRET`에 저장합니다. 게시 키는 `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`로 생성할 수 있습니다.
2. 서버가 재시작이나 배포 후에도 게시본을 읽을 수 있도록 `LEGAL_SNAPSHOT_PATH`를 영속 볼륨 내 파일의 절대 경로로 설정합니다. 생략하면 `.local-data/legal.json`을 사용합니다. 이 저장 방식은 쓰기 가능한 영속 디스크가 있는 단일 Node 서버를 기준으로 합니다.
3. 노션 도파냥의 운영용 상위 페이지에 `/button`으로 **앱에 약관 반영** 버튼을 만듭니다. 두 원본을 함께 게시하므로 버튼 설정은 편집 권한을 제한할 수 있는 페이지에서 관리합니다.
4. **페이지 또는 URL 열기** 액션에 배포 앱의 HTTPS 주소와 `/admin/legal/publish` 경로를 입력합니다. 노션 무료 플랜에서 사용할 수 있습니다. [노션 버튼 도움말](https://www.notion.com/help/buttons)
5. 노션에서 두 문서를 확인한 뒤 버튼을 누릅니다. 열린 앱 화면에서 게시 키를 입력하고 **두 문서 게시**를 누릅니다. 화면의 링크로 게시본을 확인할 수 있습니다.

첫 게시 전에는 앱에 포함된 기존 문서가 표시됩니다. 읽기나 저장에 실패하면 마지막 게시본이 유지됩니다. 제목, 문단, 목록, 인용, 콜아웃, 토글, 구분선을 지원합니다.

### 경품 설정가 협업

`/prize-collab`에서 초대 계정으로 로그인합니다. 설정가를 입력한 뒤 다른 칸으로 이동하거나 Enter를 누르면 서버에 저장됩니다. 열려 있는 다른 화면은 최대 4초마다 저장된 값을 확인합니다. **회신용 HTML 내려받기**로 받은 파일은 도파냥 매니저의 **회신 HTML 불러오기**에서 열 수 있습니다.

운영 서버는 HTTPS와 쓰기 가능한 영속 디스크를 사용하는 단일 Node 인스턴스로 구성합니다. 아래 값과 데이터 파일은 서버에서만 관리합니다.

- `PRIZE_COLLAB_ACCOUNTS`는 계정 ID를 접속 키의 SHA-256 해시에 연결하는 JSON 객체입니다. 접속 키는 계정별로 32바이트 난수를 소문자 16진수로 인코딩합니다. 계정의 해시를 제거하거나 바꾸면 해당 계정의 기존 세션도 만료됩니다.
- `PRIZE_COLLAB_SESSION_SECRET`은 계정 키와 별개로 생성한 32바이트 난수의 소문자 16진수입니다.
- `PRIZE_COLLAB_DATA_PATH`는 영속 디스크에 있는 데이터 파일의 절대 경로입니다. 로컬 기본값은 `.local-data/prize-collab.json`입니다. 기존 로컬 작업을 옮길 때는 이 데이터 파일을 서버에 복사합니다.

Cloudflare에서는 협업 화면만 별도 Worker로 배포할 수 있습니다. `npm run build:prize-worker`로 화면을 빌드하고, `cloudflare/prize-collab/wrangler.jsonc`를 기반으로 무시되는 `wrangler.local.jsonc`에 실제 D1 데이터베이스 ID를 지정합니다. `.local-data/prize-collab-d1-seed.sql`은 기존 상품과 설정가를 D1에 처음 옮길 때 사용합니다. Worker에는 협업용 계정 해시와 세션 서명 키만 비밀값으로 등록합니다. `NOTION_TOKEN`과 로컬 운영 문서는 이 배포에 포함되지 않습니다.
