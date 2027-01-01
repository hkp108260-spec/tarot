/* ============================================================================
 * 별별타로 (tarot.bbsaju.com) — Service Worker (PWA + 매일 아침 타로 웹 푸시)
 * ----------------------------------------------------------------------------
 *  • HTML(내비게이션)은 반드시 Network-First — 캐시 때문에 수정본이 안 보이는
 *    일을 막고, 오프라인일 때만 마지막으로 받아 둔 HTML로 폴백합니다.
 *  • 정적 파일(아이콘/매니페스트/카드 이미지)은 브라우저 기본 처리에 맡깁니다
 *    (SW가 가로채지 않아 기존 캐시·로딩 동작을 건드리지 않음).
 *  • v2: 진한 보라 바탕 앱 아이콘(icons/*-v2.png)으로 교체 — HTML 캐시 이름도 갱신.
 *  • v3: 알림 ON 스위치 먹통 수정(push-client-patch.js v1.2.0) 배포에 맞춰 캐시 갱신.
 *  • v4: 실제 웹 푸시 서버 연결(VAPID 공개키 반영) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v5: 🔠 큰 글씨 모드(홈 3×2 → 2×3 · localStorage.tarot_large_text) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v6: 📧 문의 메일 help.bbstudio@gmail.com 변경(푸터·약관·개인정보처리방침·가이드 4개 언어)에 맞춰 HTML 캐시 이름 갱신.
 *  • v7: 📚 타로 사전(/guide/) 최신 메뉴·기능 반영(6페이지)에 맞춰 HTML 캐시 이름 갱신.
 *  • v8: 🔒 보안 패치(R5 Supabase SDK 버전 핀+SRI, CSP·referrer 메타, 개인정보처리방침 푸시 구독 정보)에 맞춰 HTML 캐시 이름 갱신.
 *  • v9: 🔗 별별 패밀리 3총사 크로스 링크(상단 별별손금 ↗ 탭) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v10: 3개 앱 통일 2줄 헤더(1줄 사주·타로·손금 3탭 / 2줄 가+ 큰 글씨·언어·로그인) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v11: 1줄 3탭 브랜드 아이콘 복원(icons/tab-saju.png·tab-tarot.png·tab-palm.png 로컬 아이콘 20×20) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v12: 심층 분석 차액 ⭐ +별 1개 전 모드 확대(7모드 · 기본 리딩 뒤 차액 안내) · 하단 면책·약관 AI 기반 고지(4개 국어) · 홈 맨 아래 '📲 홈 화면에 추가' 버튼 standalone에서도 항상 표시 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v13: 3개 앱 하단 카드 순서 통일(📚 내 보관함 → 🎁 별 나눠주기 → 🔔 아침 타로 알림 → 📲 홈 화면에 추가) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v14: 3개 앱 아침 알림 문구·배지·시간 표시 통일(제목·켜짐/꺼짐·매일 {시간} 문구·⏰ 알림 시간 라벨, 4개 국어) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v15: 🌶️ 빨간맛 속마음 타로 '사이다 할멈' 팩폭 말투 전면 개편(4개 국어 · SPICY_I18N·SPICY_FLAG_52·시빌라 52장 카드 문구) · 리딩 헤더 배지 · 결과 카드 '할멈의 한마디' · 사업자등록번호·주소 반영 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • push 이벤트 → 알림 표시, notificationclick → 열린 창 포커스 또는 새 창.
 *  • v16: 📞 고객센터 전화번호 010-8082-9466(EN/JA/ZH +82-10-8082-9466) 반영(약관·개인정보 4개 국어 및 guide 약관·개인정보) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v17: 📲 '홈 화면에 앱으로 설치' 필 카드·2단계 안내 모달 개편(standalone 자동 숨김 · accepted 숨김+토스트 · dismissed 유지 · 4개 국어 KO·EN·JA·ZH) 배포에 맞춰 HTML 캐시 이름 갱신.
 *  • v18: 📊 Google Analytics 4(GA4 · G-R2QB28SVJ1) 설치 — index·guide 6페이지 gtag.js · CSP에 googletagmanager/google-analytics 최소 허용 · 개인정보처리방침 4개 국어 GA4 고지 반영.
 *  • v19: 👵 별별타로 '빨간맛 속마음 타로' 간판 → '사이다 할멈(속마음 팩폭)'으로 전면 개명(4개 국어 · KO 사이다 할멈 / EN Sassy Granny / JA 辛口ばあちゃん / ZH 毒舌阿嬤) — 홈 타일 제목·부제, 안내 모달, 리딩·통합 리딩, 공유 카드, 업셀, 약관·가이드 반영(내부 spicy 키·localStorage·GA4 이벤트는 유지).
 *  • v20: 🎁 친구초대 '하루 최대 3명' 개편 — 초대 링크로 신규 첫 로그인 완료 기준 · 매일 자정(KST) 초기화 · 누적 제한 없음 · 초대 모달 오늘 초대 N/3 카운터·조건 안내 · 4개 국어·약관·guide 반영 · auth-client-patch 오늘 카운트 갱신.
 *  • v21: 📊 익명 방문 카운터(visit-beacon.js) 추가 — 페이지 열림 1회 익명 방문 1건을 별별스튜디오 Supabase record_visit RPC 로 전송(개인정보 없음 · 하루마다 바뀌는 무작위 키 bb_vk_d · 실패해도 조용히 무시).
 *  • v24: 🧱 하단 유틸리티 3카드 + 푸터 3개 앱 통일 (2026-12-30) — 아침 타로 알림 카드를 사주·손금과 같은 구조로(🔔·제목·꺼짐/켜짐·스위치 헤드 행 + 흰 라운드 상자 안 ⏰ 알림 시간 행 · 아이콘 42 · 스위치 52×30 · 시간 선택 36px) · 푸터 3줄(개인정보처리방침 · 이용약관 · 타로 사전 / 문의 help.bbstudio@gmail.com / © 2026 별별타로 (tarot.bbsaju.com)) · push-client-patch.js?v=1.5.0 · sw.js tarot-sw-v24 / tarot-html-v24.
 *  • v23: 🌍 언어별 공유 버튼·뒤로가기로 모달 닫기·외국어에서 카카오 로그인 숨김(2026-12-30) — 별 나눠주기 공유 행을 언어마다 다시 그림(ko KakaoTalk·Naver·SMS / en WhatsApp·Telegram·X / ja LINE·X·SMS / zh LINE·WhatsApp·FB + Copy·More, 5개로 More 잘림 해소) · 모달을 열면 history 엔트리를 쌓아 Back 이 앱을 나가지 않고 모달만 닫음 · EN/JA/ZH 로그인에서 카카오 버튼 숨김(Google 우선) · sw.js tarot-sw-v23 / tarot-html-v23.
 *  • v22: 🌐 언어 자동감지·?lang= 우선 적용 — 첫 방문 브라우저 언어(ko/ja/zh→해당 언어 · 그 외→en) · URL ?lang=(ko/en/ja/zh/zh-Hant/zh-TW/zh-HK/zh-MO, zh*→繁體中文) 최우선·localStorage 저장 · 상단 탭·교차 링크에 현재 언어 ?lang= 유지 · visit-beacon p_lang 반영(URL ?lang= 우선) · sw.js tarot-sw-v22 / tarot-html-v22.
 *  • v25: 🎁 별 초대 '하루 최대 5명' 확대 (2026-12-31) — 하루 최대 3명 → 5명 (4개 국어 초대 모달·토스트·약관·guide·README·auth-client-patch 문구 · 오늘 초대 N/5 카운터 · REFERRER_DAILY_CAP 5) · auth-client-patch.js?v=daily5 · sw.js tarot-sw-v25 / tarot-html-v25.
 *  • v26: 💵 해외 가격표 현지 통화 통일 (2026-12-31) — JA UP_PRICES ¥150/¥300/¥450 · 차액 ¥150 · 충전팩 안내 EN 3개 $2.99·5개 $4.99·10+1개 $9.99 / JA ¥450·¥750·¥1,500 / ZH NT$90·NT$150·NT$300 (KO 4,500원 유지) · sw.js tarot-sw-v26 / tarot-html-v26.
 *  • v27: 🛡️ 자동번역 방지·lang 동기화 (2026-12-31) — <meta name="google" content="notranslate"> + <html translate="no" class="notranslate">(index.html·en/index.html) · ?lang= 전환 시 document.documentElement.lang = ko/en/ja/zh-Hant 동기화 확인 · sw.js tarot-sw-v27 / tarot-html-v27.
 *  • v28: 🍪 공통 언어 쿠키 bb_lang(.bbsaju.com) 동기화 + 뒤로가기(bfcache·back_forward) 복귀 시 쿠키 최우선 반영 + ko 교차 링크 ?lang=ko 명시 (2027-01-01) — ① 언어 변경·부팅 확정 시 bb_lang=<ko|en|ja|zh> 쿠키 저장(Domain=.bbsaju.com·Path=/·Max-Age=1년·SameSite=Lax·Secure, 로컬 테스트는 Domain/Secure 생략) ② 새 탭/직접 진입은 ?lang= → bb_lang → localStorage → navigator.language → ko ③ 뒤로가기·pageshow(persisted) 복원 시 bb_lang 최우선으로 UI·교차 앱 링크(href ?lang=) 즉시 갱신 ④ bbsaju.com·songeum.bbsaju.com 링크는 ko 도 항상 ?lang=ko 명시 ⑤ sw.js tarot-sw-v28 / tarot-html-v28.
 *  • v29: ⭐ 별 유효기간 1년 약관·충전 안내 (2027-01-01) — 이용약관 4개 국어(⭐ 별의 충전·사용)에 "⭐ 별의 유효기간은 결제·지급일로부터 1년입니다(유료·무상 동일)"(EN·JA·ZH 동일) 추가 · 별 나눠주기(별 충전) 모달 별 가격 안내에 "유효기간 1년"(EN Valid for 1 year · JA 有効期限 1年 · ZH 有效期限 1年) · guide 약관 KO 반영 · sw.js tarot-sw-v29 / tarot-html-v29.
 * ========================================================================== */
