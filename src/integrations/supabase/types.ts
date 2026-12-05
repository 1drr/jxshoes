export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          name: string
          size_chart: Json | null
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          size_chart?: Json | null
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          size_chart?: Json | null
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          expires_at: string | null
          id: string
          max_discount: number | null
          min_subtotal: number
          type: string
          usage_limit: number | null
          used_count: number
          value: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          expires_at?: string | null
          id?: string
          max_discount?: number | null
          min_subtotal?: number
          type: string
          usage_limit?: number | null
          used_count?: number
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          max_discount?: number | null
          min_subtotal?: number
          type?: string
          usage_limit?: number | null
          used_count?: number
          value?: number
        }
        Relationships: []
      }
      order_events: {
        Row: {
          action: string
          actor_email: string | null
          created_at: string
          id: string
          order_id: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          created_at?: string
          id?: string
          order_id: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          created_at?: string
          id?: string
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          color: string | null
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          size: string | null
          unit_price: number
        }
        Insert: {
          color?: string | null
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          size?: string | null
          unit_price: number
        }
        Update: {
          color?: string | null
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          size?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string
          area: string
          confirmation_sms_sent_at: string | null
          coupon_code: string
          created_at: string
          customer_email: string | null
          customer_name: string
          delivery_charge: number
          discount_amount: number
          id: string
          inside_dhaka: boolean
          note: string | null
          order_number: number
          payment_sender: string | null
          payment_status: string
          payment_submitted_at: string | null
          phone: string
          status: string
          subtotal: number
          total: number
        }
        Insert: {
          address: string
          area: string
          confirmation_sms_sent_at?: string | null
          coupon_code?: string
          created_at?: string
          customer_email?: string | null
          customer_name: string
          delivery_charge: number
          discount_amount?: number
          id?: string
          inside_dhaka: boolean
          note?: string | null
          order_number?: number
          payment_sender?: string | null
          payment_status?: string
          payment_submitted_at?: string | null
          phone: string
          status?: string
          subtotal: number
          total: number
        }
        Update: {
          address?: string
          area?: string
          confirmation_sms_sent_at?: string | null
          coupon_code?: string
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          delivery_charge?: number
          discount_amount?: number
          id?: string
          inside_dhaka?: boolean
          note?: string | null
          order_number?: number
          payment_sender?: string | null
          payment_status?: string
          payment_submitted_at?: string | null
          phone?: string
          status?: string
          subtotal?: number
          total?: number
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          category_id: string | null
          colors: string[]
          created_at: string
          description: string
          featured: boolean
          id: string
          images: string[]
          low_stock_threshold: number
          name: string
          price: number
          sale_price: number | null
          sizes: string[]
          size_chart: Json | null
          slug: string
          stock: number
        }
        Insert: {
          active?: boolean
          category_id?: string | null
          colors?: string[]
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          images?: string[]
          low_stock_threshold?: number
          name: string
          price: number
          sale_price?: number | null
          sizes?: string[]
          size_chart?: Json | null
          slug: string
          stock?: number
        }
        Update: {
          active?: boolean
          category_id?: string | null
          colors?: string[]
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          images?: string[]
          low_stock_threshold?: number
          name?: string
          price?: number
          sale_price?: number | null
          sizes?: string[]
          size_chart?: Json | null
          slug?: string
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          category_id: string
          created_at: string
          product_id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          product_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          approved: boolean
          author_name: string
          body: string
          created_at: string
          id: string
          location: string
          product_id: string
          rating: number
          title: string
          verified: boolean
        }
        Insert: {
          approved?: boolean
          author_name: string
          body?: string
          created_at?: string
          id?: string
          location?: string
          product_id: string
          rating: number
          title?: string
          verified?: boolean
        }
        Update: {
          approved?: boolean
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          location?: string
          product_id?: string
          rating?: number
          title?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          bkash_number: string
          brand_name: string
          business_hours: string
          contact_email: string
          default_og_url: string
          delivery_inside_dhaka: number
          delivery_outside_dhaka: number
          facebook_username: string
          favicon_url: string
          gsc_verification: string
          hero_media_type: string
          hero_media_url: string
          hotline_phone: string
          id: number
          instagram_username: string
          invoice_signature_url: string
          logo_url: string
          meta_pixel_id: string
          shop_address: string
          tagline: string
          tiktok_username: string
          whatsapp_number: string
        }
        Insert: {
          bkash_number?: string
          brand_name?: string
          business_hours?: string
          contact_email?: string
          default_og_url?: string
          delivery_inside_dhaka?: number
          delivery_outside_dhaka?: number
          facebook_username?: string
          favicon_url?: string
          gsc_verification?: string
          hero_media_type?: string
          hero_media_url?: string
          hotline_phone?: string
          id?: number
          instagram_username?: string
          invoice_signature_url?: string
          logo_url?: string
          meta_pixel_id?: string
          shop_address?: string
          tagline?: string
          tiktok_username?: string
          whatsapp_number?: string
        }
        Update: {
          bkash_number?: string
          brand_name?: string
          business_hours?: string
          contact_email?: string
          default_og_url?: string
          delivery_inside_dhaka?: number
          delivery_outside_dhaka?: number
          facebook_username?: string
          favicon_url?: string
          gsc_verification?: string
          hero_media_type?: string
          hero_media_url?: string
          hotline_phone?: string
          id?: number
          instagram_username?: string
          invoice_signature_url?: string
          logo_url?: string
          meta_pixel_id?: string
          shop_address?: string
          tagline?: string
          tiktok_username?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delivery_payment_info: {
        Args: { _order_number: number; _phone: string }
        Returns: {
          bkash_number: string
          delivery_charge: number
          order_number: number
          payment_status: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      place_order: {
        Args: {
          _address: string
          _area: string
          _inside_dhaka: boolean
          _items: Json
          _name: string
          _note: string
          _phone: string
        }
        Returns: number
      }
      place_order_with_email: {
        Args: {
          _address: string
          _area: string
          _coupon_code?: string
          _email: string
          _inside_dhaka: boolean
          _items: Json
          _name: string
          _note: string
          _phone: string
        }
        Returns: number
      }
      check_coupon: {
        Args: { _code: string; _subtotal: number }
        Returns: {
          valid: boolean
          discount: number
          reason: string
        }[]
      }
      set_user_role: {
        Args: { _user_id: string; _role: Database["public"]["Enums"]["app_role"] }
        Returns: undefined
      }
      public_review_stats: {
        Args: Record<string, never>
        Returns: {
          total: number
          avg_rating: number
        }[]
      }
      public_store_settings: {
        Args: never
        Returns: {
          brand_name: string
          business_hours: string
          contact_email: string
          default_og_url: string
          delivery_inside_dhaka: number
          delivery_outside_dhaka: number
          facebook_username: string
          favicon_url: string
          gsc_verification: string
          hero_media_type: string
          hero_media_url: string
          hotline_phone: string
          instagram_username: string
          logo_url: string
          meta_pixel_id: string
          shop_address: string
          tagline: string
          tiktok_username: string
          whatsapp_number: string
        }[]
      }
      submit_delivery_payment: {
        Args: { _order_number: number; _phone: string; _sender: string }
        Returns: boolean
      }
      track_order: {
        Args: { _order_number: number; _phone: string }
        Returns: {
          order_number: number
          placed_at: string
          status: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
