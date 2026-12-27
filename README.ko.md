# Choseong Search

[English](README.md) | **한국어**

<a href="https://www.buymeacoffee.com/lungo" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="41" width="174"></a>

Obsidian의 **Quick Switcher**와 **Search**에서 **한글 초성**으로 노트를 찾을 수 있게 해 주는 플러그인입니다. `ㅇㅅㄷㅇ`을 입력하면 **옵시디언**을, `ㅎㅇ`를 입력하면 **회의록**을 찾습니다. 데스크톱(macOS, Windows, Linux)과 모바일(iOS, Android) 모두에서 동작합니다.

Obsidian의 기본 매칭은 입력한 문자를 노트 이름의 문자와 그대로 비교합니다. 한글 초성은 음절과 다른 문자이므로 `ㅇㅅㄷㅇ` 같은 검색어로는 아무것도 찾지 못합니다. **Choseong Search**는 두 검색 창에 초성 매칭을 추가하고, 초성이 없는 검색어는 그대로 Obsidian에 맡깁니다.

👉 **[Obsidian 커뮤니티 플러그인에서 설치하기](https://community.obsidian.md/plugins/choseong-search)**

## 주요 기능

- **Quick Switcher 초성 검색**: 초성을 입력해 파일 이름, 경로, 노트 별칭(alias)을 찾습니다. 일치한 음절은 제안 목록에서 강조 표시됩니다.
  - Quick Switcher 자체 필터를 그대로 존중합니다: 기존 파일만, 첨부 파일, 이미지, 모든 파일 형식, 별칭.
  - 무시(ignored) 파일은 기본 스위처처럼 숨기지 않고 순위만 낮춥니다.
- **Search 창 초성 검색**: 검색 패널에서 초성을 입력하면 파일 이름 기준으로 노트를 보여 줍니다. 결과는 Obsidian의 기본 결과 목록에 렌더링되므로 정렬, 접기, 클릭으로 열기가 일반 검색 결과와 동일하게 동작합니다.
- **혼합·분해 입력 지원**:
  - 음절과 초성을 섞어 입력할 수 있습니다: `회ㅇ` → **회의록**.
  - 여러 단어는 순서대로 일치합니다: `회의 ㅇㄱ` → **회의 안건**.
  - 자모 단위로 분해된 입력도 지원합니다: `ㅇㅗㅂㅅㅣ` → **옵시**.
- **유니코드 안전**: NFC와 NFD 파일 이름(macOS는 한글 파일 이름을 분해된 형태로 저장)을 모두 처리하며, 강조 범위가 정확한 글자에 표시됩니다.
- **설정**: Quick Switcher와 Search의 초성 매칭을 각각 켜고 끌 수 있고, 별칭 매칭도 설정할 수 있습니다.
- **데스크톱 & 모바일 지원**: Node.js나 Electron 전용 API 없이 순수 Obsidian API만 사용합니다.

## 매칭 방식

| 검색어 | 찾는 노트 |
|---|---|
| `ㅇㅅㄷㅇ` | 옵시디언, 옵시디언 볼트 |
| `ㅎㅇ` | 회의록, 회의 자료 |
| `회ㅇ` | 회의록 |
| `회의 ㅇㄱ` | 회의 안건 |
| `ㅇㅗㅂㅅㅣ` | 옵시디어… |

- 자모(초성·중성·분해된 자모)가 포함된 검색어는 Choseong Search가 처리합니다. 자모가 없는 검색어는 Obsidian에 그대로 전달되므로 일반 검색은 변하지 않습니다.
- 초성으로만 이루어진 토큰은 **연속된 음절의 초성 나열**(전통적인 한글 초성 검색)과 일치합니다. 음절 사이의 공백, 문장 부호, 영문자는 초성 나열을 끊지 않습니다.
- 음절은 같은 음절과만 일치하며, 받침은 초성으로 취급하지 않습니다: `ㅅ`은 **앗**과 일치하지 않습니다.
- 영문자는 대소문자를 구분하지 않습니다.

## 설정

**설정 → Choseong Search**

- **Quick switcher**: Quick Switcher에서 한글 초성으로 파일을 찾습니다.
- **Search**: Search 창에서 한글 초성으로 파일 이름을 찾습니다.
- **Match aliases**: Quick Switcher에서 노트 별칭도 초성으로 찾습니다.

## 제한 사항

- Search 창의 초성 검색은 **파일 이름만** 대상으로 합니다(파일 내용은 검색하지 않음).
- Obsidian 검색 문법(`file:`, `path:`, 따옴표, 정규식, `-` 제외)을 사용한 검색어는 Obsidian의 기본 파서로 그대로 전달됩니다.
- Quick Switcher의 초성 매칭은 파일과 별칭을 대상으로 하며, 해석되지 않은 링크(unresolved link)와 북마크는 Obsidian 기본 매처가 처리합니다.
- Choseong Search는 Obsidian 내부의 Quick Switcher 모달과 Search 뷰를 후킹합니다. Obsidian 1.16.2에서 검증했습니다. 향후 Obsidian 버전에서 내부 구조가 바뀌면 초성 매칭은 Obsidian 기본 동작으로 폴백하며 앱을 망가뜨리지 않습니다.

## 개인정보 및 고지 사항

- **100% 로컬 동작**: 외부 네트워크 통신, 계정 연동, 유료 결제, 광고, 볼트 외부 파일 접근 및 텔레메트리가 전혀 없습니다.

## 설치 방법

### 커뮤니티 플러그인에서 설치 (권장)

1. Obsidian **설정 → 커뮤니티 플러그인 → 탐색(Browse)**을 엽니다.
2. **Choseong Search**를 검색하거나 [플러그인 페이지](https://community.obsidian.md/plugins/choseong-search)를 엽니다.
3. **설치(Install)** 후 **활성화(Enable)**합니다.

### BRAT

1. Obsidian에서 [BRAT](https://github.com/TfTHacker/obsidian42-brat) 플러그인을 설치하고 활성화합니다.
2. BRAT 설정 → **Add Beta plugin**을 엽니다.
3. `sjeon87/obsidian-choseong-search`를 입력하고 **Add Plugin**을 클릭합니다.
4. **설정 → 커뮤니티 플러그인**에서 **Choseong Search**를 활성화합니다.

### 수동 설치

1. 최신 GitHub Release에서 `main.js`와 `manifest.json`을 내려받습니다.
2. 두 파일을 `<볼트 경로>/.obsidian/plugins/choseong-search/`에 복사합니다.
3. Obsidian을 다시 불러온 뒤 **설정 → 커뮤니티 플러그인**에서 **Choseong Search**를 활성화합니다.

## 개발 및 빌드

```bash
npm install
npm run lint
npm run build
npm test
```

## 후원

이 플러그인이 도움이 되었다면 커피 한 잔 사 주세요:

<a href="https://www.buymeacoffee.com/lungo" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="41" width="174"></a>

## 라이선스

[MIT](LICENSE)
