"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Country, Vehicle } from "@/types/database";

type VehiclesDashboardProps = {
  initialVehicles: Vehicle[];
  userEmail: string;
  userId: string;
};

type EditableVehicleState = {
  id: string | null;
  rego: string;
  country: Country;
};

const countryOptions: Country[] = ["AU", "NZ"];

export function VehiclesDashboard({
  initialVehicles,
  userEmail,
  userId,
}: VehiclesDashboardProps) {
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [rego, setRego] = useState("");
  const [country, setCountry] = useState<Country>("AU");
  const [isCreating, setIsCreating] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [activeVehicleId, setActiveVehicleId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<EditableVehicleState>({
    id: null,
    rego: "",
    country: "AU",
  });

  const summaryText =
    vehicles.length === 0
      ? "No vehicles yet"
      : `${vehicles.length} vehicle${vehicles.length === 1 ? "" : "s"} saved`;

  async function fetchVehicles() {
    const response = await fetch("/api/vehicles", {
      cache: "no-store",
    });

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(error?.error ?? "Unable to refresh vehicles.");
    }

    const data = (await response.json()) as Vehicle[];
    setVehicles(data);
  }

  useEffect(() => {
    const channel = supabase
      .channel(`vehicles:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "vehicles",
          filter: `owner_id=eq.${userId}`,
        },
        () => {
          void fetchVehicles().catch((error: Error) => {
            setErrorMessage(error.message);
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, userId]);

  async function handleCreateVehicle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsCreating(true);
    setErrorMessage(null);

    const response = await fetch("/api/vehicles", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        rego,
        country,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      setErrorMessage(error?.error ?? "Unable to add vehicle.");
      setIsCreating(false);
      return;
    }

    setRego("");
    setCountry("AU");

    try {
      await fetchVehicles();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to refresh vehicles."
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleDeleteVehicle(vehicleId: string) {
    setActiveVehicleId(vehicleId);
    setErrorMessage(null);

    const response = await fetch(`/api/vehicles/${vehicleId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      setErrorMessage(error?.error ?? "Unable to delete vehicle.");
      setActiveVehicleId(null);
      return;
    }

    setVehicles((currentVehicles) =>
      currentVehicles.filter((vehicle) => vehicle.id !== vehicleId)
    );
    setActiveVehicleId(null);
  }

  async function handleUpdateVehicle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingVehicle.id) {
      return;
    }

    setActiveVehicleId(editingVehicle.id);
    setErrorMessage(null);

    const response = await fetch(`/api/vehicles/${editingVehicle.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        rego: editingVehicle.rego,
        country: editingVehicle.country,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      setErrorMessage(error?.error ?? "Unable to update vehicle.");
      setActiveVehicleId(null);
      return;
    }

    try {
      await fetchVehicles();
      setEditingVehicle({
        id: null,
        rego: "",
        country: "AU",
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to refresh vehicles."
      );
    } finally {
      setActiveVehicleId(null);
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    setErrorMessage(null);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setErrorMessage(error.message);
      setIsSigningOut(false);
      return;
    }

    router.push("/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/90 shadow-[0_28px_90px_rgba(15,23,42,0.12)] backdrop-blur">
          <div className="border-b border-slate-200/80 px-6 py-6 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-3">
                <p className="text-xs font-medium uppercase tracking-[0.28em] text-sky-700">
                  Secure vehicles
                </p>
                <div>
                  <h1 className="text-3xl font-semibold text-slate-950">
                    Your garage
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Signed in as <span className="font-medium">{userEmail}</span>.
                  </p>
                </div>
              </div>

              <button
                className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={handleSignOut}
                disabled={isSigningOut}
              >
                {isSigningOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>

          <div className="border-b border-slate-200/80 px-6 py-5 sm:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-900">{summaryText}</p>
              </div>
              <div className="rounded-full bg-slate-950 px-4 py-2 text-sm font-medium text-white">
                Owner scoped
              </div>
            </div>
          </div>

          <div className="space-y-4 px-6 py-6 sm:px-8">
            {errorMessage ? (
              <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {errorMessage}
              </p>
            ) : null}

            {vehicles.length === 0 ? (
              <div className="rounded-[1.75rem] border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
                <p className="text-lg font-medium text-slate-900">
                  Your list is empty.
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Add your first AU or NZ vehicle from the panel on the right.
                </p>
              </div>
            ) : (
              vehicles.map((vehicle) => {
                const isEditing = editingVehicle.id === vehicle.id;
                const isBusy = activeVehicleId === vehicle.id;

                return (
                  <article
                    key={vehicle.id}
                    className="rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-5"
                  >
                    {isEditing ? (
                      <form className="space-y-4" onSubmit={handleUpdateVehicle}>
                        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                          <label className="block space-y-2">
                            <span className="text-xs font-medium uppercase tracking-[0.22em] text-slate-500">
                              Rego
                            </span>
                            <input
                              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                              value={editingVehicle.rego}
                              onChange={(event) =>
                                setEditingVehicle((current) => ({
                                  ...current,
                                  rego: event.target.value,
                                }))
                              }
                              required
                            />
                          </label>

                          <label className="block space-y-2">
                            <span className="text-xs font-medium uppercase tracking-[0.22em] text-slate-500">
                              Country
                            </span>
                            <select
                              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                              value={editingVehicle.country}
                              onChange={(event) =>
                                setEditingVehicle((current) => ({
                                  ...current,
                                  country: event.target.value as Country,
                                }))
                              }
                            >
                              {countryOptions.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <button
                            className="rounded-full bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                            type="submit"
                            disabled={isBusy}
                          >
                            {isBusy ? "Saving..." : "Save"}
                          </button>
                          <button
                            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-white"
                            type="button"
                            onClick={() =>
                              setEditingVehicle({
                                id: null,
                                rego: "",
                                country: "AU",
                              })
                            }
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-3">
                            <h2 className="font-[family-name:var(--font-geist-mono)] text-2xl font-semibold tracking-tight text-slate-950">
                              {vehicle.rego}
                            </h2>
                            <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sky-800">
                              {vehicle.country}
                            </span>
                          </div>
                          <p className="text-sm text-slate-500">
                            Added{" "}
                            {new Date(vehicle.created_at).toLocaleString("en-AU", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <button
                            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white"
                            type="button"
                            onClick={() =>
                              setEditingVehicle({
                                id: vehicle.id,
                                rego: vehicle.rego,
                                country: vehicle.country,
                              })
                            }
                          >
                            Edit
                          </button>
                          <button
                            className="rounded-full border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                            type="button"
                            onClick={() => void handleDeleteVehicle(vehicle.id)}
                            disabled={isBusy}
                          >
                            {isBusy ? "Removing..." : "Delete"}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </section>

        <aside className="rounded-[2rem] border border-slate-200/80 bg-slate-950 p-6 text-white shadow-[0_28px_90px_rgba(15,23,42,0.16)] sm:p-8">
          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-[0.28em] text-sky-300">
              Add vehicle
            </p>
            <h2 className="text-3xl font-semibold">Create a new record</h2>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleCreateVehicle}>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Rego</span>
              <input
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20"
                type="text"
                value={rego}
                onChange={(event) => setRego(event.target.value.toUpperCase())}
                placeholder="ABC123"
                required
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Country</span>
              <select
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20"
                value={country}
                onChange={(event) => setCountry(event.target.value as Country)}
              >
                {countryOptions.map((option) => (
                  <option key={option} value={option} className="text-slate-950">
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <button
              className="w-full rounded-2xl bg-sky-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:bg-sky-200"
              type="submit"
              disabled={isCreating}
            >
              {isCreating ? "Adding vehicle..." : "Add vehicle"}
            </button>
          </form>

        </aside>
      </div>
    </main>
  );
}
