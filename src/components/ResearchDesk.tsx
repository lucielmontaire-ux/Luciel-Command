import { useState } from "react";
import type { FormEvent } from "react";
import {
  Calculator,
  ClipboardList,
  FileSearch,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import "./ResearchDesk.css";
import ComparableResearch from "./ComparableResearch";
import type { OpportunityInput } from "../domain/opportunity";

type EvidenceStatus = "Unverified" | "Reviewed" | "Verified";
type EvidenceType =
  | "Public record"
  | "Comparable sale"
  | "Listing"
  | "Property condition"
  | "Seller information"
  | "Other";

interface Comparable {
  id: string;
  address: string;
  salePrice: number;
  saleDate: string;
  squareFeet: number | null;
  distance: number | null;
  source: string;
  url: string;
}

interface Evidence {
  id: string;
  title: string;
  type: EvidenceType;
  status: EvidenceStatus;
  source: string;
  url: string;
  notes: string;
  date: string;
}

interface ResearchRecord {
  address: string;
  market: string;
  askingPrice: number | null;
  arv: number | null;
  rehab: number | null;
  otherCosts: number | null;
  desiredMargin: number | null;
  arvPercentage: number;
  notes: string;
  comparables: Comparable[];
  evidence: Evidence[];
}

const STORAGE_KEY = "luciel-command.property-research.v1";

const EMPTY_RECORD: ResearchRecord = {
  address: "",
  market: "",
  askingPrice: null,
  arv: null,
  rehab: null,
  otherCosts: null,
  desiredMargin: null,
  arvPercentage: 60,
  notes: "",
  comparables: [],
  evidence: [],
};

function readRecord(): ResearchRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_RECORD;

    const parsed: unknown = JSON.parse(raw);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("address" in parsed) ||
      !("comparables" in parsed) ||
      !("evidence" in parsed) ||
      !Array.isArray(parsed.comparables) ||
      !Array.isArray(parsed.evidence)
    ) {
      return EMPTY_RECORD;
    }

    return { ...EMPTY_RECORD, ...parsed } as ResearchRecord;
  } catch {
    return EMPTY_RECORD;
  }
}

