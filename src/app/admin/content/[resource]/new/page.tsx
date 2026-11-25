import { notFound } from "next/navigation";
import { RESOURCES } from "@/config/admin-resources";
import { ResourceForm } from "@/components/admin/ResourceForm";

export default async function Page({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  if (!RESOURCES[resource]) notFound();
  return <ResourceForm resource={resource} initial={null} />;
}
