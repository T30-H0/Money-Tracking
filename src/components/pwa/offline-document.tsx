/* oxlint-disable next/no-head-element, next/no-css-tags, next/no-html-link-for-pages -- Standalone static document, outside the Next router. */
/* eslint-disable @next/next/no-head-element, @next/next/no-css-tags, @next/next/no-html-link-for-pages -- Standalone static document. */
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Rendered to static HTML by scripts/generate-pwa.mjs. No Next runtime or hydration.
export function OfflineDocument() {
  return (
    <html lang="vi">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f6f8f7" />
        <title>Money Tracking · Offline</title>
        <link rel="stylesheet" href="/pwa/offline.css" />
      </head>
      <body className="min-h-screen bg-[#f6f8f7] font-sans text-foreground">
        <main className="grid min-h-screen place-items-center p-6">
          <Card className="w-full max-w-sm text-center">
            <CardHeader className="space-y-4">
              {/* Static asset: this document has no Next image loader. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/pwa/icon-192.png" width="64" height="64" alt="" className="mx-auto rounded-2xl" />
              <p className="text-sm font-medium text-muted-foreground">Money Tracking</p>
              <CardTitle>Bạn đang mất kết nối</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm text-muted-foreground">Kết nối Internet rồi thử lại để xem giao dịch.</p>
              <p lang="en" className="text-sm text-muted-foreground">You’re offline. Reconnect to view your transactions.</p>
              <Button asChild className="w-full"><a href="/">Thử lại / Retry</a></Button>
            </CardContent>
          </Card>
        </main>
      </body>
    </html>
  );
}
