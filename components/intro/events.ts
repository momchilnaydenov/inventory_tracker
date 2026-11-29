// Any client component can reopen the platform walkthrough.
export const OPEN_INTRO_EVENT = "stockline:open-intro";

export function openIntro() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_INTRO_EVENT));
}

/** Set when the walkthrough is closed; the layout skips it afterwards. */
export const INTRO_SEEN_COOKIE = "stockline_intro_seen";
