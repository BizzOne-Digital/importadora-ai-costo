import { getSessionUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getMyProfile } from "@/services/account";
import { AddressBook } from "@/components/forms/AccountForms";

export default async function AddressesPage() {
  const user = (await getSessionUser())!;
  const [{ m }, p] = await Promise.all([getT(), getMyProfile(user.id)]);
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold">{m.account.addresses}</h1>
      <AddressBook initial={(p?.addresses ?? []).map(({ _id, ...a }: { _id?: string } & Record<string, unknown>) => a) as never} />
    </div>
  );
}
