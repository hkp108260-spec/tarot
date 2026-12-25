# 🔔 별별타로 아침 타로 알림(웹 푸시 + PWA) — 서버 연결 가이드

> 웹사이트(PWA · 매니페스트 · 서비스워커 · ON/OFF 스위치 · 테스트 알림 미리보기)는
> 이미 `tarot.bbsaju.com` 에 배포되어 동작합니다.
> **아래 5단계는 "매일 아침 8:00에 자동으로 실제 푸시가 도착"하게 만드는 서버 연결 작업**이며,
> 이 저장소에는 준비 파일만 있고 **아직 실행·배포되지 않았습니다.**
> (VAPID 비밀키 · Supabase Secret · Edge Function 배포 · pg_cron 등록은 아직 안 된 상태)

---

## 0. 현재 상태 (정직한 구분)

| 구분 | 상태 |
|---|---|
| PWA (`manifest.webmanifest`, `sw.js`, 아이콘 192/512) | ✅ 배포됨 |
| 🔔 아침 타로 알림 ON/OFF 스위치 (홈 카드 · 결과 하단 · 계정 메뉴, 4개 언어) | ✅ 배포됨 |
| 첫 방문 자동 권한 팝업 | ✅ 없음 (스위치를 누를 때만 `Notification.requestPermission()`) |
| iOS Safari 3단계 홈 화면 추가 안내 · 권한 거부 안내 · 선택형 `📲 홈 화면에 추가` | ✅ 배포됨 |
| `🔔 테스트 알림 미리보기` (실제 알림 모양 즉시 체험) | ✅ 배포됨 |
| VAPID 키 · Supabase 테이블/RPC | ⏳ 준비 파일만 있음 (`push_subscriptions.sql` 실행 필요) |
| Edge Function `send-daily-tarot-push` 배포 | ⏳ 초안만 있음 (`index.ts`) |
| 매일 아침 8:00 자동 발송 (pg_cron) | ⏳ 미등록 |

VAPID 공개 키가 비어 있는 동안 스위치를 켜면:
- 서버 구독(`pushManager.subscribe`)은 시도하지 않고(키가 없으면 불가),
- 이 기기에 설정만 저장하며 **"알림 설정이 저장되었어요. 매일 발송 서버 연결 후 자동으로 도착해요!"** 라고 정직하게 안내하고,
- `🔔 테스트 알림 미리보기` 로 알림창 모양을 바로 체험할 수 있습니다.

---

## 1. VAPID 키 만들기 (한 번만)

로컬 컴퓨터에서 (저장소에는 **공개 키만** 커밋):

```bash
npx web-push generate-vapid-keys
```

출력 예시(형식만 보여 주는 가짜 값 — 실제 출력값으로 바꿔 넣으세요):
```
Public Key:
<PUBLIC_KEY_여기에_붙여넣기 — 길고 URL-safe 한 문자열>

Private Key:
<PRIVATE_KEY_여기에_붙여넣기 — 절대 커밋 금지>
```

- **Public Key** → 사이트 코드에 넣기 (아래 2단계). 공개해도 안전한 값입니다.
- **Private Key** → 절대 GitHub · JS · HTML · 문서에 넣지 마세요. Supabase Secret 으로만 넣습니다.

---

## 2. 공개 키를 사이트에 연결

`push-client-patch.js` 맨 위:

```js
var VAPID_PUBLIC_KEY_DEFAULT = "<PUBLIC_KEY_여기에_붙여넣기>"; // ← Public Key 붙여넣기
```

또는 `index.html` 에서 `push-client-patch.js` 보다 먼저:

```html
<script>window.TAROT_PUSH_CONFIG = { vapidPublicKey: "<PUBLIC_KEY>" };</script>
```

공개 키를 넣으면 스위치 ON 시 `pushManager.subscribe()` → `register_push_subscription` RPC 로
구독이 DB에 저장됩니다. (이후 커밋·푸시하면 사이트에 반영)

---

## 3. DB 준비 — `push_subscriptions.sql` 실행

Supabase 대시보드 → **SQL Editor** → `supabase/push_subscriptions.sql` 전체 붙여넣고 **Run**.
(여러 번 실행해도 안전합니다 · 별별사주와 `service` 컬럼으로 같은 테이블을 공유합니다)

만드는 것:
- 테이블 `public.push_subscriptions` — `service ('saju' | 'tarot')`, `endpoint`(unique), `p256dh`, `auth`, `timezone`, `send_hour`(기본 8), `lang`, `enabled`, `last_sent_at`, `fail_count` …
- RLS 활성화 — anon/authenticated 는 직접 쓰기 불가, 로그인 사용자는 자기 행만 SELECT
- RPC `register_push_subscription(p_service, p_endpoint, p_p256dh, p_auth, p_timezone, p_send_hour, p_lang)`
- RPC `unregister_push_subscription(p_service, p_endpoint)`
- 브라우저 클라이언트(`push-client-patch.js`)는 `p_service: "tarot"` 로 두 RPC 를 호출합니다.