function amount(value: string): number | null {
  if (!value.trim()) return null;

  const parsed = Number(value.replace(/[$,]/g, ""));

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function currency(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function newId(): string {
  return crypto.randomUUID();
}

export default function ResearchDesk({
  onAddOpportunity,
}: {
  onAddOpportunity: (input: OpportunityInput) => boolean;
}) {
  const [record, setRecord] = useState<ResearchRecord>(readRecord);
  const [saved, setSaved] = useState(true);
  const [message, setMessage] = useState("");
  const [intakeUrl, setIntakeUrl] = useState("");
  const [intakeText, setIntakeText] = useState("");

  const [compForm, setCompForm] = useState({
    address: "",
    salePrice: "",
    saleDate: "",
    squareFeet: "",
    distance: "",
    source: "",
    url: "",
  });

  const [evidenceForm, setEvidenceForm] = useState({
    title: "",
    type: "Public record" as EvidenceType,
    status: "Unverified" as EvidenceStatus,
    source: "",
    url: "",
    notes: "",
  });

  function update<K extends keyof ResearchRecord>(
    key: K,
    value: ResearchRecord[K],
  ) {
    setRecord((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setMessage("");
  }

  function persist(next: ResearchRecord) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setRecord(next);
      setSaved(true);
      setMessage("Research workspace saved locally.");
    } catch {
      setMessage("Could not save. Browser storage may be unavailable.");
    }
  }

  function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    persist(record);
  }

  function capturePropertyIntake() {
    const sourceText = intakeText.trim();
    const sourceUrl = intakeUrl.trim();

    if (!sourceText && !sourceUrl) {
      setMessage("Paste listing details or enter a source URL before capturing intake.");
      return;
    }

    const evidence: Evidence = {
      id: newId(),
      title: "Property intake source capture",
      type: "Listing",
      status: "Unverified",
      source: sourceUrl || "User-provided listing text",
      url: sourceUrl,
      notes: sourceText || "Source URL captured. Review the page and verify property facts.",
      date: new Date().toISOString(),
    };

    const next: ResearchRecord = {
      ...record,
      notes: [record.notes.trim(), sourceText ? "RAW LISTING INTAKE:\\n" + sourceText : "", sourceUrl ? "LISTING SOURCE: " + sourceUrl : ""]
        .filter(Boolean)
        .join("\\n\\n"),
      evidence: [evidence, ...record.evidence],
    };

    persist(next);
    setIntakeText("");
    setIntakeUrl("");
    setMessage("Intake captured in the property profile and evidence register. Facts remain unverified.");
  }

  function addComparable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const salePrice = amount(compForm.salePrice);

    if (!compForm.address.trim() || salePrice === null) {
      setMessage("Comparable address and sale price are required.");
      return;
    }

    const comparable: Comparable = {
      id: newId(),
      address: compForm.address.trim(),
      salePrice,
      saleDate: compForm.saleDate,
      squareFeet: amount(compForm.squareFeet),
      distance: amount(compForm.distance),
      source: compForm.source.trim(),
      url: compForm.url.trim(),
    };

    const next = {
      ...record,
      comparables: [comparable, ...record.comparables],
    };

    persist(next);
    setCompForm({
      address: "",
      salePrice: "",
      saleDate: "",
      squareFeet: "",
      distance: "",
      source: "",
      url: "",
    });
  }

  function addEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!evidenceForm.title.trim() || !evidenceForm.source.trim()) {
      setMessage("Evidence title and source are required.");
      return;
    }

    const evidence: Evidence = {
      ...evidenceForm,
      id: newId(),
      title: evidenceForm.title.trim(),
      source: evidenceForm.source.trim(),
      url: evidenceForm.url.trim(),
      notes: evidenceForm.notes.trim(),
      date: new Date().toISOString(),
    };

    persist({
      ...record,
      evidence: [evidence, ...record.evidence],
    });

    setEvidenceForm({
      title: "",
      type: "Public record",
      status: "Unverified",
      source: "",
      url: "",
      notes: "",
    });
  }

  function removeComparable(id: string) {
    persist({
      ...record,
      comparables: record.comparables.filter((item) => item.id !== id),
    });
  }

  function removeEvidence(id: string) {
    persist({
      ...record,
      evidence: record.evidence.filter((item) => item.id !== id),
    });
  }

  const arv = record.arv;
  const rehab = record.rehab ?? 0;
  const otherCosts = record.otherCosts ?? 0;
  const desiredMargin = record.desiredMargin ?? 0;

  const percentageValue =
    arv === null ? null : arv * (record.arvPercentage / 100);

  const maxOffer =
    percentageValue === null
      ? null
      : percentageValue - rehab - otherCosts - desiredMargin;

  function handoffOpportunity() {
    if (!record.address.trim() || !record.market.trim()) {
      setMessage("Enter the property address and market before adding this record to Opportunities.");
      return;
    }

    const notes = [
      record.notes.trim(),
      "Created from the Research Desk. Verify all facts and underwriting assumptions.",
      `Preliminary MAO: ${currency(maxOffer)}`,
      `ARV basis: ${currency(percentageValue)} at ${record.arvPercentage}% of estimated ARV.`,
    ].filter(Boolean).join("\n\n");

    const added = onAddOpportunity({
      address: record.address.trim(),
      market: record.market.trim(),
      strategy: "Other",
      askingPrice: record.askingPrice,
      estimatedValue: record.arv,
      source: "Research Desk",
      notes,
    });

    if (!added) {
      setMessage("Opportunity could not be saved. Check the local storage warning and try again.");
      return;
    }

    persist(record);
    setMessage("Research profile saved and added to Opportunities.");
  }

  const compPrices = record.comparables.map((item) => item.salePrice);
  const averageComp =
    compPrices.length > 0
      ? compPrices.reduce((total, value) => total + value, 0) /
        compPrices.length
      : null;

  return (
    <div className="research-desk">
      <div className="page-heading research-heading">
        <div>
          <span className="eyebrow">ASSET INTELLIGENCE / EVALUATE</span>
          <h2>Property Research</h2>
          <p className="muted">
            Property facts, comparable sales, evidence and preliminary
            acquisition analysis.
          </p>
        </div>
        <div className="research-save-state">
          <span className={`status-dot ${saved ? "positive" : "neutral"}`} />
          {saved ? "SAVED LOCALLY" : "UNSAVED CHANGES"}
        </div>
      </div>

      {message && (
        <div className="research-message" role="status">
          {message}
        </div>
      )}

      <section className="panel">
        <div className="research-panel-heading">
          <div>
            <span className="eyebrow">00 / PROPERTY INTAKE</span>
            <h3>Capture a listing or deal lead</h3>
          </div>
          <FileSearch size={19} />
        </div>
        <p className="muted">
          Paste listing text and/or its source URL. This captures the original material for review; it does not claim to scrape or verify the listing.
        </p>
        <div className="research-grid">
          <label className="research-field research-wide">
            Listing or source URL
            <input
              type="url"
              value={intakeUrl}
              onChange={(event) => setIntakeUrl(event.target.value)}
              placeholder="https://..."
            />
          </label>
          <label className="research-field research-wide">
            Listing text / deal message
            <textarea
              rows={5}
              value={intakeText}
              onChange={(event) => setIntakeText(event.target.value)}
              placeholder="Paste the property description, seller message, price, condition, terms, or other deal details..."
            />
          </label>
        </div>
        <div className="research-actions">
          <button type="button" className="button primary" onClick={capturePropertyIntake}>
            <Save size={14} /> Capture property intake
          </button>
        </div>
      </section>

      <form onSubmit={saveRecord}>
        <section className="panel">
          <div className="research-panel-heading">
            <div>
              <span className="eyebrow">01 / PROPERTY PROFILE</span>
              <h3>Subject property</h3>
            </div>
            <FileSearch size={19} />
          </div>

          <div className="research-grid">
            <label className="research-field research-wide">
              Property address
              <input
                value={record.address}
                onChange={(event) => update("address", event.target.value)}
                placeholder="Street address"
              />
            </label>

            <label className="research-field">
              Market
              <input
                value={record.market}
                onChange={(event) => update("market", event.target.value)}
                placeholder="City, state, ZIP"
              />
            </label>

            <label className="research-field">
              Asking price ($)
              <input
                inputMode="decimal"
                value={record.askingPrice ?? ""}
                onChange={(event) =>
                  update("askingPrice", amount(event.target.value))
                }
                placeholder="350000"
              />
            </label>

            <label className="research-field">
              Estimated ARV ($)
              <input
                inputMode="decimal"
                value={record.arv ?? ""}
                onChange={(event) => update("arv", amount(event.target.value))}
                placeholder="400000"
              />
            </label>

            <label className="research-field">
              Rehabilitation estimate ($)
              <input
                inputMode="decimal"
                value={record.rehab ?? ""}
                onChange={(event) => update("rehab", amount(event.target.value))}
                placeholder="50000"
              />
            </label>

            <label className="research-field">
              Other transaction / holding costs ($)
              <input
                inputMode="decimal"
                value={record.otherCosts ?? ""}
                onChange={(event) =>
                  update("otherCosts", amount(event.target.value))
                }
                placeholder="10000"
              />
            </label>

            <label className="research-field">
              Desired margin / fee ($)
              <input
                inputMode="decimal"
                value={record.desiredMargin ?? ""}
                onChange={(event) =>
                  update("desiredMargin", amount(event.target.value))
                }
                placeholder="15000"
              />
            </label>
          </div>

          <label className="research-field research-notes">
            Property research notes
            <textarea
              rows={3}
              value={record.notes}
              onChange={(event) => update("notes", event.target.value)}
              placeholder="Condition, occupancy, seller context, unknowns..."
            />
          </label>

          <div className="research-actions">
            <button className="button primary" type="submit">
              <Save size={14} /> Save property profile
            </button>
          </div>
        </section>
      </form>

      <section className="panel">
        <div className="research-panel-heading">
          <div>
            <span className="eyebrow">02 / UNDERWRITING</span>
            <h3>Preliminary acquisition calculator</h3>
          </div>
          <Calculator size={19} />
        </div>

        <div className="research-grid calculator-grid">
          <label className="research-field">
            ARV percentage
            <input
              type="number"
              min="1"
              max="100"
              value={record.arvPercentage}
              onChange={(event) =>
                update(
                  "arvPercentage",
                  Math.min(100, Math.max(1, Number(event.target.value) || 1)),
                )
              }
            />
          </label>

          <div className="calculator-explanation">
            <strong>Formula</strong>
            <span>
              ARV × percentage − rehab − other costs − desired margin
            </span>
          </div>
        </div>

        <div className="calculator-results">
          <div>
            <span className="eyebrow">ARV BASIS</span>
            <strong>{currency(percentageValue)}</strong>
          </div>
          <div>
            <span className="eyebrow">PRELIMINARY MAO</span>
            <strong>{currency(maxOffer)}</strong>
          </div>
          <div>
            <span className="eyebrow">ASKING PRICE</span>
            <strong>{currency(record.askingPrice)}</strong>
          </div>
        </div>

        <p className="research-disclaimer">
          Screening estimate only. This simplified formula is not a substitute
          for IGNITE underwriting, financing analysis, verified repair bids,
          closing costs, or a property-specific exit strategy. A negative
          result means the current assumptions produce no positive offer.
        </p>
      </section>

      <ComparableResearch />

      <section className="panel">
        <div className="research-panel-heading">
          <div>
            <span className="eyebrow">03 / MARKET EVIDENCE</span>
            <h3>Comparable sales</h3>
          </div>
          <ClipboardList size={19} />
        </div>

        <div className="research-summary-row">
          <span className="muted">
            {record.comparables.length} manually recorded comparable(s)
          </span>
          <strong>
            Average recorded sale: {currency(averageComp)}
          </strong>
        </div>

        <form className="research-entry-form" onSubmit={addComparable}>
          <label className="research-field">
            Comparable address *
            <input
              required
              value={compForm.address}
              onChange={(event) =>
                setCompForm({ ...compForm, address: event.target.value })
              }
              placeholder="Comparable property"
            />
          </label>

          <div className="research-grid">
            <label className="research-field">
              Sale price ($) *
              <input
                required
                inputMode="decimal"
                value={compForm.salePrice}
                onChange={(event) =>
                  setCompForm({ ...compForm, salePrice: event.target.value })
                }
                placeholder="375000"
              />
            </label>

            <label className="research-field">
              Sale date
              <input
                type="date"
                value={compForm.saleDate}
                onChange={(event) =>
                  setCompForm({ ...compForm, saleDate: event.target.value })
                }
              />
            </label>

            <label className="research-field">
              Square feet
              <input
                inputMode="decimal"
                value={compForm.squareFeet}
                onChange={(event) =>
                  setCompForm({ ...compForm, squareFeet: event.target.value })
                }
                placeholder="1800"
              />
            </label>

            <label className="research-field">
              Distance (miles)
              <input
                inputMode="decimal"
                value={compForm.distance}
                onChange={(event) =>
                  setCompForm({ ...compForm, distance: event.target.value })
                }
                placeholder="0.5"
              />
            </label>
          </div>

          <div className="research-grid">
            <label className="research-field">
              Source name
              <input
                value={compForm.source}
                onChange={(event) =>
                  setCompForm({ ...compForm, source: event.target.value })
                }
                placeholder="County records, listing, etc."
              />
            </label>

            <label className="research-field">
              Source URL
              <input
                type="url"
                value={compForm.url}
                onChange={(event) =>
                  setCompForm({ ...compForm, url: event.target.value })
                }
                placeholder="https://..."
              />
            </label>
          </div>

          <button className="button secondary" type="submit">
            <Plus size={14} /> Add comparable
          </button>
        </form>

        {record.comparables.length === 0 ? (
          <p className="research-empty">
            No comparable sales recorded. Add sourced sales to begin your
            comparison set.
          </p>
        ) : (
          <div className="research-table-wrap">
            <table className="research-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Sale price</th>
                  <th>Date</th>
                  <th>Size</th>
                  <th>Source</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {record.comparables.map((comp) => (
                  <tr key={comp.id}>
                    <td>{comp.address}</td>
                    <td>{currency(comp.salePrice)}</td>
                    <td>{comp.saleDate || "—"}</td>
                    <td>{comp.squareFeet ?? "—"}</td>
                    <td>
                      {comp.url ? (
                        <a href={comp.url} target="_blank" rel="noreferrer">
                          {comp.source || "Open source"}
                        </a>
                      ) : (
                        comp.source || "Not supplied"
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="research-icon-button"
                        onClick={() => removeComparable(comp.id)}
                        aria-label={`Remove comparable ${comp.address}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="research-panel-heading">
          <div>
            <span className="eyebrow">04 / PROVENANCE</span>
            <h3>Evidence register</h3>
          </div>
          <ClipboardList size={19} />
        </div>

        <form className="research-entry-form" onSubmit={addEvidence}>
          <div className="research-grid">
            <label className="research-field">
              Evidence title *
              <input
                required
                value={evidenceForm.title}
                onChange={(event) =>
                  setEvidenceForm({ ...evidenceForm, title: event.target.value })
                }
                placeholder="Recorded sale, tax record, inspection..."
              />
            </label>

            <label className="research-field">
              Evidence type
              <select
                value={evidenceForm.type}
                onChange={(event) =>
                  setEvidenceForm({
                    ...evidenceForm,
                    type: event.target.value as EvidenceType,
                  })
                }
              >
                <option>Public record</option>
                <option>Comparable sale</option>
                <option>Listing</option>
                <option>Property condition</option>
                <option>Seller information</option>
                <option>Other</option>
              </select>
            </label>

            <label className="research-field">
              Verification status
              <select
                value={evidenceForm.status}
                onChange={(event) =>
                  setEvidenceForm({
                    ...evidenceForm,
                    status: event.target.value as EvidenceStatus,
                  })
                }
              >
                <option>Unverified</option>
                <option>Reviewed</option>
                <option>Verified</option>
              </select>
            </label>

            <label className="research-field">
              Source name *
              <input
                required
                value={evidenceForm.source}
                onChange={(event) =>
                  setEvidenceForm({ ...evidenceForm, source: event.target.value })
                }
                placeholder="Agency, website, contact..."
              />
            </label>

            <label className="research-field research-wide">
              Source URL
              <input
                type="url"
                value={evidenceForm.url}
                onChange={(event) =>
                  setEvidenceForm({ ...evidenceForm, url: event.target.value })
                }
                placeholder="https://..."
              />
            </label>
          </div>

          <label className="research-field research-notes">
            Evidence notes
            <textarea
              rows={2}
              value={evidenceForm.notes}
              onChange={(event) =>
                setEvidenceForm({ ...evidenceForm, notes: event.target.value })
              }
              placeholder="What does this source establish? What remains uncertain?"
            />
          </label>

          <button className="button secondary" type="submit">
            <Plus size={14} /> Add evidence
          </button>
        </form>

        {record.evidence.length === 0 ? (
          <p className="research-empty">
            No evidence registered. Keep source details with each material
            property claim.
          </p>
        ) : (
          <div className="evidence-list">
            {record.evidence.map((item) => (
              <article className="evidence-item" key={item.id}>
                <div className="evidence-item-main">
                  <strong>{item.title}</strong>
                  <span className="muted">
                    {item.type} · {item.source}
                  </span>
                  {item.notes && <p>{item.notes}</p>}
                  {item.url && (
                    <a href={item.url} target="_blank" rel="noreferrer">
                      Open source
                    </a>
                  )}
                </div>
                <div className="evidence-item-actions">
                  <span className={`evidence-status ${item.status.toLowerCase()}`}>
                    {item.status}
                  </span>
                  <button
                    type="button"
                    className="research-icon-button"
                    onClick={() => removeEvidence(item.id)}
                    aria-label={`Remove evidence ${item.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="panel research-handoff">
        <span className="eyebrow">05 / UNDERWRITING HANDOFF</span>
        <h3>IGNITE preparation</h3>
        <p className="muted">
          This workspace is an intake and evidence layer. It does not replace
          your existing IGNITE workbook or claim to synchronize with it.
        </p>

        <div className="research-handoff-grid">
          <div>
            <span>Subject property</span>
            <strong>{record.address || "Not supplied"}</strong>
          </div>
          <div>
            <span>Recorded comparables</span>
            <strong>{record.comparables.length}</strong>
          </div>
          <div>
            <span>Evidence records</span>
            <strong>{record.evidence.length}</strong>
          </div>
          <div>
            <span>Preliminary MAO</span>
            <strong>{currency(maxOffer)}</strong>
          </div>
        </div>

        <div className="research-actions">
          <button
            type="button"
            className="button primary"
            onClick={handoffOpportunity}
          >
            <Save size={14} /> Add property to Opportunities
          </button>
        </div>

        <p className="research-disclaimer">
          Handoff is not yet connected to the workbook. Verify all inputs and
          calculations in IGNITE before relying on an underwriting decision.
        </p>
      </section>
    </div>
  );
}

