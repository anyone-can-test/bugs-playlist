# Bugs playlist creator

Bugs Music 플레이리스트를 만들고 MBC 라디오 프로그램의 공식 선곡표를 날짜별 또는 기간별로 가져오는 Node.js + Playwright 도구입니다. 기본 프로그램은 배철수의 음악캠프이며, MBC 프로그램 코드와 이름을 바꾸면 다른 MBC 라디오 프로그램도 수집할 수 있습니다.

## 준비

- Node.js 20 이상
- Bugs 계정

```sh
npm install
npx playwright install chromium
```

## 빠른 미리보기

예제 설정으로 실행합니다. MBC 선곡표를 조회하고 결과를 표시하지만 Bugs 플레이리스트에는 저장하지 않습니다.

```sh
npm run preview
```

미리보기는 MBC 조회를 위해 Chromium 창을 엽니다. 실제 플레이리스트를 만들려면 아래의 로그인 및 실행 방법을 사용하세요.

## Bugs 로그인

처음 실제 실행하면 Chromium 창이 열립니다. Bugs에 직접 로그인하면 작업을 이어갑니다. 브라우저 프로필은 프로젝트 폴더의 `.bugs-profile/`에 저장되어 다음 실행에 재사용됩니다. 이 폴더는 Git에서 제외됩니다.

## 프로그램과 방송일 지정

등록된 프로그램은 `--program 윤상` 또는 `--program-name "윤상"`처럼 이름·별칭으로 선택할 수 있습니다. 명령행의 프로그램 선택은 설정 파일의 `program`, `programName`, `programCode`보다 우선합니다. 설정 파일만 사용할 때도 등록된 이름·별칭에 해당하는 코드를 사용하며, 예제에서 남은 다른 `programCode`는 덮어씁니다. 명령행에서 `--program-code`를 직접 지정했고 선택한 등록 프로그램과 다르면 오류로 중단합니다. 시작 시 콘솔과 로그의 `run-options`에 실제 수집할 `programName`과 `programCode`를 표시합니다.

프로그램 코드는 MBC 공식 선곡표 페이지 URL의 `progCode` 값입니다. 프로그램 이름은 날짜별 플레이리스트 제목에 사용됩니다.

```sh
npm start -- --program-code RAMFM300 --program-name "배철수 음악캠프" --date 2026-11-22 --dry-run
```

다른 MBC 라디오 프로그램은 해당 프로그램의 선곡표에서 `progCode`를 확인해 바꿉니다.

```sh
npm start -- --program-code FM4U000001000 --program-name "프로그램명" --date 2026-11-22 --dry-run
```

하루별 플레이리스트를 실제로 생성하려면 `--dry-run`을 빼세요. 날짜별 플레이리스트 이름은 `프로그램명 YYYY-MM-DD` 형식입니다.

날짜 범위의 방송을 각각 별도 플레이리스트로 만듭니다.

```sh
npm start -- --from 2026-11-20 --to 2026-11-22 --dry-run
```

기간 내 선곡을 하나의 플레이리스트에 모으려면 제목을 지정합니다.

```sh
npm start -- --from 2026-11-20 --to 2026-11-22 --playlist-title "배캠 11월 모음" --dry-run
```

기간 옵션은 최대 31일입니다. 같은 이름의 플레이리스트가 이미 있으면 중복 생성을 피하기 위해 건너뜁니다.

## 설정 파일로 실행

`bugs-playlist.config.example.json`을 복사해 `bugs-playlist.config.json`으로 저장하고 프로그램 코드, 프로그램 이름, 날짜 또는 기간, 플레이리스트 제목을 수정합니다.

Windows PowerShell:

```powershell
Copy-Item bugs-playlist.config.example.json bugs-playlist.config.json
```

macOS 또는 Linux:

```sh
cp bugs-playlist.config.example.json bugs-playlist.config.json
```

저장한 설정으로 미리보기:

```sh
npm start -- --config bugs-playlist.config.json
```

설정 파일 실행은 기본적으로 미리보기입니다. 실제 Bugs 계정에 반영하려면 명시적으로 실행합니다.

