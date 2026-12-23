# 별별타로 (tarot.bbsaju.com)

- 별별사주(`https://bbsaju.com`)의 자매 서비스 — 정통 타로 78장(정·역 156가지 풀이) 웹 버전
- **홈 화면**: 별별사주처럼 **3×2 메뉴 카드** — `오늘의 타로`(무료 · 1장) · `연애 속마음`(990원 · 3장) · `고민 해결`(990원 · 3장) / `YES / NO 타로`(무료 · 1장) · `재회·인연`(990원 · 3장) · `금전·이직`(990원 · 3장) + 계절 배너 **`✨ 2027 신년 타로`**(990원 · 3장 · 상반기/하반기/핵심 열쇠) + **`🎁 별 나눠주기`** 배너(최대 5개)
- **리딩 화면**: 모드 카드를 누르면 `← 홈` 버튼과 함께 반달 부채꼴 카드 펼침이 열립니다. **정통 78장(기본)**은 **두 겹 반달 부채꼴 24장** — 바깥(뒤·위) 아치 14장 + 안쪽(앞·아래) 아치 10장이 반 칸 엇갈린 각도로 겹치며(깊이 그림자 · 달빛 글로우) 78장에서 중복 없이 무작위로 뽑고, **메이저 22장**은 기존 그대로 **한 겹 반달 부채꼴 12장**으로 펼쳐집니다. 부채 바로 위 카운터 라벨은 `정통 78장 풀덱 · 24장 펼침` / `메이저 22장 · 12장 펼침`(4개 언어). 24장 모두(바깥·안쪽 아치 전부) 톡 누르면 그 자리에서 곧게 일어서며 뒤집히고(골드 글로우 · 고른 순서 배지 `1`/`2`/`3`), 다시 톡 누르면 선택이 풀립니다. 결과 아래 **`친구에게 공유하기`** 버튼(`navigator.share` → 클립보드 → 선택 가능한 텍스트 폴백 모달).
- **⭐ 별 2단계 업셀 (990 → 1,900)** — 990원 3장 리딩 아래 `✨ 더 자세히 보기` 코너에는 **`⭐ 별 2개 · 1,900원`** 심층 분석 카드 **하나만** 노출됩니다(2,900원·별 3개 업셀 제거). 1,900원 심층 분석 시트 맨 아래에는 **`✨ 이어서 이런 운세도 알아볼까요?`** 교차 추천 3개(방금 본 모드는 제외한 다른 타로 모드 2개 + `🌙 별별사주로 사주팔자 보기` 링크)가 붙고, 탭하면 시트를 닫고 히스토리를 정리해 그 모드 리딩으로 이동하며 Android 뒤로가기는 홈으로 돌아갑니다. 유료 재화 표기는 4개 언어 모두 **`⭐ 별 N개` / `⭐ N Stars` / `⭐ 星N個` / `⭐ N顆星`** 로 통일(내부 로컬 키·DB 필드는 그대로).
- **📚 내 보관함** — 돈 주고 본 유료 타로 풀이(⭐ 별 1·2개)를 이 기기에 저장해 두고 다시 볼 수 있어요(`localStorage.tarot_saved_readings`, 최신 50개). 별 1개 풀이는 결과 아래 **`📚 보관함에 저장`** 버튼으로 1탭 저장(같은 날·같은 카드 조합은 중복 저장 안 함), 별 2개 리포트는 열면 자동 저장돼요(예전 `tier:3` 저장 항목도 그대로 열람 가능). 홈의 **`📚 내 보관함`** 버튼(또는 로그인 계정 메뉴)에서 저장한 풀이를 최신순으로 보고 **`다시 보기 →`**·**`삭제`**(×)할 수 있고, Android 뒤로가기는 `다시 보기 → 보관함 → 홈` 순으로 이어져요. 현재는 기기에만 저장되며, 정식 결제 오픈 시 계정 DB에 영구 보관 예정 안내가 함께 표시됩니다.
- **YES / NO 타로**: 카드 극성(긍정·중립·주의)과 정/역방향으로 `YES` / `MAYBE` / `NO` 판정 배지 + 한 줄 이유 + 실천 조언.
- **🌟 3장 통합 리딩**: 3장 스프레드 5종(`연애 속마음`·`고민 해결`·`재회·인연`·`금전·이직`·`2027 신년 타로`)과 질문 3장 리딩에서 3장을 뽑으면, 카드별 긴 풀이를 따로 나열하지 않고 세 장을 한 편의 이야기로 섞은 **단일 통합 리딩** 카드가 먼저 열립니다 — 맨 위 3장 미니 스트립(상징·정/역 회전·카드명·정방향/역방향·`1 · 상대의 마음` 위치 태그), `한눈에 결론`(헤드라인 + 한 줄 요약 + 에너지 배지: 정/역 비율 · 메이저 수 · 핵심 키워드 3개 · 극성 바), ① 전체 흐름(1→2→3 연결), ② 주제 맞춤 핵심 해석, ③ 실천 조언 + 🍀 행운 포인트(색·시간·키워드). 카드별 정·역 풀이와 행운 포인트는 결과 아래 **접힘 기본 `<details>` `🃏 각 카드 원뜻 참고하기 ▾`** 안에 정리되어 기본 화면은 통합 리딩 하나만 보입니다. 4개 언어 완비, 같은 카드·같은 언어면 항상 같은 문장(결정론적)이며 보관함 스냅샷에도 그대로 저장됩니다(스냅샷은 항상 접힌 상태로 저장).
- **💬 또 다른 질문으로 3장 더 뽑기**: 모든 7개 모드(무료 1장 `오늘의 타로`·`YES/NO` + 3장 `연애 속마음`·`고민 해결`·`재회·인연`·`금전·이직`·`2027 신년 타로`)의 완성된 리딩 아래에 같은 퍼널 카드가 붙습니다 — 주제 맞춤 질문 칩 3개 또는 직접 입력 → **`🔮 질문하고 3장 더 뽑기 (⭐ 별 1개 · 990원)`** → `「{질문}」 — 카드 3장을 골라 주세요!` 배너와 함께 새 반달 부채꼴 3장 스프레드가 열리고, 3장을 뽑으면 그 질문 맞춤 **🌟 3장 통합 리딩** + `📚 보관함에 저장` + `✨ 더 자세히 보기 (⭐ 별 2개)` + 다시 `또 다른 질문으로 3장 더 뽑기` 카드가 이어집니다. 질문이 이어질수록 히스토리가 쌓여 Android 뒤로가기가 `질문3장 → 직전 리딩(무료 1장 또는 이전 질문3장) → 홈` 순으로 복귀합니다. 출시 전 무료 미리보기이며 정식 오픈 시 `990원/⭐ 별 1개`(언어별 `$0.99`·`¥100`·`NT$30`) 표기.
- **4개 언어(🌐)**: `한국어 · English · 日本語 · 繁體中文` — 헤더 지구본 드롭다운, `localStorage.tarot_lang`에 저장. UI 문자열·모드·프라이버시/약관·공유·초대 문구와 **78장 카드 이름·정/역 키워드·풀이**까지 전부 번역(영/일/중에 한국어 잔여 0) — 3장 통합 리딩·질문 3장 퍼널 문구·질문 칩까지 4개 언어 완비.
- 카드 고르기: `정통 78장 전체`(두 겹 반달 24장) / `메이저 22장만`(한 겹 반달 12장) · 최근 뽑은 타로 5개는 브라우저 `localStorage`에만 저장
- 상단 **브랜드 전환 탭** — `별별사주` 링크(`https://bbsaju.com`) | **`[타로 상징그림] 별별타로`** 활성 탭. 상징그림은 `tarot-icon.png`(수정구슬·카드 엠블럼, 헤더에 96px data URI로 내장)이며 **별별사주와 같은 크기**([아이콘 32px · ≤380px 28px], 제목 Jua `clamp(18px, 5.2vw, 21px)`)입니다. · **`🌐 언어`** · **`로그인`** 버튼, 하단 푸터(개인정보처리방침 · 이용약관 모달 · 문의 `bbsaju.help@gmail.com` · `© 2026 별별타로 (tarot.bbsaju.com)`)
- **뒤로가기(Android Back)** — 홈→리딩 진입 시 `history.pushState({ view:'page', page:<mode> }, '', '#<mode>')`, `popstate`에서 모달/시트가 열려 있으면 먼저 닫고(현재 화면 유지), 아니면 홈으로 복귀합니다. `← 홈`은 `history.back()`을 사용하며, 로드 시 `replaceState({ view:'home' })`·`#mode` 딥링크를 처리합니다(샌드박스 iframe에서도 try/catch로 안전).
- **로그인 리다이렉트 콜백 보호** — Supabase OAuth·매직링크 복귀 URL의 해시(`#access_token=…`, `#refresh_token=…`, `#error=…`)나 PKCE 쿼리(`?code=…`)가 남아 있으면 시작 라우터가 `replaceState`/`pushState`로 URL을 덮어쓰지 않고, supabase-js(`auth-client-patch.js`)가 토큰을 읽어 세션을 만든 뒤에 `cleanUrl()` → `BBSajuAfterAuthUrlClean()`으로 정리합니다.
- SNS·검색 미리보기용 `og-image.png`(1200×630) · `favicon.png`(192×192) · GitHub Pages 커스텀 도메인용 `CNAME`(`tarot.bbsaju.com`)
- 정적 파일 구성(`index.html`, `auth-client-patch.js`, `og-image.png`, `favicon.png`, `tarot-icon.png`, `cardback.png`, `CNAME`, `README.md`)이라 GitHub Pages에 그대로 올리면 배포 끝 (favicon도 새 상징그림으로 교체)

