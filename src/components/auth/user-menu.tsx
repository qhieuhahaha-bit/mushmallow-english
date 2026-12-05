import Link from "next/link";
import { LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getCurrentUser, shortName } from "@/lib/auth/dal";
import { isAuthConfigured } from "@/lib/supabase/config";

import { UserMenuDropdown } from "./user-menu-dropdown";

/** Topbar account control: "Đăng nhập" for guests, an avatar menu otherwise. */
export async function UserMenu() {
  if (!isAuthConfigured()) return null;
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Button variant="outline" size="sm" asChild>
        <Link href="/login">
          <LogIn aria-hidden />
          <span className="max-sm:sr-only">Đăng nhập</span>
        </Link>
      </Button>
    );
  }
  return <UserMenuDropdown name={shortName(user)} email={user.email} />;
}
