"use client";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="px-5 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl hover:bg-black"
    >
      Print
    </button>
  );
}
