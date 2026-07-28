/**
 * Realtime transport abstraction.
 * Step 4: interface + Supabase Broadcast/Presence implementation.
 * Designed so Ably (or other) can replace the Supabase impl later.
 */
export type RealtimeEventMap = Record<string, unknown>;

export interface RealtimeClient {
  connect(channelName: string): Promise<void>;
  disconnect(): Promise<void>;
  broadcast<TPayload>(event: string, payload: TPayload): Promise<void>;
  on<TPayload>(event: string, handler: (payload: TPayload) => void): () => void;
  trackPresence(state: Record<string, unknown>): Promise<void>;
}
