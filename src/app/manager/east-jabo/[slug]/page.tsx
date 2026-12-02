import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import DashboardView from "@/components/dashboard/dashboard-view";
import { MANAGER_EAST_JABO_HUBS } from "@/lib/manager-east-jabo-hubs";

export function generateStaticParams() {
  return MANAGER_EAST_JABO_HUBS.map((hub) => ({ slug: hub.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hub = MANAGER_EAST_JABO_HUBS.find((item) => item.slug === slug);
  return { title: `${hub?.name ?? "Hub"} | Manager East Jabodetabek` };
}

/**
 * Per-hub detail for every Manager East Jabo hub.
 *
 * The Afif detail route only covers the nine SPV Afif hubs, so the other hubs
 * had no detail page at all. This route reuses the same DashboardView with the
 * verified HMS hub id, so numbers and formulas stay identical to the SPV view.
 * The page requires a dashboard session, same as the Afif detail pages.
 */
export default async function ManagerHubDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await auth();
  const { slug } = await params;
  const hub = MANAGER_EAST_JABO_HUBS.find((item) => item.slug === slug);

  if (!session?.user) {
    redirect(`/login?callbackUrl=/manager/east-jabo/${slug}`);
  }
  if (!hub) notFound();

  return (
    <DashboardView
      user={session.user as any}
      hubId={hub.hmsHubId}
      hubName={hub.name}
      showSubdistrict
      backHref="/manager/east-jabo"
    />
  );
}
