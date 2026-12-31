export interface WorkloadInput {
  name: string;
  users: number;
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  sharedCompliance: boolean;
  hourlyRps: number[];
}

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface PlanCost {
  id: string;
  label: string;
  serviceModel: ServiceModel | "On-Premise";
  compute: number;
  storage: number;
  dataTransferOut: number;
  total: number;
  instanceType?: string;
}

export interface ElasticityPoint {
  hour: number;
  rps: number;
  neededInstances: number;
  runningInstances: number;
  isSlaBreach: boolean;
}

export interface Recommendation {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceReason: string;
  deploymentReason: string;
}

export interface BreakEvenPoint {
  month: number;
  onPremCumulative: number;
  cloudCumulative: number;
}

export interface MixedPlan {
  instanceType: string;
  reservedInstances: number;
  onDemandInstanceHours: number;
  reservedCompute: number;
  onDemandCompute: number;
  storage: number;
  dataTransferOut: number;
  total: number;
}

export interface EstimateResult {
  costs: PlanCost[];
  elasticity: ElasticityPoint[];
  overProvisioningWastePercent: number;
  monthlySavedByElasticScaling: number;
  slaBreachHours: number[];
  breakEvenChart: BreakEvenPoint[];
  breakEvenMonth: number | null;
  mixedPlan: MixedPlan;
  recommendation: Recommendation;
}
