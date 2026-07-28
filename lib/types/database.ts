export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "host" | "viewer";
export type BroadcastStatus = "idle" | "live" | "ended";
export type ChatMessageType = "chat" | "question";
export type OrderStatus =
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: UserRole;
          nickname: string;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: UserRole;
          nickname: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          role?: UserRole;
          nickname?: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      broadcasts: {
        Row: {
          id: string;
          host_id: string;
          title: string;
          status: BroadcastStatus;
          ivs_channel_arn: string | null;
          ivs_channel_id: string | null;
          ingest_endpoint: string | null;
          stream_key: string | null;
          playback_url: string | null;
          stage_arn: string | null;
          started_at: string | null;
          ended_at: string | null;
          viewer_peak: number;
          heart_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          host_id: string;
          title: string;
          status?: BroadcastStatus;
          ivs_channel_arn?: string | null;
          ivs_channel_id?: string | null;
          ingest_endpoint?: string | null;
          stream_key?: string | null;
          playback_url?: string | null;
          stage_arn?: string | null;
          started_at?: string | null;
          ended_at?: string | null;
          viewer_peak?: number;
          heart_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          host_id?: string;
          title?: string;
          status?: BroadcastStatus;
          ivs_channel_arn?: string | null;
          ivs_channel_id?: string | null;
          ingest_endpoint?: string | null;
          stream_key?: string | null;
          playback_url?: string | null;
          stage_arn?: string | null;
          started_at?: string | null;
          ended_at?: string | null;
          viewer_peak?: number;
          heart_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "broadcasts_host_id_fkey";
            columns: ["host_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          id: string;
          host_id: string;
          name: string;
          description: string;
          price: number;
          stock: number;
          thumbnail_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          host_id: string;
          name: string;
          description?: string;
          price: number;
          stock?: number;
          thumbnail_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          host_id?: string;
          name?: string;
          description?: string;
          price?: number;
          stock?: number;
          thumbnail_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_host_id_fkey";
            columns: ["host_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      broadcast_products: {
        Row: {
          broadcast_id: string;
          product_id: string;
          is_active_banner: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          broadcast_id: string;
          product_id: string;
          is_active_banner?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          broadcast_id?: string;
          product_id?: string;
          is_active_banner?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "broadcast_products_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "broadcasts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "broadcast_products_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      chat_messages: {
        Row: {
          id: string;
          broadcast_id: string;
          user_id: string;
          content: string;
          type: ChatMessageType;
          is_pinned: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          broadcast_id: string;
          user_id: string;
          content: string;
          type?: ChatMessageType;
          is_pinned?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          broadcast_id?: string;
          user_id?: string;
          content?: string;
          type?: ChatMessageType;
          is_pinned?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chat_messages_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "broadcasts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      hearts: {
        Row: {
          id: string;
          broadcast_id: string;
          user_id: string | null;
          count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          broadcast_id: string;
          user_id?: string | null;
          count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          broadcast_id?: string;
          user_id?: string | null;
          count?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "hearts_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "broadcasts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "hearts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      broadcast_bans: {
        Row: {
          broadcast_id: string;
          user_id: string;
          reason: string | null;
          banned_by: string;
          created_at: string;
        };
        Insert: {
          broadcast_id: string;
          user_id: string;
          reason?: string | null;
          banned_by: string;
          created_at?: string;
        };
        Update: {
          broadcast_id?: string;
          user_id?: string;
          reason?: string | null;
          banned_by?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "broadcast_bans_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "broadcasts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "broadcast_bans_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "broadcast_bans_banned_by_fkey";
            columns: ["banned_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      carts: {
        Row: {
          id: string;
          user_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "carts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          product_id: string;
          broadcast_id: string | null;
          quantity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          cart_id: string;
          product_id: string;
          broadcast_id?: string | null;
          quantity?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          cart_id?: string;
          product_id?: string;
          broadcast_id?: string | null;
          quantity?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey";
            columns: ["cart_id"];
            isOneToOne: false;
            referencedRelation: "carts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_items_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "broadcasts";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          id: string;
          user_id: string;
          broadcast_id: string | null;
          status: OrderStatus;
          amount: number;
          toss_payment_key: string | null;
          toss_order_id: string;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          broadcast_id?: string | null;
          status?: OrderStatus;
          amount: number;
          toss_payment_key?: string | null;
          toss_order_id: string;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          broadcast_id?: string | null;
          status?: OrderStatus;
          amount?: number;
          toss_payment_key?: string | null;
          toss_order_id?: string;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "broadcasts";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string;
          quantity?: number;
          unit_price?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      broadcast_host_credentials: {
        Row: {
          broadcast_id: string;
          ingest_endpoint: string | null;
          stream_key: string | null;
          ivs_channel_arn: string | null;
          stage_arn: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      apply_heart_batch: {
        Args: { p_broadcast_id: string; p_count?: number };
        Returns: number;
      };
      decrement_product_stock: {
        Args: { p_product_id: string; p_qty: number };
        Returns: undefined;
      };
      is_broadcast_host: {
        Args: { p_broadcast_id: string };
        Returns: boolean;
      };
      is_banned_from_broadcast: {
        Args: { p_broadcast_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
      broadcast_status: BroadcastStatus;
      chat_message_type: ChatMessageType;
      order_status: OrderStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
