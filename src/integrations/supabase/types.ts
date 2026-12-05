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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          reconnect_required: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          reconnect_required?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          reconnect_required?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          content_hash: string | null
          course_id: string | null
          created_at: string
          credential_key: string | null
          file_path: string
          id: string
          issuer: string | null
          review_notes: string | null
          review_status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_hash?: string | null
          course_id?: string | null
          created_at?: string
          credential_key?: string | null
          file_path: string
          id?: string
          issuer?: string | null
          review_notes?: string | null
          review_status?: string
          title: string
          user_id: string
        }
        Update: {
          content_hash?: string | null
          course_id?: string | null
          created_at?: string
          credential_key?: string | null
          file_path?: string
          id?: string
          issuer?: string | null
          review_notes?: string | null
          review_status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category: string
          cert_status: string | null
          checked_at: string | null
          created_at: string
          free_certificate: boolean
          id: string
          level: string
          provider: string
          skills: string[]
          title: string
          url: string
          verification_notes: string | null
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          category: string
          cert_status?: string | null
          checked_at?: string | null
          created_at?: string
          free_certificate?: boolean
          id?: string
          level?: string
          provider: string
          skills?: string[]
          title: string
          url: string
          verification_notes?: string | null
          verification_status?: string
        }
        Update: {
          category?: string
          cert_status?: string | null
          checked_at?: string | null
          created_at?: string
          free_certificate?: boolean
          id?: string
          level?: string
          provider?: string
          skills?: string[]
          title?: string
          url?: string
          verification_notes?: string | null
          verification_status?: string
        }
        Relationships: []
      }
      hr_contacts: {
        Row: {
          active: boolean
          company: string | null
          created_at: string
          email: string
          id: string
          industry: string | null
          location: string | null
          name: string | null
          track: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company?: string | null
          created_at?: string
          email: string
          id?: string
          industry?: string | null
          location?: string | null
          name?: string | null
          track?: string | null
        }
        Update: {
          active?: boolean
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          industry?: string | null
          location?: string | null
          name?: string | null
          track?: string | null
        }
        Relationships: []
      }
      internship_placements: {
        Row: {
          certificate_url: string | null
          ends_on: string | null
          notes: string | null
          organization: string | null
          starts_on: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          certificate_url?: string | null
          ends_on?: string | null
          notes?: string | null
          organization?: string | null
          starts_on?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          certificate_url?: string | null
          ends_on?: string | null
          notes?: string | null
          organization?: string | null
          starts_on?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mentor_bookings: {
        Row: {
          created_at: string
          id: string
          mentor: string
          notes: string | null
          preferred_at: string
          scheduled_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mentor: string
          notes?: string | null
          preferred_at: string
          scheduled_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mentor?: string
          notes?: string | null
          preferred_at?: string
          scheduled_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      outreach_run_lock: {
        Row: {
          expires_at: string | null
          id: number
          token: string | null
        }
        ComputedFields: never
        Insert: {
          expires_at?: string | null
          id: number
          token?: string | null
        }
        Update: {
          expires_at?: string | null
          id?: number
          token?: string | null
        }
        Relationships: []
      }
      outreach_sends: {
        Row: {
          contact_id: string
          id: string
          resume_version: number
          sent_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          id?: string
          resume_version: number
          sent_at?: string
          status?: string
          user_id: string
        }
        Update: {
          contact_id?: string
          id?: string
          resume_version?: number
          sent_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_sends_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "hr_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_history: {
        Row: {
          amount: number
          created_at: string
          id: string
          paid_at: string | null
          plan: string
          provider: string
          reference: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          paid_at?: string | null
          plan: string
          provider: string
          reference: string
          status: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          paid_at?: string | null
          plan?: string
          provider?: string
          reference?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          college: string | null
          created_at: string
          email: string | null
          full_name: string | null
          goal: string | null
          id: string
          mobile: string | null
          onboarded: boolean
        }
        ComputedFields: never
        Insert: {
          college?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          goal?: string | null
          id: string
          mobile?: string | null
          onboarded?: boolean
        }
        Update: {
          college?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          goal?: string | null
          id?: string
          mobile?: string | null
          onboarded?: boolean
        }
        Relationships: []
      }
      recommendations: {
        Row: {
          course_id: string
          created_at: string
          id: string
          reason: string | null
          score: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          reason?: string | null
          score?: number
          status?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          reason?: string | null
          score?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendations_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_versions: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          id: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          user_id: string
          version: number
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      resumes: {
        Row: {
          ats_score: number | null
          ats_tips: Json | null
          file_name: string | null
          file_path: string | null
          id: string
          parsed: Json | null
          raw_text: string | null
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          ats_score?: number | null
          ats_tips?: Json | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          parsed?: Json | null
          raw_text?: string | null
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          ats_score?: number | null
          ats_tips?: Json | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          parsed?: Json | null
          raw_text?: string | null
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount: number
          expires_at: string | null
          paid_at: string | null
          plan: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          expires_at?: string | null
          paid_at?: string | null
          plan?: string
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          expires_at?: string | null
          paid_at?: string | null
          plan?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      acquire_outreach_lock: { Args: { p_token: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      release_outreach_lock: { Args: { p_token: string }; Returns: undefined }
      request_mentor_booking: {
        Args: { p_mentor: string; p_preferred_at: string; p_user_id: string }
        Returns: string
      }
      save_reviewed_document: {
        Args: {
          p_certificate?: Json
          p_expected_version: number
          p_name: string
          p_parsed: Json
          p_path: string
          p_raw: string
          p_user_id: string
        }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