const SW_VERSION = "tarot-sw-v29";
const HTML_CACHE = "tarot-html-v29";
const HTML_NETWORK_TIMEOUT_MS = 6000;

self.addEventListener("install", () => {
  // 새 버전을 바로 대기열에 올림
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => (k.startsWith("tarot-html-") || k.startsWith("tarot-sw-")) && k !== HTML_CACHE)
            .map((k) => caches.delete(k))
        );
      } catch (e) {}
      try { await self.clients.claim(); } catch (e) {}
    })()
  );
});

function isHTMLRequest(request, url) {
  if (request.mode === "navigate") return true;
  const accept = request.headers.get("accept") || "";
  if (accept.includes("text/html")) return true;
  return url.pathname === "/" || url.pathname.endsWith("/") || url.pathname.endsWith(".html");
}

async function networkFirstHTML(request) {
  const cache = await caches.open(HTML_CACHE);
  const TIMEOUT = "__TIMEOUT__";

  // 네트워크가 항상 우선 — 성공한 응답만 캐시에 보관
  const networkPromise = fetch(request).then((res) => {
    if (res && res.ok && res.type === "basic") {
      try { cache.put(request, res.clone()); } catch (e) {}
    }
    return res;
  });
  networkPromise.catch(() => {}); // 타임아웃으로 캐시를 먼저 돌려준 뒤 생길 수 있는 unhandled rejection 방지

  const cacheLookup = cache.match(request).then((cached) => {
    if (cached) return cached;
    return cache.match("/index.html").then((idx) => idx || cache.match("/"));
  }).catch(() => null);

  const timeout = new Promise((resolve) => setTimeout(() => resolve(TIMEOUT), HTML_NETWORK_TIMEOUT_MS));

  try {
    const winner = await Promise.race([networkPromise, timeout]);
    if (winner !== TIMEOUT) return winner;
    // 네트워크가 아주 느릴 때만 캐시로 먼저 응답 (오프라인·불안정 대비)
    const cached = await cacheLookup;
    if (cached) return cached;
    return await networkPromise;
  } catch (e) {
    const cached = await cacheLookup;
    if (cached) return cached;
  }
  return new Response(
    "<!doctype html><meta charset=\"utf-8\"><title>별별타로</title><body style=\"font-family:sans-serif;text-align:center;padding:40px\">오프라인 상태예요. 연결 후 다시 열어 주세요 🌙</body>",
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; // CDN·Supabase 등 외부 요청은 그대로 통과
  if (isHTMLRequest(request, url)) {
    event.respondWith(networkFirstHTML(request));
  }
  // 그 외 정적 파일은 SW가 가로채지 않음
});

