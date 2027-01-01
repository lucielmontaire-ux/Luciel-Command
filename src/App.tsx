import { useEffect, useMemo, useState } from "react";
import GlobalCommandLayer from "./components/GlobalCommandLayer";
import ResearchDesk from "./components/ResearchDesk";
import CommandCanvas from "./components/CommandCanvas";
import { InvestorNetworkWorkspace, ContentStudioWorkspace, AutomationWorkspace, SystemWorkspace } from "./components/WorkspacePanels";
import type {
  FormEvent,
  ReactNode,
} from "react";

import {
  createOpportunity,
  OPPORTUNITY_STATUSES,
} from "./domain/opportunity";

import type {
  Opportunity,
  OpportunityInput,
  OpportunityStatus,
  OpportunityStrategy,
} from "./domain/opportunity";

import {
  loadOpportunities,
  saveOpportunities,
} from "./services/opportunityStore";

type Section =
  | "Command Canvas"
  | "Overview"
  | "Opportunities"
  | "Investor Network"
  | "Research Desk"
  | "Content Studio"
  | "Automation"
  | "System";

const NAVIGATION: Section[] = [
  "Command Canvas",
  "Overview",
  "Opportunities",
  "Investor Network",
  "Research Desk",
  "Content Studio",
  "Automation",
  "System",
];

const EMPTY_FORM: OpportunityInput = {
  address: "",
  market: "",
  strategy: "SFR",
  askingPrice: null,
  estimatedValue: null,
  source: "",
  notes: "",
};

function formatCurrency(value: number | null): string {
  if (value === null) return "Not supplied";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function parseAmount(value: string): number | null {
  if (!value.trim()) return null;

  const amount = Number(value.replace(/[$,]/g, ""));

  return Number.isFinite(amount) && amount >= 0
    ? amount
    : null;
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <article className="metric-card">
      <span className="eyebrow">{label}</span>
      <strong className="metric-value">{value}</strong>
      <span className="muted">{detail}</span>
    </article>
  );
}

