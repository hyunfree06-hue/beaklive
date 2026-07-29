import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AppHeader({
  profile,
  className,
}: {
  profile: Profile;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b border-zinc-200/80 bg-[#faf8f7]/90 backdrop-blur",
        className,
      )}
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-rose-800"
        >
          Somgo Live
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-rose-100 text-xs font-semibold text-rose-800">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                (profile.nickname?.slice(0, 1) ?? "?").toUpperCase()
              )}
            </div>
            <p className="min-w-0 max-w-[9rem] truncate text-sm text-zinc-700 sm:max-w-[14rem]">
              안녕,{" "}
              <span className="font-semibold text-zinc-900">
                {profile.nickname || "회원"}
              </span>
              님
            </p>
          </div>

          {profile.role === "host" ? (
            <Button asChild size="sm" className="rounded-full">
              <Link href="/studio">스튜디오</Link>
            </Button>
          ) : null}
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
