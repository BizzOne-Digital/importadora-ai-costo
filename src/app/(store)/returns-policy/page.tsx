import { CmsPage, cmsMetadata } from "@/components/shared/CmsPage";

export const generateMetadata = () => cmsMetadata("returns-policy");

export default function Page() {
  return <CmsPage slug="returns-policy" />;
}
