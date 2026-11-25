"use client";

import { useEffect } from "react";

// Injects the admin-provided tracking snippets into <head>. Script tags are
// re-created (not innerHTML'd) so browsers actually execute them.
export default function CustomScripts({ html }: { html: string }) {
  useEffect(() => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const nodes = Array.from(doc.body.childNodes);
    const injected: Node[] = [];
    for (const node of nodes) {
      let el: Node | null = null;
      if (node instanceof HTMLScriptElement) {
        const script = document.createElement("script");
        for (const attr of Array.from(node.attributes)) script.setAttribute(attr.name, attr.value);
        script.text = node.text;
        el = script;
      } else {
        el = node.cloneNode(true);
      }
      if (el) {
        document.head.appendChild(el);
        injected.push(el);
      }
    }
    return () => injected.forEach((n) => n.parentNode?.removeChild(n));
  }, [html]);
  return null;
}
