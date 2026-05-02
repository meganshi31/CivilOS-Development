import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createVehicleSchema } from "@/lib/validators/vehicle";

export async function GET() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("vehicles")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "PGRST205") {
      return NextResponse.json(
        {
          error:
            "Supabase setup is incomplete: run supabase/schema.sql to create public.vehicles before using this endpoint.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: `Unable to load vehicles. Supabase returned: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const payload = createVehicleSchema.parse(await request.json());
    const { data, error } = await supabase
      .from("vehicles")
      .insert({
        rego: payload.rego,
        country: payload.country,
        owner_id: user.id,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "PGRST205") {
        return NextResponse.json(
          {
            error:
              "Supabase setup is incomplete: run supabase/schema.sql to create public.vehicles before creating records.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { error: `Unable to create vehicle. Supabase returned: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message ?? "Invalid vehicle payload." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }
}
