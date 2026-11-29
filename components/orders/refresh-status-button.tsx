"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";

export function RefreshStatusButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      className="w-full"
      disabled={isPending}
      onClick={() => startTransition(() => router.refresh())}
      size="xl"
      type="button"
      variant="outlineStrong"
    >
      {isPending ? "Refreshing…" : "Refresh Status"}
    </Button>
  );
}