/* ──────────────────────────────────────────────────────────────────────────
 * Web Push
 * ────────────────────────────────────────────────────────────────────────── */
const DEFAULT_PUSH = {
  title: "오늘의 타로 카드가 도착했어요 🃏",
  body: "오늘 하루의 흐름을 확인해 보세요 ✨",
  url: "/?from=daily-push",
  tag: "tarot-daily",
  icon: "/icons/icon-192-v2.png",
  badge: "/icons/badge-72.png"
};

function normalizePushPayload(raw) {
  const out = Object.assign({}, DEFAULT_PUSH);
  if (!raw) return out;
  try {
    const data = raw.json();
    if (data && typeof data === "object") {
      if (typeof data.title === "string" && data.title) out.title = data.title;
      if (typeof data.body === "string" && data.body) out.body = data.body;
      if (typeof data.url === "string" && data.url) out.url = data.url;
      if (typeof data.tag === "string" && data.tag) out.tag = data.tag;
      if (typeof data.icon === "string" && data.icon) out.icon = data.icon;
      if (typeof data.badge === "string" && data.badge) out.badge = data.badge;
    }
  } catch (e) {
    try {
      const text = raw.text();
      if (text) out.body = text;
    } catch (e2) {}
  }
  return out;
}

self.addEventListener("push", (event) => {
  const payload = normalizePushPayload(event.data);
  const target = new URL(payload.url, self.location.origin).href;
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      badge: payload.badge,
      tag: payload.tag,
      renotify: true,
      data: { url: target, from: "daily-push" }
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || DEFAULT_PUSH.url;
  const target = new URL(rawUrl, self.location.origin).href;
  event.waitUntil(
    (async () => {
      try {
        const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        for (const win of wins) {
          if (new URL(win.url).origin === self.location.origin) {
            try { await win.focus(); } catch (e) {}
            try { win.postMessage({ type: "TAROT_DAILY_PUSH", url: target }); } catch (e) {}
            return;
          }
        }
        await self.clients.openWindow(target);
      } catch (e) {
        try { await self.clients.openWindow(target); } catch (e2) {}
      }
    })()
  );
});
