import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  updateVehicleSchema,
  vehicleIdSchema,
} from "@/lib/validators/vehicle";

type RouteContext = {
  params: {
    id: string;
  };
};

async function getAuthorizedClient() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, user };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const parsedId = vehicleIdSchema.safeParse(params.id);

  if (!parsedId.success) {
    return NextResponse.json(
      { error: parsedId.error.issues[0]?.message ?? "Invalid vehicle id." },
      { status: 400 }
    );
  }

  const { supabase, user } = await getAuthorizedClient();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("vehicles")
    .select("*")
    .eq("id", parsedId.data)
    .eq("owner_id", user.id)
    .maybeSingle();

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
      { error: `Unable to load vehicle. Supabase returned: ${error.message}` },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const parsedId = vehicleIdSchema.safeParse(params.id);

  if (!parsedId.success) {
    return NextResponse.json(
      { error: parsedId.error.issues[0]?.message ?? "Invalid vehicle id." },
      { status: 400 }
    );
  }

  const { supabase, user } = await getAuthorizedClient();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const payload = updateVehicleSchema.parse(await request.json());
    const { data, error } = await supabase
      .from("vehicles")
      .update(payload)
      .eq("id", parsedId.data)
      .eq("owner_id", user.id)
      .select("*")
      .maybeSingle();

    if (error) {
      if (error.code === "PGRST205") {
        return NextResponse.json(
          {
            error:
              "Supabase setup is incomplete: run supabase/schema.sql to create public.vehicles before updating records.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { error: `Unable to update vehicle. Supabase returned: ${error.message}` },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Vehicle not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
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

export async function DELETE(_request: Request, { params }: RouteContext) {
  const parsedId = vehicleIdSchema.safeParse(params.id);

  if (!parsedId.success) {
    return NextResponse.json(
      { error: parsedId.error.issues[0]?.message ?? "Invalid vehicle id." },
      { status: 400 }
    );
  }

  const { supabase, user } = await getAuthorizedClient();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("vehicles")
    .delete()
    .eq("id", parsedId.data)
    .eq("owner_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "PGRST205") {
      return NextResponse.json(
        {
          error:
            "Supabase setup is incomplete: run supabase/schema.sql to create public.vehicles before deleting records.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: `Unable to delete vehicle. Supabase returned: ${error.message}` },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
