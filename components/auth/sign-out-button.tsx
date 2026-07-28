"use client";

import { signOut } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export function SignOutButton({
  className,
  label = "로그아웃",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <form action={signOut}>
      <Button type="submit" variant="ghost" size="sm" className={className}>
        {label}
      </Button>
    </form>
  );
}
