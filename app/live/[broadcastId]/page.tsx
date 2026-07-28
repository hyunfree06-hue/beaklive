import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "라이브",
};

type LivePageProps = {
  params: { broadcastId: string };
};

/**
 * Viewer live room shell. Video / chat / commerce mount in later steps.
 */
export default function LivePage({ params }: LivePageProps) {
  return (
    <main className="relative flex min-h-dvh flex-col bg-black text-white">
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center">
        <p className="text-xs font-medium uppercase tracking-widest text-rose-400">
          Broadcast
        </p>
        <h1 className="text-lg font-semibold">방송 ID: {params.broadcastId}</h1>
        <p className="max-w-sm text-sm text-white/60">
          VideoPlayer · ChatOverlay · ProductBanner는 Step 5–7에서 이 페이지에
          마운트됩니다.
        </p>
      </div>
    </main>
  );
}