## 로그인 · 공용 ⭐ 별 (별별사주와 같은 Supabase)

- `auth-client-patch.js`는 **별별사주(`bbsaju.com`)와 같은 Supabase 프로젝트**를 씁니다.
  - `https://gawrhizkwnisbppgazfl.supabase.co` · Publishable key `sb_publishable_eowr2ruHaJF54mHckcWayw_9CLHZ07c`
  - 별별사주용 `auth-client-patch.js`와 설정·동작이 같고, 다른 점은 `siteUrl()`이 **`window.location.origin + '/'`**(= `https://tarot.bbsaju.com/`)를 OAuth·매직링크 `redirectTo`로 돌려주는 것과, 초대 링크 기준 주소가 `https://tarot.bbsaju.com/`라는 점입니다.
- 같은 계정(카카오 · Google · 이메일 매직링크)과 같은 `profiles` 행을 쓰므로 **990원 별 잔액(`profiles.tickets`)이 별별사주와 공용**입니다. 로그인 후 우측 로그인 버튼을 누르면 계정 메뉴에 `내 ⭐ 별 N개`가 표시되고, 990원 3장 리딩 아래 미리보기 문구에도 공용 잔액 한 줄이 붙습니다.
- **🎁 별 나눠주기(친구 초대)**: `https://tarot.bbsaju.com/?ref={내 코드}` 링크를 복사하거나 카톡·SNS로 보내면, 친구가 링크로 들어와 로그인(`bbsaju_pending_ref`에 저장 후 OAuth 복귀 시 자동 등록) 또는 초대 코드를 직접 입력했을 때 **서로 1개씩** 적립되고, 초대한 사람 적립은 **평생 최대 5개**(`claim_referral` RPC와 같은 상한)입니다. 로그인 전·오프라인(미니앱)에서는 `localStorage` 기반 미리보기로 같은 5장 상한을 지킵니다.
- Supabase 세션은 **도메인(origin)별로 저장**됩니다. 그래서 `bbsaju.com`에서 로그인한 계정을 `tarot.bbsaju.com`에서 처음 한 번 더 로그인해야 합니다(같은 카카오·Google 계정으로 1탭, 같은 계정·같은 별 잔액 그대로).
- **오프라인/CDN 장애 시 폴백**: supabase-js CDN이 로드되지 않으면 로그인 UI만 조용히 물러나고, 타로 뽑기·리딩·기록·별 미리보기는 로컬에서 그대로 동작합니다(콘솔 경고 1줄만 남고 오류 없음).
- 현재 990원 모드는 기존과 같은 **무료 미리보기** 상태이고, 별 **차감(사용) RPC는 아직 DB에 없어** 잔액 표시까지만 연동돼 있습니다. 다음 단계에서 `spend_ticket` 같은 SECURITY DEFINER RPC를 만든 뒤 `BBSajuAuth.client.rpc(...)`로 연결하면 됩니다.

