import { CmsPage, cmsMetadata } from "@/components/shared/CmsPage";

export const generateMetadata = () => cmsMetadata("pricing");

export default function Page() {
  return <CmsPage slug="pricing" />;
}
