import { CmsPage, cmsMetadata } from "@/components/shared/CmsPage";

export const generateMetadata = () => cmsMetadata("about");

export default function Page() {
  return <CmsPage slug="about" />;
}
