import Link from "next/link";
import LogoutButton from "./LogoutButton";

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`grid place-items-center rounded-xl bg-gradient-to-br from-teal-600 to-indigo-600 font-bold text-white ${size === "lg" ? "h-11 w-11 text-xl" : "h-8 w-8 text-sm"}`}
      >
        Ψ
      </span>
      <span className={`font-semibold tracking-tight text-slate-900 ${size === "lg" ? "text-2xl" : "text-lg"}`}>
        PsyInsight <span className="text-teal-700">AI</span>
      </span>
    </span>
  );
}

export default function Header({ name }: { name: string }) {
  return (
    <header className="border-b border-slate-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-slate-600 sm:inline">{name}</span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