## 배포 후 남은 설정 (나중에 Supabase / Kakao / Google 콘솔에서)

1. **Supabase → Authentication → URL Configuration → Redirect URLs**에 아래를 추가
   - `https://tarot.bbsaju.com/**`
   - (선택) `https://tarot.bbsaju.com/`
   - ※ Site URL은 `https://bbsaju.com` 그대로 둡니다.
2. **Kakao Developers → 앱 설정 → 플랫폼 → Web** 사이트 도메인에 `https://tarot.bbsaju.com` 추가
   - OAuth Redirect URI는 지금처럼 Supabase 콜백(`https://gawrhizkwnisbppgazfl.supabase.co/auth/v1/callback`) 하나만 쓰면 됩니다.
3. (선택) **Google Cloud OAuth 클라이언트**의 Authorized JavaScript origins에 `https://tarot.bbsaju.com` 추가
   - Google 승인 리다이렉트 URI는 지금처럼 Supabase 콜백 하나만 쓰면 됩니다.
4. **가비아 DNS**: `CNAME` 레코드 `tarot` → `hkp108260-spec.github.io.` (1줄 추가, 도메인 구매 없음) → GitHub Pages Settings에 Custom domain `tarot.bbsaju.com` 등록·HTTPS 발급 대기

## 참고

