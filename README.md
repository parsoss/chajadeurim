# 찾아드림

KAIST 구성원을 위한 분실물 및 습득물 서비스입니다. 프런트엔드는 Next.js, API는 NestJS, 데이터베이스는 PostgreSQL로 구성합니다.

## 기능 요약

- KAIST 구성원이 분실물과 습득물 게시글을 사진, 카테고리, 장소와 함께 등록할 수 있습니다.
- 제목, 설명, 장소, 작성자, 완료 여부를 기준으로 게시글을 검색하고 카카오 지도에서 위치를 확인할 수 있습니다.
- 게시글 작성자와 요청자가 1대1 채팅으로 물건을 확인하고 게시글의 진행 상태를 관리할 수 있습니다.

## 데모 계정

`chaja.demo04@kaist.ac.kr` | `ChajaDemo2026!`

## 로컬 시연

Node.js 24와 Docker Compose가 설치된 환경에서 `chajaon`을 입력하면 로컬 DB, 인증 메일함, API와 웹 서버를 준비하고 접속 가능한 URL을 표시합니다. 기본 웹 주소는 http://localhost:3000 이고 인증 메일함은 http://localhost:8025 입니다.

```bash
chajaon
```

현재 컴퓨터에는 명령이 등록되어 있습니다. 다른 컴퓨터에서는 저장소에서 아래 명령을 한 번 실행해 등록하거나 `npm run chajaon`으로 실행할 수 있습니다. `~/.local/bin`이 `PATH`에 포함되어 있어야 합니다.

```bash
mkdir -p "$HOME/.local/bin"
chmod +x scripts/chajaon.mjs
ln -sf "$PWD/scripts/chajaon.mjs" "$HOME/.local/bin/chajaon"
```

기존 환경 파일을 유지하면서 실행 프로세스에 로컬 DB 주소와 Mailpit SMTP 설정을 적용합니다. 비어 있는 DB에는 카테고리와 데모 계정을 생성합니다. `Ctrl+C`로 웹과 API를 종료하며 DB와 메일함은 유지됩니다. 포트를 바꾸려면 `CHAJA_WEB_PORT=3001 CHAJA_API_PORT=4001 chajaon`으로 실행합니다.

## 실시간 상태 확인

`chajastatus`는 운영 사이트, API, DB의 연결 상태와 Prisma 모델 9개 각각의 모델명, 실제 테이블명, 행 수와 최근 행 내용을 약 2초마다 표시합니다. 기본 미리보기는 모델마다 최대 5개이며 카테고리는 정렬 순서대로 표시합니다. 이메일 인증 완료 계정 수와 유효 로그인 세션 수도 함께 표시합니다. 실제 운영 서버에 SSH로 접속해 읽기 전용 쿼리로 확인하며, 서버 비밀번호는 실행할 때 한 번 입력합니다. 비밀번호를 파일에 저장하지 않습니다. 유효 로그인 세션 수는 현재 접속자 수와 다릅니다.

```bash
chajastatus                 # 운영 서버 실시간 확인
chajastatus local           # chajaon으로 실행한 로컬 환경 확인
chajastatus --once          # 운영 상태를 한 번만 확인
chajastatus --model ChatRoom # 채팅방의 전체 필드를 바로 확인
chajastatus --rows 10       # 모델마다 최대 10개 행 미리보기
```

실시간 화면에서 숫자 `1`부터 `9`까지 눌러 해당 모델의 전체 필드를 확인하고 `0`으로 전체 모델 미리보기로 돌아갑니다. `8`은 채팅방으로 게시글 제목, 작성자와 요청자 닉네임, 메시지 수와 실제 행 필드를 함께 표시합니다. 위아래 화살표로 스크롤하고 `Page Up`, `Page Down`, `Home`, `End`로 이동합니다. 갱신 중에도 선택한 모델과 스크롤 위치가 유지됩니다. 종료는 `q` 또는 `Ctrl+C`입니다. `--once`는 스크롤 없이 전체 결과를 출력합니다. 계정 비밀번호 해시와 세션 및 인증 토큰의 인증 키는 미리보기에 포함하지 않습니다.

현재 컴퓨터에는 명령이 등록되어 있습니다. 다른 컴퓨터에서 등록하려면 `chmod +x scripts/chajastatus.mjs` 실행 후 `ln -sf "$PWD/scripts/chajastatus.mjs" "$HOME/.local/bin/chajastatus"`로 연결합니다. `npm run chajastatus -- local`로도 실행할 수 있습니다. 운영 조회는 SSH 설정의 `sparcs-jump`를 경유해 기존 운영 서버에 연결합니다.

발표 때는 운영 사이트와 `chajastatus`를 나란히 띄우면 사이트에서 작성한 게시글이나 채팅이 DB에 반영되는 것을 확인할 수 있습니다. 로컬 시연이 필요하면 `chajaon`과 `chajastatus local`을 사용합니다.

## CLI에서 테이블 행 조회

`chajadb`는 기본으로 운영 DB에 연결합니다. 테이블을 지정하면 실제 행을 출력하며, 테이블 없이 실행하면 PostgreSQL의 대화형 `psql` 콘솔을 엽니다. 접속 세션은 기본적으로 읽기 전용이며 시간대는 `Asia/Seoul`입니다. 터미널에 출력하는 실행 안내와 오류는 영어로 표시합니다.

```bash
chajadb --tables                         # 운영 DB 테이블 목록
chajadb users                            # 운영 계정 행, 기본 최대 20개
chajadb posts --expanded --limit 5        # 게시글 5개를 필드별로 펼쳐 보기
chajadb local messages --all              # 로컬 메시지 전체 조회
chajadb --sql "SELECT email, nickname FROM users WHERE email_verified"
chajadb                                  # 운영 DB 대화형 콘솔
```

대화형 콘솔에서는 `\dt`로 테이블 목록, `\d posts`로 컬럼과 인덱스를 확인합니다. `SELECT id, title, created_at FROM posts ORDER BY created_at DESC LIMIT 5;` 실행 후 `\watch 2`를 입력하면 결과를 2초마다 갱신합니다. 갱신 중단은 `Ctrl+C`, 콘솔 종료는 `\q`입니다. 기본 계정 조회에는 비밀번호 해시를, 세션과 인증 토큰 조회에는 인증에 사용하는 키를 포함하지 않습니다.

현재 컴퓨터에는 명령이 등록되어 있습니다. 다른 컴퓨터에서는 `chmod +x scripts/chajadb.mjs` 실행 후 `ln -sf "$PWD/scripts/chajadb.mjs" "$HOME/.local/bin/chajadb"`로 등록하거나 `npm run chajadb -- users`로 실행합니다. 로컬 조회는 기존 PostgreSQL 컨테이너의 `psql`을 사용하므로 컴퓨터에 PostgreSQL 클라이언트를 추가로 설치할 필요가 없습니다.

## 링크

- GitHub: https://github.com/parsoss/chajadeurim
- 배포 URL: https://parso.newbie.sparcs.net
