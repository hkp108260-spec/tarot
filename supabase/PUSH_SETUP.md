# 🔔 별별타로 아침 타로 알림(웹 푸시 + PWA) — 서버 연결 완료 · 운영 메모

> **현재 상태 (2026-12-25 연결 완료)**
> - ✅ 프런트엔드(`push-client-patch.js` · `sw.js` `tarot-sw-v4`) — VAPID **공개키** 반영 → 라이브 `https://tarot.bbsaju.com`
> - ✅ Supabase 공용 테이블 `public.push_subscriptions` (`service = 'saju' | 'tarot'`) + RPC `register_push_subscription` / `unregister_push_subscription`
> - ✅ Edge Function `send-daily-tarot-push` 배포 완료 (`verify_jwt = false`, 함수 안에서 `x-cron-secret` 검증)
> - ✅ Edge Function Secrets 등록: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`, `PUSH_CRON_SECRET`(별별사주와 공용 이름)
> - ✅ pg_cron `send-daily-tarot-push` (`0 * * * *`, 매시 정각 UTC) 등록 — Vault `tarot_cron_secret`
> - 이 문서와 저장소에는 **비밀값이 하나도 없습니다.** VAPID **공개키만** `push-client-patch.js`의 `VAPID_PUBLIC_KEY_DEFAULT`에 있습니다.

## 동작 방식

- **알림 ON** → `pushManager.subscribe()` → `register_push_subscription(p_service: 'tarot', ..., p_timezone, p_send_hour, p_lang)` RPC로 저장
  (로그인 전 anon 도 가능 · 로그인 상태면 `user_id` 기록 · 이미 켜 둔 사용자는 앱을 열 때 자동 재구독)
- **알림 시간 변경**(07·08(기본)·09·10·12·18·20·21시 KST) → 같은 RPC로 `send_hour` 갱신
- **알림 OFF** → `unregister_push_subscription('tarot', endpoint)` → `enabled = false` + 브라우저 구독 해제
- **매시 정각 pg_cron** → `net.http_post(send-daily-tarot-push?service=tarot, x-cron-secret: vault.tarot_cron_secret)`
  → 구독의 `timezone` 기준 현지 시각이 `send_hour` 인 행에만 발송 · 8시 실패 시 9시 catch-up · 20시간 내 재발송 없음
  → `404 / 410` 응답 구독은 자동 삭제 · 그 외 오류는 5회 누적 시 `enabled = false`
- **알림 클릭** → `https://tarot.bbsaju.com/?from=daily-push` → 오늘의 타로

## 수동 확인

```bash
BASE="https://gawrhizkwnisbppgazfl.supabase.co/functions/v1/send-daily-tarot-push?service=tarot"

# 1) 발송 대상만 확인
curl -s -X POST "$BASE&dryRun=1" -H "x-cron-secret: <CRON_SECRET>"

# 2) 시각 무시하고 대상 구독 전체에 실제 발송 (테스트 기기 1대만 켜 둔 상태에서)
curl -s -X POST "$BASE&force=1" -H "x-cron-secret: <CRON_SECRET>"
```

- 시크릿 값: Pickle Vault `CRON_SECRET` · Supabase Vault `tarot_cron_secret` (값은 여기 적지 않음)
- 스케줄 확인: `select jobname, schedule, active from cron.job;` · 실행 기록: `select * from cron.job_run_details order by start_time desc limit 5;`
- 되돌리기: `select cron.unschedule('send-daily-tarot-push');`

## 제약·확인 사항

- **iOS**: 16.4 이상 + **Safari → 공유 → 홈 화면에 추가**한 PWA(standalone)에서만 웹 푸시가 됩니다. 일반 Safari 탭에서는 3단계 안내 시트가 뜹니다.
- **Android Chrome / PC Chrome·Edge·Firefox·macOS Safari 16+**: 일반 브라우저 탭에서도 동작.
- 알림 권한을 한 번 **차단(denied)** 하면 사이트에서 다시 요청할 수 없습니다 → 브라우저 사이트 설정에서 '허용'으로 변경.
- 브라우저 푸시 서비스(FCM/APNs/Mozilla)는 무료이며 별도 유료 가입은 필요 없습니다.
- 발송 문구는 구독의 `lang`(ko/en/ja/zh)에 맞춰 4개 언어로 나갑니다.
- ⚠️ 이 문서의 `<...>` 자리표시자(키·시크릿)를 실제 값으로 바꿀 때 **비밀 키를 GitHub 에 커밋하지 마세요.**
