"use client";

import { useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import { useInstallPrompt } from "@/components/pwa/pwa-provider";

function subscribe(callback: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    media.removeEventListener("change", callback);
    window.removeEventListener("appinstalled", callback);
  };
}
function platform() {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (window.matchMedia("(display-mode: standalone)").matches || nav.standalone) return "standalone";
  if (/iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1)) return "ios";
  return "browser";
}

export function InstallCard() {
  const { t } = useLanguage();
  const prompt = useInstallPrompt();
  const mode = useSyncExternalStore(subscribe, platform, () => "browser");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const install = async () => {
    if (!prompt) return;
    setPending(true);
    setFailed(false);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch { setFailed(true); }
    finally { setPending(false); }
  };
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Download className="size-5" /></span>
          <div><CardTitle>{t("pwa.title")}</CardTitle><CardDescription>{t("pwa.description")}</CardDescription></div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{t(mode === "standalone" ? "pwa.standalone" : mode === "ios" ? "pwa.ios" : "pwa.browser")}</p>
        {mode !== "standalone" && prompt && <Button onClick={() => void install()} disabled={pending}>{t("pwa.install")}</Button>}
        {failed && <p role="alert" className="text-sm text-destructive">{t("pwa.failed")}</p>}
      </CardContent>
    </Card>
  );
}
