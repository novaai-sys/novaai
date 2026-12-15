"use client";

import { useState } from "react";
import { phone } from "@/components/dashboard/calls/shared";

/** +15125550148 -> 5125550148: the 10 digits people dial after *72. */
function nationalDigits(e164: string) {
  const digits = e164.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
}

/**
 * The setup card on Call settings: how to send calls to the shop's Jessica
 * number. Shows a fallback until the number has been assigned.
 */
export default function ForwardingGuide({ jessicaPhone }: { jessicaPhone: string | null }) {
  return (
    <section
      aria-labelledby="forwarding-title"
      className="rounded-card border border-ice/25 bg-panel/70 p-7 md:p-9"
    >
      <h2 id="forwarding-title" className="text-[19px] font-medium">
        Activate Your AI Receptionist (24/7)
      </h2>

      {jessicaPhone ? <Ready e164={jessicaPhone} /> : <Provisioning />}
    </section>
  );
}

function Provisioning() {
  return (
    <p role="status" className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-mist">
      Your dedicated Jessica number is being provisioned and will appear here shortly.
    </p>
  );
}

function Ready({ e164 }: { e164: string }) {
  const digits = nationalDigits(e164);
  const dialCode = `*72${digits}`;

  return (
    <>
      <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-mist">
        Forward your calls to this number. Choose one of the two options below.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-ink/50 px-5 py-4">
        <div>
          <p className="text-[13px] text-mist">Your Jessica number</p>
          <p className="mt-1 text-[22px] font-medium tabular-nums tracking-[0.01em]">{phone(e164)}</p>
        </div>
        <CopyButton label="Copy number" text={digits} />
      </div>

      <ol className="mt-6 grid gap-5 md:grid-cols-2">
        <li className="flex flex-col rounded-2xl border border-white/10 bg-ink/40 p-5">
          <p className="text-[16px] font-medium">Option 1: all calls, 24/7</p>
          <p className="mt-2 text-[14px] leading-relaxed text-mist">
            Forwards every call right away. Dial this from your business phone:
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 px-4 py-3">
            <code className="text-[18px] tabular-nums text-fog">{dialCode}</code>
            <CopyButton label="Copy code" text={dialCode} />
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ghost">
            To stop forwarding, dial *73 from the same phone.
          </p>
        </li>

        <li className="flex flex-col rounded-2xl border border-white/10 bg-ink/40 p-5">
          <p className="text-[16px] font-medium">Option 2: missed and after-hours calls only</p>
          <p className="mt-2 text-[14px] leading-relaxed text-mist">
            Turn on conditional call forwarding for when you don&apos;t answer or the line is busy, in
            your phone carrier&apos;s settings. Set the forwarding number to your Jessica number above.
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-ghost">
            Carriers set this up differently. Check your carrier&apos;s support page or ask them if you
            can&apos;t find it.
          </p>
        </li>
      </ol>
    </>
  );
}

function CopyButton({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="shrink-0 rounded-full border border-white/15 px-4 py-2 text-[14px] text-fog transition-colors hover:bg-white/5"
    >
      {copied ? "Copied" : label}
    </button>
  );
}
