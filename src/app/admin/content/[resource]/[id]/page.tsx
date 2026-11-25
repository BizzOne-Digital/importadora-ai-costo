import { notFound } from "next/navigation";
import { RESOURCES } from "@/config/admin-resources";
import { getResource } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import { ResourceForm } from "@/components/admin/ResourceForm";

export default async function Page({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params;
  if (!RESOURCES[resource] || !/^[a-f0-9]{24}$/i.test(id)) notFound();
  await connectDB();
  const { model } = getResource(resource);
  const item = await model.findById(id).lean();
  if (!item) notFound();
  return <ResourceForm resource={resource} id={id} initial={JSON.parse(JSON.stringify(item))} />;
}
