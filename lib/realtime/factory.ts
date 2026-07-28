import { tryCreateClient } from "@/lib/supabase/client";
import type { RealtimeChannel, RealtimeClient } from "@/lib/realtime/interface";
import { SupabaseBroadcastChannel } from "@/lib/realtime/supabase-client";

/**
 * Factory — change this single binding to swap transports (e.g. Ably).
 * Returns null when auth/realtime env is not configured.
 */
export function createRealtimeClient(): RealtimeClient | null {
  const supabase = tryCreateClient();
  if (!supabase) return null;

  const channels = new Map<string, SupabaseBroadcastChannel>();

  return {
    channel(name: string): RealtimeChannel {
      const existing = channels.get(name);
      if (existing) return existing;

      const created = new SupabaseBroadcastChannel(supabase, name);
      channels.set(name, created);
      return created;
    },

    async removeChannel(channel: RealtimeChannel): Promise<void> {
      await channel.unsubscribe();
      channels.delete(channel.name);
    },

    async disconnect(): Promise<void> {
      await Promise.all(
        Array.from(channels.values()).map(async (channel) => {
          await channel.unsubscribe();
        }),
      );
      channels.clear();
      await supabase.removeAllChannels();
    },
  };
}

export function liveRoomChannelName(broadcastId: string): string {
  return `live:${broadcastId}`;
}
