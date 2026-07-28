"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart } from "lucide-react";

const CHATS = [
  { user: "민지", text: "이 색 진짜 예뻐요 ㅠㅠ" },
  { user: "준호", text: "재고 얼마나 남았어요?" },
  { user: "소연", text: "방금 결제했어요!" },
  { user: "하늘", text: "배송 언제 오나요?" },
];

export function PhoneMockup() {
  const [chatIndex, setChatIndex] = useState(0);
  const [hearts, setHearts] = useState<number[]>([]);
  const [viewers, setViewers] = useState(1284);

  useEffect(() => {
    const chatTimer = setInterval(() => {
      setChatIndex((i) => (i + 1) % CHATS.length);
    }, 2200);
    const heartTimer = setInterval(() => {
      const id = Date.now();
      setHearts((prev) => [...prev.slice(-6), id]);
    }, 700);
    const viewerTimer = setInterval(() => {
      setViewers((v) => v + Math.floor(Math.random() * 5) - 1);
    }, 3000);
    return () => {
      clearInterval(chatTimer);
      clearInterval(heartTimer);
      clearInterval(viewerTimer);
    };
  }, []);

  const visibleChats = [0, 1, 2]
    .map((offset) => CHATS[(chatIndex + CHATS.length - (2 - offset)) % CHATS.length])
    .filter((chat): chat is (typeof CHATS)[number] => Boolean(chat));

  return (
    <div className="relative mx-auto w-[260px] sm:w-[280px]">
      <div
        aria-hidden
        className="absolute -inset-8 rounded-[3rem] bg-gradient-to-br from-rose-500/25 via-rose-900/10 to-transparent blur-2xl"
      />
      <div className="relative overflow-hidden rounded-[2rem] border border-white/20 bg-zinc-950 shadow-[0_30px_80px_-20px_rgba(136,19,55,0.55)] ring-1 ring-black/40">
        <div className="flex items-center justify-between px-5 pb-2 pt-3">
          <div className="h-3 w-16 rounded-full bg-zinc-800" />
          <div className="h-3 w-10 rounded-full bg-zinc-800" />
        </div>

        <div className="relative aspect-[9/16] overflow-hidden bg-zinc-900">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,#9f1239_0%,transparent_50%),radial-gradient(ellipse_at_80%_70%,#1c1917_0%,#09090b_60%)]" />
          <div className="absolute inset-0 opacity-30 mix-blend-overlay [background-image:url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E')]" />

          <div className="absolute left-3 top-3 flex items-center gap-2">
            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
              LIVE
            </span>
            <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] tabular-nums text-white/90 backdrop-blur">
              시청 {viewers.toLocaleString("ko-KR")}
            </span>
          </div>

          <div className="absolute inset-x-3 bottom-24 space-y-1.5">
            <AnimatePresence mode="popLayout">
              {visibleChats.map((chat) => (
                <motion.div
                  key={`${chat.user}-${chat.text}-${chatIndex}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="max-w-[90%] rounded-lg bg-black/45 px-2.5 py-1.5 text-[11px] text-white backdrop-blur-sm"
                >
                  <span className="mr-1 font-semibold text-rose-300">
                    {chat.user}
                  </span>
                  {chat.text}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="absolute bottom-4 right-3 flex flex-col items-center">
            <AnimatePresence>
              {hearts.map((id) => (
                <motion.div
                  key={id}
                  initial={{ opacity: 0.9, y: 0, scale: 0.7 }}
                  animate={{ opacity: 0, y: -90, scale: 1.15 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.1, ease: "easeOut" }}
                  className="absolute bottom-12 text-rose-400"
                  onAnimationComplete={() =>
                    setHearts((prev) => prev.filter((h) => h !== id))
                  }
                >
                  <Heart className="size-5 fill-rose-500 text-rose-500" />
                </motion.div>
              ))}
            </AnimatePresence>
            <div className="flex size-11 items-center justify-center rounded-full bg-rose-600 shadow-lg shadow-rose-900/40">
              <Heart className="size-5 fill-white text-white" />
            </div>
          </div>

          <div className="absolute inset-x-3 bottom-3 rounded-full bg-black/55 px-3 py-2 text-[10px] text-white/50 backdrop-blur">
            메시지 입력…
          </div>
        </div>
      </div>
    </div>
  );
}
