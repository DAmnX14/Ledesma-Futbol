import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { TeamForm } from "../team-form";

export const metadata: Metadata = { title: "Crear equipo" };

export default function Page() {
  return (
    <>
      <PageHeader title="Crear equipo" subtitle="Vas a quedar como capitán. Después invitás a tus jugadores." back="/equipos" />
      <div className="mx-auto max-w-md px-4 py-6">
        <Suspense fallback={<Skeleton />}><Form /></Suspense>
      </div>
    </>
  );
}

async function Form() {
  const user = await requireUser("/equipos/nuevo");
  return <TeamForm userId={user.id} />;
}
