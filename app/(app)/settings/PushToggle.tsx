"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { saveSubscription, removeSubscription, sendTestPush } from "./notifications-actions";

type Status = "checking" | "unsupported" | "ios-install" | "blocked" | "off" | "on" | "busy";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function PushToggle({ vapidPublicKey }: { vapidPublicKey: string | null }) {
  const [status, setStatus] = useState<Status>("checking");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported) return setStatus(isIos() && !isStandalone() ? "ios-install" : "unsupported");
      if (Notification.permission === "denied") return setStatus("blocked");
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      setStatus(sub ? "on" : "off");
    })().catch(() => setStatus("unsupported"));
  }, []);

  if (!vapidPublicKey) {
    return <p className="text-sm text-fg-muted">Известията на телефона още не са настроени на сървъра.</p>;
  }

  async function enable() {
    setMessage(null);
    setStatus("busy");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setStatus(permission === "denied" ? "blocked" : "off");
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey!) }));
      const res = await saveSubscription(sub.toJSON(), navigator.userAgent);
      if (res.error) throw new Error(res.error);
      setStatus("on");
      setMessage("Включено на това устройство.");
    } catch (e) {
      setStatus("off");
      setMessage(e instanceof Error ? e.message : "Неуспешно включване.");
    }
  }

  async function disable() {
    setMessage(null);
    setStatus("busy");
    const reg = await navigator.serviceWorker.getRegistration("/");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await removeSubscription(sub.endpoint);
      await sub.unsubscribe();
    }
    setStatus("off");
  }

  async function test() {
    setMessage(null);
    const res = await sendTestPush();
    setMessage(res.error ?? "Изпратено — трябва да се появи до няколко секунди.");
  }

  const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-base font-medium";
  return (
    <div className="flex flex-col gap-3">
      {status === "ios-install" && (
        <p className="text-sm text-fg-muted">
          На iPhone известията работят само ако StockLine е добавен на началния екран: Сподели → „Добави към началния екран“, после отворете оттам.
        </p>
      )}
      {status === "unsupported" && <p className="text-sm text-fg-muted">Този браузър не поддържа известия.</p>}
      {status === "blocked" && (
        <p className="text-sm text-fg-muted">Известията са блокирани за този сайт. Разрешете ги от настройките на браузъра.</p>
      )}
      {(status === "off" || status === "busy" || status === "checking") && (
        <button type="button" onClick={enable} disabled={status !== "off"} className={`${btn} bg-terracotta text-white disabled:opacity-50`}>
          <Bell className="h-5 w-5" /> Включи на това устройство
        </button>
      )}
      {status === "on" && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={test} className={`${btn} flex-1 border border-border bg-white hover:bg-card-alt`}>
            Изпрати пробно
          </button>
          <button type="button" onClick={disable} className={`${btn} flex-1 text-brick hover:bg-brick/10`}>
            <BellOff className="h-5 w-5" /> Изключи тук
          </button>
        </div>
      )}
      {message && <p role="status" className="text-sm text-fg-muted">{message}</p>}
    </div>
  );
}
