// Contract between the app shell and the assistant panel: any client
// component may call openAssistant() to open the chat, optionally with a
// question pre-filled. AssistantPanel listens for this event.
export const OPEN_ASSISTANT_EVENT = "stockline:open-assistant";

export type OpenAssistantDetail = { prompt?: string };

export function openAssistant(detail: OpenAssistantDetail = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<OpenAssistantDetail>(OPEN_ASSISTANT_EVENT, { detail }));
}
