"use client";

import { useState } from "react";
import { totpBeginSetupAction, totpConfirmSetupAction, totpDisableAction } from "@/features/admin/staff";

export default function TotpSetup({ staffId, has2fa }: { staffId: string; has2fa: boolean }) {
  const [pending, setPending] = useState(false);
  const [setup, setSetup] = useState<{ secret: string; otpauth: string } | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function begin() {
    setPending(true); setMsg(null);
    const r = await totpBeginSetupAction(staffId);
    setPending(false);
    if (!r.ok) { setMsg({ ok: false, text: r.error ?? "Failed" }); return; }
    setSetup({ secret: r.secret!, otpauth: r.otpauth! });
  }

  async function confirm() {
    if (!setup) return;
    setPending(true); setMsg(null);
    const r = await totpConfirmSetupAction(staffId, setup.secret, code);
    setPending(false);
    if (!r.ok) { setMsg({ ok: false, text: r.error ?? "Failed" }); return; }
    setSetup(null); setCode(""); setMsg({ ok: true, text: "Two-factor enabled" });
  }

  async function disable() {
    setPending(true); setMsg(null);
    const r = await totpDisableAction(staffId);
    setPending(false);
    setMsg({ ok: r.ok, text: r.ok ? "Two-factor disabled" : (r.error ?? "Failed") });
  }

  return (
    <div className="mt-3 pt-3 border-t border-brand-border/60">
      <div className="flex items-center gap-3 flex-wrap">
        <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg ${has2fa ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
          2FA {has2fa ? "ON" : "OFF"}
        </span>
        {has2fa ? (
          <button onClick={disable} disabled={pending} className="text-[11px] font-bold text-brand-red hover:underline disabled:opacity-50">
            Disable 2FA
          </button>
        ) : !setup ? (
          <button onClick={begin} disabled={pending} className="text-[11px] font-bold text-brand-red hover:underline disabled:opacity-50">
            Enable 2FA (authenticator app)
          </button>
        ) : null}
        {msg && <span className={`text-[11px] font-bold ${msg.ok ? "text-emerald-600" : "text-brand-red"}`}>{msg.text}</span>}
      </div>
      {setup && (
        <div className="mt-3 p-3.5 bg-brand-surface rounded-xl space-y-2.5">
          <p className="text-[11px] text-gray-600">Add this key in your authenticator app (Google/Microsoft Authenticator, 1Password — choose <b>"enter key manually"</b>):</p>
          <p className="font-mono text-sm font-extrabold tracking-widest break-all select-all">{setup.secret}</p>
          <p className="font-mono text-[10px] text-gray-400 break-all select-all">{setup.otpauth}</p>
          <div className="flex items-center gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="6-digit code"
              className="w-32 px-3 py-2 bg-white border border-brand-border rounded-lg text-sm text-center tracking-[0.3em]"
            />
            <button onClick={confirm} disabled={pending || code.length !== 6} className="px-4 py-2 bg-brand-graphite text-white text-xs font-extrabold rounded-lg hover:bg-brand-red transition disabled:opacity-50">
              {pending ? "Verifying…" : "Verify & Enable"}
            </button>
            <button onClick={() => { setSetup(null); setCode(""); }} className="text-[11px] text-gray-400 hover:underline">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
