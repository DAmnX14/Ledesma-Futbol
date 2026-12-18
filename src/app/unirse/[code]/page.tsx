import { notFound } from "next/navigation";
import { Suspense } from "react";
import { joinByCode } from "@/app/actions/teams";
import { Button, ButtonLink, Card, PageHeader, Skeleton, TeamCrest } from "@/components/ui";
import { currentUser, one, teamIdByInviteCode } from "@/lib/db";

export default function Page({ params }: PageProps<"/unirse/[code]">) {
  return (
    <>
      <PageHeader title="Invitación" />
      <Suspense fallback={<Skeleton />}><Content params={params} /></Suspense>
    </>
  );
}

async function Content({ params }: { params: PageProps<"/unirse/[code]">["params"] }) {
  const { code } = await params;
  const teamId = await teamIdByInviteCode(code);
  const [team, me] = await Promise.all([teamId ? one("teams", { id: teamId }) : null, currentUser()]);
  if (!team) notFound();
  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <Card className="text-center">
        <div className="flex justify-center"><TeamCrest team={team} size={80} /></div>
        <p className="mt-3">Te invitaron a sumarte a</p>
        <h2 className="titulo text-3xl">{team.name}</h2>
        <p className="text-sm text-negro/60">{team.neighborhood}</p>
        <div className="mt-5">
          {me ? (
            <form action={joinByCode}><input type="hidden" name="code" value={code} /><Button full>Quiero sumarme</Button></form>
          ) : (
            <ButtonLink href={`/ingresar?next=/unirse/${code}`} full>Ingresá para sumarte</ButtonLink>
          )}
        </div>
      </Card>
    </div>
  );
}