function App() {
  const [section, setSection] = useState<Section>("Overview");
  const [initialStorage] = useState(() => loadOpportunities());
  const [opportunities, setOpportunities] = useState<Opportunity[]>(
    () => initialStorage.ok ? initialStorage.data : [],
  );
  const [storageReady, setStorageReady] = useState(
    () => initialStorage.ok,
  );
  const [storageError, setStorageError] = useState(
    () => initialStorage.ok ? "" : initialStorage.error,
  );
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<OpportunityInput>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    function handleGlobalKeys(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (event.key === "Escape") setCommandOpen(false);
    }
    window.addEventListener("keydown", handleGlobalKeys);
    return () => window.removeEventListener("keydown", handleGlobalKeys);
  }, []);



  const activeOpportunities = useMemo(
    () => opportunities.filter(
      (item) => item.status !== "Archived",
    ),
    [opportunities],
  );

  const filteredOpportunities = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return activeOpportunities;

    return activeOpportunities.filter((item) =>
      [
        item.address,
        item.market,
        item.strategy,
        item.status,
        item.source,
      ].join(" ").toLowerCase().includes(query),
    );
  }, [activeOpportunities, search]);

  const qualifiedCount = opportunities.filter(
    (item) =>
      item.status === "Qualified" ||
      item.status === "Referred" ||
      item.status === "Under Contract",
  ).length;

  function commit(next: Opportunity[]) {
    const result = saveOpportunities(next);

    if (!result.ok) {
      setStorageError(result.error);
      return false;
    }

    setOpportunities(next);
    setStorageError("");
    return true;
  }

  function addResearchOpportunity(input: OpportunityInput): boolean {
    const next = [createOpportunity(input), ...opportunities];

    if (!commit(next)) return false;

    setSection("Opportunities");
    return true;
  }

  function submitOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (!form.address.trim() || !form.market.trim()) {
      setFormError("Property address and market are required.");
      return;
    }

    const next = [
      createOpportunity({
        ...form,
        address: form.address.trim(),
        market: form.market.trim(),
        source: form.source.trim(),
        notes: form.notes.trim(),
      }),
      ...opportunities,
    ];

    if (commit(next)) {
      setForm(EMPTY_FORM);
      setShowForm(false);
    }
  }

  function updateStatus(
    opportunity: Opportunity,
    status: OpportunityStatus,
  ) {
    const next = opportunities.map((item) =>
      item.id === opportunity.id
        ? {
            ...item,
            status,
            updatedAt: new Date().toISOString(),
          }
        : item,
    );

    commit(next);
  }

  function deleteOpportunity(id: string) {
    const next = opportunities.filter((item) => item.id !== id);
    commit(next);
  }

  function retryStorage() {
    setStorageError("");
    const result = loadOpportunities();

    if (result.ok) {
      setOpportunities(result.data);
      setStorageReady(true);
    } else {
      setStorageError(result.error);
    }
  }

  function renderPage(): ReactNode {
    if (section === "Command Canvas") return <CommandCanvas onNavigate={setSection} />;

    if (!storageReady) {
      return (
        <section className="panel storage-block">
          <span className="eyebrow">LOCAL DATA BOUNDARY</span>
          <h2>Storage requires attention</h2>
          <p>{storageError || "Loading local records..."}</p>
          <button className="button secondary" onClick={retryStorage}>
            Retry storage access
          </button>
          <p className="muted">
            No existing stored opportunity data has been intentionally
            overwritten.
          </p>
        </section>
      );
    }

    if (section === "Overview") {
      return (
        <>
          <div className="page-heading">
            <div>
              <span className="eyebrow">OPERATING OVERVIEW</span>
              <h2>Command Center</h2>
              <p className="muted">
                Your local opportunity workspace and operating baseline.
              </p>
            </div>
            <button
              className="button primary"
              onClick={() => {
                setSection("Opportunities");
                setShowForm(true);
              }}
            >
              <span>ï¼‹</span> New opportunity
            </button>
          </div>

          <div className="metric-grid">
            <MetricCard
              label="Active opportunities"
              value={activeOpportunities.length}
              detail="Local workspace records"
            />
            <MetricCard
              label="Qualified pipeline"
              value={qualifiedCount}
              detail="Qualified, referred or contracted"
            />
            <MetricCard
              label="Under contract"
              value={opportunities.filter(
                (item) => item.status === "Under Contract",
              ).length}
              detail="Requires human oversight"
            />
            <MetricCard
              label="Closed"
              value={opportunities.filter(
                (item) => item.status === "Closed",
              ).length}
              detail="Recorded outcomes"
            />
          </div>

          <section className="panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">OPERATING SEQUENCE</span>
                <h3>Deal lifecycle</h3>
              </div>
            </div>

            <div className="lifecycle">
              {[
                ["01", "DISCOVER", "Identify opportunities"],
                ["02", "EVALUATE", "Review facts and numbers"],
                ["03", "STRUCTURE", "Determine viable terms"],
                ["04", "ACQUIRE", "Coordinate approved execution"],
                ["05", "EXIT", "Track outcome and closeout"],
              ].map(([number, name, detail]) => (
                <div className="lifecycle-step" key={number}>
                  <span className="step-number">{number}</span>
                  <strong>{name}</strong>
                  <span className="muted">{detail}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">RECENT ACTIVITY</span>
                <h3>Opportunity records</h3>
              </div>
              <button
                className="text-button"
                onClick={() => setSection("Opportunities")}
              >
                View all â†’
              </button>
            </div>

            {activeOpportunities.length === 0 ? (
              <div className="empty-state">
                <strong>Your opportunity workspace is ready.</strong>
                <p className="muted">
                  Add the first property to begin building your local pipeline.
                </p>
              </div>
            ) : (
              <OpportunityList
                items={activeOpportunities.slice(0, 5)}
                onStatus={updateStatus}
                onDelete={deleteOpportunity}
              />
            )}
          </section>
        </>
      );
    }

    if (section === "Opportunities") {
      return (
        <>
          <div className="page-heading">
            <div>
              <span className="eyebrow">DISCOVER / EVALUATE</span>
              <h2>Opportunities</h2>
              <p className="muted">
                Local opportunity staging. Not a replacement for the
                authoritative Notion Deal Desk CRM.
              </p>
            </div>
            <button
              className="button primary"
              onClick={() => setShowForm(true)}
            >
              ï¼‹ Add opportunity
            </button>
          </div>

          <section className="panel">
            <div className="search-bar">
              <span aria-hidden="true">âŒ•</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search address, market, strategy, source or status..."
                aria-label="Search opportunities"
              />
            </div>

            <OpportunityList
              items={filteredOpportunities}
              onStatus={updateStatus}
              onDelete={deleteOpportunity}
            />
          </section>
        </>
      );
    }

    if (section === "Research Desk") {
      return <ResearchDesk onAddOpportunity={addResearchOpportunity} />;
    }
    if (section === "Investor Network") return <InvestorNetworkWorkspace />;
    if (section === "Content Studio") return <ContentStudioWorkspace opportunities={activeOpportunities} />;
    if (section === "Automation") return <AutomationWorkspace />;
    if (section === "System") return <SystemWorkspace storageReady={storageReady} storageError={storageError} opportunityCount={activeOpportunities.length} />;
    const descriptions: Record<Section, string> = {
      "Command Canvas": "",
      Overview: "",
      Opportunities: "",
      "Investor Network":
        "Investor matching and referral coordination will use the existing Deal Desk Buyers database as its authoritative source.",
      "Research Desk":
        "A workspace for market research, asset intelligence, source verification and opportunity analysis.",
      "Content Studio":
        "A workspace for investor-facing content, deal summaries and approved publishing preparation.",
      Automation:
        "Workflow design and execution controls. No external automation is currently connected.",
      System:
        "Application configuration, local data status, integrations and operating controls.",
    };

    return (
      <>
        <div className="page-heading">
          <div>
            <span className="eyebrow">LUCIÃˆL COMMAND</span>
            <h2>{section}</h2>
            <p className="muted">{descriptions[section]}</p>
          </div>
        </div>

        <section className="panel">
          <span className="eyebrow">FOUNDATION STATUS</span>
          <h3>{section} workspace</h3>
          <p className="muted">
            This workspace is reserved in the application architecture.
            Its operational functions will be implemented in subsequent
            construction milestones.
          </p>
          <div className="status-line">
            <span className="status-dot neutral" />
            <span>Not yet connected or operational</span>
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">L</div>
          <div>
            <strong>LUCIÃˆL</strong>
            <span>IGNITE · EMERIS INQUILINE</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav aria-label="Main navigation">
          {NAVIGATION.map((item, index) => (
            <button
              key={item}
              className={`nav-item ${section === item ? "active" : ""}`}
              onClick={() => {
                setSection(item);
                setMobileMenu(false);
              }}
            >
              <span className="nav-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot positive" />
          <div>
            <strong>LOCAL APPLICATION</strong>
            <span>Foundation milestone</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            â˜°
          </button>

          <div className="breadcrumb">
            LUCIÃˆL <span>/</span> {section.toUpperCase()}
          </div>

          <button className="global-command-trigger" onClick={() => setCommandOpen(true)} aria-label="Open universal command interface" title="Open commands (Ctrl or Cmd + K)"><span aria-hidden="true">✧</span> <span>COMMAND</span> <kbd>CTRL K</kbd></button>

          <div className="topbar-status">
            <span className="status-dot positive" />
            <span>TYPE II · LOCAL SESSION</span>
          </div>
        </header>

        <div className="content">
          {storageError && storageReady && (
            <div className="notice error-notice" role="alert">
              <strong>Storage warning:</strong> {storageError}
            </div>
          )}

          <div key={section} className="page-transition" data-workspace={section.toLowerCase().replaceAll(" ", "-")}><div className="page-scene-label"><span className="scene-orbit-mark">✧</span><span>IGNITE / EMERIS INQUILINE</span><i /> <strong>{section.toUpperCase()}</strong><small>TYPE II VIEW</small></div>{renderPage()}</div>
        </div>

        <footer className="app-footer">
          <span>IGNITE · EMERIS INQUILINE TYPE II</span>
          <span>UNIFIED OPERATING ENVIRONMENT · LOCAL SESSION</span>
        </footer>
      </main>

      <GlobalCommandLayer
        open={commandOpen}
        activeSection={section}
        onClose={() => setCommandOpen(false)}
        onNavigate={setSection}
        onNewOpportunity={() => { setSection("Opportunities"); setShowForm(true); }}
        onSearch={(query) => { setSearch(query); setSection("Opportunities"); }}
      />

      {showForm && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
              setFormError("");
            }
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="opportunity-modal-title"
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">NEW RECORD</span>
                <h2 id="opportunity-modal-title">Opportunity intake</h2>
              </div>
              <button
                className="close-button"
                onClick={() => {
                  setShowForm(false);
                  setFormError("");
                }}
                aria-label="Close opportunity form"
              >
                Ã—
              </button>
            </div>

            <form onSubmit={submitOpportunity}>
              <label>
                Property address *
                <input
                  value={form.address}
                  onChange={(event) =>
                    setForm({ ...form, address: event.target.value })
                  }
                  placeholder="Street address"
                  required
                />
              </label>

              <label>
                Market *
                <input
                  value={form.market}
                  onChange={(event) =>
                    setForm({ ...form, market: event.target.value })
                  }
                  placeholder="City, state"
                  required
                />
              </label>

              <div className="form-grid">
                <label>
                  Strategy
                  <select
                    value={form.strategy}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        strategy: event.target.value as OpportunityStrategy,
                      })
                    }
                  >
                    <option value="SFR">SFR</option>
                    <option value="Co-Living">Co-Living</option>
                    <option value="Creative Finance">Creative Finance</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label>
                  Asking price
                  <input
                    inputMode="decimal"
                    placeholder="e.g. 350000"
                    onChange={(event) =>
                      setForm({
                        ...form,
                        askingPrice: parseAmount(event.target.value),
                      })
                    }
                  />
                </label>

                <label>
                  Estimated value
                  <input
                    inputMode="decimal"
                    placeholder="e.g. 400000"
                    onChange={(event) =>
                      setForm({
                        ...form,
                        estimatedValue: parseAmount(event.target.value),
                      })
                    }
                  />
                </label>

                <label>
                  Lead source
                  <input
                    value={form.source}
                    onChange={(event) =>
                      setForm({ ...form, source: event.target.value })
                    }
                    placeholder="Source or contact"
                  />
                </label>
              </div>

              <label>
                Additional notes
                <textarea
                  rows={4}
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                  placeholder="Property facts, seller context, terms or unknowns..."
                />
              </label>

              {formError && (
                <p className="form-error" role="alert">{formError}</p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button primary">
                  Save opportunity
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function OpportunityList({
  items,
  onStatus,
  onDelete,
}: {
  items: Opportunity[];
  onStatus: (item: Opportunity, status: OpportunityStatus) => void;
  onDelete: (id: string) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="empty-state">
        <strong>No matching opportunities</strong>
        <p className="muted">
          Add an opportunity or adjust your search.
        </p>
      </div>
    );
  }

  return (
    <div className="opportunity-list">
      {items.map((item) => (
        <article className="opportunity-row" key={item.id}>
          <div className="opportunity-main">
            <strong>{item.address}</strong>
            <span className="muted">{item.market}</span>
            <div className="opportunity-tags">
              <span className="tag">{item.strategy}</span>
              {item.source && <span className="tag">{item.source}</span>}
            </div>
          </div>

          <div className="opportunity-financial">
            <span className="eyebrow">ASKING PRICE</span>
            <strong>{formatCurrency(item.askingPrice)}</strong>
          </div>

          <div className="opportunity-controls">
            <label className="sr-only" htmlFor={`status-${item.id}`}>
              Opportunity status
            </label>
            <select
              id={`status-${item.id}`}
              value={item.status}
              onChange={(event) =>
                onStatus(item, event.target.value as OpportunityStatus)
              }
            >
              {OPPORTUNITY_STATUSES.map((status) => (
                <option value={status} key={status}>{status}</option>
              ))}
            </select>

            <button
              className="delete-button"
              onClick={() => {
                if (
                  window.confirm(
                    `Delete the local record for ${item.address}?`,
                  )
                ) {
                  onDelete(item.id);
                }
              }}
              aria-label={`Delete ${item.address}`}
              title="Delete local record"
            >
              Ã—
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

export default App;

