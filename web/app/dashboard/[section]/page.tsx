import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import BookingApp from '../../../components/BookingApp';
import { dashboardSections, type DashboardSection } from '../../../lib/dashboard-access';
import { requireDashboardSession } from '../../../lib/server-auth';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const label = Object.prototype.hasOwnProperty.call(dashboardSections, section)
    ? dashboardSections[section as DashboardSection].label
    : 'Staff workspace';
  return {
    title: `${label} | Strikz Club Admin`,
    robots: { index: false, follow: false },
  };
}

export default async function DashboardSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === 'calendar' || !Object.prototype.hasOwnProperty.call(dashboardSections, section)) notFound();
  const selected = section as DashboardSection;
  const auth = await requireDashboardSession(selected);
  return <BookingApp initialNow={Date.now()} initialSession={auth.session} initialPrincipal={auth.principal} initialSection={selected} />;
}
