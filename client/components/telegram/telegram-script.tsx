import Script from "next/script";

export function TelegramScript() {
    // Self-hosted copy of the official client library. The telegram.org CDN is
    // unreachable or extremely slow on some networks (and inside some
    // webviews), which leaves window.Telegram undefined and breaks Mini App
    // authentication. The library only reads the initData that Telegram has
    // already injected, and the backend validates its signature.
    return (
        <Script
            src="/telegram/telegram-web-app.js"
            strategy="beforeInteractive"
        />
    );
}