```sh
npm start -- --config bugs-playlist.config.json --execute
```

또는 설정 JSON에 `"dryRun": false`를 지정할 수 있습니다. 날짜별 실행에는 `date`, 기간 실행에는 `from`과 `to`를 사용합니다. 하나의 기간 플레이리스트를 만들 때는 `playlistTitle`을 추가합니다. 설정 파일에는 개인용 복사본을 사용하고, 로그인 정보는 저장하지 마세요.

## 빈 플레이리스트만 만들기

기존처럼 제목만 전달해 빈 플레이리스트를 만들 수도 있습니다.

```sh
npm start -- "출근길 음악"
```

실제 저장 없이 생성 화면만 확인하려면:

```sh
npm start -- "출근길 음악" --dry-run
```

Bugs 검색 결과의 곡명과 가수명을 각각 비교하며, 대소문자·문장부호 등의 표기 차이만 허용합니다. 카라오케·노래방·반주·Instrumental·MR·커버·트리뷰트 표기가 곡명, 가수명 또는 앨범명에 있으면 제외합니다. 제목이 일치하는 곡을 우선하고, 없으면 리마스터 표기만 다른 곡을 허용합니다. 라이브·리믹스 등 다른 버전은 요청한 곡명에 해당 표기가 있어야 합니다. 일치하는 곡이 없거나 곡명·가수명을 확인할 수 없으면 건너뛰고 결과에 표시합니다. 이 판별은 음원 분석이 아닌 검색 결과 메타데이터에 기반합니다.

곡 순서는 Bugs의 ‘내 앨범에 곡 담기 위치’ 설정을 따릅니다. MBC 선곡표의 개인적 사용은 해당 페이지의 이용 조건을 확인하세요.

Bugs의 `Keane(킨)`처럼 영문 가수명 뒤에 붙은 한글 병기는 동일 가수로 비교하며, `Bangles`와 `The Bangles`는 명시적인 별칭으로 처리합니다. 임의의 괄호나 피처링 가수는 제거하지 않습니다. 통합검색 대신 곡 검색을 사용해 더 많은 후보를 확인하고, 검색 결과 또는 ‘검색 결과 없음’ 표시가 나타난 뒤 판별합니다. 일시적인 검색 이동 중단·시간 초과는 한 번만 재시도하며, 곡 담기 요청은 자동 재시도하지 않습니다.

## 파일

실행할 때 콘솔과 `logs/run-<시각>-<프로세스 ID>.jsonl` 파일에 곡별 결과를 기록합니다. 각 줄은 JSON이며 방송일, 플레이리스트, 요청 곡명·가수명과 선택된 곡 정보를 포함합니다.

- `searching`: 검색 시작
- `added`: 담기 요청 후 플레이리스트에서 해당 곡 ID를 확인함 (이미 들어 있던 곡일 수도 있음)
- `not-found`: 조건에 맞는 곡이 없어 추가하지 않음. 검색 URL, 읽은 후보 수, 최대 10개 후보의 곡명·가수명 및 제외 이유를 함께 기록
- `not-added`: 검증에 필요한 정보가 없어 담기 요청을 하지 않음
- `unconfirmed`: 담기 요청은 했지만 저장 여부를 확인하지 못함. 실제 플레이리스트 확인 필요
- `error` / `failed`: 오류로 처리 또는 실행 중단
- `skipped-existing`: 같은 이름의 플레이리스트가 있어 전체 처리 생략
- `completed`: 실행 종료. 모든 곡의 추가 성공을 의미하지는 않음

미리보기는 Bugs 곡 검색·담기를 하지 않으므로 곡별 추가 결과도 기록하지 않습니다. 로그 파일은 Git에서 제외됩니다.

- `bugs-playlist.mjs` — MBC 선곡 수집, Bugs 검색 및 플레이리스트 생성
- `bugs-playlist.config.example.json` — 재사용 가능한 설정 예제
- `package.json` — 실행 명령과 Playwright 의존성
- `.gitignore` — 로그인 세션과 로컬 설정 파일 제외
