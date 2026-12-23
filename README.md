# 별별타로 (tarot.bbsaju.com)

- 별별사주(`https://bbsaju.com`)의 자매 서비스 — 정통 타로 78장(정·역 156가지 풀이) 웹 버전
- 메뉴: **오늘의 타로**(무료 · 1장, 매일의 메시지) · **연애 속마음**(990원 · 3장 리딩) · **고민 해결**(990원 · 3장 리딩)
- 카드 고르기: `정통 78장 전체` / `메이저 22장만` · 최근 뽑은 타로 5개는 브라우저 `localStorage`에만 저장
- 카드 고르기 화면: 12장의 카드가 **반달 부채꼴(팬)**로 펼쳐집니다 — 카드를 톡 누르면 그 자리에서 곧게 일어서며 뒤집히고(골드 글로우 · 고른 순서 배지 `1`/`2`/`3`), 다시 톡 누르면 선택이 풀립니다. 마우스 호버·키보드 포커스에서도 같은 리프트 효과, `prefers-reduced-motion`에서는 애니메이션을 끕니다.
- 상단 **`← 별별사주 홈`** 링크(`https://bbsaju.com`) · **`로그인`** 버튼, 하단 푸터(개인정보처리방침 · 이용약관 모달 · 문의 `hkp108260@gmail.com` · `© 2026 별별타로 (tarot.bbsaju.com)`)
- SNS·검색 미리보기용 `og-image.png`(1200×630) · `favicon.png`(192×192) · GitHub Pages 커스텀 도메인용 `CNAME`(`tarot.bbsaju.com`)
- 정적 파일 구성(`index.html`, `auth-client-patch.js`, `og-image.png`, `favicon.png`, `cardback.png`, `CNAME`, `README.md`)이라 GitHub Pages에 그대로 올리면 배포 끝

## 로그인 · 공용 990원 티켓 (별별사주와 같은 Supabase)

- `auth-client-patch.js`는 **별별사주(`bbsaju.com`)와 같은 Supabase 프로젝트**를 씁니다.
  - `https://gawrhizkwnisbppgazfl.supabase.co` · Publishable key `sb_publishable_eowr2ruHaJF54mHckcWayw_9CLHZ07c`
  - 별별사주용 `auth-client-patch.js`와 설정·동작이 같고, 다른 점은 `siteUrl()`이 **`window.location.origin + '/'`**(= `https://tarot.bbsaju.com/`)를 OAuth·매직링크 `redirectTo`로 돌려주는 것뿐입니다.
- 같은 계정(카카오 · Google · 이메일 매직링크)과 같은 `profiles` 행을 쓰므로 **990원 티켓 잔액(`profiles.tickets`)이 별별사주와 공용**입니다. 로그인 후 우측 로그인 버튼을 누르면 계정 메뉴에 `내 990원 티켓 N장`이 표시되고, 990원 3장 리딩 아래 미리보기 문구에도 공용 잔액 한 줄이 붙습니다.
- Supabase 세션은 **도메인(origin)별로 저장**됩니다. 그래서 `bbsaju.com`에서 로그인한 계정을 `tarot.bbsaju.com`에서 처음 한 번 더 로그인해야 합니다(같은 카카오·Google 계정으로 1탭, 같은 계정·같은 티켓 잔액 그대로).
- **오프라인/CDN 장애 시 폴백**: supabase-js CDN이 로드되지 않으면 로그인 UI만 조용히 물러나고, 타로 뽑기·리딩·기록은 기존처럼 로컬에서 그대로 동작합니다(콘솔 경고 1줄만 남고 오류 없음). 로그인 버튼을 누르면 "인터넷에 연결되면 로그인할 수 있어요" 안내만 뜹니다.
- 현재 990원 모드는 기존과 같은 **무료 미리보기** 상태이고, 티켓 **차감(사용) RPC는 아직 DB에 없어** 잔액 표시까지만 연동돼 있습니다. 다음 단계에서 `spend_ticket` 같은 SECURITY DEFINER RPC를 만든 뒤 `BBSajuAuth.client.rpc(...)`로 연결하면 됩니다.

## 배포 후 남은 설정 (나중에 Supabase / Kakao / Google 콘솔에서)

1. **Supabase → Authentication → URL Configuration → Redirect URLs**에 아래를 추가
   - `https://tarot.bbsaju.com/**`
   - (선택) `https://tarot.bbsaju.com/`
   - ※ Site URL은 `https://bbsaju.com` 그대로 둡니다.
2. **Kakao Developers → 앱 설정 → 플랫폼 → Web** 사이트 도메인에 `https://tarot.bbsaju.com` 추가
   - OAuth Redirect URI는 지금처럼 Supabase 콜백(`https://gawrhizkwnisbppgazfl.supabase.co/auth/v1/callback`) 하나만 쓰면 됩니다.
3. (선택) **Google Cloud OAuth 클라이언트**의 Authorized JavaScript origins에 `https://tarot.bbsaju.com` 추가
   - Google 승인 리다이렉트 URI는 지금처럼 Supabase 콜백 하나만 쓰면 됩니다.
4. **가비아 DNS**: `CNAME` 레코드 `tarot` → `hkp108260-spec.github.io.` (1줄 추가, 도메인 추가 구매 없음) → GitHub Pages Settings에 Custom domain `tarot.bbsaju.com` 등록·HTTPS 발급 대기

## 참고

- `byeolbyeol-tarot-web/index.html`은 `tarot-miniapp/index.html`(Pickle 미니앱, 원본 유지)에 웹용 헤더·푸터·모달·로그인 연동을 얹은 것입니다. 타로 코드와 카드 뒷면 데이터(85275자 base64)는 원본과 바이트 단위로 같습니다.
- `cardback.png`는 `og-image.png`·`favicon.png` 제작에 쓴 원본 일러스트입니다(페이지 안에는 최적화된 JPEG data URI가 심겨 있어 따로 불러오지 않습니다).
- 타로 풀이는 재미와 자기 성찰을 위한 오락·참고용 콘텐츠이며, 의학·법률·재무 등의 전문적 판단을 대체하지 않습니다.
