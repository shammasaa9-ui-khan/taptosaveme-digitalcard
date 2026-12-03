import type { PackageTierId } from "@/constants";
import type { StaffRole } from "./roles";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type SocialPlatformDb = "instagram" | "facebook" | "linkedin" | "youtube";

export type Database = {
  public: {
    Tables: {
      card_designs: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customer_profiles: {
        Row: {
          id: string;
          user_id: string;
          package_tier: PackageTierId;
          full_name: string;
          designation: string;
          company_name: string;
          avatar_url: string | null;
          avatar_path: string | null;
          phone: string;
          whatsapp: string;
          email: string;
          website: string;
          address: string;
          bio: string;
          is_active: boolean;
          suspended_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          package_tier?: PackageTierId;
          full_name?: string;
          designation?: string;
          company_name?: string;
          avatar_url?: string | null;
          avatar_path?: string | null;
          phone?: string;
          whatsapp?: string;
          email?: string;
          website?: string;
          address?: string;
          bio?: string;
          is_active?: boolean;
          suspended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          package_tier?: PackageTierId;
          full_name?: string;
          designation?: string;
          company_name?: string;
          avatar_url?: string | null;
          avatar_path?: string | null;
          phone?: string;
          whatsapp?: string;
          email?: string;
          website?: string;
          address?: string;
          bio?: string;
          is_active?: boolean;
          suspended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      digital_cards: {
        Row: {
          id: string;
          user_id: string;
          profile_id: string;
          design_id: string;
          slug: string;
          title: string;
          is_published: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          profile_id: string;
          design_id: string;
          slug: string;
          title?: string;
          is_published?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          profile_id?: string;
          design_id?: string;
          slug?: string;
          title?: string;
          is_published?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "digital_cards_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "customer_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "digital_cards_design_id_fkey";
            columns: ["design_id"];
            isOneToOne: false;
            referencedRelation: "card_designs";
            referencedColumns: ["id"];
          },
        ];
      };
      card_social_links: {
        Row: {
          id: string;
          card_id: string;
          user_id: string;
          platform: SocialPlatformDb;
          url: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          card_id: string;
          user_id: string;
          platform: SocialPlatformDb;
          url: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          card_id?: string;
          user_id?: string;
          platform?: SocialPlatformDb;
          url?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "card_social_links_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "digital_cards";
            referencedColumns: ["id"];
          },
        ];
      };
      package_configs: {
        Row: {
          package_id: PackageTierId;
          name: string;
          tagline: string;
          allow_customer_dashboard: boolean;
          max_cards: number;
          allowed_designs: string[];
          allow_qr_download: boolean;
          allow_social_links: boolean;
          allow_custom_slug: boolean;
          updated_at: string;
        };
        Insert: {
          package_id: PackageTierId;
          name: string;
          tagline: string;
          allow_customer_dashboard: boolean;
          max_cards: number;
          allowed_designs: string[];
          allow_qr_download?: boolean;
          allow_social_links?: boolean;
          allow_custom_slug?: boolean;
          updated_at?: string;
        };
        Update: {
          package_id?: PackageTierId;
          name?: string;
          tagline?: string;
          allow_customer_dashboard?: boolean;
          max_cards?: number;
          allowed_designs?: string[];
          allow_qr_download?: boolean;
          allow_social_links?: boolean;
          allow_custom_slug?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      staff_members: {
        Row: {
          id: string;
          user_id: string;
          email: string;
          full_name: string;
          role: StaffRole;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          full_name?: string;
          role: StaffRole;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          email?: string;
          full_name?: string;
          role?: StaffRole;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      admin_audit_logs: {
        Row: {
          id: string;
          actor_user_id: string;
          actor_email: string;
          actor_role: string;
          action: string;
          target_type: string;
          target_id: string;
          target_label: string;
          details: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_user_id: string;
          actor_email: string;
          actor_role: string;
          action: string;
          target_type: string;
          target_id: string;
          target_label?: string;
          details?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_user_id?: string;
          actor_email?: string;
          actor_role?: string;
          action?: string;
          target_type?: string;
          target_id?: string;
          target_label?: string;
          details?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
};
