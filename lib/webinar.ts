import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/env";

export type WebinarSession = {
  /** Null for the code-scheduled session below, which has no database row. */
  id: string | null;
  title: string;
  starts_at: string;
  duration_minutes: number;
};

/**
 * The next live demo, set in code.
 *
 * Shown only when /admin/sessions has nothing active in the future: a session
 * scheduled there always wins. Once this time has passed it drops off by
 * itself, and the page goes back to showing no date. To change the date, edit
 * `starts_at` (keep the +05:30 so it stays IST) and deploy, or schedule the
 * session in the admin instead.
 */
export const SCHEDULED_SESSION: WebinarSession = {
  id: null,
  title: "Free live demo session: thinking before AI",
  starts_at: "2027-01-13T11:00:00+05:30",
  duration_minutes: 60,
};

function scheduledFallback(): WebinarSession | null {
  return new Date(SCHEDULED_SESSION.starts_at).getTime() >= Date.now()
    ? SCHEDULED_SESSION
    : null;
}

/**
 * The next upcoming session.
 *
 * Columns are listed explicitly and `zoom_url` is deliberately absent: `anon`
 * has no column grant for it, so `select("*")` would fail outright. That is the
 * schema doing its job — the join link must never reach a page, or anyone could
 * walk into a live session with children without registering.
 *
 * Falls back to SCHEDULED_SESSION when Supabase is unconfigured or nothing is
 * scheduled there. Returns null only when neither has a future date, and the
 * page then shows a generic registration form rather than breaking.
 */
export async function getNextWebinarSession(): Promise<WebinarSession | null> {
  if (!isSupabaseConfigured) return scheduledFallback();

  try {
    // Cookie-free on purpose — see lib/supabase/public.ts. Using the
    // session-bound client here silently disabled this whole feature.
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("webinar_sessions")
      .select("id, title, starts_at, duration_minutes")
      .eq("is_active", true)
      .gte("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data ?? scheduledFallback();
  } catch (error) {
    // A missing session must never take down the landing page — this is the
    // page paid traffic lands on.
    console.error("[webinar] could not load next session:", error);
    return scheduledFallback();
  }
}

export function formatSessionDate(startsAt: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date(startsAt));
}

export function formatSessionTime(startsAt: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(startsAt));
}
