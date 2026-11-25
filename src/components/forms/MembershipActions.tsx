"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useT } from "@/components/providers/I18nProvider";
import { Button, postJson } from "./fields";

export function MembershipActions({ mode }: { mode: "join" | "cancel" }) {
  const { m } = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={mode === "join" ? "gold" : "outline"}
      loading={busy}
      onClick={async () => {
        if (mode === "cancel" && !confirm(m.vip.cancel + "?")) return;
        setBusy(true);
        try {
          await postJson("/api/membership", { action: mode });
          toast.success(m.form.saved);
          router.refresh();
        } catch (e) {
          toast.error((e as Error).message || m.form.error);
        } finally {
          setBusy(false);
        }
      }}
    >
      {mode === "join" ? m.vip.join : m.vip.cancel}
    </Button>
  );
}
