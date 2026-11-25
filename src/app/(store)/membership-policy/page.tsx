import { CmsPage, cmsMetadata } from "@/components/shared/CmsPage";

export const generateMetadata = () => cmsMetadata("membership-policy");

export default function Page() {
  return <CmsPage slug="membership-policy" />;
}
