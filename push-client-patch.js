/* ============================================================================
 * 별별타로 (tarot.bbsaju.com) — 🔔 아침 타로 알림 (웹 푸시 + PWA)
 * ----------------------------------------------------------------------------
 *  • 매일 오전 8:00(KST, 기본값) 오늘의 타로 카드 알림을 켜고/끄는 ON/OFF 스위치를
 *    홈 카드 · 결과 하단 · 계정 메뉴 안에 추가합니다. (ko / en / ja / zh)
 *  • 알림 시간 선택(07·08(기본)·09·10·12·18·20·21시) — 홈 카드 · 결과 하단 ·
 *    계정 메뉴 · 켠 뒤 시트에서 고르며 localStorage(tarot_daily_push_hour)에 저장,
 *    부제에 즉시 반영하고 register_push_subscription(p_send_hour) 로 서버에 보냅니다.
 *  • 절대 첫 방문 시 Notification.requestPermission() 을 자동 호출하지 않습니다.
 *    사용자가 스위치를 직접 눌렀을 때만 권한을 요청합니다.
 *  • iOS Safari(홈 화면 추가 전)에서는 권한 요청 대신 3단계 홈 화면 추가 안내를
 *    보여 줍니다. (iOS 16.4+ 홈 화면 앱에서만 웹 푸시 가능)
 *  • v1.4.0 (2026-12-28): '📲 홈 화면에 앱으로 설치' 필 카드로 개편 (4개 국어)
 *      - 홈 하단 유틸리티 영역(아침 타로 알림 카드 바로 아래) · standalone 설치 앱·방금 수락 시 자동 숨김
 *      - beforeinstallprompt 준비됨 → 원탭 설치 팝업 (수락 → 버튼 숨김 + 토스트 / 취소 → 버튼 유지)
 *      - iOS Safari → 2단계(공유 → 홈 화면에 추가) · Android Chrome·Samsung Internet →
 *        2단계(⋮/≡ 메뉴 → 설치 및 바로가기 만들기/홈 화면에 추가) · PC → 2단계 안내
 *      - Android 인앱(카카오·인스타·네이버·Facebook·WebView) → 크롬 intent:// 링크 안내
 *      - 전용 안내 모달(#dpInstallGuide, .sheet-backdrop): X · 배경 · Esc · 확인 · History API(뒤로가기 1번)
 *        · ?install=1 진입 → 안내 모달 자동 오픈(프롬프트 준비 시 '지금 바로 설치하기' 활성화)
 *  • VAPID 공개 키가 아직 비어 있으면 pushManager.subscribe 를 시도하지 않고
 *    "알림 설정이 저장되었어요. 매일 발송 서버 연결 후 자동으로 도착해요!" 안내와
 *    함께 '🔔 테스트 알림 미리보기' 로 실제 알림 모양을 바로 체험할 수 있어요.
 *    (공개 키만 여기에 적습니다. VAPID 비밀 키는 절대 넣지 마세요 → supabase/PUSH_SETUP.md)
 *  • 오프라인 미니앱(file://, pickle://, SW 미지원 환경)에서는 아무 UI도 바꾸지
 *    않고 조용히 종료합니다.
 *  • v1.2.0 (알림 ON 스위치 먹통 수정):
 *    - 탭하는 즉시 스위치에 로컬 ON(pref)을 반영 — 권한 상태와 무관하게 1탭 반응.
 *      권한 필요/차단/미지원은 시트·토스트·부제로 정직하게 안내.
 *    - 스위치를 busy 로 disabled 잠그던 문제 제거(권한 창·SW 대기가 멈추면 영구
 *      먹통이 되던 버그) + busy 워치독, 권한 요청·SW 등록·구독 타임아웃/예외 처리.
 *    - 카드 줄(제목·부제·아이콘) 아무 곳이나 눌러도 토글(시간 선택·링크 제외).
 *    - 홈 화면 앱(standalone)에서 차단 안내 문구를 폰 설정 기준으로 표시.
 *    - onToastLocal 의 {time} 치환 누락 수정, serviceWorker 미지원 크래시 방지.
 *  • v1.3.2 (3개 앱 아침 알림 문구 통일):
 *    - 배지 꺼짐/켜짐(KO) · OFF/ON(EN·JA) · 關閉/開啟(ZH)
 *    - OFF 「매일 {time} · 오늘의 타로를 무료로 보내 드려요」 / ON 「매일 {time}에 도착해요 · 원치 않으면 언제든 OFF」
 *    - 홈·결과·계정 메뉴 시간 줄에 '⏰ 알림 시간' 라벨 추가 · 권한 차단 안내는 차단일 때만 유지
 * ========================================================================== */
