"use client";

import { useRouter } from "next/navigation";
import { btnGhost } from "./ui";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className={btnGhost}
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
      }}
    >
      Çıxış
    </button>
  );
}
