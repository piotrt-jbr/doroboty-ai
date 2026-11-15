import posthog from "posthog-js";

/**
 * Product analytics (PostHog, EU cloud).
 *
 * Runs only when VITE_PUBLIC_POSTHOG_KEY is set at build time (Netlify env),
 * so local dev, unit tests and Playwright runs send nothing.
 *
 * Privacy:
 * - Autocapture records clicks on links and buttons only, never on inputs.
 * - Anything inside a <form> or an element with the `ph-no-capture` class
 *   (e.g. the application record with candidate data) is ignored by
 *   autocapture and blocked in session replay.
 * - Session replay masks every input value.
 */
export function initAnalytics() {
  const key = import.meta.env.VITE_PUBLIC_POSTHOG_KEY;
  if (!key) return;

  posthog.init(key, {
    api_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com",
    defaults: "2025-05-24",
    // Hash routing changes the URL through pushState; record each screen as a $pageview.
    capture_pageview: "history_change",
    person_profiles: "identified_only",
    autocapture: {
      dom_event_allowlist: ["click"],
      element_allowlist: ["a", "button"],
      css_selector_ignorelist: ["form", "form *", ".ph-no-capture", ".ph-no-capture *"],
    },
    session_recording: {
      maskAllInputs: true,
    },
  });
}
