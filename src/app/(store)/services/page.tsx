import { CmsPage, cmsMetadata } from "@/components/shared/CmsPage";

export const generateMetadata = () => cmsMetadata("services");

export default function Page() {
  return <CmsPage slug="services" />;
}
