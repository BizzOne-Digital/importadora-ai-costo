import { getSessionUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getMyProfile } from "@/services/account";
import { ProfileForm } from "@/components/forms/AccountForms";

export default async function ProfilePage() {
  const user = (await getSessionUser())!;
  const [{ m }, p] = await Promise.all([getT(), getMyProfile(user.id)]);
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold">{m.account.profile}</h1>
      {p && <ProfileForm p={p} />}
    </div>
  );
}
