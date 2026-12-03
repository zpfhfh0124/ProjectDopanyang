# 도파냥 개발 컨텍스트

- 앱과 실행 스크립트는 도파냥 저장소 루트에 있다. 각 PC에서 체크아웃한 경로를 프로젝트 폴더로 사용한다.
- Next.js 16.4.6 App Router, React 19.3, TypeScript, Tailwind CSS 4.3을 사용한다.
- `src/app`에 라우트와 레이아웃, `src/components`에 UI, `src/data`에 팩·법률 문서 등 정적 데이터, `src/lib`에 뽑기·카탈로그·Notion 연동 로직, `public`에 정적 자산이 있다.
- Next.js 수정 전 `AGENTS.md`의 기존 규칙에 따라 `node_modules/next/dist/docs`의 관련 가이드를 읽는다. 비밀값은 `.env.local` 등 로컬 설정에 보관한다.
- Windows PowerShell에서는 `npm.cmd run build`로 빌드하고, 이후 `node node_modules/typescript/bin/tsc --noEmit --incremental false`로 타입을 검사한다. 관련 변경에는 `npm.cmd run lint` 또는 대상 파일 ESLint를 사용할 수 있다.

## 시작 및 상태 확인

프로젝트에서 `start-claude.bat`, `start-codex.bat`, `handoff-status.bat`를 실행한다. PowerShell에서는 앞에 `.\`를 붙인다. 실행기는 BAT 위치를 프로젝트 루트로 사용하고 대화형 CLI에 공통 인수인계 프롬프트를 전달한다. 두 CLI는 PATH에서 먼저 찾고, 없으면 확인된 Windows 데스크톱 앱 설치 경로에서 찾는다. 실행기는 기존 CLI 인증과 권한 설정을 사용한다. 두 에이전트를 동시에 같은 파일에 쓰게 하지 않는다.

## 작업이 중단됐을 때

1. 다섯 공통 문서를 읽어 사용자 목표와 마지막으로 기록한 검증 지점을 확인한다.
2. Git 상태와 스테이징 전후 diff를 확인한다. 추적되지 않은 파일은 Git diff에 나타나지 않으므로 상태에서 확인해 직접 읽는다.
3. `handoff-status.bat`에서 중단된 쪽의 후보 경로와 최근 메시지 줄 번호를 확인한다. 후보 로그가 공통 문서보다 새롭거나 누락된 결정이 있을 때 필요한 부분만 읽는다. 사용자·어시스턴트 메시지에서 작업 의도와 중단 직전 단서를 얻고, 도구 출력과 인증 정보는 가져오지 않는다. 로그의 주장은 다음 단계에서 검증한다.
4. 실제 코드와 변경을 대조해 반영 여부를 확인한다. 문서·로그·소스가 어긋나는 부분은 사실과 추정을 구분해 기록한다.
5. 기존 빌드 및 테스트 결과와 실제 변경을 대조하고, 결과가 없거나 변경이 더 최신이면 필요한 검사를 다시 실행한다. 이어받은 근거와 다음 할 일을 기록한 후 진행한다.

## Claude Desktop ↔ Codex

### Claude Desktop에서 Codex로

1. `start-codex.bat`를 실행한다. 시작 프롬프트가 공통 문서와 Git을 읽도록 지시하고, 같은 폴더에 연결된 Claude Desktop 세션 ID가 있으면 후보를 함께 전달한다. 별도의 긴 프롬프트를 입력할 필요가 없다.
2. 기록이 부족하면 Codex가 `handoff-status.bat`에서 CLI JSONL과 Desktop 후보를 확인한다. Desktop 후보는 `%LOCALAPPDATA%\Claude-Data\<프로필>\local-agent-mode-sessions\<계정 등>\remote-session-spaces.json`의 `entries[].folders`와 프로젝트 루트를 비교해 찾는다. 상태 출력에는 ID와 인덱스 경로가 표시된다. 한 인덱스에 있는 후보 순서는 최근 대화 순서를 뜻하지 않는다.
3. 로컬 CLI 기록이 없거나 끊겼으면 Claude Desktop을 열어 도파냥 프로젝트를 선택한다. 이번 복구에서는 **뽑기 앱 만들기 → 팩 상세 페이지 만들기** 스레드에서 마지막 요청과 사용량 제한 상태를 확인했다. 일반적으로는 후보와 폴더, 실제 최신 활동을 대조하고 스레드에서 마지막 사용자 요청, 완료 보고, 중단 지점을 읽는다. 후보가 없어도 같은 프로젝트의 스레드 목록을 확인한다.
4. 자동 재개가 켜진 Desktop 스레드와 같은 작업을 동시에 수정하지 않는다. 완료된 범위는 Git과 소스로 확인하고, 확인된 남은 작업만 진행한다. Codex에서 Desktop UI에 접근할 수 없고 문서와 Git도 부족할 때는 마지막 요청이나 관련 스레드 부분만 받는다.

### Codex에서 Claude Desktop으로

도파냥 저장소 루트를 로컬 폴더로 연결한 Claude Desktop 프로젝트 스레드에서 **“CLAUDE.md를 읽고 Codex 작업 이어서 진행해줘.”**라고 입력한다. Claude는 공통 문서와 Git부터 확인하고, 필요할 때만 상태 스크립트가 가리키는 로컬 Codex 세션을 조사한다. 원격 환경에 로컬 폴더가 연결돼 있지 않으면, 해당 스레드에서 로컬 미커밋 변경을 확인할 수 없다.

## 로컬 세션 형식

- Claude Code 2.1.334. `CLAUDE_CONFIG_DIR` 또는 `%USERPROFILE%\.claude` 아래 `projects\<인코딩된 프로젝트 경로>\*.jsonl`. 실제 로그에서 최상위 `cwd`, `type`, `message`를 확인했다. 메인 세션만 검색하고 하위 에이전트 로그는 제외한다. 이 환경에서는 다른 프로젝트의 형식을 확인했다.
- Codex 0.167.0-alpha.3.2. `CODEX_HOME` 또는 `%USERPROFILE%\.codex` 아래 `sessions\YYYY\MM\DD\rollout-*.jsonl`. 실제 도파냥 로그에서 `session_meta.payload.cwd`, `turn_context.payload.cwd`, `response_item.payload`를 확인했다. JSONL이 로컬에 저장된 세션을 대상으로 한다.
- 프로젝트 루트와 작업 디렉터리를 Windows 경로 규칙에 따라 대조한다. 경로를 확인할 수 없거나 다른 프로젝트의 경로가 섞인 로그는 표시하지 않는다. 상태 확인은 후보 경로, 수정 시각과 메시지 위치를 표시하고 로그 원문은 기록하지 않는다.
- Claude Desktop 프로젝트 스레드는 기본 로컬 JSONL 검색에 나타나지 않을 수 있다. Desktop 인덱스는 폴더 연결 정보이며 대화 본문은 Desktop 화면에서 확인한다.
