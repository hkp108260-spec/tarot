// ============================================================================
// Supabase Edge Function — send-daily-tarot-push
//   별별타로(tarot.bbsaju.com) 매일 아침 「오늘의 타로」 웹 푸시 발송 초안 (Deno)
// ----------------------------------------------------------------------------
//  • 테이블 public.push_subscriptions 에서 service = 'tarot' & enabled = true 구독을 읽어
//    각 구독의 timezone 기준 send_hour(기본 8시)에 맞는 행에만 Web Push 를 보냅니다.
//  • Splat: pg_cron(pg_net)이 매시 정각에 호출 → 구독별 현지 시각이 8시인 행만 발송.
//    (8시에 실패했으면 9시에 한 번 더 잡아 주는 catch-up 있음 · 20시간 내 재발송 없음)
//  • 비밀키는 전부 Supabase Secrets 에서만 읽습니다 (저장소/코드에 값 없음):
//      VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET
//      (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 는 Supabase 가 자동 제공)
//  • 호출 인증: x-cron-secret 헤더 또는 Authorization: Bearer <CRON_SECRET> (상수시간 비교 safeEqual)
//  • service 는 'tarot' 만 허용합니다(사주 구독자에게 타로 메시지가 나가지 않도록 고정).
//  • 수동 테스트(비밀 헤더 필요):  ?service=tarot&force=1&dryRun=1
// ============================================================================

import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "https://tarot.bbsaju.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:help.bbstudio@gmail.com";
const CRON_SECRET = Deno.env.get("CRON_SECRET") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const SITE_URL = "https://tarot.bbsaju.com/?from=daily-push";
const MAX_FAILURES = 5;
const PAGE_SIZE = 1000;
const SEND_CONCURRENCY = 16;

type Lang = "ko" | "en" | "ja" | "zh";

const MESSAGES: Record<Lang, { title: string; body: string }> = {
  ko: { title: "오늘의 타로 카드가 도착했어요 🃏", body: "오늘 하루의 흐름을 확인해 보세요 ✨" },
  en: { title: "Today's tarot card has arrived 🃏", body: "Check today's flow ✨" },
  ja: { title: "今日のタロットカードが届きました 🃏", body: "今日の流れをチェックしてみましょう ✨" },
  zh: { title: "今日塔羅卡已送達 🃏", body: "看看今天的運勢吧 ✨" },
};

interface SubscriptionRow {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  timezone: string | null;
  send_hour: number | null;
  lang: string | null;
  fail_count: number | null;
  last_sent_at: string | null;
}

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

/** 시크릿 비교 — 길이가 같을 때 모든 문자를 끝까지 비교(상수시간)해 타이밍 차이를 없앰 */
function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** 구독의 timezone 기준 현재 시(0–23). 시간대 해석 실패 시 Asia/Seoul(UTC+9) 로 폴백 */
function localHour(timezone: string | null, now: Date): number {
  const tz = (timezone || "").trim() || "Asia/Seoul";
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hour: "numeric",
      hourCycle: "h23",
    }).formatToParts(now);
    const hourPart = parts.find((p) => p.type === "hour");
    const h = hourPart ? parseInt(hourPart.value, 10) : NaN;
    if (Number.isFinite(h)) return h % 24;
  } catch (_e) {
    // 잘못된 timezone 문자열 → 아래 폴백
  }
  return (now.getUTCHours() + 9) % 24; // Asia/Seoul (DST 없음)
}

/** 이 구독이 지금 발송 대상인가?
 *  - 현지 시각 == send_hour → 발송
 *  - 현지 시각 == send_hour + 1 (catch-up) 이고 최근 20시간 내 발송 이력이 없으면 발송
 */
function isDue(row: SubscriptionRow, now: Date, force: boolean): boolean {
  if (force) return true;
  const hour = localHour(row.timezone, now);
  const sendHour = typeof row.send_hour === "number" ? row.send_hour : 8;
  if (hour === sendHour) return true;
  if (hour === (sendHour + 1) % 24) {
    if (!row.last_sent_at) return true;
    const last = new Date(row.last_sent_at).getTime();
    if (!Number.isFinite(last)) return true;
    return now.getTime() - last > 20 * 60 * 60 * 1000;
  }
  return false;
}

function messageFor(lang: string | null): { title: string; body: string; payload: string } {
  const key = (lang === "en" || lang === "ja" || lang === "zh") ? lang as Lang : "ko";
  const msg = MESSAGES[key] || MESSAGES.ko;
  return {
    ...msg,
    payload: JSON.stringify({
      title: msg.title,
      body: msg.body,
      url: SITE_URL,
      tag: "tarot-daily",
      icon: "/icons/icon-192-v2.png",
      badge: "/icons/badge-72.png",
    }),
  };
}

