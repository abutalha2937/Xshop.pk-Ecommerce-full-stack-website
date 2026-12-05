// Minimal allowlist-ish sanitizer for admin-authored HTML (CMS pages, banner
// titles). Not a full parser — it strips active content and event handlers so
// staff-level editors can't smuggle script into storefront pages.
export function sanitizeHtml(html: string): string {
  return html
    // Dangerous elements — both tags AND their contents (script/style), or
    // just the tags (iframe/object/embed/form/meta/link/base) so inner text survives.
    .replace(/<script[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<script[^>]*\/?>/gi, "")
    .replace(/<\/?(iframe|object|embed|form|meta|link|base|applet|audio|video|source|svg|math)[^>]*>/gi, "")
    .replace(/<style[\s\S]*?<\/style\s*>/gi, "")
    .replace(/<style[^>]*\/?>/gi, "")
    // Event-handler attributes — quoted, unquoted, or bare.
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "")
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, "")
    .replace(/\son[a-z]+(?=\s|>)/gi, "")
    // Dangerous URL schemes in href/src/xlink:href.
    .replace(/(href|src|xlink:href)\s*=\s*(["']?)\s*(javascript|vbscript|data):[^\s>]*\2/gi, "")
    // HTML comment tricks (<!--<script>-->) and CDATA wrappers.
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");
}
