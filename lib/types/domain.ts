/**
 * App-level domain helpers derived from generated Database types.
 */
import type {
  BroadcastStatus,
  ChatMessageType,
  OrderStatus,
  Tables,
  UserRole,
} from "@/lib/types/database";

export type Profile = Tables<"profiles">;
export type Broadcast = Tables<"broadcasts">;
export type Product = Tables<"products">;
export type BroadcastProduct = Tables<"broadcast_products">;
export type ChatMessage = Tables<"chat_messages">;
export type Heart = Tables<"hearts">;
export type BroadcastBan = Tables<"broadcast_bans">;
export type Cart = Tables<"carts">;
export type CartItem = Tables<"cart_items">;
export type Order = Tables<"orders">;
export type OrderItem = Tables<"order_items">;

export type PublicBroadcast = Omit<Broadcast, "stream_key">;

export type BroadcastWithHost = PublicBroadcast & {
  host: Pick<Profile, "id" | "nickname" | "avatar_url">;
};

export type ChatMessageWithAuthor = ChatMessage & {
  author: Pick<Profile, "id" | "nickname" | "avatar_url">;
};

export type ActiveBannerProduct = Product & {
  is_active_banner: true;
  sort_order: number;
};

export type {
  BroadcastStatus,
  ChatMessageType,
  OrderStatus,
  UserRole,
};
