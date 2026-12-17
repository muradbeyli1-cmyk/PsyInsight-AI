import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { Logo } from "@/components/Header";
import { Disclaimer } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-teal-50 via-white to-indigo-50 px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Logo size="lg" />
          <p className="mt-3 text-sm text-slate-600">
            Psixoloqun işini dəstəkləyən süni intellekt əsaslı analiz və hesabat platforması
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
          <h1 className="mb-4 text-lg font-semibold">Sistemə giriş</h1>
          <AuthForm mode="login" />
        </div>
        <Disclaimer />
      </div>
    </main>
  );
}
