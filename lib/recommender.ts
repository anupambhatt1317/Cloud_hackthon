import type {
  DeploymentModel,
  PlanCost,
  Recommendation,
  ServiceModel,
  WorkloadInput,
} from "@/lib/types";

export const DECISION_RULES = [
  {
    category: "Service model",
    outcome: "IaaS",
    condition: "Operating-system control is required.",
    reason: "IaaS gives the team control over the virtual machine operating system and runtime.",
  },
  {
    category: "Service model",
    outcome: "SaaS",
    condition: "OS control is not required and SaaS is the lowest monthly estimate.",
    reason: "SaaS avoids infrastructure management and its subscription scales without a capacity ceiling in this rate card.",
  },
  {
    category: "Service model",
    outcome: "PaaS",
    condition: "OS control is not required and PaaS is the lowest monthly estimate.",
    reason: "PaaS provides managed application instances without requiring VM-level administration.",
  },
  {
    category: "Deployment model",
    outcome: "Community",
    condition: "The workload has a shared compliance requirement.",
    reason: "A community deployment can serve organizations with shared governance and compliance needs.",
  },
  {
    category: "Deployment model",
    outcome: "Private",
    condition: "Data must remain on campus and there is no shared compliance requirement.",
    reason: "A private deployment keeps the workload within a dedicated, campus-controlled environment.",
  },
  {
    category: "Deployment model",
    outcome: "Hybrid",
    condition: "Data must remain on campus and OS control is required.",
    reason: "A hybrid deployment can retain sensitive data on campus while using cloud capacity for controlled workloads.",
  },
  {
    category: "Deployment model",
    outcome: "Public",
    condition: "There is no campus-only data or shared compliance requirement.",
    reason: "A public deployment offers the simplest elastic capacity for a general workload.",
  },
] as const;

export function recommendCloud(
  input: WorkloadInput,
  costs: PlanCost[],
): Recommendation {
  let serviceModel: ServiceModel;
  let serviceReason: string;

  if (input.osControlNeeded) {
    serviceModel = "IaaS";
    serviceReason =
      "You requested operating-system control, so IaaS is the model that supports VM-level administration.";
  } else {
    const serviceTotals = new Map<ServiceModel, number>();
    for (const cost of costs) {
      if (
        (cost.serviceModel === "IaaS" && cost.id.startsWith("iaas-")) ||
        cost.serviceModel === "PaaS" ||
        cost.serviceModel === "SaaS"
      ) {
        const current = serviceTotals.get(cost.serviceModel) ?? Number.POSITIVE_INFINITY;
        serviceTotals.set(cost.serviceModel, Math.min(current, cost.total));
      }
    }

    const cheapest = [...serviceTotals.entries()].sort((a, b) => a[1] - b[1])[0];
    if (!cheapest) throw new Error("No service model costs are available for recommendation.");
    serviceModel = cheapest[0];
    serviceReason =
      serviceModel === "SaaS"
        ? "SaaS has the lowest monthly estimate among the managed service options for this workload."
        : serviceModel === "PaaS"
          ? "PaaS has the lowest monthly estimate among the service options and avoids VM-level administration."
          : "IaaS has the lowest monthly estimate and provides flexible virtual-machine capacity.";
  }

  let deploymentModel: DeploymentModel;
  let deploymentReason: string;
  if (input.sharedCompliance) {
    deploymentModel = "Community";
    deploymentReason =
      "You indicated shared compliance needs, which are a fit for a community-governed deployment.";
  } else if (input.dataOnCampus && input.osControlNeeded) {
    deploymentModel = "Hybrid";
    deploymentReason =
      "You need campus data residency and OS control, so a hybrid model can keep sensitive data local while retaining controlled cloud capacity.";
  } else if (input.dataOnCampus) {
    deploymentModel = "Private";
    deploymentReason =
      "You need data to remain on campus, so a private deployment provides a dedicated, campus-controlled environment.";
  } else {
    deploymentModel = "Public";
    deploymentReason =
      "No campus-only data or shared compliance requirement was specified, making public cloud the simplest elastic option.";
  }

  return { serviceModel, deploymentModel, serviceReason, deploymentReason };
}
