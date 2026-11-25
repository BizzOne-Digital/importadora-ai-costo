import { CmsPage, cmsMetadata } from "@/components/shared/CmsPage";

export const generateMetadata = () => cmsMetadata("shipping-policy");

export default function Page() {
  return <CmsPage slug="shipping-policy" />;
}
