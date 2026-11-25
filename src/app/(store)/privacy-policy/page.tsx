import { CmsPage, cmsMetadata } from "@/components/shared/CmsPage";

export const generateMetadata = () => cmsMetadata("privacy-policy");

export default function Page() {
  return <CmsPage slug="privacy-policy" />;
}
