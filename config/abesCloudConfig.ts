export const SYSTEM_PARAMS = {
  targetUtilisation: 0.7,
  minInstances: 1,
  scaleUpDelayHours: 1,
  hoursInMonth: 720,
  daysInMonth: 30,
  reservedDiscount: 0.4,
};

export const ABES_RATE_CARD = {
  iaas: {
    small: { label: "IaaS VM Small", vcpu: 2, memoryGb: 4, hourlyRate: 4, capacityRps: 100 },
    medium: { label: "IaaS VM Medium", vcpu: 4, memoryGb: 8, hourlyRate: 8, capacityRps: 200 },
    large: { label: "IaaS VM Large", vcpu: 8, memoryGb: 16, hourlyRate: 16, capacityRps: 400 },
  },
  reservedIaas: {
    discount: SYSTEM_PARAMS.reservedDiscount,
    billedHours: SYSTEM_PARAMS.hoursInMonth,
  },
  paas: { label: "PaaS App Instance", hourlyRate: 6, capacityRps: 150 },
  saas: { label: "SaaS Subscription", pricePerUserMonth: 150, capacityRps: Infinity },
  onPremise: {
    label: "On-Premise",
    upfrontCost: 240_000,
    amortizationMonths: 36,
    upkeepMonthly: 3_000,
    capacityRps: 400,
  },
  storage: { pricePerGbMonth: 2 },
  dataTransferOut: { pricePerGb: 5 },
} as const;

export const WORKLOAD_TEMPLATES: Record<string, number[]> = {
  "College ERP": [
    8, 6, 5, 4, 4, 5, 12, 35, 72, 90, 84, 68,
    52, 48, 56, 70, 88, 96, 78, 54, 35, 24, 16, 11,
  ],
  "Food Delivery": [
    12, 9, 7, 6, 7, 12, 22, 38, 48, 42, 36, 54,
    86, 74, 52, 48, 66, 104, 138, 150, 126, 84, 48, 24,
  ],
  "E-Commerce Sale": [
    18, 14, 12, 10, 12, 18, 32, 54, 68, 62, 58, 76,
    110, 96, 78, 88, 126, 190, 280, 360, 320, 220, 110, 48,
  ],
};

export type IaasSize = keyof typeof ABES_RATE_CARD.iaas;
