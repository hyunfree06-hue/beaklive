import Link from "next/link";
import { Radio, Users } from "lucide-react";

import type { HomeBroadcastCard } from "@/lib/broadcasts/home";
import { cn } from "@/lib/utils";

function formatViewers(n: number) {
  if (n >= 10000) return `${(n / 10000).toFixed(1).replace(/\.0$/, "")}만`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}천`;
  return n.toLocaleString("ko-KR");
}

function BroadcastCard({ broadcast }: { broadcast: HomeBroadcastCard }) {
  const isLive = broadcast.status === "live";
  const tone =
    broadcast.status === "live"
      ? "from-rose-800 via-rose-600 to-orange-400"
      : broadcast.status === "idle"
        ? "from-zinc-700 via-stone-600 to-rose-500/70"
        : "from-zinc-800 via-zinc-700 to-zinc-600";

  return (
    <Link
      href={`/live/${broadcast.id}`}
      className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200/80 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className={cn("relative aspect-[3/4] bg-gradient-to-br", tone)}>
        {broadcast.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={broadcast.thumbnailUrl}
            alt=""
            className="absolute inset-0 size-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

        {isLive ? (
          <span className="absolute left-2.5 top-2.5 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            LIVE
          </span>
        ) : broadcast.status === "idle" ? (
          <span className="absolute left-2.5 top-2.5 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
            예정
          </span>
        ) : (
          <span className="absolute left-2.5 top-2.5 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
            다시보기
          </span>
        )}

        {isLive && broadcast.viewerPeak > 0 ? (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white backdrop-blur">
            <Users className="size-3" aria-hidden />
            시청 {formatViewers(broadcast.viewerPeak)}
          </span>
        ) : null}
      </div>

      <div className="space-y-1 p-3">
        <h3 className="truncate text-sm font-semibold text-zinc-900">
          {broadcast.title}
        </h3>
        <p className="truncate text-xs text-zinc-500">{broadcast.host.nickname}</p>
      </div>
    </Link>
  );
}

function Section({
  title,
  description,
  children,
  empty,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  empty?: React.ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-zinc-600">{description}</p>
        ) : null}
      </div>
      {children ?? empty}
    </section>
  );
}

export function HomeFeed({
  live,
  upcoming,
  ended,
  nickname,
}: {
  live: HomeBroadcastCard[];
  upcoming: HomeBroadcastCard[];
  ended: HomeBroadcastCard[];
  nickname: string;
}) {
  const hasAny = live.length + upcoming.length + ended.length > 0;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-8 sm:px-8 sm:py-10">
      <div className="space-y-2">
        <p className="text-sm font-medium text-rose-700">방송 홈</p>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          {nickname}님, 오늘의 라이브
        </h1>
        <p className="text-sm text-zinc-600">
          실시간 방송에 입장하거나, 예정·다시보기를 둘러보세요.
        </p>
      </div>

      <Section
        title="지금 라이브 중"
        description={
          live.length > 0
            ? `${live.length}개의 방송이 진행 중입니다`
            : undefined
        }
      >
        {live.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {live.map((b) => (
              <BroadcastCard key={b.id} broadcast={b} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-rose-200 bg-white/70 px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
              <Radio className="size-5" aria-hidden />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-zinc-900">
                아직 진행 중인 라이브가 없어요
              </p>
              <p className="text-sm text-zinc-600">
                곧 시작됩니다. 잠시 후 다시 확인해 주세요.
              </p>
            </div>
          </div>
        )}
      </Section>

      {upcoming.length > 0 ? (
        <Section
          title="예정된 방송"
          description="곧 시작될 방송입니다"
        >
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {upcoming.map((b) => (
              <BroadcastCard key={b.id} broadcast={b} />
            ))}
          </div>
        </Section>
      ) : null}

      {ended.length > 0 ? (
        <Section title="지난 방송 다시보기">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {ended.map((b) => (
              <BroadcastCard key={b.id} broadcast={b} />
            ))}
          </div>
        </Section>
      ) : null}

      {!hasAny ? (
        <p className="text-center text-sm text-zinc-500">
          등록된 방송이 없습니다. 호스트라면 스튜디오에서 첫 방송을 만들어
          보세요.
        </p>
      ) : null}
    </div>
  );
}