---

## 4. Supabase Secrets + Edge Function 배포

### 4-1. Secrets 설정

Supabase 대시보드 → Project Settings → Edge Functions → Secrets (또는 CLI):

```bash
supabase secrets set \
  VAPID_PUBLIC_KEY="<PUBLIC_KEY>" \
  VAPID_PRIVATE_KEY="<PRIVATE_KEY>" \
  VAPID_SUBJECT="mailto:bbsaju.help@gmail.com" \
  CRON_SECRET="<길고 무작위인 문자열 — 예: openssl rand -hex 32>"
```

`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 는 Supabase 가 Edge Function 에 자동 주입합니다.

### 4-2. 함수 배포

```bash
supabase functions deploy send-daily-tarot-push --project-ref gawrhizkwnisbppgazfl
```

(프로젝트 폴더: `supabase/functions/send-daily-tarot-push/index.ts`)

### 4-3. 수동 테스트

```bash
# 1) 발송 대상만 확인 (dryRun)
curl -s -X POST "https://gawrhizkwnisbppgazfl.supabase.co/functions/v1/send-daily-tarot-push?service=tarot&dryRun=1" \
  -H "Authorization: Bearer <SUPABASE_ANON_KEY>" \
  -H "x-cron-secret: <CRON_SECRET>"

# 2) 시각 무시하고 전체 발송 (테스트 기기 1대만 켜 둔 상태에서)
curl -s -X POST "https://gawrhizkwnisbppgazfl.supabase.co/functions/v1/send-daily-tarot-push?service=tarot&force=1" \
  -H "Authorization: Bearer <SUPABASE_ANON_KEY>" \
  -H "x-cron-secret: <CRON_SECRET>"
```

응답 예: `{"ok":true,"service":"tarot","checked":12,"due":3,"sent":3,"failed":0,"removed":0,...}`

---

## 5. 매시간 스케줄 등록 (pg_cron + pg_net)

Supabase 대시보드 → Database → Extensions 에서 `pg_cron`, `pg_net` 활성화 후 SQL Editor 에서 1회 실행:

```sql
select cron.schedule(
  'send-daily-tarot-push',
  '0 * * * *',   -- 매시 정각(UTC 기준 cron이지만 발송 시각은 구독별 timezone/send_hour 로 판단)
  $$
  select net.http_post(
    url := 'https://gawrhizkwnisbppgazfl.supabase.co/functions/v1/send-daily-tarot-push?service=tarot',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <SUPABASE_ANON_KEY>',
      'x-cron-secret', '<CRON_SECRET>'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
```

- 구독 행의 `timezone`(브라우저가 보낸 IANA 시간대, 기본 `Asia/Seoul`) 기준으로 현지 시각이 `send_hour`(기본 8)인 순간에만 발송됩니다.
- 8시 발송이 실패하면 9시에 한 번 더 시도(catch-up)하고, 20시간 안에 보낸 적이 있으면 다시 보내지 않습니다.
- `404 / 410` 응답(앱 삭제 등)은 구독 행을 자동 삭제, 그 외 오류는 5회 누적 시 `enabled=false`.
- 스케줄 확인: `select jobid, jobname, schedule, active from cron.job;`
- 해제: `select cron.unschedule('send-daily-tarot-push');`

> `CRON_SECRET` 을 cron SQL 에 직접 쓰기 싫으면 Supabase Vault 에 저장하고
> `(select decrypted_secret from vault.decrypted_secrets where name = 'tarot_cron_secret')` 로 읽어도 됩니다.

---

## 6. 제약·확인 사항

- **iOS**: 16.4 이상 + **Safari → 공유 → 홈 화면에 추가**한 PWA(standalone)에서만 웹 푸시가 됩니다. 일반 Safari 탭에서는 스위치를 누르면 3단계 안내 시트가 뜹니다.
- **Android Chrome / PC Chrome·Edge·Firefox·macOS Safari 16+**: 일반 브라우저 탭에서도 동작.
- 알림 권한을 한 번 **차단(denied)** 하면 사이트에서 다시 요청할 수 없습니다 → 브라우저 주소창의 사이트 설정에서 '허용'으로 바꿔야 하며, 스위치를 누르면 그 안내가 1줄로 표시됩니다.
- 브라우저 푸시 서비스(FCM/APNs/Mozilla)는 무료입니다. 별도 유료 서비스 가입은 필요 없습니다.
- 발송 문구는 구독의 `lang`(ko/en/ja/zh)에 맞춰 4개 언어로 나갑니다.
- ⚠️ 이 문서의 `<...>` 자리표시자(키·시크릿)를 실제 값으로 바꿀 때 **비밀 키를 GitHub 에 커밋하지 마세요.**
