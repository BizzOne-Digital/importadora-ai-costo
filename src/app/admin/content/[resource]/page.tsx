import { notFound } from "next/navigation";
import { RESOURCES } from "@/config/admin-resources";
import { ResourceList } from "@/components/admin/ResourceList";

export default async function Page({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  if (!RESOURCES[resource]) notFound();
  return <ResourceList resource={resource} />;
}
