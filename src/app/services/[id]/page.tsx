import { BookingFlow } from "@/components/BookingFlow";


export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BookingFlow serviceId={id} />;
}