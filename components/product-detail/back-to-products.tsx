"use client";

import { ArrowLeftIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { requestCollectionScrollRestore } from "@/components/collections/scroll-memory";
import { Link } from "@/components/ui/link";

export function BackToProducts() {
  const router = useRouter();

  return (
    <div className="px-(--gutter) pt-4 desktop:pt-6">
      <Link
        className="type-control focus-ring inline-flex min-h-9 items-center gap-2 text-ink-muted transition-colors hover:text-ink"
        href="/collections/all"
        onClick={(event) => {
          if (window.history.length <= 1 || !requestCollectionScrollRestore()) return;
          event.preventDefault();
          router.back();
        }}
        prefetch={false}
      >
        <ArrowLeftIcon aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
        Back to products
      </Link>
    </div>
  );
}
