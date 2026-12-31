"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import type { EstimateResult } from "@/lib/types";

interface ScenarioSummary {
  _id: string;
  name: string;
  createdAt: string;
  result: EstimateResult;
}

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export default function ComparePage() {
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/scenarios")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load saved scenarios.");
        setScenarios(data.scenarios as ScenarioSummary[]);
      })
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not load saved scenarios."));
  }, []);

  const selected = useMemo(
    () => selectedIds.map((id) => scenarios.find((scenario) => scenario._id === id)).filter((scenario): scenario is ScenarioSummary => Boolean(scenario)),
    [selectedIds, scenarios],
  );

  function choose(index: number, id: string) {
    setSelectedIds((current) => {
      const next = [...current];
      next[index] = id;
      return next;
    });
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <p className="eyebrow">Saved workloads</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Compare scenarios</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Choose two saved estimates to compare monthly cost, recommendations, utilization waste, and SLA breach hours.</p>
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          {[0, 1].map((index) => (
            <label key={index} className="field-label">
              Scenario {index + 1}
              <select className="field-input" value={selectedIds[index] ?? ""} onChange={(event) => choose(index, event.target.value)}>
                <option value="">Select a saved scenario</option>
                {scenarios.map((scenario) => <option key={scenario._id} value={scenario._id}>{scenario.name}</option>)}
              </select>
            </label>
          ))}
        </div>
        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
        {!error && scenarios.length === 0 && <p className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">No scenarios saved yet. <Link className="font-semibold text-indigo-700" href="/">Create an estimate</Link> and save it to get started.</p>}
        {selected.length === 2 && (
          <div className="mt-7 grid gap-5 md:grid-cols-2">
            {selected.map((scenario) => {
              const cheapest = scenario.result.costs.reduce((best, cost) => cost.total < best.total ? cost : best);
              return (
                <article className="panel" key={scenario._id}>
                  <div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Scenario</p><h2 className="section-title mt-1">{scenario.name}</h2></div><Link href={`/scenario/${scenario._id}`} className="text-xs font-semibold text-indigo-700 hover:underline">Open <span aria-hidden="true">→</span></Link></div>
                  <p className="mt-3 text-sm text-slate-600">{scenario.result.recommendation.serviceModel} · {scenario.result.recommendation.deploymentModel}</p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="metric-tile"><span>Lowest monthly cost</span><strong>{money(cheapest.total)}</strong><small>{cheapest.label}</small></div>
                    <div className="metric-tile"><span>Waste</span><strong>{scenario.result.overProvisioningWastePercent.toFixed(1)}%</strong></div>
                    <div className="metric-tile col-span-2"><span>SLA breach hours</span><strong className="text-sm">{scenario.result.slaBreachHours.length ? scenario.result.slaBreachHours.map((hour) => `${String(hour).padStart(2, "0")}:00`).join(", ") : "None"}</strong></div>
                  </div>
                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                    {scenario.result.costs.map((cost) => <div key={cost.id} className="flex justify-between gap-3 text-slate-600"><span>{cost.label}</span><strong className="text-slate-900">{money(cost.total)}</strong></div>)}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
