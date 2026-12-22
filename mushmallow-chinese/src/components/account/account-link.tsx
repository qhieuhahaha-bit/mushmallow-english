"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CloudAlert, CloudCheck, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { startSync, useAccount } from "@/lib/account";
import { ACCOUNTS_ENABLED } from "@/lib/supabase";

/** Way to the account page, present on every page; it also keeps progress in sync. */
export function AccountLink() {
  const account = useAccount();
  useEffect(startSync, []);
  if (!ACCOUNTS_ENABLED) return null;
  const failed = account.status === "signed-in" && account.sync === "failed";
  const Icon = account.status !== "signed-in" ? UserRound : failed ? CloudAlert : CloudCheck;
  const label =
    account.status !== "signed-in" ? "Tài khoản" : `Tài khoản, ${failed ? "chưa đồng bộ được" : "đang bật đồng bộ"}`;
  return (
    <Button asChild variant="ghost" size="icon" className={failed ? "text-seal" : undefined}>
      <Link href="/tai-khoan" aria-label={label}>
        <Icon />
      </Link>
    </Button>
  );
}
