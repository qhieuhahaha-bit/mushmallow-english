import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

export function BackLink({ href = "/speaking", children = "Speaking Studio" }: { href?: string; children?: React.ReactNode }) {
  return (
    <Button variant="ghost" size="sm" asChild className="-ml-2">
      <Link href={href}>
        <ChevronLeft aria-hidden /> {children}
      </Link>
    </Button>
  );
}
