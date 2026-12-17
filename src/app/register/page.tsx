import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { Logo } from "@/components/Header";
import { Disclaimer } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-teal-50 via-white to-indigo-50 px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Logo size="lg" />
          <p className="mt-3 text-sm text-slate-600">Psixoloq hesabı yaradın</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
          <h1 className="mb-4 text-lg font-semibold">Qeydiyyat</h1>
          <AuthForm mode="register" />
        </div>
        <Disclaimer />
      </div>
    </main>
  );
}
