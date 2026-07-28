export default function StudioLoading() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center gap-3 px-4">
      <div
        className="size-8 animate-spin rounded-full border-2 border-rose-700 border-t-transparent"
        aria-hidden
      />
      <p className="text-sm text-muted-foreground">스튜디오 불러오는 중…</p>
    </main>
  );
}
