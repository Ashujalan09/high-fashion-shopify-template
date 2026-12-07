import { UserRound, UserRoundPlus } from "lucide-react";

import { NAV_CHIP_CLASS } from "@/components/nav/nav-chip";
import { Link } from "@/components/ui/link";
import { isCustomerLoggedIn } from "@/lib/auth/server";

const ACCOUNT_CLASS = `${NAV_CHIP_CLASS} hidden desktop:flex`;
const ACCOUNT_FALLBACK_CLASS = "hidden h-9 items-center justify-center desktop:flex";
const MOBILE_ACCOUNT_CLASS =
  "focus-ring flex size-9 items-center justify-center text-ink desktop:hidden";

export async function NavAccount() {
  const loggedIn = await isCustomerLoggedIn();
  if (!loggedIn) {
    return (
      <>
        <Link aria-label="Login" className={MOBILE_ACCOUNT_CLASS} href="/login">
          <UserRoundPlus className="size-5" strokeWidth={1.5} />
        </Link>
        <Link className={ACCOUNT_CLASS} href="/login">
          Login
        </Link>
      </>
    );
  }
  return (
    <>
      <Link aria-label="My Account" className={MOBILE_ACCOUNT_CLASS} href="/account">
        <UserRound className="size-5" strokeWidth={1.5} />
      </Link>
      <Link className={ACCOUNT_CLASS} href="/account">
        My Account
      </Link>
    </>
  );
}

export function NavAccountFallback() {
  return (
    <>
      <span aria-hidden="true" className={MOBILE_ACCOUNT_CLASS}>
        <UserRound className="size-5" strokeWidth={1.5} />
      </span>
      <span aria-hidden="true" className={ACCOUNT_FALLBACK_CLASS}>
        <span className="block h-3 w-12 animate-pulse bg-surface-strong motion-reduce:animate-none" />
      </span>
    </>
  );
}
