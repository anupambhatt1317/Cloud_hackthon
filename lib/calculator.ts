import { ABES_RATE_CARD, IaasSize, SYSTEM_PARAMS } from "@/config/abesCloudConfig";
import type {
  BreakEvenPoint,
  ElasticityPoint,
  EstimateResult,
  MixedPlan,
  PlanCost,
  WorkloadInput,
} from "@/lib/types";
import { recommendCloud } from "@/lib/recommender";

export function instancesNeeded(rps: number, capacityRps: number): number {
  return Math.max(
    SYSTEM_PARAMS.minInstances,
    Math.ceil(rps / (capacityRps * SYSTEM_PARAMS.targetUtilisation)),
  );
}

function simulateScaling(hourlyRps: number[], capacityRps: number): ElasticityPoint[] {
  const needed = hourlyRps.map((rps) => instancesNeeded(rps, capacityRps));
  const running = hourlyRps.map((_, hour) => {
    const previousNeeded = hour - SYSTEM_PARAMS.scaleUpDelayHours;
    return previousNeeded < 0
      ? SYSTEM_PARAMS.minInstances
      : Math.max(SYSTEM_PARAMS.minInstances, needed[previousNeeded]);
  });

  return hourlyRps.map((rps, hour) => {
    const previousRunning = hour === 0
      ? SYSTEM_PARAMS.minInstances
      : running[hour - 1];

    return {
      hour,
      rps,
      neededInstances: needed[hour],
      runningInstances: running[hour],
      isSlaBreach: needed[hour] > previousRunning,
    };
  });
}

function monthlySharedCosts(input: WorkloadInput) {
  return {
    storage: input.storageGb * ABES_RATE_CARD.storage.pricePerGbMonth,
    dataTransferOut: input.dataOutGb * ABES_RATE_CARD.dataTransferOut.pricePerGb,
  };
}

function makePlan(
  input: WorkloadInput,
  id: string,
  label: string,
  serviceModel: PlanCost["serviceModel"],
  compute: number,
  instanceType?: string,
): PlanCost {
  const shared = monthlySharedCosts(input);
  return {
    id,
    label,
    serviceModel,
    compute,
    ...shared,
    total: compute + shared.storage + shared.dataTransferOut,
    ...(instanceType ? { instanceType } : {}),
  };
}

function monthlyCompute(points: ElasticityPoint[], hourlyRate: number): number {
  return (
    points.reduce((total, point) => total + point.runningInstances * hourlyRate, 0) *
    SYSTEM_PARAMS.daysInMonth
  );
}

function buildMixedPlan(input: WorkloadInput): MixedPlan {
  const shared = monthlySharedCosts(input);
  let best: MixedPlan | undefined;

  for (const [size, vm] of Object.entries(ABES_RATE_CARD.iaas) as [
    IaasSize,
    (typeof ABES_RATE_CARD.iaas)[IaasSize],
  ][]) {
    const points = simulateScaling(input.hourlyRps, vm.capacityRps);
    const peakNeeded = Math.max(...points.map((point) => point.neededInstances));

    for (let reservedInstances = SYSTEM_PARAMS.minInstances; reservedInstances <= peakNeeded; reservedInstances++) {
      const reservedCompute =
        reservedInstances *
        vm.hourlyRate *
        ABES_RATE_CARD.reservedIaas.billedHours *
        (1 - ABES_RATE_CARD.reservedIaas.discount);
      const onDemandInstanceHours = points.reduce(
        (hours, point) => hours + Math.max(0, point.runningInstances - reservedInstances),
        0,
      ) * SYSTEM_PARAMS.daysInMonth;
      const onDemandCompute = onDemandInstanceHours * vm.hourlyRate;
      const total = reservedCompute + onDemandCompute + shared.storage + shared.dataTransferOut;
      const candidate: MixedPlan = {
        instanceType: vm.label,
        reservedInstances,
        onDemandInstanceHours,
        reservedCompute,
        onDemandCompute,
        storage: shared.storage,
        dataTransferOut: shared.dataTransferOut,
        total,
      };

      if (!best || candidate.total < best.total) best = candidate;
    }
  }

  if (!best) throw new Error("Unable to calculate a mixed IaaS plan.");
  return best;
}

