import type { Opportunity } from "../domain/opportunity";

const STORAGE_KEY = "luciel-command.opportunities";
const STORAGE_VERSION = 1;

interface StoredData {
  version: number;
  opportunities: Opportunity[];
}

export type StoreResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function isOpportunity(value: unknown): value is Opportunity {
  if (!value || typeof value !== "object") return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.address === "string" &&
    typeof item.market === "string" &&
    typeof item.strategy === "string" &&
    typeof item.status === "string" &&
    typeof item.source === "string" &&
    typeof item.notes === "string" &&
    typeof item.createdAt === "string" &&
    typeof item.updatedAt === "string"
  );
}

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadOpportunities(): StoreResult<Opportunity[]> {
  const storage = getStorage();

  if (!storage) {
    return {
      ok: false,
      error: "Browser storage is unavailable.",
    };
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);

    if (!raw) {
      return { ok: true, data: [] };
    }

    const parsed = JSON.parse(raw) as StoredData;

    if (
      parsed.version !== STORAGE_VERSION ||
      !Array.isArray(parsed.opportunities) ||
      !parsed.opportunities.every(isOpportunity)
    ) {
      return {
        ok: false,
        error:
          "Stored opportunity data is invalid or uses an unsupported version. Existing data has been preserved.",
      };
    }

    return {
      ok: true,
      data: parsed.opportunities,
    };
  } catch {
    return {
      ok: false,
      error:
        "Could not read opportunity data. Existing browser data has not been modified.",
    };
  }
}

export function saveOpportunities(
  opportunities: Opportunity[],
): StoreResult<boolean> {
  const storage = getStorage();

  if (!storage) {
    return {
      ok: false,
      error: "Browser storage is unavailable.",
    };
  }

  try {
    const data: StoredData = {
      version: STORAGE_VERSION,
      opportunities,
    };

    storage.setItem(STORAGE_KEY, JSON.stringify(data));

    return { ok: true, data: true };
  } catch {
    return {
      ok: false,
      error:
        "Could not save changes. Browser storage may be full or unavailable.",
    };
  }
}
