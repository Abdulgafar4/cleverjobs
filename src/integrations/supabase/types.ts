export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      newsletter_subscriptions: {
        Row: {
          id: string
          email: string
          subscribed_at: string
          created_at: string
          updated_at: string
          is_active: boolean
          unsubscribed_at: string | null
          source: string | null
        }
        Insert: {
          id?: string
          email: string
          subscribed_at?: string
          created_at?: string
          updated_at?: string
          is_active?: boolean
          unsubscribed_at?: string | null
          source?: string | null
        }
        Update: {
          id?: string
          email?: string
          subscribed_at?: string
          created_at?: string
          updated_at?: string
          is_active?: boolean
          unsubscribed_at?: string | null
          source?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          user_type: 'jobseeker' | 'employer'
          email: string | null
          first_name: string | null
          last_name: string | null
          avatar_url: string | null
          location: string | null
          phone: string | null
          onboarding_completed: boolean
          title: string | null
          bio: string | null
          skills: string[] | null
          linkedin_url: string | null
          portfolio_url: string | null
          resume_url: string | null
          company_name: string | null
          industry: string | null
          company_size: string | null
          company_website: string | null
          company_description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          user_type: 'jobseeker' | 'employer'
          email?: string | null
          first_name?: string | null
          last_name?: string | null
          avatar_url?: string | null
          location?: string | null
          phone?: string | null
          onboarding_completed?: boolean
          title?: string | null
          bio?: string | null
          skills?: string[] | null
          linkedin_url?: string | null
          portfolio_url?: string | null
          resume_url?: string | null
          company_name?: string | null
          industry?: string | null
          company_size?: string | null
          company_website?: string | null
          company_description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_type?: 'jobseeker' | 'employer'
          email?: string | null
          first_name?: string | null
          last_name?: string | null
          avatar_url?: string | null
          location?: string | null
          phone?: string | null
          onboarding_completed?: boolean
          title?: string | null
          bio?: string | null
          skills?: string[] | null
          linkedin_url?: string | null
          portfolio_url?: string | null
          resume_url?: string | null
          company_name?: string | null
          industry?: string | null
          company_size?: string | null
          company_website?: string | null
          company_description?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          id: string
          owner_id: string | null
          name: string
          description: string | null
          website: string | null
          location: string | null
          industry: string | null
          founded: string | null
          size: string | null
          logo_url: string | null
          cover_image_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id?: string | null
          name: string
          description?: string | null
          website?: string | null
          location?: string | null
          industry?: string | null
          founded?: string | null
          size?: string | null
          logo_url?: string | null
          cover_image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          owner_id?: string | null
          name?: string
          description?: string | null
          website?: string | null
          location?: string | null
          industry?: string | null
          founded?: string | null
          size?: string | null
          logo_url?: string | null
          cover_image_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          id: string
          employer_id: string | null
          company_id: string | null
          title: string
          company: string
          location: string
          type: string
          salary: string | null
          description: string | null
          requirements: string[] | null
          application_url: string | null
          status: 'active' | 'paused' | 'closed'
          featured: boolean
          logo_url: string | null
          applicants_count: number
          external_id: string | null
          source: string | null
          posted_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          employer_id?: string | null
          company_id?: string | null
          title: string
          company: string
          location: string
          type: string
          salary?: string | null
          description?: string | null
          requirements?: string[] | null
          application_url?: string | null
          status?: 'active' | 'paused' | 'closed'
          featured?: boolean
          logo_url?: string | null
          applicants_count?: number
          external_id?: string | null
          source?: string | null
          posted_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          employer_id?: string | null
          company_id?: string | null
          title?: string
          company?: string
          location?: string
          type?: string
          salary?: string | null
          description?: string | null
          requirements?: string[] | null
          application_url?: string | null
          status?: 'active' | 'paused' | 'closed'
          featured?: boolean
          logo_url?: string | null
          applicants_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      applications: {
        Row: {
          id: string
          job_id: string
          applicant_id: string
          full_name: string
          email: string
          phone: string | null
          cover_letter: string | null
          resume_url: string | null
          status: 'applied' | 'under-review' | 'interview' | 'offer' | 'rejected'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          job_id: string
          applicant_id: string
          full_name: string
          email: string
          phone?: string | null
          cover_letter?: string | null
          resume_url?: string | null
          status?: 'applied' | 'under-review' | 'interview' | 'offer' | 'rejected'
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: 'applied' | 'under-review' | 'interview' | 'offer' | 'rejected'
          updated_at?: string
        }
        Relationships: [
          { foreignKeyName: "applications_job_id_fkey"; columns: ["job_id"]; referencedRelation: "jobs"; referencedColumns: ["id"] },
          { foreignKeyName: "applications_applicant_id_fkey"; columns: ["applicant_id"]; referencedRelation: "users"; referencedColumns: ["id"] }
        ]
      }
      saved_jobs: {
        Row: {
          id: string
          user_id: string
          job_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          job_id: string
          created_at?: string
        }
        Update: {
          user_id?: string
          job_id?: string
        }
        Relationships: [
          { foreignKeyName: "saved_jobs_job_id_fkey"; columns: ["job_id"]; referencedRelation: "jobs"; referencedColumns: ["id"] },
          { foreignKeyName: "saved_jobs_user_id_fkey"; columns: ["user_id"]; referencedRelation: "users"; referencedColumns: ["id"] }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof PublicSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never
