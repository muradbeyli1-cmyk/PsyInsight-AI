"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteButton({
  url,
  confirmText,
  redirectTo,
  label = "Sil",
  className = "text-xs text-rose-600 hover:underline",
}: {
  url: string;
  confirmText: string;
  redirectTo?: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={className}
      disabled={busy}
      onClick={async () => {
        if (!confirm(confirmText)) return;
        setBusy(true);
        await fetch(url, { method: "DELETE" });
        if (redirectTo) router.push(redirectTo);
        router.refresh();
      }}
    >
      {busy ? "…" : label}
    </button>
  );
}