export function calculateEstimate(input: WorkloadInput): EstimateResult {
  const costs: PlanCost[] = [];
  const iaasOptions = Object.entries(ABES_RATE_CARD.iaas) as [
    IaasSize,
    (typeof ABES_RATE_CARD.iaas)[IaasSize],
  ][];
  const iaasScenarios = iaasOptions.map(([size, vm]) => ({
    size,
    vm,
    points: simulateScaling(input.hourlyRps, vm.capacityRps),
  }));

  for (const { size, vm, points } of iaasScenarios) {
    costs.push(
      makePlan(
        input,
        `iaas-${size}`,
        `On-Demand ${vm.label}`,
        "IaaS",
        monthlyCompute(points, vm.hourlyRate),
        vm.label,
      ),
    );
  }

  const reserved = iaasOptions
    .map(([size, vm]) => {
      const peakInstances = Math.max(
        ...input.hourlyRps.map((rps) => instancesNeeded(rps, vm.capacityRps)),
      );
      return {
        size,
        vm,
        compute:
          peakInstances *
          vm.hourlyRate *
          ABES_RATE_CARD.reservedIaas.billedHours *
          (1 - ABES_RATE_CARD.reservedIaas.discount),
      };
    })
    .sort((a, b) => a.compute - b.compute)[0];
  costs.push(
    makePlan(
      input,
      "reserved-iaas",
      `Reserved IaaS (${reserved.vm.label})`,
      "IaaS",
      reserved.compute,
      reserved.vm.label,
    ),
  );

  const paasPoints = simulateScaling(input.hourlyRps, ABES_RATE_CARD.paas.capacityRps);
  costs.push(
    makePlan(
      input,
      "paas",
      ABES_RATE_CARD.paas.label,
      "PaaS",
      monthlyCompute(paasPoints, ABES_RATE_CARD.paas.hourlyRate),
    ),
  );
  costs.push(
    makePlan(
      input,
      "saas",
      ABES_RATE_CARD.saas.label,
      "SaaS",
      input.users * ABES_RATE_CARD.saas.pricePerUserMonth,
    ),
  );
  costs.push(
    makePlan(
      input,
      "on-premise",
      ABES_RATE_CARD.onPremise.label,
      "On-Premise",
      ABES_RATE_CARD.onPremise.upfrontCost /
        ABES_RATE_CARD.onPremise.amortizationMonths +
        ABES_RATE_CARD.onPremise.upkeepMonthly,
    ),
  );

  const elasticPlan = [...iaasScenarios]
    .map((scenario) => ({
      ...scenario,
      compute: monthlyCompute(scenario.points, scenario.vm.hourlyRate),
    }))
    .sort((a, b) => a.compute - b.compute)[0];
  const elasticity = elasticPlan.points;
  const peakInstances = Math.max(...elasticity.map((point) => point.neededInstances));
  const peakFixedCompute =
    peakInstances * elasticPlan.vm.hourlyRate * SYSTEM_PARAMS.hoursInMonth;
  const runningInstanceHours = elasticity.reduce(
    (total, point) => total + point.runningInstances,
    0,
  );
  const wastedInstanceHours = elasticity.reduce(
    (total, point) => total + Math.max(0, point.runningInstances - point.neededInstances),
    0,
  );
  const overProvisioningWastePercent =
    runningInstanceHours === 0 ? 0 : (wastedInstanceHours / runningInstanceHours) * 100;
  const cloudMonthly = Math.min(...costs.filter((cost) => cost.id !== "on-premise").map((cost) => cost.total));
  const onPremMonthly = costs.find((cost) => cost.id === "on-premise")?.total;
  if (onPremMonthly === undefined) throw new Error("On-premise estimate is missing.");

  const breakEvenChart: BreakEvenPoint[] = Array.from({ length: 36 }, (_, index) => {
    const month = index + 1;
    return {
      month,
      onPremCumulative: onPremMonthly * month,
      cloudCumulative: cloudMonthly * month,
    };
  });
  const breakEvenMonth = onPremMonthly < cloudMonthly ? 1 : null;
  const slaBreachHours = elasticity
    .filter((point) => point.isSlaBreach)
    .map((point) => point.hour);

  const partial = {
    costs,
    elasticity,
    overProvisioningWastePercent,
    monthlySavedByElasticScaling: Math.max(0, peakFixedCompute - elasticPlan.compute),
    slaBreachHours,
    breakEvenChart,
    breakEvenMonth,
    mixedPlan: buildMixedPlan(input),
  };
  const recommendation = recommendCloud(input, costs);

  return { ...partial, recommendation };
}
