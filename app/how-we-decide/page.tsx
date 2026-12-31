import Navbar from "@/components/Navbar";
import { DECISION_RULES } from "@/lib/recommender";

export default function HowWeDecidePage() {
  const categories = [...new Set(DECISION_RULES.map((rule) => rule.category))];

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <p className="eyebrow">Transparent by design</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">How CloudWise decides</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
          Recommendations use the workload answers and the rates in the ABES rate card. These rules explain the reasoning behind each result.
        </p>
        <div className="mt-9 space-y-8">
          {categories.map((category) => (
            <section key={category}>
              <h2 className="mb-3 text-lg font-semibold text-slate-900">{category}</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {DECISION_RULES.filter((rule) => rule.category === category).map((rule) => (
                  <article key={`${rule.category}-${rule.outcome}`} className="panel">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{rule.outcome}</span>
                    <p className="mt-4 text-sm font-medium leading-6 text-slate-900">{rule.condition}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{rule.reason}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          Estimates are planning guidance based on the supplied 24-hour profile and the configured rate card. Validate production capacity, taxes, and provider-specific charges before procurement.
        </p>
      </main>
    </>
  );
}
