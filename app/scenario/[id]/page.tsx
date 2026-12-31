"use client";

import { Suspense, useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Check, Copy, Printer } from "lucide-react";
import Navbar from "@/components/Navbar";
import type { EstimateResult, WorkloadInput } from "@/lib/types";

interface SavedScenario {
  _id: string;
  name: string;
  createdAt: string;
  input: WorkloadInput;
  result: EstimateResult;
}

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

function ScenarioContent() {
  const { id } = useParams<{ id: string }>();
  const [scenario, setScenario] = useState<SavedScenario | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/scenarios/${encodeURIComponent(id)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load this scenario.");
        if (active) setScenario(data.scenario as SavedScenario);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load this scenario.");
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {error ? (
          <div role="alert" className="panel border-rose-200 text-rose-700">{error}</div>
        ) : !scenario ? (
          <div className="panel text-sm text-slate-500">Loading saved scenario…</div>
        ) : (
          <>
            <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Saved estimate</p>
                <p className="mt-1 text-sm text-slate-500">Created {new Date(scenario.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                <button className="secondary-button" onClick={copyLink}>
                  <>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copied" : "Copy link"}</>
                </button>
                <button className="secondary-button" onClick={() => window.print()}>
                  <Printer size={16} />Export PDF
                </button>
              </div>
            </div>
            <header className="mb-7">
              <h1 className="text-3xl font-bold tracking-tight text-slate-950">{scenario.name}</h1>
              <p className="mt-2 text-slate-600">{scenario.input.users.toLocaleString()} users · {scenario.input.storageGb} GB storage · {scenario.input.dataOutGb} GB monthly data out</p>
            </header>
            <section className="panel mb-6">
              <p className="eyebrow">Recommendation</p>
              <h2 className="section-title mt-1">{scenario.result.recommendation.serviceModel} · {scenario.result.recommendation.deploymentModel}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{scenario.result.recommendation.serviceReason}</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">{scenario.result.recommendation.deploymentReason}</p>
            </section>
            <section className="panel mb-6">
              <h2 className="section-title mb-4">Monthly cost breakdown</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                      <th className="py-3">Plan</th>
                      <th className="px-3 py-3 text-right">Compute</th>
                      <th className="px-3 py-3 text-right">Storage</th>
                      <th className="px-3 py-3 text-right">Transfer</th>
                      <th className="py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenario.result.costs.map((cost) => (
                      <tr key={cost.id} className="border-b border-slate-50 text-slate-700">
                        <td className="py-3">{cost.label}</td>
                        <td className="px-3 py-3 text-right">{money(cost.compute)}</td>
                        <td className="px-3 py-3 text-right">{money(cost.storage)}</td>
                        <td className="px-3 py-3 text-right">{money(cost.dataTransferOut)}</td>
                        <td className="py-3 text-right font-semibold">{money(cost.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <div className="grid gap-6 sm:grid-cols-2">
              <section className="panel">
                <h2 className="section-title">Scaling outcomes</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Over-provisioning waste</dt>
                    <dd className="font-semibold">{scenario.result.overProvisioningWastePercent.toFixed(1)}%</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Monthly elastic savings</dt>
                    <dd className="font-semibold">{money(scenario.result.monthlySavedByElasticScaling)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">SLA breach hours</dt>
                    <dd className="mt-1 font-semibold">
                      {scenario.result.slaBreachHours.length
                        ? scenario.result.slaBreachHours.map((hour) => `${String(hour).padStart(2, "0")}:00`).join(", ")
                        : "None"}
                    </dd>
                  </div>
                </dl>
              </section>
              <section className="panel">
                <h2 className="section-title">Mixed-plan optimizer</h2>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {scenario.result.mixedPlan.instanceType}: {scenario.result.mixedPlan.reservedInstances} reserved base instance(s), plus {scenario.result.mixedPlan.onDemandInstanceHours} on-demand instance-hours.
                </p>
                <p className="mt-3 text-xl font-bold text-indigo-700">
                  {money(scenario.result.mixedPlan.total)}
                  <span className="text-xs font-normal text-slate-500"> / month</span>
                </p>
              </section>
            </div>
          </>
        )}
      </main>
    </>
  );
}

export default function ScenarioPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-5 py-10 text-sm text-slate-500">Loading saved scenario…</div>}>
      <ScenarioContent />
    </Suspense>
  );
}