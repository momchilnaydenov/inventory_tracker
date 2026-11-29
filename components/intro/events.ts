// Any client component can reopen the platform walkthrough.
export const OPEN_INTRO_EVENT = "stockline:open-intro";

export function openIntro() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_INTRO_EVENT));
}
