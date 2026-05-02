import { redirect } from "next/navigation";

import { VehiclesDashboard } from "@/components/vehicles-dashboard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function VehiclesSetupState({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-2xl rounded-[2rem] border border-white/70 bg-white/90 p-8 shadow-[0_28px_90px_rgba(15,23,42,0.12)] backdrop-blur">
        <p className="text-xs font-medium uppercase tracking-[0.28em] text-sky-700">
          Vehicles unavailable
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-950">
          We could not load your vehicles
        </h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">{message}</p>
        <div className="mt-6 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-600">
          If this is a fresh project, open Supabase SQL Editor and run
          `supabase/schema.sql`, then refresh this page.
        </div>
      </section>
    </main>
  );
}

export default async function VehiclesPage() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("vehicles")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "PGRST205") {
      return (
        <VehiclesSetupState message="Supabase could not find the `public.vehicles` table yet." />
      );
    }

    return (
      <VehiclesSetupState
        message={`Supabase returned: ${error.message}`}
      />
    );
  }

  return (
    <VehiclesDashboard
      initialVehicles={data ?? []}
      userEmail={user.email ?? "Unknown user"}
      userId={user.id}
    />
  );
}
