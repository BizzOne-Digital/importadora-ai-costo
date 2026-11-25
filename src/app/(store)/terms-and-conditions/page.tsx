import { CmsPage, cmsMetadata } from "@/components/shared/CmsPage";

export const generateMetadata = () => cmsMetadata("terms-and-conditions");

export default function Page() {
  return <CmsPage slug="terms-and-conditions" />;
}
