import Link from "next/link";
import Header from "@/components/Header";
import PatientForm from "@/components/PatientForm";
import { Card } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewPatientPage() {
  const user = await requireUser();
  return (
    <>
      <Header name={user.fullName} />
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <Link href="/" className="text-sm text-teal-700 hover:underline">
          ← Pasiyentlər
        </Link>
        <Card>
          <h1 className="mb-4 text-xl font-semibold">Yeni pasiyent profili</h1>
          <PatientForm />
        </Card>
      </main>
    </>
  );
}
