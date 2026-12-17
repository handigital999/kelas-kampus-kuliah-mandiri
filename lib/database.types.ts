export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      meetings: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          link: string | null;
          meeting_number: number;
          program_id: string;
          title: string;
        };
        Insert: {
          created_at?: string;
          description?: string;
          id?: string;
          link?: string | null;
          meeting_number: number;
          program_id: string;
          title: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          link?: string | null;
          meeting_number?: number;
          program_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meetings_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          }
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          role: string;
        };
        Insert: {
          created_at?: string;
          id: string;
          is_active?: boolean;
          role?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          role?: string;
        };
        Relationships: [];
      };
      programs: {
        Row: {
          created_at: string;
          description: string;
          icon: string;
          id: string;
          name: string;
          slug: string;
        };
        Insert: {
          created_at?: string;
          description: string;
          icon?: string;
          id?: string;
          name: string;
          slug: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          icon?: string;
          id?: string;
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
