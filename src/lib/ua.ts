// Minimal user-agent parser — device/browser/OS for visitor analytics.
// Deliberately dependency-free; covers the common cases, degrades gracefully.

export function parseUA(ua: string): { deviceType: string; browser: string; os: string } {
  const s = ua.toLowerCase();
  const deviceType = /ipad|tablet|playbook|silk/.test(s)
    ? "tablet"
    : /mobi|android|iphone|ipod|phone|blackberry|iemobile|opera mini/.test(s)
      ? "mobile"
      : "desktop";

  const browser = /edg\//.test(s) ? "Edge"
    : /opr\/|opera/.test(s) ? "Opera"
    : /chrome\//.test(s) && !/chromium/.test(s) ? "Chrome"
    : /firefox\//.test(s) ? "Firefox"
    : /safari\//.test(s) ? "Safari"
    : /samsungbrowser/.test(s) ? "Samsung Internet"
    : /msie|trident/.test(s) ? "IE"
    : "Other";

  const os = /windows/.test(s) ? "Windows"
    : /android/.test(s) ? "Android"
    : /iphone|ipad|ipod/.test(s) ? "iOS"
    : /mac os|macintosh/.test(s) ? "macOS"
    : /linux/.test(s) ? "Linux"
    : /cros/.test(s) ? "ChromeOS"
    : "Other";

  return { deviceType, browser, os };
}
