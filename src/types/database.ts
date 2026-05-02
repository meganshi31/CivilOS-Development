export type Country = "AU" | "NZ";

export type Vehicle = {
  id: string;
  rego: string;
  country: Country;
  owner_id: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      vehicles: {
        Row: Vehicle;
        Insert: {
          id?: string;
          rego: string;
          country: Country;
          owner_id: string;
          created_at?: string;
        };
        Update: {
          rego?: string;
          country?: Country;
          owner_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
