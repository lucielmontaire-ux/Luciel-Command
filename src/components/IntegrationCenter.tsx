import { useCallback, useEffect, useState } from "react";
import { Activity, AlertCircle, CheckCircle2, Database, ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import "./IntegrationCenter.css";

type CrmSummary = {
  connected: boolean;
  workspaceUser: string;
  counts: { properties: number; buyers: number; dealSources: number; referrals: number };
  properties: Array<{ id: string; url: string; address: string; market: string; asking: number | null; arv: number | null; stage: string; strategies: string[]; updatedAt: string | null }>;
  partial: boolean;
  refreshedAt: string;
  access: "read-only";
};
type BridgeHealth = { online: boolean; notionConfigured: boolean; mode: string };
const CRM_URL = "https://www.notion.so/432d4edbd96d815d86a5f1da084411f1";

function money(value: number | null) {
  if (value === null) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

export default function IntegrationCenter() {
  const [health, setHealth] = useState<BridgeHealth | null>(null);
  const [summary, setSummary] = useState<CrmSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refreshHealth = useCallback(async () => {
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      if (!response.ok) throw new Error("Local integration bridge did not respond.");
      setHealth(await response.json() as BridgeHealth);
    } catch { setHealth(null); }
  }, []);

  const connectNotion = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/notion/crm/summary", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Notion connection failed.");
      setSummary(payload as CrmSummary);
      await refreshHealth();
    } catch (caught) {
      setSummary(null);
      setError(caught instanceof Error ? caught.message : "Connection failed.");
      await refreshHealth();
    } finally { setBusy(false); }
  }, [refreshHealth]);

  useEffect(() => { void refreshHealth(); }, [refreshHealth]);

  return (
    <section className="panel workspace-panel integration-center">
      <div className="workspace-panel-head"><div><span className="eyebrow">LIVE CONNECTIVITY / 04</span><h3>Notion Deal Desk CRM</h3></div><Database size={18} /></div>
      <p className="muted">Read-only connection to the existing Properties, Buyers, Deal Sources and Referrals databases. This integration never changes CRM records or schemas.</p>
      <div className="integration-status-grid">
        <div className="integration-status"><span className="eyebrow">LOCAL BRIDGE</span><strong className={health?.online ? "integration-good" : "integration-muted"}>{health?.online ? "ONLINE" : "OFFLINE"}</strong><small>{health?.online ? "127.0.0.1:4179" : "Start the local API server"}</small></div>
        <div className="integration-status"><span className="eyebrow">NOTION TOKEN</span><strong className={health?.notionConfigured ? "integration-good" : "integration-muted"}>{health?.notionConfigured ? "CONFIGURED" : "NOT CONFIGURED"}</strong><small>Stored locally, never sent to browser code</small></div>
        <div className="integration-status"><span className="eyebrow">ACCESS MODE</span><strong className="integration-good">READ ONLY</strong><small>No create, update or delete routes</small></div>
      </div>
      <div className="integration-actions">
        <button className="button primary" type="button" onClick={connectNotion} disabled={busy || !health?.online}><RefreshCw size={14} className={busy ? "integration-spin" : ""} />{busy ? "Connecting…" : "Test connection & load CRM"}</button>
        <a href={CRM_URL} target="_blank" rel="noreferrer">Open Deal Desk CRM <ExternalLink size={13} /></a>
      </div>
      {error && <div className="integration-message integration-error" role="alert"><AlertCircle size={15} /><span>{error}</span></div>}
      {summary && (
        <div className="integration-results">
          <div className="integration-message integration-success"><CheckCircle2 size={15} /><span>Connected to {summary.workspaceUser}. CRM records loaded in read-only mode.</span></div>
          <div className="integration-counts">{Object.entries(summary.counts).map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label.replace(/([A-Z])/g, " $1")}</span></div>)}</div>
          <div className="integration-property-list">
            <div className="integration-list-head"><strong>Property records</strong><span>First {summary.properties.length} shown</span></div>
            {summary.properties.length === 0 ? <p className="muted">No property records were returned by the connected CRM.</p> : summary.properties.map((item) => (
              <a className="integration-property-row" key={item.id} href={item.url} target="_blank" rel="noreferrer">
                <span><strong>{item.address || "Untitled property"}</strong><small>{[item.market, item.stage, ...item.strategies].filter(Boolean).join(" · ") || "No additional details"}</small></span>
                <span><strong>{money(item.asking)}</strong><small>ARV {money(item.arv)}</small></span><ExternalLink size={13} />
              </a>
            ))}
          </div>
          <small className="integration-refresh-note">{summary.partial ? "Partial result: pagination limit reached. " : ""}Last checked {new Date(summary.refreshedAt).toLocaleString()} · {summary.access.toUpperCase()}</small>
        </div>
      )}
      {!summary && !error && <div className="integration-message integration-neutral"><Activity size={15} /><span>{health?.online ? health.notionConfigured ? "Ready to authenticate against your Notion CRM." : "Add your Notion internal integration token to .env.local to enable the connection." : "The local integration bridge is not running yet."}</span></div>}
      <div className="integration-security"><ShieldCheck size={14} /> Credentials stay in the local Node process. This bridge exposes read-only CRM retrieval only.</div>
    </section>
  );
}