(function () {
  "use strict";

  /* ────────────────────────────────────────────────────────────────────────
   * 1. CONFIG
   *    VAPID 공개 키(공개해도 안전한 값)만 넣습니다. 비밀 키는 Supabase Secret.
   *    비어 있으면 "로컬 설정 저장 + 테스트 미리보기" 모드로 동작합니다.
   * ──────────────────────────────────────────────────────────────────────── */
  var VAPID_PUBLIC_KEY_DEFAULT = "BMhRVJ7JJ0gEKCFhaeDL1knt8UHNPEoDotfP7DB1diCHWhAMIpOIjuI1hkM45ai0q8vkpVUe5YsKaIFRPh7Dqrw";
  var SEND_HOUR = 8;                        // 기본 알림 시간(시, KST)
  var STORE_KEY = "tarot_daily_push";       // ON/OFF ("1")
  var HOUR_STORE_KEY = "tarot_daily_push_hour";
  var HOUR_OPTIONS = [7, 8, 9, 10, 12, 18, 20, 21];
  var HOUR_LABELS = {
    ko: { 7: "오전 7:00", 8: "오전 8:00", 9: "오전 9:00", 10: "오전 10:00", 12: "낮 12:00", 18: "오후 6:00", 20: "오후 8:00", 21: "오후 9:00" },
    en: { 7: "7:00 AM", 8: "8:00 AM", 9: "9:00 AM", 10: "10:00 AM", 12: "12:00 PM", 18: "6:00 PM", 20: "8:00 PM", 21: "9:00 PM" },
    ja: { 7: "午前7:00", 8: "午前8:00", 9: "午前9:00", 10: "午前10:00", 12: "昼12:00", 18: "午後6:00", 20: "午後8:00", 21: "午後9:00" },
    zh: { 7: "上午 7:00", 8: "上午 8:00", 9: "上午 9:00", 10: "上午 10:00", 12: "中午 12:00", 18: "下午 6:00", 20: "下午 8:00", 21: "下午 9:00" }
  };
  var SW_FILE = "sw.js";

  var overrideCfg = (typeof window !== "undefined" && window.TAROT_PUSH_CONFIG) || {};
  var VAPID_PUBLIC_KEY = String(overrideCfg.vapidPublicKey != null ? overrideCfg.vapidPublicKey : VAPID_PUBLIC_KEY_DEFAULT).trim();

  var api = {
    version: "1.4.0",
    supported: false,
    isIOS: false,
    isStandalone: false,
    vapidConfigured: false,
    lastSheet: "",
    lastTest: null,
    lastTurnOn: null,
    lastInstall: null,
    sendHour: SEND_HOUR
  };
  if (typeof window !== "undefined") window.TarotPush = api;

  /* 오프라인 미니앱 등 http(s)가 아닌 환경: 기능 비활성(기존 화면 그대로) */
  if (typeof window === "undefined" || typeof document === "undefined") return;
  var isHttp = location.protocol === "http:" || location.protocol === "https:";
  if (!isHttp) {
    api.disabledReason = "non-http";
    return;
  }

  var ROOT = new URL("./", location.href).href;            // https://tarot.bbsaju.com/
  var SW_URL = ROOT + SW_FILE;
  var ICON_192 = ROOT + "icons/icon-192-v2.png";
  var BADGE_72 = ROOT + "icons/badge-72.png";

  /* ────────────────────────────────────────────────────────────────────────
   * 2. Localized strings (ko / en / ja / zh-Hant)
   * ──────────────────────────────────────────────────────────────────────── */
  var I18N = {
    ko: {
      title: "아침 타로 알림",
      stateOn: "켜짐", stateOff: "꺼짐",
      homeSub: "매일 {time} · 오늘의 타로를 무료로 보내 드려요",
      homeSubOn: "매일 {time}에 도착해요 · 원치 않으면 언제든 OFF",
      resSub: "매일 {time} · 오늘의 타로를 무료로 보내 드려요",
      resSubOn: "매일 {time}에 도착해요 · 원치 않으면 언제든 OFF",
      menuTitle: "🔔 아침 타로 알림",
      menuSub: "매일 {time} · 언제든 OFF",
      toggleAria: "아침 타로 알림 켜기/끄기",
      timeLabel: "알림 시간",
      timeAria: "알림 받을 시간 선택",
      timeToast: "알림 시간을 {time}으로 바꿨어요",
      installTitle: "홈 화면에 앱으로 설치",
      installSub: "메뉴 찾을 필요 없이 한 번에 바로 열기",
      installBtn: "📲 홈 화면에 앱으로 설치",
      installIos: "📲 홈 화면에 앱으로 설치",
      installInAppTitle: "앱 안에서는 바로 설치할 수 없어요",
      installInAppBody: "지금 보시는 앱(카카오톡·인스타 등)에서는 홈 화면 추가가 막혀 있어요. 크롬으로 열면 한 번에 설치할 수 있어요.",
      installOpenChrome: "크롬으로 바로 열기 →",
      installInAppTip: "버튼을 눌러도 크롬이 안 열리면 오른쪽 위 ‘⋮’ → ‘다른 브라우저로 열기’ → Chrome을 선택해 주세요.",
      installGuideTitle: "안드로이드에서 설치하기",
      installGuideStep1: "오른쪽 위 ‘⋮’ 또는 아래 ‘≡’ 메뉴",
      installGuideStep2: "‘설치 및 바로가기 만들기’ 또는 ‘홈 화면에 추가’",
      installGuideNote: "메뉴 이름은 브라우저마다 조금 다를 수 있어요.",
      guideIosLabel: "아이폰(Safari)에서 설치하기",
      guideIos1: "하단 ‘공유’ 버튼 탭",
      guideIos2: "‘홈 화면에 추가’ 탭",
      guideIosNote: "오른쪽 위 ‘추가’를 누르면 홈 화면에 생겨요.",
      guideIosInApp: "카카오톡·인스타 등 앱 안이라면 먼저 ‘Safari로 열기’를 눌러 주세요.",
      guideAndroidLabel: "안드로이드에서 설치하기",
      guideAndroid1: "오른쪽 위 ‘⋮’ 또는 아래 ‘≡’ 메뉴",
      guideAndroid2: "‘설치 및 바로가기 만들기’ 또는 ‘홈 화면에 추가’",
      guideAndroidNote: "메뉴 이름은 브라우저마다 조금 다를 수 있어요.",
      guideDesktopLabel: "PC 브라우저에서 설치하기",
      guideDesktop1: "주소창 오른쪽 설치 아이콘 또는 ‘⋮’ 메뉴",
      guideDesktop2: "‘앱 설치’ 선택",
      guideDesktopNote: "설치하면 앱처럼 열 수 있어요.",
      confirmBtn: "확인",
      closeLabel: "닫기",
      installSheetTitle: "📲 홈 화면에 앱으로 설치",
      installSheetDesc: "메뉴 찾을 필요 없이 한 번에 바로 열기",
      installSheetBody: "별별타로를 홈 화면에 추가하면 앱처럼 한 번에 열 수 있고, 아침 타로 알림도 받을 수 있어요.",
      installNow: "📲 지금 바로 설치하기",
      installNowHint: "설치 버튼을 준비하고 있어요… 잠시 후 아래 버튼이 켜져요.",
      installReady: "아래 버튼을 누르면 설치 창이 바로 떠요.",
      installWait: "설치 버튼을 준비하고 있어요…",
      iosTitle: "아이폰은 홈 화면에 추가하면 알림을 받을 수 있어요",
      iosBody: "Safari 하단의 공유 버튼을 눌러 홈 화면에 추가한 뒤, 홈 화면의 별별타로에서 알림을 켜 주세요.",
      iosSteps: ["Safari 하단의 공유 버튼(⬆️)을 누르세요", "'홈 화면에 추가'를 선택하세요", "홈 화면의 별별타로를 열고 🔔 알림을 켜세요"],
      iosNote: "iOS 16.4 이상 · 홈 화면에 추가한 별별타로(앱)에서만 알림을 켤 수 있어요.",
      iosClose: "확인했어요",
      deniedTitle: "브라우저에서 알림이 차단되어 있어요",
      deniedBody: "주소창 왼쪽 사이트 설정(🔒) → 알림 → '허용'으로 바꾼 뒤 다시 켜 주세요.",
      unsupportedTitle: "이 브라우저는 알림을 지원하지 않아요",
      unsupportedBody: "Chrome · Safari · Edge 최신 버전에서 이용해 주세요.",
      okTitleOn: "아침 타로 알림을 켰어요 🔔",
      okBodyOn: "매일 {time}에 오늘의 타로 카드를 보내 드려요. 원치 않으면 언제든 OFF 할 수 있어요.",
      okTitleLocal: "알림 설정이 저장되었어요 🔔",
      okBodyLocal: "알림 설정이 저장되었어요. 매일 발송 서버 연결 후 자동으로 도착해요!",
      previewBtn: "🔔 테스트 알림 미리보기",
      previewNote: "버튼을 누르면 1초 안에 실제 알림 모양으로 미리 보여 드려요.",
      closeBtn: "확인",
      testTitle: "오늘의 타로 카드가 도착했어요 🃏",
      testBody: "오늘 하루의 흐름을 확인해 보세요 ✨ (테스트 미리보기)",
      testSent: "테스트 알림을 보냈어요! 🔔",
      testFail: "알림을 표시할 수 없어요. 브라우저 알림 권한을 확인해 주세요.",
      onToast: "아침 타로 알림을 켰어요 🔔",
      onToastLocal: "알림 설정이 저장됐어요 · 서버 연결 후 매일 {time}에 도착해요",
      offToast: "아침 타로 알림을 껐어요 · 언제든 다시 켤 수 있어요",
      needGrant: "알림 권한을 허용해야 알림을 받을 수 있어요",
      subFailed: "알림 등록에 실패했어요. 잠시 후 다시 시도해 주세요.",
      installed: "✅ 홈 화면에 앱으로 설치했어요!",
      homeSubPending: "매일 {time} · 알림 권한을 허용하면 도착해요 · 눌러서 방법 보기",
      resSubPending: "매일 {time} · 알림 권한을 허용하면 받을 수 있어요",
      homeSubLocalOn: "매일 {time} · 설정 저장됨 · 발송 연결 후 도착해요",
      resSubLocalOn: "매일 {time} · 설정 저장됨 · 발송 연결 후 도착해요",
      homeSubDenied: "알림이 차단되어 있어요 · 눌러서 허용 방법 보기",
      menuSubOn: "매일 {time} · 켜짐 · 언제든 OFF",
      deniedBodyApp: "휴대폰 설정 → 앱 → 별별타로(또는 Chrome) → 알림 → '허용'으로 바꾼 뒤 다시 켜 주세요.",
      okBodyNeedPerm: "알림 설정은 저장했어요. 알림 권한을 허용하면 매일 {time}에 도착해요.",
      onToastPending: "알림 설정이 저장됐어요 · 알림 권한을 허용하면 매일 {time}에 도착해요",
      onToastDenied: "설정은 저장됐어요 · 알림 권한을 허용해야 도착해요",
      onToastUnsupported: "설정은 저장됐어요 · 이 브라우저에서는 알림을 받을 수 없어요",
      iosToast: "아이폰은 홈 화면에 추가한 뒤 알림을 켤 수 있어요"
    },
    en: {
      title: "Morning Tarot Alert",
      stateOn: "ON", stateOff: "OFF",
      homeSub: "Daily at {time} · Free today's tarot delivered to you",
      homeSubOn: "Arrives daily at {time} · Turn OFF anytime",
      resSub: "Daily at {time} · Free today's tarot delivered to you",
      resSubOn: "Arrives daily at {time} · Turn OFF anytime",
      menuTitle: "🔔 Morning Tarot Alert",
      menuSub: "Daily {time} · Turn off anytime",
      toggleAria: "Turn morning tarot alerts on or off",
      timeLabel: "Alert time",
      timeAria: "Choose alert time",
      timeToast: "Alert time set to {time}",
      installTitle: "Install App on Home Screen",
      installSub: "Open in one tap — no app store needed",
      installBtn: "📲 Install App on Home Screen",
      installIos: "📲 Install App on Home Screen",
      installInAppTitle: "You can't install from inside this app",
      installInAppBody: "In-app browsers (KakaoTalk, Instagram, etc.) block adding to the Home Screen. Open in Chrome and you can install in one tap.",
      installOpenChrome: "Open in Chrome →",
      installInAppTip: "If Chrome doesn't open, tap ⋮ at the top right → Open in browser → Chrome.",
      installGuideTitle: "Install on Android",
      installGuideStep1: "Top-right ⋮ or bottom ≡ menu",
      installGuideStep2: "Install and create shortcut, or Add to Home screen",
      installGuideNote: "Menu names may vary slightly between browsers.",
      guideIosLabel: "Install on iPhone (Safari)",
      guideIos1: "Tap the Share button at the bottom",
      guideIos2: "Tap Add to Home Screen",
      guideIosNote: "Tap Add at the top right and it appears on your Home Screen.",
      guideIosInApp: "If you're inside KakaoTalk or Instagram, first tap Share → Open in Safari.",
      guideAndroidLabel: "Install on Android",
      guideAndroid1: "Top-right ⋮ or bottom ≡ menu",
      guideAndroid2: "Install and create shortcut, or Add to Home screen",
      guideAndroidNote: "Menu names may vary slightly between browsers.",
      guideDesktopLabel: "Install on your computer",
      guideDesktop1: "Install icon at the right of the address bar, or the ⋮ menu",
      guideDesktop2: "Choose Install app",
      guideDesktopNote: "It opens like an app from your desktop or app list.",
      confirmBtn: "OK",
      closeLabel: "Close",
      installSheetTitle: "📲 Install App on Home Screen",
      installSheetDesc: "Open in one tap — no app store needed",
      installSheetBody: "Add Byeolbyeol Tarot to your Home Screen to open it in one tap like an app and get morning tarot alerts too.",
      installNow: "📲 Install now",
      installNowHint: "Getting the install button ready… It turns on in a moment.",
      installReady: "Tap the button below and the install prompt appears right away.",
      installWait: "Getting the install button ready…",
      iosTitle: "On iPhone, add to Home Screen to get alerts",
      iosBody: "Tap the Share button at the bottom of Safari to add it to your Home Screen, then turn on alerts inside the Byeolbyeol Tarot app.",
      iosSteps: ["Tap the Share button (⬆️) at the bottom of Safari", "Choose 'Add to Home Screen'", "Open Byeolbyeol Tarot from your Home Screen and turn on 🔔 alerts"],
      iosNote: "iOS 16.4+ · Alerts can only be turned on in the Byeolbyeol Tarot app added to your Home Screen.",
      iosClose: "Got it",
      deniedTitle: "Notifications are blocked in your browser",
      deniedBody: "Tap the site settings (🔒) left of the address bar → Notifications → Allow, then turn it on again.",
      unsupportedTitle: "This browser doesn't support notifications",
      unsupportedBody: "Please use a recent version of Chrome, Safari or Edge.",
      okTitleOn: "Morning tarot alerts are on 🔔",
      okBodyOn: "We'll send today's tarot card every day at {time}. You can turn it off anytime.",
      okTitleLocal: "Alert setting saved 🔔",
      okBodyLocal: "Your alert setting is saved. It will arrive automatically once the daily sending server is connected!",
      previewBtn: "🔔 Preview a test notification",
      previewNote: "Tap to see a real notification within a second.",
      closeBtn: "OK",
      testTitle: "Today's tarot card has arrived 🃏",
      testBody: "Check today's flow ✨ (test preview)",
      testSent: "Test notification sent! 🔔",
      testFail: "Couldn't show the notification. Please check your browser notification permission.",
      onToast: "Morning tarot alerts are on 🔔",
      onToastLocal: "Setting saved · arrives daily at {time} once the server is connected",
      offToast: "Morning tarot alerts are off · turn them back on anytime",
      needGrant: "Please allow notifications to receive alerts",
      subFailed: "Couldn't register for alerts. Please try again shortly.",
      installed: "✅ Installed on your Home Screen!",
      homeSubPending: "Daily at {time} · Allow notifications to receive it · Tap for how",
      resSubPending: "Daily at {time} · Allow notifications to receive it",
      homeSubLocalOn: "Daily at {time} · Setting saved · arrives once sending is connected",
      resSubLocalOn: "Daily at {time} · Setting saved · arrives once sending is connected",
      homeSubDenied: "Notifications are blocked · Tap to see how to allow",
      menuSubOn: "Daily {time} · On · Turn off anytime",
      deniedBodyApp: "Go to Settings → Apps → Byeolbyeol Tarot (or Chrome) → Notifications → Allow, then turn it on again.",
      okBodyNeedPerm: "Your alert setting is saved. Allow notifications and it will arrive daily at {time}.",
      onToastPending: "Setting saved · allow notifications to get it daily at {time}",
      onToastDenied: "Setting saved · allow notifications to receive it",
      onToastUnsupported: "Setting saved · this browser can't receive notifications",
      iosToast: "On iPhone, add to Home Screen first to turn on alerts"
    },
    ja: {
      title: "朝のタロットアラート",
      stateOn: "ON", stateOff: "OFF",
      homeSub: "毎日{time} · 今日のタロットを無料でお届けします",
      homeSubOn: "毎日{time}に届きます · いつでもOFFにできます",
      resSub: "毎日{time} · 今日のタロットを無料でお届けします",
      resSubOn: "毎日{time}に届きます · いつでもOFFにできます",
      menuTitle: "🔔 朝のタロットアラート",
      menuSub: "毎日 {time} · いつでもOFF",
      toggleAria: "朝のタロット通知のオン・オフ",
      timeLabel: "通知時間",
      timeAria: "通知を受け取る時間を選択",
      timeToast: "通知時間を {time} に変更しました",
      installTitle: "ホーム画面にアプリを追加",
      installSub: "ストア不要・ワンタップですぐ開けます",
      installBtn: "📲 ホーム画面にアプリを追加",
      installIos: "📲 ホーム画面にアプリを追加",
      installInAppTitle: "アプリ内からはインストールできません",
      installInAppBody: "今見ているアプリ（カカオトーク・Instagramなど）ではホーム画面への追加ができません。Chromeで開くとワンタップで追加できます。",
      installOpenChrome: "Chromeで開く →",
      installInAppTip: "ボタンを押してもChromeが開かない場合は、右上の「⋮」→「他のブラウザで開く」→ Chrome を選んでください。",
      installGuideTitle: "Androidで追加する方法",
      installGuideStep1: "右上の「⋮」または下の「≡」メニュー",
      installGuideStep2: "「インストールとショートカットの作成」または「ホーム画面に追加」",
      installGuideNote: "メニュー名はブラウザによって少し異なる場合があります。",
      guideIosLabel: "iPhone（Safari）で追加する方法",
      guideIos1: "下の「共有」ボタンをタップ",
      guideIos2: "「ホーム画面に追加」をタップ",
      guideIosNote: "右上の「追加」を押すとホーム画面に追加されます。",
      guideIosInApp: "カカオトーク・Instagramなどのアプリ内の場合は、先に共有 →「Safariで開く」を押してください。",
      guideAndroidLabel: "Androidで追加する方法",
      guideAndroid1: "右上の「⋮」または下の「≡」メニュー",
      guideAndroid2: "「インストールとショートカットの作成」または「ホーム画面に追加」",
      guideAndroidNote: "メニュー名はブラウザによって少し異なる場合があります。",
      guideDesktopLabel: "パソコンのブラウザで追加する方法",
      guideDesktop1: "アドレスバー右のインストールアイコン、または「⋮」メニュー",
      guideDesktop2: "「アプリをインストール」を選択",
      guideDesktopNote: "デスクトップからアプリのように開けます。",
      confirmBtn: "確認",
      closeLabel: "閉じる",
      installSheetTitle: "📲 ホーム画面にアプリを追加",
      installSheetDesc: "ストア不要・ワンタップですぐ開けます",
      installSheetBody: "星々タロットをホーム画面に追加すると、アプリのようにすぐ開けて、朝のタロット通知も受け取れます。",
      installNow: "📲 今すぐ追加する",
      installNowHint: "インストールボタンを準備しています… まもなく下のボタンが有効になります。",
      installReady: "下のボタンを押すと、インストール画面がすぐに表示されます。",
      installWait: "インストールボタンを準備しています…",
      iosTitle: "iPhoneはホーム画面に追加すると通知を受け取れます",
      iosBody: "Safari下の共有ボタンからホーム画面に追加し、ホーム画面の星々タロットで通知をオンにしてください。",
      iosSteps: ["Safari下の共有ボタン(⬆️)をタップ", "「ホーム画面に追加」を選択", "ホーム画面の星々タロットを開いて🔔通知をオン"],
      iosNote: "iOS 16.4以上 · ホーム画面に追加したアプリでのみ通知をオンにできます。",
      iosClose: "わかりました",
      deniedTitle: "ブラウザで通知がブロックされています",
      deniedBody: "アドレスバー左のサイト設定(🔒) → 通知 → 「許可」に変えてから、もう一度オンにしてください。",
      unsupportedTitle: "このブラウザは通知に対応していません",
      unsupportedBody: "Chrome · Safari · Edge の最新版をご利用ください。",
      okTitleOn: "朝のタロット通知をオンにしました 🔔",
      okBodyOn: "毎日 {time}に今日のタロットカードをお届けします。いつでもOFFにできます。",
      okTitleLocal: "通知設定を保存しました 🔔",
      okBodyLocal: "通知設定を保存しました。毎日の配信サーバーが接続されると自動的に届きます！",
      previewBtn: "🔔 テスト通知をプレビュー",
      previewNote: "タップすると1秒以内に実際の通知の見た目で表示されます。",
      closeBtn: "OK",
      testTitle: "今日のタロットカードが届きました 🃏",
      testBody: "今日の流れをチェックしてみましょう ✨ (テストプレビュー)",
      testSent: "テスト通知を送りました！ 🔔",
      testFail: "通知を表示できませんでした。ブラウザの通知権限を確認してください。",
      onToast: "朝のタロット通知をオンにしました 🔔",
      onToastLocal: "設定を保存しました · サーバー接続後、毎日 {time}に届きます",
      offToast: "朝のタロット通知をオフにしました · いつでも再オンできます",
      needGrant: "通知を許可すると受け取れます",
      subFailed: "通知の登録に失敗しました。しばらくしてからお試しください。",
      installed: "✅ ホーム画面に追加しました！",
      homeSubPending: "毎日 {time} · 通知を許可すると届きます · タップで方法",
      resSubPending: "毎日 {time} · 通知を許可すると受け取れます",
      homeSubLocalOn: "毎日 {time} · 設定保存済み · 配信接続後に届きます",
      resSubLocalOn: "毎日 {time} · 設定保存済み · 配信接続後に届きます",
      homeSubDenied: "通知がブロックされています · タップで許可方法",
      menuSubOn: "毎日 {time} · オン · いつでもOFF",
      deniedBodyApp: "スマホの設定 → アプリ → 星々タロット(またはChrome) → 通知 → 「許可」に変えてから、もう一度オンにしてください。",
      okBodyNeedPerm: "通知設定を保存しました。通知を許可すると毎日 {time}に届きます。",
      onToastPending: "設定を保存しました · 通知を許可すると毎日 {time}に届きます",
      onToastDenied: "設定を保存しました · 通知を許可すると届きます",
      onToastUnsupported: "設定を保存しました · このブラウザでは通知を受け取れません",
      iosToast: "iPhoneはホーム画面に追加してから通知をオンにできます"
    },
    zh: {
      title: "晨間塔羅提醒",
      stateOn: "開啟", stateOff: "關閉",
      homeSub: "每天 {time} · 免費送上今日塔羅",
      homeSubOn: "每天 {time} 送達 · 隨時可關閉",
      resSub: "每天 {time} · 免費送上今日塔羅",
      resSubOn: "每天 {time} 送達 · 隨時可關閉",
      menuTitle: "🔔 晨間塔羅提醒",
      menuSub: "每日 {time} · 隨時OFF",
      toggleAria: "開啟或關閉早晨塔羅通知",
      timeLabel: "通知時間",
      timeAria: "選擇接收通知的時間",
      timeToast: "已將通知時間改為 {time}",
      installTitle: "安裝到手機主畫面",
      installSub: "免下載商店，一點就能直接打開",
      installBtn: "📲 安裝到手機主畫面",
      installIos: "📲 安裝到手機主畫面",
      installInAppTitle: "在 App 內無法直接安裝",
      installInAppBody: "目前所在的 App（KakaoTalk、Instagram 等內建瀏覽器）不允許加入主畫面。用 Chrome 開啟就能一鍵安裝。",
      installOpenChrome: "用 Chrome 開啟 →",
      installInAppTip: "按下按鈕仍沒開啟 Chrome 時，請點右上角「⋮」→「以其他瀏覽器開啟」→ 選擇 Chrome。",
      installGuideTitle: "在 Android 安裝",
      installGuideStep1: "點右上角「⋮」或下方「≡」選單",
      installGuideStep2: "選「安裝並建立捷徑」或「加入主畫面」",
      installGuideNote: "選單名稱可能因瀏覽器而略有不同。",
      guideIosLabel: "在 iPhone（Safari）安裝",
      guideIos1: "點下方「分享」按鈕",
      guideIos2: "點「加入主畫面」",
      guideIosNote: "再按右上角「新增」就會出現在主畫面。",
      guideIosInApp: "若在 KakaoTalk、Instagram 等 App 內，請先點分享 →「在 Safari 中開啟」。",
      guideAndroidLabel: "在 Android 安裝",
      guideAndroid1: "點右上角「⋮」或下方「≡」選單",
      guideAndroid2: "選「安裝並建立捷徑」或「加入主畫面」",
      guideAndroidNote: "選單名稱可能因瀏覽器而略有不同。",
      guideDesktopLabel: "在電腦瀏覽器安裝",
      guideDesktop1: "點網址列右側的安裝圖示或「⋮」選單",
      guideDesktop2: "選擇「安裝應用程式」",
      guideDesktopNote: "之後就能像 App 一樣從桌面開啟。",
      confirmBtn: "確認",
      closeLabel: "關閉",
      installSheetTitle: "📲 安裝到手機主畫面",
      installSheetDesc: "免下載商店，一點就能直接打開",
      installSheetBody: "把星辰塔羅加入主畫面，就能像 App 一樣一鍵開啟，也能收到早晨塔羅通知。",
      installNow: "📲 立即安裝",
      installNowHint: "正在準備安裝按鈕… 稍後下方按鈕就會啟用。",
      installReady: "按下下方按鈕，就會立刻跳出安裝視窗。",
      installWait: "正在準備安裝按鈕…",
      iosTitle: "iPhone 加入主畫面後即可收到通知",
      iosBody: "點 Safari 下方的分享按鈕加入主畫面，再從主畫面的星辰塔羅開啟通知。",
      iosSteps: ["點 Safari 下方的分享按鈕(⬆️)", "選擇「加入主畫面」", "從主畫面開啟星辰塔羅並開啟🔔通知"],
      iosNote: "iOS 16.4 以上 · 只有加入主畫面的星辰塔羅 App 才能開啟通知。",
      iosClose: "知道了",
      deniedTitle: "瀏覽器已封鎖通知",
      deniedBody: "點網址列左側的網站設定(🔒) → 通知 → 改為「允許」後再開啟一次。",
      unsupportedTitle: "此瀏覽器不支援通知",
      unsupportedBody: "請使用最新版 Chrome · Safari · Edge。",
      okTitleOn: "已開啟早晨塔羅通知 🔔",
      okBodyOn: "每日 {time} 會傳送今日塔羅卡，隨時可關閉。",
      okTitleLocal: "已儲存通知設定 🔔",
      okBodyLocal: "通知設定已儲存，每日發送伺服器連接後就會自動送達！",
      previewBtn: "🔔 預覽測試通知",
      previewNote: "按下後一秒內會以真實通知樣式顯示。",
      closeBtn: "確認",
      testTitle: "今日塔羅卡已送達 🃏",
      testBody: "看看今天的運勢吧 ✨（測試預覽）",
      testSent: "已傳送測試通知！ 🔔",
      testFail: "無法顯示通知，請確認瀏覽器的通知權限。",
      onToast: "已開啟早晨塔羅通知 🔔",
      onToastLocal: "已儲存設定 · 伺服器連接後每日 {time} 送達",
      offToast: "已關閉早晨塔羅通知 · 隨時可重新開啟",
      needGrant: "請允許通知才能收到提醒",
      subFailed: "通知註冊失敗，請稍後再試。",
      installed: "✅ 已安裝到主畫面！",
      homeSubPending: "每天 {time} · 允許通知後即可收到 · 點此看方法",
      resSubPending: "每天 {time} · 允許通知後即可收到",
      homeSubLocalOn: "每天 {time} · 已儲存設定 · 連接發送後送達",
      resSubLocalOn: "每天 {time} · 已儲存設定 · 連接發送後送達",
      homeSubDenied: "通知已被封鎖 · 點此看允許方法",
      menuSubOn: "每日 {time} · 開啟 · 隨時OFF",
      deniedBodyApp: "手機設定 → 應用程式 → 星辰塔羅(或 Chrome) → 通知 → 改為「允許」後再開啟一次。",
      okBodyNeedPerm: "已儲存通知設定。允許通知後每日 {time} 會送達。",
      onToastPending: "已儲存設定 · 允許通知後每日 {time} 送達",
      onToastDenied: "已儲存設定 · 允許通知後才會送達",
      onToastUnsupported: "已儲存設定 · 此瀏覽器無法接收通知",
      iosToast: "iPhone 需先加入主畫面才能開啟通知"
    }
  };

  function currentLang() {
    var lang = "ko";
    try { lang = localStorage.getItem("tarot_lang") || localStorage.getItem("saju_lang") || "ko"; } catch (e) {}
    if (!I18N[lang]) lang = "ko";
    return lang;
  }
  function tt() { return I18N[currentLang()] || I18N.ko; }
  function hourLabel(h, lang) {
    var map = HOUR_LABELS[lang || currentLang()] || HOUR_LABELS.ko;
    return map[h] || map[SEND_HOUR] || "";
  }
  function getSendHour() {
    var raw = null;
    try { raw = localStorage.getItem(HOUR_STORE_KEY); } catch (e) {}
    var h = parseInt(raw, 10);
    if (HOUR_OPTIONS.indexOf(h) === -1) h = SEND_HOUR;
    return h;
  }
  function setSendHour(h) {
    h = parseInt(h, 10);
    if (HOUR_OPTIONS.indexOf(h) === -1) h = SEND_HOUR;
    try { localStorage.setItem(HOUR_STORE_KEY, String(h)); } catch (e) {}
    api.sendHour = h;
    return h;
  }
  function fmtTime(str, h) {
    return String(str == null ? "" : str).replace(/\{time\}/g, hourLabel(h == null ? getSendHour() : h));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ────────────────────────────────────────────────────────────────────────
   * 3. Environment detection
   * ──────────────────────────────────────────────────────────────────────── */
  function detectIOS() {
    var ua = navigator.userAgent || "";
    var iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
    // iPadOS 13+ 는 Mac UA 를 쓰지만 터치가 있음 → 위 조건으로 잡힘
    return !!iOS;
  }
  function detectStandalone() {
    try {
      if (window.navigator.standalone === true) return true;
      if (typeof window.matchMedia === "function") {
        if (window.matchMedia("(display-mode: standalone)").matches) return true;
        if (window.matchMedia("(display-mode: minimal-ui)").matches) return true;
      }
    } catch (e) {}
    return false;
  }
  function detectSupported() {
    return (typeof window.Notification === "function" || typeof window.Notification === "object") &&
      !!window.Notification && "serviceWorker" in navigator && "PushManager" in window;
  }
  function detectAndroidInApp() {
    var ua = navigator.userAgent || "";
    if (!/Android/i.test(ua)) return false;
    return /KAKAOTALK|Instagram|NAVER|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|DaumApps|Pickle|; wv\)/i.test(ua);
  }
  var INSTALL_HOST = /(^|\.)bbsaju\.com$/i.test(location.hostname) ? location.hostname : "tarot.bbsaju.com";
  function installIntentUrl() {
    var fallback = encodeURIComponent("https://" + INSTALL_HOST + "/?install=1");
    return "intent://" + INSTALL_HOST + "/?install=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + fallback + ";end";
  }
  function isInstallLanding() {
    try { return new URLSearchParams(location.search).get("install") === "1"; } catch (e) { return false; }
  }

  api.isIOS = detectIOS();
  api.isStandalone = detectStandalone();
  api.supported = detectSupported();
  api.vapidConfigured = !!VAPID_PUBLIC_KEY;

  /* ────────────────────────────────────────────────────────────────────────
   * 4. Styles
   * ──────────────────────────────────────────────────────────────────────── */
  function injectStyles() {
    if (document.getElementById("tarotPushStyles")) return;
    var css = [
      /* 3개 앱 공통 아침 알림 카드 규격 (2026-12-30): 헤드 행(아이콘·제목·상태·스위치) + 흰 라운드 알림 시간 행 */
      ".dp-card{width:100%;box-sizing:border-box;margin-top:12px;padding:14px 15px 13px;border-radius:22px;border:1.5px solid rgba(110,130,210,0.32);background:linear-gradient(135deg,#FFFFFF 0%,#EAF3FF 55%,#F0EAFF 100%);box-shadow:0 8px 20px rgba(80,100,170,0.16);font-family:inherit;position:relative;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}",
      ".dp-card::after{content:'☀';position:absolute;right:12px;top:-18px;font-size:66px;line-height:1;color:rgba(140,150,230,0.20);pointer-events:none;}",
      ".dp-head{display:flex;align-items:center;gap:11px;position:relative;z-index:1;}",
      ".dp-ico{width:42px;height:42px;flex:0 0 42px;border-radius:14px;background:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;font-size:22px;line-height:1;box-shadow:0 3px 10px rgba(100,120,190,0.16);transition:background .18s ease;}",
      ".dp-ico.on{background:#FFF2D2;}",
      ".dp-copy{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;}",
      ".dp-title-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}",
      ".dp-title{font-family:Jua,Pretendard,sans-serif;font-size:16.5px;font-weight:700;color:#2E3A72;line-height:1.2;}",
      ".dp-state{font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:#E9EEFB;color:#7B86AD;white-space:nowrap;line-height:1.35;letter-spacing:.02em;}",
      ".dp-state.on{background:#E8E1FF;color:#5B47B8;}",
      ".dp-sub{font-size:12px;font-weight:600;color:#5E6A8E;line-height:1.4;word-break:keep-all;}",
      ".dp-switch{position:relative;flex:0 0 auto;width:52px;height:30px;min-height:30px;border-radius:999px;border:1.5px solid rgba(120,120,210,.28);background:#E3E6F5;cursor:pointer;padding:0;transition:background .18s ease,border-color .18s ease;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}",
      ".dp-switch::after{content:'';position:absolute;inset:-10px;}",
      ".dp-switch[aria-checked='true']{background:linear-gradient(135deg,#8FA8FF 0%,#A48CF0 100%);}",
      ".dp-knob{position:absolute;top:2px;left:2px;width:23px;height:23px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(50,60,120,.28);transition:transform .18s ease;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#6E5AD0;line-height:1;}",
      ".dp-switch[aria-checked='true'] .dp-knob{transform:translateX(22px);}",
      ".dp-switch:focus-visible{outline:2px solid #7C74D8;outline-offset:3px;}",
      ".dp-switch:disabled{opacity:.55;cursor:default;}",
      ".dp-switch-sm{width:44px;height:26px;}",
      ".dp-switch-sm .dp-knob{width:20px;height:20px;font-size:10px;}",
      ".dp-switch-sm[aria-checked='true'] .dp-knob{transform:translateX(18px);}",
      ".dp-install-row{display:flex;margin-top:10px;padding:0;}",
      ".dp-install-row[hidden]{display:none;}",
      ".dp-install-pill{flex:1 1 auto;display:none;align-items:center;gap:11px;width:100%;min-height:58px;padding:9px 12px 9px 11px;border-radius:20px;border:1.5px solid rgba(124,116,216,.34);background:linear-gradient(135deg,rgba(250,252,255,.97) 0%,rgba(243,239,255,.97) 100%);color:#2E3A72;font-family:inherit;text-align:left;cursor:pointer;box-shadow:0 6px 16px rgba(90,110,190,.12);transition:transform .12s ease;}",
      ".dp-install-pill.show{display:flex;}",
      ".dp-install-pill:active{transform:scale(.985);}",
      ".dp-install-pill:focus-visible{outline:2.5px solid #7C74D8;outline-offset:2px;}",
      ".dp-install-pill-ico{flex:0 0 40px;width:40px;height:40px;border-radius:14px;background:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;font-size:20px;line-height:1;box-shadow:0 3px 9px rgba(110,120,210,.16);}",
      ".dp-install-pill-copy{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}",
      ".dp-install-pill-title{font-family:Jua,Pretendard,sans-serif;font-size:14.5px;font-weight:700;color:#2E3A72;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere;}",
      ".dp-install-pill-sub{font-size:11.5px;font-weight:600;color:#6A76A0;line-height:1.35;word-break:keep-all;overflow-wrap:anywhere;}",
      ".dp-install-pill-go{flex:0 0 auto;font-size:22px;line-height:1;color:#9A93D6;padding-right:2px;}",
      "html.large-text .dp-install-pill{min-height:66px;padding:10px 13px 10px 12px;gap:12px;}",
      "html.large-text .dp-install-pill-ico{flex-basis:46px;width:46px;height:46px;font-size:23px;}",
      "html.large-text .dp-install-pill-title{font-size:17px;}",
      "html.large-text .dp-install-pill-sub{font-size:13.5px;line-height:1.4;}",
      ".dp-guide-backdrop{position:fixed;inset:0;z-index:78;background:rgba(46,36,56,.46);display:none;align-items:flex-end;justify-content:center;padding:12px;}",
      ".dp-guide-backdrop.open{display:flex;}",
      ".dp-guide-sheet{width:100%;max-width:520px;max-height:88vh;overflow-y:auto;background:#FFFDFF;border-radius:26px 26px 0 0;box-shadow:0 -10px 36px rgba(46,36,56,.22);padding:18px 18px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;animation:dpSheetUp .22s ease;}",
      ".dp-guide-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;}",
      ".dp-guide-head h2{margin:0;font-family:Jua,Pretendard,sans-serif;font-size:19px;line-height:1.3;color:#2E3A72;word-break:keep-all;}",
      ".dp-guide-close{flex:0 0 auto;width:40px;height:40px;border-radius:999px;border:0;background:#F3F5FC;color:#4B4E6E;font-size:20px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(80,100,170,.12);}",
      ".dp-guide-desc{margin:0 0 13px;font-size:13px;font-weight:600;color:#5E6A8E;line-height:1.5;word-break:keep-all;}",
      ".dp-guide-prompt{margin:0 0 12px;}",
      ".dp-guide-prompt[hidden]{display:none;}",
      ".dp-guide-now{display:block;width:100%;min-height:50px;padding:10px 14px;border-radius:16px;border:none;background:linear-gradient(135deg,#9FB8FF 0%,#B49BEF 100%);color:#FFFFFF;font-family:inherit;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 6px 16px rgba(120,120,220,.28);word-break:keep-all;}",
      ".dp-guide-now:active{transform:scale(.985);}",
      ".dp-guide-now:disabled{opacity:.5;cursor:default;box-shadow:none;}",
      ".dp-guide-steps[hidden]{display:none;}",
      ".dp-guide-label{display:flex;align-items:center;gap:8px;margin:0 0 9px;font-family:Jua,Pretendard,sans-serif;font-size:15px;color:#2E3A72;line-height:1.3;word-break:keep-all;}",
      ".dp-guide-label-ico{flex:0 0 30px;width:30px;height:30px;border-radius:10px;background:linear-gradient(135deg,#DCE9FF,#EADFFF);display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1;}",
      ".dp-guide-note{margin:8px 0 0;font-size:12px;font-weight:600;color:#7A84A6;line-height:1.5;word-break:keep-all;}",
      ".dp-guide-actions{margin-top:14px;display:flex;flex-direction:column;gap:8px;}",
      ".dp-guide-intent{display:block;margin:0 0 4px;padding:13px 14px;border-radius:16px;background:linear-gradient(135deg,#F4F7FF 0%,#F1ECFF 100%);border:1.5px solid rgba(120,140,220,.22);}",
      ".dp-guide-intent[hidden]{display:none;}",
      ".dp-guide-intent-title{margin:0 0 4px;font-size:14.5px;font-weight:800;color:#2E3A72;line-height:1.35;word-break:keep-all;}",
      ".dp-guide-intent-desc{margin:0 0 8px;font-size:12.5px;font-weight:600;color:#4E5675;line-height:1.5;word-break:keep-all;}",
      ".dp-guide-intent-link{display:flex;align-items:center;justify-content:center;text-decoration:none;}",
      ".dp-guide-intent-tip{margin:8px 0 0 !important;font-size:11.5px;font-weight:600;color:#7A84A6;line-height:1.45;word-break:keep-all;}",
      "html.large-text .dp-guide-head h2{font-size:22px;}",
      "html.large-text .dp-guide-desc{font-size:16px;line-height:1.6;}",
      "html.large-text .dp-guide-label{font-size:18px;}",
      "html.large-text .dp-guide-sheet .dp-step{font-size:16px;line-height:1.55;}",
      "html.large-text .dp-guide-note{font-size:14px;}",
      "html.large-text .dp-guide-now{font-size:18px;min-height:54px;}",
      "html.large-text .dp-guide-intent-title{font-size:17.5px;}",
      "html.large-text .dp-guide-intent-desc{font-size:15px;}",
      "html.large-text .dp-guide-intent-tip{font-size:14px;}",
      ".dp-intent-link{display:flex;align-items:center;justify-content:center;text-decoration:none;}",
      ".dp-btn[disabled]{opacity:.5;cursor:default;}",
      ".dp-btn[disabled]:active{transform:none;}",
      ".dp-res-foot{margin-top:16px;padding:11px 13px;border-radius:16px;border:1.5px solid rgba(110,130,210,.26);background:linear-gradient(135deg,#F4F8FF 0%,#F1ECFF 100%);display:flex;align-items:center;gap:10px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}",
      ".dp-res-foot .dp-ico{width:34px;height:34px;flex-basis:34px;font-size:18px;background:#FFFFFF;}",
      ".dp-res-foot .dp-title{font-size:14.5px;}",
      ".dp-res-foot .dp-sub{font-size:11.5px;}",
      ".dp-menu{margin-top:10px;padding:9px 10px;border-radius:12px;background:linear-gradient(135deg,#EEF5FF 0%,#F0EAFF 100%);border:1px solid rgba(124,116,216,.22);display:flex;align-items:center;gap:8px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}",
      ".dp-menu-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;}",
      ".dp-menu-title{font-size:12.5px;font-weight:800;color:#2E3A72;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".dp-menu-sub{font-size:10.5px;font-weight:600;color:#6A76A0;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".dp-backdrop{position:fixed;inset:0;z-index:78;background:rgba(46,36,56,.46);display:none;align-items:flex-end;justify-content:center;}",
      ".dp-backdrop.open{display:flex;}",
      ".dp-sheet{width:100%;max-width:520px;background:#FFFDFF;border-radius:26px 26px 0 0;box-shadow:0 -10px 36px rgba(46,36,56,.22);padding-bottom:calc(18px + env(safe-area-inset-bottom));overflow:hidden;animation:dpSheetUp .22s ease;}",
      "@keyframes dpSheetUp{from{transform:translateY(24px);opacity:.5}to{transform:translateY(0);opacity:1}}",
      ".dp-sheet-head{position:relative;padding:22px 18px 16px;text-align:center;background:radial-gradient(circle at 84% 10%,rgba(214,226,255,.92) 0%,transparent 55%),radial-gradient(circle at 12% 24%,rgba(226,214,255,.86) 0%,transparent 55%),linear-gradient(180deg,#F7FAFF 0%,#EEEBFF 100%);}",
      ".dp-sheet-badge{font-size:34px;line-height:1;display:block;}",
      ".dp-sheet-title{margin:8px 0 0;font-family:Jua,Pretendard,sans-serif;font-size:19px;line-height:1.3;color:#2E3A72;}",
      ".dp-sheet-close{position:absolute;top:12px;right:12px;width:38px;height:38px;border-radius:999px;border:0;background:#FFFFFF;color:#4B4E6E;font-size:20px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(80,100,170,.14);}",
      ".dp-sheet-body{padding:16px 20px 4px;font-size:13.5px;line-height:1.65;color:#4E5675;}",
      ".dp-sheet-body p{margin:0 0 10px;}",
      ".dp-steps{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:8px;}",
      ".dp-step{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:14px;background:#F4F7FF;border:1px solid rgba(120,140,220,.18);font-size:13px;font-weight:700;color:#33406B;line-height:1.45;}",
      ".dp-step b{flex:0 0 22px;height:22px;border-radius:50%;background:linear-gradient(135deg,#9FB8FF,#B39DEE);color:#fff;font-size:12px;display:inline-flex;align-items:center;justify-content:center;font-weight:800;}",
      ".dp-sheet-note{font-size:12px;color:#7A84A6;margin:0 0 10px !important;line-height:1.5;}",
      ".dp-sheet-actions{display:flex;flex-direction:column;gap:8px;padding:8px 20px 0;}",
      ".dp-btn{min-height:46px;border-radius:14px;border:0;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;padding:0 14px;box-sizing:border-box;text-decoration:none;}",
      ".dp-btn:active{transform:scale(.985);}",
      ".dp-btn-primary{background:linear-gradient(135deg,#9FB8FF 0%,#B49BEF 100%);color:#FFFFFF;box-shadow:0 6px 16px rgba(120,120,220,.28);}",
      ".dp-btn-ghost{background:#F3F5FC;color:#4B5480;border:1.5px solid rgba(120,140,220,.22);}",
      ".dp-btn-test{background:#FFFFFF;color:#4B3F9E;border:1.5px solid rgba(124,116,216,.42);}",
      ".dp-time-row{display:inline-flex;align-items:center;gap:4px;margin-top:4px;max-width:100%;}",
      ".dp-card .dp-time-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding:7px 9px 7px 11px;border-radius:14px;background:rgba(255,255,255,.82);border:1px solid rgba(110,130,210,.24);position:relative;z-index:1;}",
      ".dp-menu .dp-time-select,.dp-res-foot .dp-time-select{min-height:0;padding:3px 8px;font-size:11.5px;max-width:100%;}",
      ".dp-time-ico{font-size:13px;line-height:1;flex:0 0 auto;}",
      ".dp-time-label{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:800;color:#3B3F8C;white-space:nowrap;}",
      ".dp-time-select{font-family:inherit;font-size:12.5px;font-weight:800;line-height:1.25;color:#3B3F8C;background:#FFFDF8;border:1.5px solid rgba(124,116,216,.4);border-radius:999px;min-height:36px;padding:5px 8px;max-width:64%;cursor:pointer;box-shadow:0 2px 6px rgba(90,110,190,.08);}",
      ".dp-time-select:focus-visible{outline:2px solid #7C74D8;outline-offset:2px;}",
      ".dp-time-select:disabled{opacity:.55;cursor:default;}",
      ".dp-menu .dp-time-row{margin-top:4px;}",
      ".dp-sheet-time{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px;padding:10px 12px;border-radius:14px;background:#F4F7FF;border:1px solid rgba(120,140,220,.18);}",
      ".dp-sheet-time .dp-time-label{font-size:13px;}",
      ".dp-sheet-time .dp-time-select{font-size:12.5px;padding:5px 24px 5px 11px;}",
      "#toast.dp-toast-top{bottom:auto;top:calc(16px + env(safe-area-inset-top));z-index:82;}"
    ].join("");
    var style = document.createElement("style");
    style.id = "tarotPushStyles";
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ────────────────────────────────────────────────────────────────────────
   * 5. State helpers
   * ──────────────────────────────────────────────────────────────────────── */
  var swRegPromise = null;
  var deferredPrompt = null;
  var installAccepted = false;   // 방금 설치를 수락(accepted · appinstalled) → 버튼 자동 숨김
  var installGuideMode = "";     // "ios" | "android" | "desktop" | "intent"
  var installGuideCloseTimer = 0;
  var busy = false;
  var busySince = 0;
  var PERM_TIMEOUT_MS = 60000;   // 권한 창을 사용자가 응답하지 않고 방치한 경우의 상한
  var SW_TIMEOUT_MS = 8000;      // SW 등록·구독 대기 상한 (멈춰도 먹통 방지)
  var BUSY_WATCHDOG_MS = 75000;  // busy 가 비정상적으로 오래 걸리면 다음 탭을 받아 준다
  var sheetKind = "";

  function getPermission() {
    try {
      if (window.Notification && typeof window.Notification.permission === "string") return window.Notification.permission;
    } catch (e) {}
    return "unsupported";
  }
  function getStoredOn() {
    try { return localStorage.getItem(STORE_KEY) === "1"; } catch (e) { return false; }
  }
  function computeState() {
    api.isStandalone = detectStandalone();
    var perm = getPermission();
    var stored = getStoredOn();
    var granted = perm === "granted";
    return {
      supported: api.supported,
      permission: perm,
      granted: granted,
      stored: stored,
      // 스위치 ON = 사용자가 알림을 켜 두겠다고 저장한 상태(로컬 ON).
      // 권한·발송 서버 연결 여부는 pending / 부제 / 시트로 정직하게 안내한다.
      on: stored,
      pending: !!(stored && (!granted || !api.vapidConfigured)),
      isStandalone: api.isStandalone,
      iosNeedsInstall: !!(api.isIOS && !api.isStandalone),
      vapidConfigured: api.vapidConfigured,
      installAvailable: !!(deferredPrompt || (api.isIOS && !api.isStandalone)),
      // 설치된 앱(standalone)에서 실행 중이거나 방금 설치를 수락했으면 버튼을 자동으로 숨긴다.
      installButtonVisible: !(api.isStandalone || installAccepted),
      installPromptReady: !!deferredPrompt,
      androidInApp: detectAndroidInApp(),
      installLanding: isInstallLanding(),
      sheetOpen: !!(document.getElementById("dpSheet") && document.getElementById("dpSheet").classList.contains("open")),
      lastSheet: api.lastSheet,
      lastTest: api.lastTest,
      lastTurnOn: api.lastTurnOn,
      sendHour: getSendHour(),
      sendHourOptions: HOUR_OPTIONS.slice(),
      swRegistered: !!swRegPromise
    };
  }
  api.getState = computeState;
  api.getSendHour = getSendHour;
  api.setSendHour = setSendHour;

  function showToast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    // 시트가 열려 있을 때는 버튼을 가리지 않도록 토스트를 화면 위쪽으로
    var sheetEl = document.getElementById("dpSheet");
    el.classList.toggle("dp-toast-top", !!(sheetEl && sheetEl.classList.contains("open")));
    el.classList.add("show");
    if (showToast._t) clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove("show"); el.classList.remove("dp-toast-top"); }, 2400);
  }

  /* ────────────────────────────────────────────────────────────────────────
   * 6. DOM builders
   * ──────────────────────────────────────────────────────────────────────── */
  function buildHomeCard() {
    if (document.getElementById("dailyPushCard")) return;
    var home = document.getElementById("viewHome");
    if (!home) return;
    var card = document.createElement("div");
    card.className = "dp-card";
    card.id = "dailyPushCard";
    card.setAttribute("data-dp-card", "home");
    /* 2026-12-30: 사주·손금과 같은 구조 — 헤드 행(🔔·제목·꺼짐/켜짐·스위치) + 흰 라운드 상자 안 알림 시간 행 */
    card.innerHTML =
      '<div class="dp-head">' +
        '<span class="dp-ico" id="dpHomeIco" aria-hidden="true">🔔</span>' +
        '<span class="dp-copy">' +
          '<span class="dp-title-row">' +
            '<span class="dp-title" data-dp="title"></span>' +
            '<span class="dp-state" id="dpHomeState" data-dp-state></span>' +
          '</span>' +
          '<span class="dp-sub" id="dpHomeSub" data-dp-sub="home"></span>' +
        '</span>' +
        '<button class="dp-switch" id="dpSwitchHome" type="button" role="switch" aria-checked="false"><span class="dp-knob"></span></button>' +
      '</div>' +
      '<div class="dp-time-row" id="dpTimeRowHome"><label class="dp-time-label" for="dpHourHome"><span class="dp-time-ico" aria-hidden="true">⏰</span><span data-dp="timeLabel"></span></label><select class="dp-time-select" id="dpHourHome" data-dp-hour="home"></select></div>';
    // 홈 하단 카드 순서 통일(3개 앱 · 2026-12-27): 📚 내 보관함 → 🎁 별 나눠주기 → 🔔 아침 타로 알림 → 📲 홈 화면에 추가
    var anchor = document.getElementById("openShareTicketBtn") || document.getElementById("openVaultBtn");
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(card, anchor.nextSibling);
    } else {
      var hist = document.getElementById("historyBox");
      if (hist && hist.parentNode) hist.parentNode.insertBefore(card, hist);
      else home.appendChild(card);
    }

    var row = document.createElement("div");
    row.className = "dp-install-row";
    row.id = "dpInstallRow";
    row.innerHTML =
      '<button class="dp-install-pill" id="dpInstallBtn" type="button">' +
        '<span class="dp-install-pill-ico" aria-hidden="true">📲</span>' +
        '<span class="dp-install-pill-copy">' +
          '<span class="dp-install-pill-title" id="dpInstallTitle"></span>' +
          '<span class="dp-install-pill-sub" id="dpInstallSub"></span>' +
        '</span>' +
        '<span class="dp-install-pill-go" aria-hidden="true">›</span>' +
      '</button>';
    card.parentNode.insertBefore(row, card.nextSibling);
  }

  function buildResultsFoot() {
    var foot = document.createElement("div");
    foot.className = "dp-res-foot";
    foot.id = "dailyPushResFoot";
    foot.innerHTML =
      '<span class="dp-ico" id="dpResIco" aria-hidden="true">🔔</span>' +
      '<span class="dp-copy">' +
        '<span class="dp-title-row">' +
          '<span class="dp-title" data-dp="title"></span>' +
          '<span class="dp-state" id="dpResState" data-dp-state></span>' +
        '</span>' +
        '<span class="dp-sub" id="dpResSub" data-dp-sub="res"></span>' +
        '<span class="dp-time-row" id="dpTimeRowRes"><span class="dp-time-ico" aria-hidden="true">⏰</span><span class="dp-time-label" data-dp="timeLabel"></span><select class="dp-time-select" id="dpHourRes" data-dp-hour="res"></select></span>' +
      '</span>' +
      '<button class="dp-switch dp-switch-sm" id="dpSwitchRes" type="button" role="switch" aria-checked="false"><span class="dp-knob"></span></button>';
    return foot;
  }

  function buildMenuSection() {
    var sec = document.createElement("div");
    sec.className = "dp-menu";
    sec.id = "dpMenuSection";
    sec.innerHTML =
      '<span class="dp-menu-copy">' +
        '<span class="dp-menu-title" data-dp="menuTitle"></span>' +
        '<span class="dp-menu-sub" data-dp="menuSub"></span>' +
        '<span class="dp-time-row" id="dpTimeRowMenu"><span class="dp-time-ico" aria-hidden="true">⏰</span><span class="dp-time-label" data-dp="timeLabel"></span><select class="dp-time-select" id="dpHourMenu" data-dp-hour="menu"></select></span>' +
      '</span>' +
      '<button class="dp-switch dp-switch-sm" id="dpSwitchMenu" type="button" role="switch" aria-checked="false"><span class="dp-knob"></span></button>';
    return sec;
  }

  function ensureSheet() {
    var el = document.getElementById("dpSheet");
    if (el) return el;
    el = document.createElement("div");
    el.className = "dp-backdrop";
    el.id = "dpSheet";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "dpSheetTitle");
    el.innerHTML =
      '<div class="dp-sheet" id="dpSheetPanel">' +
        '<div class="dp-sheet-head">' +
          '<button class="dp-sheet-close" id="dpSheetCloseX" type="button" aria-label="닫기" data-dp-close>×</button>' +
          '<span class="dp-sheet-badge" id="dpSheetBadge" aria-hidden="true"></span>' +
          '<h2 class="dp-sheet-title" id="dpSheetTitle"></h2>' +
        '</div>' +
        '<div class="dp-sheet-body" id="dpSheetBody"></div>' +
        '<div class="dp-sheet-actions" id="dpSheetActions"></div>' +
      '</div>';
    document.body.appendChild(el);
    return el;
  }

  function openSheet(kind) {
    var t = tt();
    var el = ensureSheet();
    var badge = "🔔", title = "", bodyHtml = "", actions = "";
    if (kind === "ios") {
      badge = "📲";
      title = t.iosTitle;
      bodyHtml = '<ol class="dp-steps">' + t.iosSteps.map(function (s, i) {
        return '<li class="dp-step"><b>' + (i + 1) + '</b><span>' + esc(s) + '</span></li>';
      }).join("") + '</ol><p class="dp-sheet-note">' + esc(t.iosNote) + '</p>';
      actions = '<button class="dp-btn dp-btn-primary" type="button" data-dp-close>' + esc(t.iosClose) + '</button>';
    } else if (kind === "denied") {
      badge = "🔕";
      title = t.deniedTitle;
      bodyHtml = '<p>' + esc(detectStandalone() ? t.deniedBodyApp : t.deniedBody) + '</p>';
      actions = '<button class="dp-btn dp-btn-primary" type="button" data-dp-close>' + esc(t.closeBtn) + '</button>';
    } else if (kind === "unsupported") {
      badge = "🌙";
      title = t.unsupportedTitle;
      bodyHtml = '<p>' + esc(t.unsupportedBody) + '</p>';
      actions = '<button class="dp-btn dp-btn-primary" type="button" data-dp-close>' + esc(t.closeBtn) + '</button>';
    } else if (kind === "inapp") {
      badge = "📲";
      title = t.installInAppTitle;
      bodyHtml = '<p>' + esc(t.installInAppBody) + '</p>';
      actions = '<a class="dp-btn dp-btn-primary dp-intent-link" id="dpOpenChromeBtn" data-dp-intent href="' + esc(installIntentUrl()) + '">' + esc(t.installOpenChrome) + '</a>' +
        '<button class="dp-btn dp-btn-ghost" type="button" data-dp-close>' + esc(t.closeBtn) + '</button>';
    } else if (kind === "guide") {
      badge = "📲";
      title = t.installGuideTitle;
      bodyHtml = '<ol class="dp-steps">' +
        '<li class="dp-step"><b>1</b><span>' + esc(t.installGuideStep1) + '</span></li>' +
        '<li class="dp-step"><b>2</b><span>' + esc(t.installGuideStep2) + '</span></li>' +
        '</ol><p class="dp-sheet-note">' + esc(t.installGuideNote) + '</p>';
      actions = '<button class="dp-btn dp-btn-primary" type="button" data-dp-close>' + esc(t.closeBtn) + '</button>';
    } else if (kind === "install") {
      badge = "📲";
      title = t.installSheetTitle;
      var inAppNow = detectAndroidInApp();
      bodyHtml = '<p>' + esc(inAppNow ? t.installInAppBody : t.installSheetBody) + '</p>' +
        '<p class="dp-sheet-note" data-dp-install-status id="dpInstallStatus">' + esc(deferredPrompt ? t.installReady : t.installNowHint) + '</p>';
      actions = (inAppNow ? '<a class="dp-btn dp-btn-primary dp-intent-link" id="dpOpenChromeBtn" data-dp-intent href="' + esc(installIntentUrl()) + '">' + esc(t.installOpenChrome) + '</a>' : '') +
        '<button class="' + (inAppNow ? 'dp-btn dp-btn-test' : 'dp-btn dp-btn-primary') + '" id="dpInstNowBtn" type="button" data-dp-install-now' + (deferredPrompt ? '' : ' disabled') + '>' + esc(t.installNow) + '</button>' +
        '<button class="dp-btn dp-btn-ghost" type="button" data-dp-close>' + esc(t.closeBtn) + '</button>';
    } else if (kind === "on" || kind === "local") {
      badge = "🔔";
      title = kind === "on" ? t.okTitleOn : t.okTitleLocal;
      bodyHtml = '<p data-dp-sheet-msg>' + esc(fmtTime(kind === "on" ? t.okBodyOn : (getPermission() === "granted" ? t.okBodyLocal : t.okBodyNeedPerm))) + '</p>' +
        '<div class="dp-sheet-time"><span class="dp-time-ico" aria-hidden="true">⏰</span><span class="dp-time-label">' + esc(t.timeLabel) + '</span>' +
        '<select class="dp-time-select" data-dp-hour="sheet"></select></div>' +
        '<p class="dp-sheet-note">' + esc(t.previewNote) + '</p>';
      actions = '<button class="dp-btn dp-btn-test" id="dpPreviewBtn" type="button" data-dp-preview>' + esc(t.previewBtn) + '</button>' +
        (detectStandalone() ? '' : '<button class="dp-btn dp-btn-test" type="button" data-dp-install-sheet>' + esc(t.installIos && api.isIOS ? t.installIos : t.installBtn) + '</button>') +
        '<button class="dp-btn dp-btn-ghost" type="button" data-dp-close>' + esc(t.closeBtn) + '</button>';
    }
    el.querySelector("#dpSheetBadge").textContent = badge;
    el.querySelector("#dpSheetTitle").textContent = title;
    el.querySelector("#dpSheetBody").innerHTML = bodyHtml;
    el.querySelector("#dpSheetActions").innerHTML = actions;
    el.querySelector("#dpSheetCloseX").setAttribute("aria-label", t.closeBtn);
    el.dataset.kind = kind;
    sheetKind = kind;
    syncHourSelects();
    el.classList.add("open");
    api.lastSheet = kind;
    return el;
  }
  function closeSheet() {
    var el = document.getElementById("dpSheet");
    if (el) el.classList.remove("open");
    var toastEl = document.getElementById("toast");
    if (toastEl) toastEl.classList.remove("dp-toast-top");
    sheetKind = "";
  }
  api.openSheet = openSheet;
  api.closeSheet = closeSheet;

  /* ────────────────────────────────────────────────────────────────────────
   * 7. Rendering
   * ──────────────────────────────────────────────────────────────────────── */
  function applyTexts() {
    var t = tt();
    document.querySelectorAll("[data-dp]").forEach(function (el) {
      var k = el.getAttribute("data-dp");
      if (typeof t[k] === "string") el.textContent = fmtTime(t[k]);
    });
  }

  /* 홈 카드 · 결과 하단 · 계정 메뉴 · 시트의 알림 시간 <select> 를 현재 언어/저장값에 맞춘다 */
  function syncHourSelects() {
    var lang = currentLang();
    var t = tt();
    var hour = getSendHour();
    document.querySelectorAll("select[data-dp-hour]").forEach(function (sel) {
      if (sel.dataset.dpHourLang !== lang) {
        var html = "";
        for (var i = 0; i < HOUR_OPTIONS.length; i++) {
          var h = HOUR_OPTIONS[i];
          html += '<option value="' + h + '">' + esc(hourLabel(h, lang)) + '</option>';
        }
        sel.innerHTML = html;
        sel.dataset.dpHourLang = lang;
      }
      if (sel.value !== String(hour)) sel.value = String(hour);
      sel.setAttribute("aria-label", t.timeAria || "Alert time");
    });
  }
  api.getHourLabel = hourLabel;

  /* 부제 문구: 로컬 ON 이라도 권한/발송 연결 상태를 정직하게 표시 */
  function subText(kind, st, t) {
    if (st.on) {
      if (!st.granted) return fmtTime(kind === "res" ? t.resSubPending : t.homeSubPending, st.sendHour);
      if (!st.vapidConfigured) return fmtTime(kind === "res" ? t.resSubLocalOn : t.homeSubLocalOn, st.sendHour);
      return fmtTime(kind === "res" ? t.resSubOn : t.homeSubOn, st.sendHour);
    }
    if (st.permission === "denied") return t.homeSubDenied;
    return fmtTime(kind === "res" ? t.resSub : t.homeSub, st.sendHour);
  }

  function render() {
    var t = tt();
    var st = computeState();
    var switches = document.querySelectorAll("#dpSwitchHome, #dpSwitchRes, #dpSwitchMenu");
    switches.forEach(function (sw) {
      sw.setAttribute("aria-checked", st.on ? "true" : "false");
      sw.setAttribute("aria-label", t.toggleAria);
      sw.setAttribute("aria-busy", busy ? "true" : "false");
      // 스위치는 절대 disabled로 잠그지 않는다 — 권한 창·SW 대기가 멈춰도 1탭 반응 유지
      if (sw.disabled) sw.disabled = false;
      var knob = sw.querySelector(".dp-knob");
      if (knob) knob.textContent = st.on ? "✓" : "";
    });
    document.querySelectorAll("[data-dp-state]").forEach(function (el) {
      el.textContent = st.on ? t.stateOn : t.stateOff;
      el.classList.toggle("on", st.on);
    });
    var icoHome = document.getElementById("dpHomeIco");
    if (icoHome) icoHome.classList.toggle("on", st.on);
    var icoRes = document.getElementById("dpResIco");
    if (icoRes) icoRes.classList.toggle("on", st.on);

    var homeSub = document.getElementById("dpHomeSub");
    if (homeSub) {
      homeSub.textContent = subText("home", st, t);
    }
    var resSub = document.getElementById("dpResSub");
    if (resSub) {
      resSub.textContent = subText("res", st, t);
    }
    document.querySelectorAll('[data-dp="menuSub"]').forEach(function (el) {
      el.textContent = st.on ? fmtTime(t.menuSubOn, st.sendHour) : fmtTime(t.menuSub, st.sendHour);
    });
    syncHourSelects();
    var installBtn = document.getElementById("dpInstallBtn");
    var installRow = document.getElementById("dpInstallRow");
    // 홈 하단 유틸리티 영역의 '📲 홈 화면에 앱으로 설치' 필 카드
    // — 이미 앱으로 설치(standalone)했거나 방금 설치를 수락했으면 자동으로 숨긴다.
    if (installRow) installRow.hidden = !st.installButtonVisible;
    if (installBtn) {
      installBtn.classList.toggle("show", st.installButtonVisible);
      installBtn.setAttribute("aria-label", t.installBtn);
    }
    var installTitleEl = document.getElementById("dpInstallTitle");
    if (installTitleEl) installTitleEl.textContent = t.installTitle;
    var installSubEl = document.getElementById("dpInstallSub");
    if (installSubEl) installSubEl.textContent = t.installSub;
    var guideEl = document.getElementById("dpInstallGuide");
    if (guideEl && guideEl.classList.contains("open")) renderInstallGuide(t);
    var sheetEl = document.getElementById("dpSheet");
    if (sheetEl && sheetEl.classList.contains("open")) {
      var closeBtn = sheetEl.querySelector("#dpSheetCloseX");
      if (closeBtn) closeBtn.setAttribute("aria-label", t.closeBtn);
      var kindNow = sheetEl.dataset.kind;
      if (kindNow === "on" || kindNow === "local") {
        var msgEl = sheetEl.querySelector("[data-dp-sheet-msg]");
        var msgText = kindNow === "on" ? t.okBodyOn : (st.granted ? t.okBodyLocal : t.okBodyNeedPerm);
        if (msgEl) msgEl.textContent = fmtTime(msgText, st.sendHour);
      }
      if (kindNow === "install") {
        var instNowBtn = sheetEl.querySelector("#dpInstNowBtn");
        var instStatus = sheetEl.querySelector("#dpInstallStatus");
        if (instNowBtn) instNowBtn.disabled = !deferredPrompt;
        if (instStatus) instStatus.textContent = deferredPrompt ? t.installReady : t.installNowHint;
      }
    }
  }

  /* ────────────────────────────────────────────────────────────────────────
   * 8. Service Worker / Push subscription
   * ──────────────────────────────────────────────────────────────────────── */
  function registerSW() {
    if (!("serviceWorker" in navigator) || !navigator.serviceWorker || typeof navigator.serviceWorker.register !== "function") {
      return Promise.reject(new Error("serviceWorker unsupported"));
    }
    if (swRegPromise) return swRegPromise;
    var pendingReg;
    try {
      pendingReg = navigator.serviceWorker.register(SW_URL, { scope: ROOT });
    } catch (e) {
      return Promise.reject(e);
    }
    swRegPromise = Promise.resolve(pendingReg).then(function (reg) {
      return reg;
    }).catch(function (err) {
      swRegPromise = null;
      try { console.warn("[tarot-push] service worker register failed:", err && err.message ? err.message : err); } catch (e) {}
      throw err;
    });
    return swRegPromise;
  }

  function urlBase64ToUint8Array(base64String) {
    var padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    var base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    var raw = atob(base64);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function getTimezone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Seoul";
    } catch (e) { return "Asia/Seoul"; }
  }

  function getAuthClient() {
    try {
      var auth = window.BBSajuAuth;
      return (auth && auth.client) ? auth.client : null;
    } catch (e) { return null; }
  }

  function saveSubscriptionToServer(sub) {
    var client = getAuthClient();
    if (!client || !sub) return Promise.resolve(false);
    var data = typeof sub.toJSON === "function" ? sub.toJSON() : sub;
    var keys = (data && data.keys) || {};
    if (!data || !data.endpoint) return Promise.resolve(false);
    try {
      return Promise.resolve(client.rpc("register_push_subscription", {
        p_service: "tarot",
        p_endpoint: String(data.endpoint),
        p_p256dh: String(keys.p256dh || ""),
        p_auth: String(keys.auth || ""),
        p_timezone: getTimezone(),
        p_send_hour: getSendHour(),
        p_lang: currentLang()
      })).then(function (res) {
        if (res && res.error) {
          try { console.warn("[tarot-push] register_push_subscription error:", res.error.message || res.error); } catch (e) {}
          return false;
        }
        var d = res ? res.data : null;
        return !!(d && (d.ok === true || d.ok === undefined));
      }).catch(function (err) {
        try { console.warn("[tarot-push] register_push_subscription failed:", err && err.message ? err.message : err); } catch (e) {}
        return false;
      });
    } catch (e) { return Promise.resolve(false); }
  }

  function unregisterFromServer(sub) {
    var client = getAuthClient();
    if (!client || !sub) return Promise.resolve(false);
    var data = typeof sub.toJSON === "function" ? sub.toJSON() : sub;
    if (!data || !data.endpoint) return Promise.resolve(false);
    try {
      return Promise.resolve(client.rpc("unregister_push_subscription", {
        p_service: "tarot",
        p_endpoint: String(data.endpoint)
      })).then(function (res) { return !(res && res.error); }).catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  function subscribePush(reg) {
    if (!VAPID_PUBLIC_KEY) return Promise.resolve(null);
    return Promise.resolve(reg.pushManager.getSubscription()).then(function (existing) {
      if (existing) return existing;
      return reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });
    });
  }

  /* VAPID 공개 키가 설정돼 있을 때만: 이미 켜 둔 구독을 서버와 다시 동기화 */
  function syncExistingSubscription() {
    if (!VAPID_PUBLIC_KEY || !api.supported || getPermission() !== "granted" || !getStoredOn()) return Promise.resolve();
    return registerSW().then(function (reg) {
      return subscribePush(reg);
    }).then(function (sub) {
      if (sub) return saveSubscriptionToServer(sub);
    }).catch(function () {});
  }

  /* ────────────────────────────────────────────────────────────────────────
   * 9. Toggle flows
   * ──────────────────────────────────────────────────────────────────────── */
  function setBusy(v) {
    busy = !!v;
    busySince = busy ? Date.now() : 0;
    render();
  }

  /* Promise 에 상한 시간을 둔다 — 영원히 pending 인 프라미스가 있어도 먹통이 되지 않게 */
  function withTimeout(promise, ms, fallback) {
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; resolve(fallback); }
      }, ms);
      Promise.resolve(promise).then(function (v) {
        if (!done) { done = true; clearTimeout(timer); resolve(v); }
      }, function () {
        if (!done) { done = true; clearTimeout(timer); resolve(fallback); }
      });
    });
  }

  /* Notification.requestPermission 안전 래퍼
   * 반환: "granted" | "denied" | "default"(사용자가 닫음) | "timeout" | "unsupported" | "error"
   *  - 동기 throw / 미정의 / promise 미지원 / 영원히 pending 모두 처리 */
  function requestPermissionSafe() {
    var cur = getPermission();
    if (cur === "granted") return Promise.resolve("granted");
    if (cur === "denied") return Promise.resolve("denied");
    try {
      if (!window.Notification || typeof window.Notification.requestPermission !== "function") {
        return Promise.resolve("unsupported");
      }
    } catch (e) {
      return Promise.resolve("unsupported");
    }
    try {
      var res = window.Notification.requestPermission(function (v) { return v; });
      if (res && typeof res.then === "function") {
        return withTimeout(res, PERM_TIMEOUT_MS, "timeout").then(function (v) {
          if (v === "granted" || v === "denied" || v === "default") return v;
          if (v === "timeout") return "timeout";
          var now = getPermission();
          if (now === "granted" || now === "denied") return now;
          return "default";
        });
      }
      // 구형 callback 스타일
      return withTimeout(new Promise(function (resolve) {
        try {
          if (typeof window.Notification.requestPermission === "function" && window.Notification.requestPermission.length > 0) {
            window.Notification.requestPermission(function (v) { resolve(v || getPermission()); });
          } else {
            resolve(getPermission());
          }
        } catch (e) { resolve("default"); }
      }), PERM_TIMEOUT_MS, "timeout").then(function (v) {
        if (v === "granted" || v === "denied" || v === "default" || v === "timeout") return v;
        var now = getPermission();
        return (now === "granted" || now === "denied") ? now : "default";
      });
    } catch (e) {
      return Promise.resolve("error");
    }
  }

  /* 권한 granted 이후: SW 등록 → (VAPID 있으면) 구독·서버 저장, 없으면 로컬 ON 안내 */
  function finishTurnOnGranted(alive) {
    var t = tt();
    if (alive && !alive()) return Promise.resolve();
    return withTimeout(registerSW(), SW_TIMEOUT_MS, null).then(function (reg) {
      if (alive && !alive()) return;
      if (!VAPID_PUBLIC_KEY || !reg) {
        // VAPID 미설정 또는 SW 미준비 → 로컬 설정 저장 + 미리보기 안내 (정직하게)
        api.lastTurnOn = { at: Date.now(), subscribed: false, vapid: !!VAPID_PUBLIC_KEY, sw: !!reg, result: "local" };
        render();
        openSheet("local");
        showToast(fmtTime(t.onToastLocal));
        return;
      }
      return withTimeout(subscribePush(reg), SW_TIMEOUT_MS, null).then(function (sub) {
        if (alive && !alive()) return;
        if (!sub) {
          api.lastTurnOn = { at: Date.now(), subscribed: false, vapid: true, sw: true, result: "local" };
          render();
          openSheet("local");
          showToast(fmtTime(t.onToastLocal));
          return;
        }
        return saveSubscriptionToServer(sub).then(function (saved) {
          if (alive && !alive()) return;
          api.lastTurnOn = { at: Date.now(), subscribed: saved, vapid: true, sw: true, result: saved ? "on" : "local" };
          render();
          if (saved) { openSheet("on"); showToast(fmtTime(t.onToast)); }
          else { openSheet("local"); showToast(fmtTime(t.onToastLocal)); }
        });
      });
    });
  }

  var toggleSeq = 0;

  function turnOn() {
    if (busy && (Date.now() - busySince) < BUSY_WATCHDOG_MS) return Promise.resolve();
    var seq = ++toggleSeq;
    setBusy(true);
    // ① 탭 즉시 로컬 ON 반영 — 어떤 환경에서도 1탭에 스위치가 바로 켜진다
    try { localStorage.setItem(STORE_KEY, "1"); } catch (e) {}
    render();
    // 권한 창이 뜨는 동안에도 바로 반응이 보이도록 대기 안내 토스트를 먼저 띄운다
    try { if (getPermission() === "default") showToast(fmtTime(tt().onToastPending)); } catch (e) {}

    function alive() { return seq === toggleSeq && getStoredOn(); }

    return Promise.resolve().then(function () {
      if (!alive()) return;
      var t = tt();
      // ② iPhone Safari (홈 화면 추가 전): 권한 요청 대신 3단계 안내 (스위치는 로컬 ON 유지)
      if (api.isIOS && !api.isStandalone) {
        api.lastTurnOn = { at: Date.now(), subscribed: false, vapid: false, result: "ios" };
        render();
        openSheet("ios");
        showToast(t.iosToast);
        return;
      }
      // ③ 브라우저 지원 확인 (Notification/PushManager 없음 — WebView·구형 브라우저)
      if (!api.supported) {
        api.lastTurnOn = { at: Date.now(), subscribed: false, vapid: false, result: "unsupported" };
        render();
        openSheet(detectAndroidInApp() ? "inapp" : "unsupported");
        showToast(t.onToastUnsupported);
        return;
      }
      // ④ 권한 확인/요청 (사용자가 스위치를 직접 누른 이 순간에만!)
      return requestPermissionSafe().then(function (perm) {
        if (!alive()) return;
        if (perm === "denied") {
          api.lastTurnOn = { at: Date.now(), subscribed: false, vapid: false, result: "denied" };
          render();
          openSheet("denied");
          showToast(t.onToastDenied);
          return;
        }
        if (perm === "granted") {
          return finishTurnOnGranted(alive);
        }
        if (perm === "timeout" || perm === "error" || perm === "unsupported") {
          // 권한 창을 띄울 수 없거나 응답이 없는 환경 → 로컬 ON 유지 + 안내 시트 (먹통 금지)
          api.lastTurnOn = { at: Date.now(), subscribed: false, vapid: false, result: "pending" };
          render();
          openSheet("local");
          showToast(fmtTime(t.onToastPending));
          return;
        }
        // "default": 사용자가 권한 창을 그냥 닫은 경우 → OFF 로 되돌리고 안내
        try { localStorage.removeItem(STORE_KEY); } catch (e) {}
        api.lastTurnOn = { at: Date.now(), subscribed: false, vapid: false, result: "dismissed" };
        render();
        showToast(t.needGrant);
      });
    }).catch(function (err) {
      try { console.warn("[tarot-push] turnOn error:", err && err.message ? err.message : err); } catch (e) {}
      // 예외가 나도 로컬 ON 은 유지하고 명확히 안내 (먹통 금지)
      api.lastTurnOn = { at: Date.now(), subscribed: false, vapid: false, result: "error" };
      render();
      openSheet("local");
      showToast(fmtTime(tt().onToastPending));
    }).then(function () { setBusy(false); }, function () { setBusy(false); });
  }

  function turnOff() {
    toggleSeq++;                  // 진행 중인 turnOn 흐름 무효화
    setBusy(true);
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    api.lastTurnOn = null;
    render();                     // 즉시 OFF 반영
    showToast(tt().offToast);     // 즉시 피드백
    return Promise.resolve().then(function () {
      if (!("serviceWorker" in navigator) || !navigator.serviceWorker) return;
      return withTimeout(navigator.serviceWorker.getRegistration(ROOT), 4000, null).then(function (reg) {
        if (!reg || !reg.pushManager) return;
        return withTimeout(reg.pushManager.getSubscription(), 4000, null).then(function (sub) {
          if (!sub) return;
          return unregisterFromServer(sub).then(function () {
            return sub.unsubscribe();
          });
        });
      });
    }).catch(function () {}).then(function () {
      setBusy(false);
    });
  }

  function handleToggle(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    // 켜짐 → 끄기는 언제나 즉시 허용 (권한 창을 기다리는 중이어도 끌 수 있다)
    if (computeState().on) { turnOff(); return; }
    if (busy && (Date.now() - busySince) < BUSY_WATCHDOG_MS) return;
    turnOn();
  }
  api.turnOn = turnOn;
  api.turnOff = turnOff;

  /* ────────────────────────────────────────────────────────────────────────
   * 10. Test notification preview
   * ──────────────────────────────────────────────────────────────────────── */
  function showPreviewNotification() {
    var t = tt();
    var options = {
      body: t.testBody,
      icon: ICON_192,
      badge: BADGE_72,
      tag: "tarot-daily-test",
      renotify: true,
      data: { url: ROOT + "?from=daily-push" }
    };
    var swReady = ("serviceWorker" in navigator)
      ? Promise.race([
          navigator.serviceWorker.ready,
          new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 2500); })
        ])
      : Promise.resolve(null);
    return swReady.then(function (reg) {
      if (reg && typeof reg.showNotification === "function") {
        return Promise.resolve(reg.showNotification(t.testTitle, options)).then(function () {
          api.lastTest = { ok: true, via: "sw", at: Date.now() };
          showToast(t.testSent);
          return true;
        });
      }
      return false;
    }).catch(function (err) {
      api.lastTestError = String(err && err.message ? err.message : err);
      return false;
    }).then(function (done) {
      if (done) return true;
      try {
        if (getPermission() === "granted" && typeof window.Notification === "function") {
          var n = new window.Notification(t.testTitle, { body: t.testBody, icon: ICON_192, tag: "tarot-daily-test" });
          if (n) { api.lastTest = { ok: true, via: "notification", at: Date.now() }; showToast(t.testSent); return true; }
        }
      } catch (err2) {
        api.lastTestError = String(err2 && err2.message ? err2.message : err2);
      }
      api.lastTest = { ok: false, at: Date.now() };
      showToast(t.testFail);
      return false;
    });
  }
  api.preview = showPreviewNotification;

  /* ────────────────────────────────────────────────────────────────────────
   * 11. Install (2026-12-28 개편 — '📲 홈 화면에 앱으로 설치')
   *    • 홈 하단 유틸리티 영역 필 카드 — standalone(이미 설치된 앱) · 방금 수락(accepted) 시 자동 숨김
   *    • beforeinstallprompt 준비됨 → 원탭 prompt() (accepted → 숨김 + 토스트 / dismissed → 버튼 유지)
   *    • iOS Safari → 2단계 안내 · Android Chrome·Samsung Internet → 2단계 안내 · PC → 2단계 안내
   *    • Android 인앱 브라우저 → 크롬 intent:// 링크 안내
   *    • 안내 모달: X · 배경 탭 · Esc · History API(popstate, 뒤로가기 1번)로 닫힘
   * ──────────────────────────────────────────────────────────────────────── */
  function detectInAppAny() {
    return /KAKAOTALK|Instagram|NAVER|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|DaumApps|Pickle|; wv\)/i.test(navigator.userAgent || "");
  }
  function installDevicePlatform() {
    api.isIOS = detectIOS();
    if (api.isIOS) return "ios";
    if (/Android/i.test(navigator.userAgent || "")) return detectAndroidInApp() ? "intent" : "android";
    return "desktop";
  }
  function ensureInstallGuide() {
    if (document.getElementById("dpInstallGuide")) return;
    var el = document.createElement("div");
    el.className = "dp-guide-backdrop sheet-backdrop";
    el.id = "dpInstallGuide";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "dpGuideTitle");
    el.innerHTML =
      '<div class="dp-guide-sheet" id="dpGuidePanel">' +
        '<div class="dp-guide-head">' +
          '<h2 id="dpGuideTitle"></h2>' +
          '<button class="dp-guide-close" id="dpGuideCloseX" type="button">×</button>' +
        '</div>' +
        '<p class="dp-guide-desc" id="dpGuideDesc"></p>' +
        '<div class="dp-guide-prompt" id="dpGuidePrompt" hidden>' +
          '<button class="dp-guide-now" id="dpGuideNowBtn" type="button"></button>' +
          '<p class="dp-guide-note" id="dpGuidePromptNote"></p>' +
        '</div>' +
        '<div class="dp-guide-steps" id="dpGuideStepsSec">' +
          '<p class="dp-guide-label"><span class="dp-guide-label-ico" aria-hidden="true">📲</span><span id="dpGuideLabel"></span></p>' +
          '<ol class="dp-steps">' +
            '<li class="dp-step"><b>1</b><span id="dpGuideStep1"></span></li>' +
            '<li class="dp-step"><b>2</b><span id="dpGuideStep2"></span></li>' +
          '</ol>' +
          '<p class="dp-guide-note" id="dpGuideNote"></p>' +
        '</div>' +
        '<div class="dp-guide-intent" id="dpGuideIntent" hidden>' +
          '<p class="dp-guide-intent-title" id="dpGuideIntentTitle"></p>' +
          '<p class="dp-guide-intent-desc" id="dpGuideIntentDesc"></p>' +
          '<a class="dp-btn dp-btn-primary dp-guide-intent-link" id="dpGuideIntentLink" rel="noopener"></a>' +
          '<p class="dp-guide-intent-tip" id="dpGuideIntentTip"></p>' +
        '</div>' +
        '<div class="dp-guide-actions">' +
          '<button class="dp-btn dp-btn-ghost" id="dpGuideConfirmBtn" type="button"></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
  }
  function setGuideText(id, txt) {
    var n = document.getElementById(id);
    if (n) n.textContent = txt || "";
  }
  function renderInstallGuide(t) {
    t = t || tt();
    var mode = installGuideMode || installDevicePlatform();
    var inApp = detectInAppAny();
    setGuideText("dpGuideTitle", t.installSheetTitle);
    setGuideText("dpGuideDesc", t.installSheetDesc);
    setGuideText("dpGuideNowBtn", t.installNow);
    setGuideText("dpGuidePromptNote", t.installReady);
    var closeX = document.getElementById("dpGuideCloseX");
    if (closeX) closeX.setAttribute("aria-label", t.closeLabel || t.closeBtn);
    setGuideText("dpGuideConfirmBtn", t.confirmBtn || t.closeBtn);

    var promptSec = document.getElementById("dpGuidePrompt");
    var showPrompt = !api.isStandalone && !installAccepted && mode !== "intent" && !!deferredPrompt;
    if (promptSec) promptSec.hidden = !showPrompt;
    var nowBtn = document.getElementById("dpGuideNowBtn");
    if (nowBtn) nowBtn.disabled = !deferredPrompt;

    var stepsSec = document.getElementById("dpGuideStepsSec");
    if (stepsSec) stepsSec.hidden = (mode === "intent");
    var intentSec = document.getElementById("dpGuideIntent");
    if (intentSec) intentSec.hidden = (mode !== "intent");

    if (mode === "intent") {
      setGuideText("dpGuideIntentTitle", t.installInAppTitle);
      setGuideText("dpGuideIntentDesc", t.installInAppBody);
      setGuideText("dpGuideIntentTip", t.installInAppTip);
      var link = document.getElementById("dpGuideIntentLink");
      if (link) {
        link.textContent = t.installOpenChrome;
        link.setAttribute("href", installIntentUrl());
      }
    } else if (mode === "ios") {
      setGuideText("dpGuideLabel", t.guideIosLabel);
      setGuideText("dpGuideStep1", t.guideIos1);
      setGuideText("dpGuideStep2", t.guideIos2);
      setGuideText("dpGuideNote", inApp ? t.guideIosInApp : t.guideIosNote);
    } else if (mode === "desktop") {
      setGuideText("dpGuideLabel", t.guideDesktopLabel);
      setGuideText("dpGuideStep1", t.guideDesktop1);
      setGuideText("dpGuideStep2", t.guideDesktop2);
      setGuideText("dpGuideNote", t.guideDesktopNote);
    } else {
      setGuideText("dpGuideLabel", t.guideAndroidLabel);
      setGuideText("dpGuideStep1", t.guideAndroid1);
      setGuideText("dpGuideStep2", t.guideAndroid2);
      setGuideText("dpGuideNote", t.guideAndroidNote);
    }
  }
  function openInstallGuide(mode) {
    installGuideMode = mode || installDevicePlatform();
    ensureInstallGuide();
    var el = document.getElementById("dpInstallGuide");
    if (!el) return;
    renderInstallGuide(tt());
    el.classList.add("open");
    // History API: 뒤로가기 1번으로 모달만 닫히도록 엔트리를 하나 쌓는다.
    try {
      if (!(history.state && history.state.__tarotInstallGuide)) {
        var st = {};
        try { if (history.state && typeof history.state === "object") { for (var k in history.state) st[k] = history.state[k]; } } catch (e0) {}
        st.__tarotInstallGuide = true;
        history.pushState(st, "", location.href);
      }
    } catch (e1) {}
    try {
      var btn = document.getElementById("dpGuideCloseX");
      if (btn && btn.focus) btn.focus({ preventScroll: true });
    } catch (e) {}
  }
  function hideInstallGuide() {
    var el = document.getElementById("dpInstallGuide");
    if (el) el.classList.remove("open");
    installGuideMode = "";
    if (installGuideCloseTimer) { try { clearTimeout(installGuideCloseTimer); } catch (e) {} installGuideCloseTimer = 0; }
  }
  function closeInstallGuideNow() {
    hideInstallGuide();
    // 수락·appinstalled로 닫을 때: 남아 있는 history 마커만 조용히 지운다(점프 없음).
    try {
      if (history.state && history.state.__tarotInstallGuide) {
        var st2 = {};
        for (var k2 in history.state) if (k2 !== "__tarotInstallGuide") st2[k2] = history.state[k2];
        history.replaceState(st2, "", location.href);
      }
    } catch (e4) {}
  }
  // X · 확인 · 배경 탭 · Esc → 닫기. 우리가 쌓은 history 엔트리가 있으면 history.back()으로 되돌린다 →
  // index.html onHistoryPop의 closeOpenOverlays()가 .sheet-backdrop.open을 제거하고 현재 화면을 유지(점프 없음).
  function closeInstallGuide() {
    var el = document.getElementById("dpInstallGuide");
    if (!el || !el.classList.contains("open")) return;
    var hasOurEntry = false;
    try { hasOurEntry = !!(history.state && history.state.__tarotInstallGuide); } catch (e) {}
    if (hasOurEntry) {
      try { history.back(); } catch (e2) { hideInstallGuide(); return; }
      if (installGuideCloseTimer) { try { clearTimeout(installGuideCloseTimer); } catch (e3) {} }
      installGuideCloseTimer = setTimeout(function () {
        installGuideCloseTimer = 0;
        var n = document.getElementById("dpInstallGuide");
        if (n && n.classList.contains("open")) hideInstallGuide();
      }, 450);
      return;
    }
    hideInstallGuide();
  }

  function handleInstall() {
    api.isStandalone = detectStandalone();
    if (api.isStandalone || installAccepted) return;
    if (deferredPrompt) {
      var ev = deferredPrompt;
      deferredPrompt = null;
      try {
        ev.prompt();
        Promise.resolve(ev.userChoice).then(function (choice) {
          api.lastInstall = choice && choice.outcome ? choice.outcome : "unknown";
          if (api.lastInstall === "accepted") {
            installAccepted = true;
            closeInstallGuideNow();
            render();
            showToast(tt().installed);
          } else {
            // dismissed → 설치 버튼은 그대로 유지
            render();
          }
        }).catch(function () { render(); });
      } catch (e) {
        render();
        openInstallGuide(installDevicePlatform());
      }
      return;
    }
    openInstallGuide(installDevicePlatform());
  }
  api.handleInstall = handleInstall;
  api.openInstallGuide = openInstallGuide;
  api.closeInstallGuide = closeInstallGuide;
  api.installAccepted = function () { return installAccepted; };
  api.installGuideMode = function () { return installGuideMode; };

  if (typeof window.addEventListener === "function") {
    window.addEventListener("beforeinstallprompt", function (e) {
      try { e.preventDefault(); } catch (err) {}
      deferredPrompt = e;
      api.installPromptCaptured = true;
      render();
    });
    window.addEventListener("appinstalled", function () {
      deferredPrompt = null;
      installAccepted = true;
      try { closeInstallGuideNow(); } catch (e1) {}
      render();
      showToast(tt().installed);
    });
    // 뒤로가기(popstate)로 안내 모달이 닫히면 내부 상태 정리
    // (index.html의 onHistoryPop 뒤에 등록되므로 앱의 closeOpenOverlays()가 먼저 .open을 제거한다)
    window.addEventListener("popstate", function () {
      try {
        if (installGuideCloseTimer) { clearTimeout(installGuideCloseTimer); installGuideCloseTimer = 0; }
        var el = document.getElementById("dpInstallGuide");
        if (el && el.classList.contains("open")) hideInstallGuide();
        else if (installGuideMode) installGuideMode = "";
      } catch (e) {}
    });
  }

  /* ────────────────────────────────────────────────────────────────────────
   * 12. Events & observers
   * ──────────────────────────────────────────────────────────────────────── */
  function onDocClick(e) {
    var target = e.target;
    if (!target || !target.closest) return;

    if (target.closest("#dpSwitchHome, #dpSwitchRes, #dpSwitchMenu")) {
      handleToggle(e);
      return;
    }
    // 카드 줄(제목·부제·아이콘) 아무 곳이나 눌러도 토글 — 스위치를 정확히 못 눌러도 1탭 반응
    if (target.closest("#dailyPushCard, #dailyPushResFoot, #dpMenuSection")) {
      if (target.closest("select, option, a, input, textarea, label")) return; // 시간 선택 등은 그대로
      handleToggle(e);
      return;
    }
    if (target.closest("#dpInstallBtn")) {
      e.preventDefault(); e.stopPropagation();
      handleInstall();
      return;
    }
    if (target.closest("[data-dp-install-now]")) {
      e.preventDefault(); e.stopPropagation();
      if (!deferredPrompt) return;
      closeSheet();
      handleInstall();
      return;
    }
    if (target.closest("[data-dp-install-sheet]")) {
      e.preventDefault(); e.stopPropagation();
      closeSheet();
      handleInstall();
      return;
    }
    if (target.closest("[data-dp-preview]")) {
      e.preventDefault(); e.stopPropagation();
      showPreviewNotification();
      return;
    }
    var installGuideEl = document.getElementById("dpInstallGuide");
    if (installGuideEl && installGuideEl.classList.contains("open")) {
      if (target.closest("#dpGuideCloseX, #dpGuideConfirmBtn")) {
        e.preventDefault(); e.stopPropagation();
        closeInstallGuide();
        return;
      }
      if (target.closest("#dpGuideNowBtn")) {
        e.preventDefault(); e.stopPropagation();
        if (deferredPrompt) handleInstall();
        if (installGuideMode) renderInstallGuide(tt());
        return;
      }
      if (target === installGuideEl) {
        closeInstallGuide();
        return;
      }
    }
    var closeBtn = target.closest("[data-dp-close]");
    if (closeBtn) {
      e.preventDefault(); e.stopPropagation();
      closeSheet();
      return;
    }
    var sheet = document.getElementById("dpSheet");
    if (sheet && sheet.classList.contains("open") && target === sheet) {
      closeSheet();
      return;
    }
    // 언어 전환 클릭은 index.html 의 applyLang 이 끝난 뒤 텍스트를 다시 그림
    if (target.closest(".lang-option")) {
      setTimeout(function () { applyTexts(); render(); }, 30);
    }
  }

  function onDocChange(e) {
    var target = e.target;
    if (!target || !target.matches || !target.matches("select[data-dp-hour]")) return;
    var h = setSendHour(target.value);
    render();
    try { showToast(fmtTime(tt().timeToast, h)); } catch (err) {}
    // 켜 둔 상태이고 VAPID 키가 있으면 서버 구독의 send_hour 도 바로 갱신
    if (VAPID_PUBLIC_KEY && computeState().on) {
      Promise.resolve().then(function () { return syncExistingSubscription(); }).catch(function () {});
    }
  }

  function onDocKeydown(e) {
    if (e.key !== "Escape") return;
    var guideEl = document.getElementById("dpInstallGuide");
    if (guideEl && guideEl.classList.contains("open")) { closeInstallGuide(); return; }
    var sheet = document.getElementById("dpSheet");
    if (sheet && sheet.classList.contains("open")) closeSheet();
  }

  function watchResults() {
    var wrap = document.getElementById("results");
    if (!wrap) return;
    var obs = new MutationObserver(function () { ensureResultsFoot(); });
    obs.observe(wrap, { childList: true });
    ensureResultsFoot();
  }

  function ensureResultsFoot() {
    var wrap = document.getElementById("results");
    if (!wrap) return;
    var hasResult = !!wrap.querySelector(".reading-card, .special-card, .synth-card, .synth-head");
    var foot = document.getElementById("dailyPushResFoot");
    if (!hasResult) {
      if (foot && foot.parentNode) foot.parentNode.removeChild(foot);
      return;
    }
    if (foot && wrap.contains(foot)) { render(); return; }
    if (!foot) foot = buildResultsFoot();
    wrap.appendChild(foot);
    applyTexts();
    render();
  }

  function watchAccountMenu() {
    var topUtil = document.querySelector(".top-util");
    if (!topUtil) return;
    var obs = new MutationObserver(function () { ensureMenuSection(); });
    obs.observe(topUtil, { childList: true });
    ensureMenuSection();
  }

  function ensureMenuSection() {
    var menu = document.getElementById("bbsAccountMenu");
    if (!menu) return;
    var existing = document.getElementById("dpMenuSection");
    if (existing && menu.contains(existing)) { applyTexts(); render(); return; }
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var sec = buildMenuSection();
    var signOut = document.getElementById("bbsSignOutBtn");
    if (signOut && signOut.parentNode === menu) menu.insertBefore(sec, signOut);
    else menu.appendChild(sec);
    applyTexts();
    render();
  }

  /* ?from=daily-push (알림 클릭으로 새 창이 열린 경우) → 오늘의 타로로 이동 */
  function goDailyFromPush() {
    var btn = document.querySelector('.home-mode[data-mode="daily"]');
    if (btn) {
      try { btn.click(); } catch (e) {}
      try {
        var u = new URL(location.href);
        if (u.searchParams.has("from")) {
          u.searchParams.delete("from");
          history.replaceState(history.state, "", u.pathname + (u.search || "") + (u.hash || ""));
        }
      } catch (e) {}
      return true;
    }
    return false;
  }

  function isFromDailyPush() {
    try { return new URLSearchParams(location.search).get("from") === "daily-push"; } catch (e) { return false; }
  }

  function bindEvents() {
    document.addEventListener("click", onDocClick, true);
    document.addEventListener("change", onDocChange, true);
    document.addEventListener("keydown", onDocKeydown, true);
    document.addEventListener("bbsaju-auth-change", function () {
      setTimeout(function () { ensureMenuSection(); applyTexts(); render(); }, 0);
    });
    document.addEventListener("tarot-lang-change", function () {
      setTimeout(function () {
        applyTexts(); render();
        var sh = document.getElementById("dpSheet");
        if (sh && sh.classList.contains("open") && sheetKind) openSheet(sheetKind);
      }, 0);
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) render();
    });
    window.addEventListener("focus", function () { render(); });

    if ("serviceWorker" in navigator && navigator.serviceWorker && navigator.serviceWorker.addEventListener) {
      navigator.serviceWorker.addEventListener("message", function (ev) {
        if (ev && ev.data && ev.data.type === "TAROT_DAILY_PUSH") goDailyFromPush();
      });
    }
    if (isFromDailyPush()) {
      setTimeout(function () { goDailyFromPush(); }, 350);
    }
    // ?install=1 (크롬으로 바로 열기 · 외부 링크) → 설치 안내 모달을 한 번 자동으로 열어 준다.
    if (isInstallLanding()) {
      setTimeout(function () {
        if (detectStandalone()) return;
        var sheetNow = document.getElementById("dpSheet");
        if (sheetNow && sheetNow.classList.contains("open")) return;
        openInstallGuide(installDevicePlatform());
      }, 400);
    }
  }

  /* ────────────────────────────────────────────────────────────────────────
   * 13. Boot
   * ──────────────────────────────────────────────────────────────────────── */
  function boot() {
    injectStyles();
    ensureInstallGuide();
    buildHomeCard();
    watchResults();
    watchAccountMenu();
    bindEvents();
    applyTexts();
    render();

    // SW는 페이지 로드 시 조용히 등록 (권한 요청 아님). 실패해도 화면·콘솔 오류 없음.
    registerSW().then(function () {
      render();
      return syncExistingSubscription();
    }).catch(function () {});

    // 계정 메뉴가 나중에 열릴 때도 섹션 보장
    setInterval(function () {
      if (!document.getElementById("dpMenuSection")) ensureMenuSection();
    }, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
