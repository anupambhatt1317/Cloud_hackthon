"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, Cloud, Download, LoaderCircle, Save, ShieldCheck, Sparkles } from "lucide-react";
import { WORKLOAD_TEMPLATES } from "@/config/abesCloudConfig";
import Navbar from "@/components/Navbar";
import type { EstimateResult, WorkloadInput } from "@/lib/types";

const initialInput: WorkloadInput = {
  name: "College ERP",
  users: 800,
  storageGb: 100,
  dataOutGb: 50,
  osControlNeeded: false,
  dataOnCampus: false,
  sharedCompliance: false,
  hourlyRps: WORKLOAD_TEMPLATES["College ERP"],
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

export default function Home() {
  const router = useRouter();
  const [input, setInput] = useState<WorkloadInput>(initialInput);
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function update<K extends keyof WorkloadInput>(key: K, value: WorkloadInput[K]) {
    setInput((current) => ({ ...current, [key]: value }));
  }

  async function getEstimate(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not calculate the estimate.");
      setEstimate(data as EstimateResult);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not calculate the estimate.");
    } finally {
      setBusy(false);
    }
  }

  async function saveScenario() {
    if (!estimate) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: input.name, input, result: estimate }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this scenario.");
      router.push(`/scenario/${data._id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save this scenario.");
    } finally {
      setBusy(false);
    }
  }

  const cheapestId = estimate
    ? estimate.costs.reduce((best, cost) => (cost.total < best.total ? cost : best)).id
    : "";
  const peakInstances = estimate
    ? Math.max(...estimate.elasticity.map((point) => point.neededInstances))
    : 0;
  const chartData = estimate?.elasticity.map((point) => ({
    ...point,
    peakFixedInstances: peakInstances,
  }));
  const cloudPlan = estimate
    ? [...estimate.costs]
        .filter((cost) => cost.id !== "on-premise")
        .sort((a, b) => a.total - b.total)[0]
    : null;

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        <section className="mb-9 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-7 text-white sm:p-10">
          <div className="max-w-3xl">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-100">
              <Sparkles size={14} /> ABES Cloud Hackathon · Problem 2
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Plan your cloud with confidence.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-indigo-100 sm:text-base">
              Compare realistic monthly costs, capacity, and scaling trade-offs before choosing a service and deployment model.
            </p>
          </div>
        </section>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <form onSubmit={getEstimate} className="panel space-y-6">
            <div>
              <p className="eyebrow">Workload inputs</p>
              <h2 className="section-title mt-1">Describe your application</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field-label sm:col-span-2">
                Workload name
                <input className="field-input" value={input.name} maxLength={100} onChange={(event) => update("name", event.target.value)} required />
              </label>
              <label className="field-label">
                Users
                <input className="field-input" type="number" min={1} value={input.users} onChange={(event) => update("users", Number(event.target.value))} required />
              </label>
              <label className="field-label">
                Storage (GB)
                <input className="field-input" type="number" min={0} value={input.storageGb} onChange={(event) => update("storageGb", Number(event.target.value))} required />
              </label>
              <label className="field-label sm:col-span-2">
                Data transfer out (GB/month)
                <input className="field-input" type="number" min={0} value={input.dataOutGb} onChange={(event) => update("dataOutGb", Number(event.target.value))} required />
              </label>
            </div>

            <div className="space-y-3">
              <label className="toggle-row">
                <span><strong>Operating-system control</strong><small>Need VM-level access to the OS?</small></span>
                <input type="checkbox" checked={input.osControlNeeded} onChange={(event) => update("osControlNeeded", event.target.checked)} />
              </label>
              <label className="toggle-row">
                <span><strong>Data must stay on campus</strong><small>Keep sensitive data within campus infrastructure.</small></span>
                <input type="checkbox" checked={input.dataOnCampus} onChange={(event) => update("dataOnCampus", event.target.checked)} />
              </label>
              <label className="toggle-row">
                <span><strong>Shared compliance needs</strong><small>Governance shared across a community of organizations.</small></span>
                <input type="checkbox" checked={input.sharedCompliance} onChange={(event) => update("sharedCompliance", event.target.checked)} />
              </label>
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="field-label">Hourly requests per second</p>
                  <p className="text-xs text-slate-500">Enter 24 hourly peak estimates, from 00:00 to 23:00.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(WORKLOAD_TEMPLATES).map(([name, values]) => (
                    <button
                      type="button"
                      key={name}
                      onClick={() => {
                        update("name", name);
                        update("hourlyRps", [...values]);
                      }}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {input.hourlyRps.map((rps, hour) => (
                  <label key={hour} className="text-[11px] font-medium text-slate-500">
                    {hourLabel(hour)}
                    <input
                      aria-label={`Requests per second at ${hourLabel(hour)}`}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      type="number"
                      min={0}
                      step="any"
                      value={rps}
                      onChange={(event) => {
                        const next = [...input.hourlyRps];
                        next[hour] = Number(event.target.value);
                        update("hourlyRps", next);
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>

            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            <button type="submit" disabled={busy} className="primary-button w-full">
              {busy ? <LoaderCircle className="animate-spin" size={18} /> : <Cloud size={18} />}
              Calculate cloud estimate
              <ArrowRight size={17} className="ml-auto" />
            </button>
          </form>

          <section className="space-y-6">
            {!estimate ? (
              <div className="panel flex min-h-64 flex-col items-center justify-center text-center">
                <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><Cloud size={25} /></span>
                <h2 className="font-semibold text-slate-900">Your estimate will appear here</h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">Choose a workload template or add your own hourly traffic profile, then calculate.</p>
              </div>
            ) : (
              <>
                <div className="panel">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck size={22} /></span>
                    <div><p className="eyebrow">Recommendation</p><h2 className="section-title">{estimate.recommendation.serviceModel} · {estimate.recommendation.deploymentModel}</h2></div>
                  </div>
                  <p className="text-sm leading-6 text-slate-600">{estimate.recommendation.serviceReason}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{estimate.recommendation.deploymentReason}</p>
                </div>

                <div className="panel">
                  <div className="mb-4 flex items-end justify-between gap-4">
                    <div><p className="eyebrow">30-day estimate</p><h2 className="section-title">Monthly cost comparison</h2></div>
                    <span className="text-xs text-slate-500">Cheapest: {estimate.costs.find((cost) => cost.id === cheapestId)?.label}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[610px] text-left text-sm">
                      <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500"><th className="py-3 pr-3">Plan</th><th className="px-3 py-3 text-right">Compute</th><th className="px-3 py-3 text-right">Storage</th><th className="px-3 py-3 text-right">Transfer</th><th className="py-3 pl-3 text-right">Total</th></tr></thead>
                      <tbody>
                        {estimate.costs.map((cost) => (
                          <tr key={cost.id} className={`border-b border-slate-50 ${cost.id === cheapestId ? "bg-emerald-50/70 font-semibold text-emerald-900" : "text-slate-700"}`}>
                            <td className="py-3 pr-3">{cost.label}{cost.id === cheapestId && <span className="ml-2 text-[10px] uppercase tracking-wide">Lowest</span>}</td>
                            <td className="px-3 py-3 text-right">{money(cost.compute)}</td><td className="px-3 py-3 text-right">{money(cost.storage)}</td><td className="px-3 py-3 text-right">{money(cost.dataTransferOut)}</td><td className="py-3 pl-3 text-right">{money(cost.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="panel">
                  <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                    <div><p className="eyebrow">Autoscaling profile</p><h2 className="section-title">24-hour elasticity</h2></div>
                    <div className="text-right text-xs text-slate-500">Elastic savings <strong className="text-emerald-700">{money(estimate.monthlySavedByElasticScaling)}/mo</strong></div>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 4 }}>
                        <CartesianGrid stroke="#e9edf5" strokeDasharray="4 4" vertical={false} />
                        <XAxis dataKey="hour" tickFormatter={hourLabel} tick={{ fontSize: 11 }} interval={3} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip labelFormatter={(value) => hourLabel(Number(value))} />
                        <Line type="monotone" dataKey="neededInstances" name="Capacity needed" stroke="#6366f1" strokeWidth={2} dot={false} />
                        <Line type="stepAfter" dataKey="runningInstances" name="Elastic instances" stroke="#0f766e" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" dataKey="peakFixedInstances" name="Peak-fixed instances" stroke="#94a3b8" strokeDasharray="5 5" dot={false} />
                        {estimate.elasticity.filter((point) => point.isSlaBreach).map((point) => (
                          <ReferenceDot key={point.hour} x={point.hour} y={point.neededInstances} r={5} fill="#e11d48" stroke="white" />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
                    <span>Over-provisioned capacity: <strong>{estimate.overProvisioningWastePercent.toFixed(1)}%</strong></span>
                    <span>SLA breach hours: <strong>{estimate.slaBreachHours.length ? estimate.slaBreachHours.map(hourLabel).join(", ") : "None"}</strong></span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">Red markers indicate demand exceeding the capacity available from the previous hour.</p>
                </div>

                <div className="grid gap-6 xl:grid-cols-2">
                  <div className="panel">
                    <p className="eyebrow">36-month view</p><h2 className="section-title mb-4">Break-even chart</h2>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={estimate.breakEvenChart} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                          <CartesianGrid stroke="#e9edf5" strokeDasharray="4 4" vertical={false} />
                          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => `₹${Math.round(Number(value) / 1000)}k`} />
                          <Tooltip formatter={(value) => money(Number(value))} labelFormatter={(value) => `Month ${value}`} />
                          <Line type="monotone" dataKey="onPremCumulative" name="On-prem cumulative" stroke="#f97316" strokeWidth={2} dot={false} />
                          <Line type="monotone" dataKey="cloudCumulative" name="Lowest cloud cumulative" stroke="#4f46e5" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">{estimate.breakEvenMonth ? `On-prem is cheaper from month ${estimate.breakEvenMonth} under these assumptions.` : "No on-prem cost crossover within the amortization horizon under these assumptions."} Cloud comparison: {cloudPlan?.label}.</p>
                  </div>
                  <div className="panel flex flex-col">
                    <p className="eyebrow">Bonus optimizer</p><h2 className="section-title mb-3">Reserved base + on-demand peaks</h2>
                    <p className="text-sm leading-6 text-slate-600">Cover steady demand with discounted reserved instances and let on-demand capacity absorb bursts.</p>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="metric-tile"><span>Optimized monthly total</span><strong>{money(estimate.mixedPlan.total)}</strong></div>
                      <div className="metric-tile"><span>VM size</span><strong className="text-base">{estimate.mixedPlan.instanceType}</strong></div>
                      <div className="metric-tile"><span>Reserved base</span><strong>{estimate.mixedPlan.reservedInstances} instance{estimate.mixedPlan.reservedInstances === 1 ? "" : "s"}</strong></div>
                      <div className="metric-tile"><span>On-demand hours</span><strong>{estimate.mixedPlan.onDemandInstanceHours}</strong></div>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Download size={14} /> Reserved {money(estimate.mixedPlan.reservedCompute)} · Burst {money(estimate.mixedPlan.onDemandCompute)}</div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3">
                  <button type="button" onClick={saveScenario} disabled={busy} className="secondary-button">
                    {busy ? <LoaderCircle className="animate-spin" size={17} /> : <Save size={17} />}
                    Save scenario
                  </button>
                </div>
                <p className="text-right text-xs text-slate-400">Saving requires a configured MongoDB connection.</p>
              </>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
