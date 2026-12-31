export type OpportunityStrategy =
  | "SFR"
  | "Co-Living"
  | "Creative Finance"
  | "Other";

export type OpportunityStatus =
  | "New"
  | "Research"
  | "Evaluating"
  | "Qualified"
  | "Referred"
  | "Under Contract"
  | "Closed"
  | "Archived";

export interface Opportunity {
  id: string;
  address: string;
  market: string;
  strategy: OpportunityStrategy;
  status: OpportunityStatus;
  askingPrice: number | null;
  estimatedValue: number | null;
  source: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface OpportunityInput {
  address: string;
  market: string;
  strategy: OpportunityStrategy;
  askingPrice: number | null;
  estimatedValue: number | null;
  source: string;
  notes: string;
}

export const OPPORTUNITY_STATUSES: OpportunityStatus[] = [
  "New",
  "Research",
  "Evaluating",
  "Qualified",
  "Referred",
  "Under Contract",
  "Closed",
  "Archived",
];

export function createOpportunity(
  input: OpportunityInput,
): Opportunity {
  const now = new Date().toISOString();

  return {
    ...input,
    id: createId(),
    status: "New",
    createdAt: now,
    updatedAt: now,
  };
}

function createId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `opp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