- `byeolbyeol-tarot-web/index.html`과 `tarot-miniapp/index.html`(Pickle 미니앱)은 **같은 파일**입니다. 카드 뒷면 base64(85,275자)는 원본과 바이트 단위로 같고, `auth-client-patch.js`도 두 폴더에 같은 내용으로 들어 있습니다.
- 빌드/테스트 스크립트: `tmp_tarot_upgrade/build_v2.py`, `tmp_tarot_upgrade/test_v2.py` (QuickJS 가짜 DOM으로 4개 언어 × 7개 모드 × 78장 카드를 전부 실행 검증).
- `cardback.png`는 `og-image.png`·`favicon.png` 제작에 쓴 원본 일러스트입니다(페이지 안에는 최적화된 JPEG data URI가 심겨 있어 따로 불러오지 않습니다).
- 타로 풀이는 재미와 자기 성찰을 위한 오락·참고용 콘텐츠이며, 의학·법률·재무 등의 전문적 판단을 대체하지 않습니다.
- **🔮 타로 가이드·사전 (`guide/`)** — SEO·AdSense 대비 정적 가이드/사전: `guide/index.html`(허브·별별타로 소개·FAQ), `guide/tarot-basics.html`(타로 입문 가이드), `guide/major-arcana.html`(메이저 22장), `guide/minor-arcana.html`(마이너 56장·슈트 필터 탭), `guide/privacy.html`·`guide/terms.html`(정적 정책 페이지) + 루트 `sitemap.xml`·`robots.txt`. 카드 사전 문구는 `index.html`의 78장 데이터(`MAJOR`·`MINOR`·영문명)에서 그대로 생성. 메인 홈의 UI·동작은 그대로 두고 푸터에 `타로 사전` 링크 하나만 추가. 광고 스크립트(ca-pub)는 아직 넣지 않음.