async function runBatch<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  async function next(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => next()));
  return results;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST" && req.method !== "GET") return json(405, { ok: false, message: "method_not_allowed" });

  // ── 1. 설정 확인 ─────────────────────────────────────────────────────────
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return json(500, { ok: false, message: "vapid_keys_not_configured" });
  }
  if (!CRON_SECRET) {
    return json(500, { ok: false, message: "cron_secret_not_configured" });
  }
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json(500, { ok: false, message: "supabase_env_missing" });
  }

  // ── 2. 호출 인증 (pg_cron / 수동 테스트 모두 비밀 헤더 필요) ────────────────
  const headerSecret = req.headers.get("x-cron-secret") || "";
  const authHeader = req.headers.get("authorization") || "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7) : "";
  if (!safeEqual(headerSecret, CRON_SECRET) && !safeEqual(bearer, CRON_SECRET)) {
    return json(401, { ok: false, message: "unauthorized" });
  }

  const url = new URL(req.url);
  const service = (url.searchParams.get("service") || "tarot").toLowerCase();
  // 이 함수는 타로 전용입니다 — service=saju 등 다른 값은 거절(사주 구독자에게 타로 문구가 가는 사고 방지)
  if (service !== "tarot") return json(400, { ok: false, message: "invalid_service" });
  const force = url.searchParams.get("force") === "1";
  const dryRun = url.searchParams.get("dryRun") === "1";
  const hourOverride = url.searchParams.get("hour");
  const now = new Date();

  try {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  } catch (err) {
    return json(500, { ok: false, message: "invalid_vapid_config", detail: String(err) });
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // ── 3. 구독 읽기 (service_role → RLS 우회) ────────────────────────────────
  const rows: SubscriptionRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth, timezone, send_hour, lang, fail_count, last_sent_at")
      .eq("service", service)
      .eq("enabled", true)
      .order("created_at", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      return json(500, { ok: false, message: "db_select_failed", detail: error.message });
    }
    const batch = (data || []) as SubscriptionRow[];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }

  // ── 4. 지금 보낼 대상만 추리기 ────────────────────────────────────────────
  const hourNum = hourOverride !== null ? parseInt(hourOverride, 10) : NaN;
  const due = rows.filter((row) => {
    if (Number.isFinite(hourNum)) {
      const sh = typeof row.send_hour === "number" ? row.send_hour : 8;
      if (hourNum !== sh) return false;
      if (!force && row.last_sent_at && now.getTime() - new Date(row.last_sent_at).getTime() <= 20 * 60 * 60 * 1000) return false;
      return true;
    }
    return isDue(row, now, force);
  });

  if (dryRun) {
    return json(200, {
      ok: true,
      service,
      dryRun: true,
      force,
      checked: rows.length,
      due: due.length,
      dueIds: due.slice(0, 50).map((r) => r.id),
      timestamp: now.toISOString(),
    });
  }

  // ── 5. 발송 ──────────────────────────────────────────────────────────────
  let sent = 0;
  let failed = 0;
  let removed = 0;

  await runBatch(due, SEND_CONCURRENCY, async (row) => {
    const msg = messageFor(row.lang);
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        msg.payload,
        { TTL: 6 * 60 * 60, urgency: "normal" },
      );
      sent++;
      const { error } = await supabase
        .from("push_subscriptions")
        .update({ last_sent_at: new Date().toISOString(), fail_count: 0, last_error: null })
        .eq("id", row.id);
      if (error) console.warn("[send-daily-tarot-push] update last_sent_at failed:", row.id, error.message);
    } catch (err) {
      failed++;
      const statusCode = (err as { statusCode?: number })?.statusCode ?? 0;
      const errText = String((err as { body?: string; message?: string })?.body || (err as Error)?.message || err).slice(0, 500);
      if (statusCode === 404 || statusCode === 410) {
        // 구독이 사라짐(앱 삭제·브라우저 데이터 삭제) → 행 삭제
        const { error } = await supabase.from("push_subscriptions").delete().eq("id", row.id);
        if (!error) removed++;
      } else {
        const failCount = Number(row.fail_count || 0) + 1;
        const { error } = await supabase
          .from("push_subscriptions")
          .update({
            fail_count: failCount,
            last_error: errText,
            enabled: failCount < MAX_FAILURES,
          })
          .eq("id", row.id);
        if (error) console.warn("[send-daily-tarot-push] update fail_count failed:", row.id, error.message);
      }
    }
  });

  return json(200, {
    ok: true,
    service,
    force,
    checked: rows.length,
    due: due.length,
    sent,
    failed,
    removed,
    timestamp: now.toISOString(),
  });
});
