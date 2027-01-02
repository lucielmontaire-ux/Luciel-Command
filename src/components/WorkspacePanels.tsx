import { useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, BadgeCheck, Banknote,
  Blocks, Bot, BriefcaseBusiness, Check, CircleAlert, Clipboard,
  FileText, Filter, GitBranch, Handshake, Layers3, LockKeyhole,
  Mail, MapPin, Network, Radio, ShieldCheck, Sparkles, Target,
  Users, Workflow,
} from "lucide-react";
import type { Opportunity } from "../domain/opportunity";
import IntegrationCenter from "./IntegrationCenter";

function PageIntro({ code, title, subtitle, status = "LOCAL WORKSPACE" }: { code: string; title: string; subtitle: string; status?: string }) {
  return <div className="workspace-intro"><div><span className="eyebrow">LUCIÈL COMMAND / {code}</span><h2>{title}</h2><p className="muted">{subtitle}</p></div><div className="workspace-live"><span className="status-dot positive" />{status}</div></div>;
}

function WorkspaceMetric({ icon: Icon, label, value, note }: { icon: typeof Users; label: string; value: string; note: string }) {
  return <article className="workspace-metric"><span className="workspace-metric-icon"><Icon size={16} /></span><span className="eyebrow">{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

export function InvestorNetworkWorkspace() {
  const [market, setMarket] = useState("All markets");
  const [strategy, setStrategy] = useState("All strategies");
  const [criteria, setCriteria] = useState("3+ beds · 2+ baths · 1,750+ sqft");
  const [capital, setCapital] = useState("Proof of funds required");
  const [saved, setSaved] = useState(false);
  return <div className="workspace-page">
    <PageIntro code="03 / CAPITAL & PARTNERSHIPS" title="Investor Intelligence" subtitle="Organize buyer requirements, capital fit and referral readiness. The authoritative buyer records remain in the Notion Deal Desk CRM." status="LOCAL VIEW · CRM NOT CONNECTED" />
    <div className="workspace-metrics">
      <WorkspaceMetric icon={Users} label="BUYER RECORDS" value="—" note="Awaiting CRM connection" />
      <WorkspaceMetric icon={Target} label="MATCH READINESS" value="—" note="No live criteria loaded" />
      <WorkspaceMetric icon={Banknote} label="CAPITAL VERIFIED" value="—" note="Evidence not imported" />
      <WorkspaceMetric icon={Handshake} label="OPEN INTRODUCTIONS" value="—" note="No referral data loaded" />
    </div>
    <div className="workspace-columns">
      <section className="panel workspace-panel">
        <div className="workspace-panel-head"><div><span className="eyebrow">BUYER DISCOVERY / 01</span><h3>Investor search profile</h3></div><Filter size={18} /></div>
        <p className="muted">Set a working acquisition profile to guide future matching. This is a local planning control, not a saved CRM record.</p>
        <div className="workspace-form-grid">
          <label>Target market<select value={market} onChange={e=>{setMarket(e.target.value);setSaved(false);}}><option>All markets</option><option>Arizona</option><option>Houston, TX</option><option>Austin, TX</option><option>Florida</option><option>Idaho</option></select></label>
          <label>Strategy<select value={strategy} onChange={e=>{setStrategy(e.target.value);setSaved(false);}}><option>All strategies</option><option>SFR</option><option>Co-Living</option><option>Creative Finance</option><option>Fix & Flip</option></select></label>
          <label className="workspace-span">Property criteria<input value={criteria} onChange={e=>{setCriteria(e.target.value);setSaved(false);}} /></label>
          <label className="workspace-span">Capital qualification<select value={capital} onChange={e=>{setCapital(e.target.value);setSaved(false);}}><option>Proof of funds required</option><option>Cash buyer</option><option>Private / hard money</option><option>Creative finance capable</option><option>Qualification not supplied</option></select></label>
        </div>
        <div className="workspace-actions"><span className={saved ? "workspace-confirm" : "muted"}>{saved ? "Working profile applied to this view." : "Changes remain in this session."}</span><button className="button primary" onClick={()=>setSaved(true)}>Apply profile <ArrowRight size={14}/></button></div>
      </section>
      <section className="panel workspace-panel">
        <div className="workspace-panel-head"><div><span className="eyebrow">QUALIFICATION / 02</span><h3>Investor readiness framework</h3></div><ShieldCheck size={18}/></div>
        {[
          ["Identity & contact","Confirm name, entity and preferred contact channel", "REQUIRED"],
          ["Acquisition criteria","Markets, asset type, price and condition tolerance", "REQUIRED"],
          ["Capital evidence","POF, lender letter or documented funding path", "VERIFY"],
          ["Execution history","Recent purchases, closings and operating capacity", "REVIEW"],
          ["Referral terms","Introduction consent and fee agreement", "APPROVAL"],
        ].map(([name, detail, state], i)=><div className="workspace-check-row" key={name}><span className="workspace-check-number">0{i+1}</span><div><strong>{name}</strong><small>{detail}</small></div><span className="workspace-stage">{state}</span></div>)}
      </section>
    </div>
    <section className="workspace-callout"><div className="workspace-callout-icon"><LockKeyhole size={18}/></div><div><strong>Verification boundary</strong><p>Do not treat a buyer as funded or ready to close based only on a profile or verbal statement. Funding evidence, terms and authorization must be reviewed and dated.</p></div></section>
  </div>;
}

export function ContentStudioWorkspace({ opportunities }: { opportunities: Opportunity[] }) {
  const [selected, setSelected] = useState(opportunities[0]?.id ?? "");
  const [tone, setTone] = useState("Investor brief");
  const [copied, setCopied] = useState(false);
  const item = opportunities.find(o=>o.id===selected);
  const draft = useMemo(()=> {
    if (!item) return "Select an opportunity with recorded facts to prepare a draft. Missing details should remain clearly identified rather than filled with assumptions.";
    return tone === "Investor brief"
      ? `DEAL OVERVIEW — PRELIMINARY\n\nProperty: ${item.address}\nMarket: ${item.market}\nStrategy: ${item.strategy}\nAsking price: ${item.askingPrice === null ? "Not supplied" : item.askingPrice.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})}\nEstimated value: ${item.estimatedValue === null ? "Not supplied" : item.estimatedValue.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})}\nSource: ${item.source || "Not supplied"}\nCurrent stage: ${item.status}\n\nNotes / open items:\n${item.notes || "No supporting notes supplied."}\n\nPreliminary information only. Property facts, valuation, condition, title, financing and availability require independent verification. No offer or commitment is implied.`
      : `PROPERTY INTRODUCTION — DRAFT\n\nI am reviewing a potential ${item.strategy} opportunity in ${item.market}. The property is located at ${item.address}. ${item.askingPrice === null ? "Asking price has not yet been confirmed." : `The recorded asking price is ${item.askingPrice.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})}.`} ${item.estimatedValue === null ? "An independent value estimate is still needed." : `A preliminary estimated value of ${item.estimatedValue.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})} is recorded and requires support.`}\n\nPlease let me know whether this fits your current acquisition criteria. Further details and supporting evidence will be shared once reviewed.\n\nThis is an exploratory introduction, not an offer or representation that the property is verified.`;
  },[item,tone]);
  async function copyDraft(){try{await navigator.clipboard.writeText(draft);setCopied(true);}catch{setCopied(false);}}
  return <div className="workspace-page">
    <PageIntro code="05 / INVESTOR COMMUNICATIONS" title="Content Studio" subtitle="Prepare structured, source-aware property briefs and investor introductions from existing local opportunity records." status="DRAFTING ONLY" />
    <div className="workspace-metrics">
      <WorkspaceMetric icon={FileText} label="AVAILABLE RECORDS" value={String(opportunities.length)} note="Local opportunity data" />
      <WorkspaceMetric icon={Sparkles} label="DRAFT MODE" value="ON" note="Human review required" />
      <WorkspaceMetric icon={Mail} label="PUBLISHING" value="LOCKED" note="No account connected" />
      <WorkspaceMetric icon={ShieldCheck} label="SOURCE SAFETY" value="ACTIVE" note="Unknowns stay visible" />
    </div>
    <section className="panel workspace-panel">
      <div className="workspace-panel-head"><div><span className="eyebrow">BRIEF BUILDER / 01</span><h3>Compose from a property record</h3></div><FileText size={18}/></div>
      <div className="workspace-form-grid">
        <label>Opportunity<select value={selected} onChange={e=>{setSelected(e.target.value);setCopied(false);}}><option value="">Select a local record</option>{opportunities.map(o=><option key={o.id} value={o.id}>{o.address} · {o.market}</option>)}</select></label>
        <label>Output format<select value={tone} onChange={e=>{setTone(e.target.value);setCopied(false);}}><option>Investor brief</option><option>Buyer introduction</option></select></label>
      </div>
      <div className="studio-preview-head"><span className="eyebrow">LIVE DRAFT PREVIEW</span><span className="workspace-stage">NOT SENT</span></div>
      <pre className="studio-draft">{draft}</pre>
      <div className="workspace-actions"><span className="muted">{item ? "Generated only from recorded fields. Missing facts remain marked." : "No opportunity selected."}</span><button className="button primary" onClick={copyDraft} disabled={!item}>{copied ? <><Check size={14}/> Copied</> : <><Clipboard size={14}/> Copy draft</>}</button></div>
    </section>
    <div className="workspace-callout"><div className="workspace-callout-icon"><LockKeyhole size={18}/></div><div><strong>Human review before distribution</strong><p>Generated copy is a working draft. Confirm source evidence, property availability, investor permissions, referral terms and all financial statements before sharing. Nothing is automatically published or sent.</p></div></div>
  </div>;
}

const automationSteps: Array<[string, string, string, string]> = [
  ["01","INGEST","Capture approved email, document, link or manual lead","INTAKE"],
  ["02","NORMALIZE","Extract address, market, price, facts and source","LOCAL"],
  ["03","RESEARCH","Resolve parcel and retrieve lawful public evidence","PROVIDER NEEDED"],
  ["04","UNDERWRITE","Prepare comps, assumptions and IGNITE handoff","REVIEW"],
  ["05","MATCH","Compare deal against qualified buyer criteria","CRM NEEDED"],
  ["06","APPROVE","Human reviews external communication and terms","GATE"],
];

const connectorCapabilities: Array<[typeof Mail, string, string, string]> = [
  [Mail, "Email intake", "Gmail / approved mailbox access", "NOT CONNECTED"],
  [MapPin, "Property research", "Lawful county / parcel data adapter", "NOT CONNECTED"],
  [Layers3, "Underwriting", "IGNITE workbook handoff", "MANUAL"],
  [Users, "Buyer records", "Existing Notion CRM source", "NOT CONNECTED"],
];

export function AutomationWorkspace() {
  return <div className="workspace-page">
    <PageIntro code="06 / ORCHESTRATION" title="Automation Control" subtitle="A guarded workflow map for the acquisitions operating cycle. Design visibility is active; external execution is not connected." status="BLUEPRINT · NOT RUNNING" />
    <div className="workspace-metrics">
      <WorkspaceMetric icon={Workflow} label="DEFINED STAGES" value="06" note="Acquisition lifecycle" />
      <WorkspaceMetric icon={Radio} label="LIVE TRIGGERS" value="00" note="No provider connected" />
      <WorkspaceMetric icon={Bot} label="AGENT RUNS" value="00" note="No background execution" />
      <WorkspaceMetric icon={LockKeyhole} label="APPROVAL GATES" value="01" note="External actions remain gated" />
    </div>
    <section className="panel workspace-panel">
      <div className="workspace-panel-head"><div><span className="eyebrow">PIPELINE ARCHITECTURE / 01</span><h3>Opportunity processing sequence</h3></div><GitBranch size={18}/></div>
      <div className="automation-flow">{automationSteps.map(([number,name,detail,state],i)=><div className="automation-step" key={name}><div className="automation-step-number">{number}</div><div className="automation-step-body"><div><strong>{name}</strong><span>{detail}</span></div><span className={state==="GATE"?"workspace-stage guarded":"workspace-stage"}>{state}</span></div>{i!==automationSteps.length-1&&<div className="automation-connector"><ArrowDownRight size={15}/></div>}</div>)}</div>
    </section>
    <div className="workspace-columns">
      <section className="panel workspace-panel"><div className="workspace-panel-head"><div><span className="eyebrow">CONNECTOR READINESS / 02</span><h3>Required capability layer</h3></div><Blocks size={18}/></div>
        {connectorCapabilities.map(([Icon,name,detail,state])=><div className="workspace-check-row" key={String(name)}><span className="workspace-inline-icon"><Icon size={15}/></span><div><strong>{String(name)}</strong><small>{String(detail)}</small></div><span className="workspace-stage">{String(state)}</span></div>)}
      </section>
      <section className="panel workspace-panel"><div className="workspace-panel-head"><div><span className="eyebrow">EXECUTION POLICY / 03</span><h3>Guarded operations</h3></div><ShieldCheck size={18}/></div>
        {["No offer, counter or financial term is sent automatically.","No CRM or workbook write occurs without an approved handoff.","Source, assumption and calculated values remain distinct.","External messages require a human review and send decision."].map((line,i)=><div className="workspace-policy-row" key={line}><span>{i===3?<LockKeyhole size={15}/>:<BadgeCheck size={15}/>}</span>{line}</div>)}
      </section>
    </div>
  </div>;
}

export function SystemWorkspace({ storageReady, storageError, opportunityCount }: { storageReady: boolean; storageError: string; opportunityCount: number }) {
  const checks = [
    ["Application shell","React / TypeScript / Vite","READY"],
    ["Opportunity storage",storageReady?"Browser local storage available":"Storage needs attention",storageReady?"READY":"ATTENTION"],
    ["Visual workflow canvas","React Flow · local graph state","READY"],
    ["Property research","Local capture and manual evidence register","LOCAL"],
    ["Local integration bridge","Read-only Node service on 127.0.0.1:4179","API STATUS INTEGRATION"],
    ["Notion CRM adapter","Live read-only connection after local token setup","CONNECT BELOW"],
  ];
  return <div className="workspace-page">
    <PageIntro code="07 / ENVIRONMENT & GOVERNANCE" title="System Observatory" subtitle="A transparent view of the local workstation, data boundaries and integration readiness." status="LOCAL INSTANCE" />
    <div className="workspace-metrics">
      <WorkspaceMetric icon={Activity} label="APPLICATION" value="ONLINE" note="Local browser session" />
      <WorkspaceMetric icon={BriefcaseBusiness} label="LOCAL RECORDS" value={String(opportunityCount)} note="Opportunity store" />
      <WorkspaceMetric icon={Network} label="API LAYER" value="BUILT" note="Local bridge · token required" />
      <WorkspaceMetric icon={ShieldCheck} label="CONTROL MODE" value="GUARDED" note="Human approval required" />
    </div>
    <section className="panel workspace-panel"><div className="workspace-panel-head"><div><span className="eyebrow">RUNTIME DIAGNOSTICS / 01</span><h3>Subsystem status</h3></div><Activity size={18}/></div>
      {checks.map(([name,detail,state])=><div className="system-check-row" key={name}><div><strong>{name}</strong><small>{detail}</small></div><span className={state==="READY"?"system-state ready":state==="ATTENTION"?"system-state attention":"system-state"}>{state}</span></div>)}
    </section>
    <IntegrationCenter />
    <div className="workspace-columns">
      <section className="panel workspace-panel"><div className="workspace-panel-head"><div><span className="eyebrow">DATA BOUNDARY / 02</span><h3>Where information lives</h3></div><Layers3 size={18}/></div>
        <div className="workspace-data-row"><strong>Browser local storage</strong><span>Opportunity records and canvas layout</span></div>
        <div className="workspace-data-row"><strong>Notion Deal Desk CRM</strong><span>Intended canonical property, buyer, source and referral records</span></div>
        <div className="workspace-data-row"><strong>IGNITE workbook</strong><span>Property-level underwriting calculator; no app sync yet</span></div>
        <div className="workspace-data-row"><strong>Repository</strong><span>Luciel-Command source code and build configuration</span></div>
      </section>
      <section className="panel workspace-panel"><div className="workspace-panel-head"><div><span className="eyebrow">GOVERNANCE / 03</span><h3>Operational safeguards</h3></div><LockKeyhole size={18}/></div>
        <div className="workspace-policy-row"><ShieldCheck size={15}/> Original source material must remain traceable.</div>
        <div className="workspace-policy-row"><ShieldCheck size={15}/> Unknown or untested property facts must not be promoted to verified.</div>
        <div className="workspace-policy-row"><ShieldCheck size={15}/> No silent external action or data transmission.</div>
        <div className="workspace-policy-row"><ShieldCheck size={15}/> Human approval before consequential execution.</div>
      </section>
    </div>
    {storageError && <div className="workspace-callout"><CircleAlert size={18}/><div><strong>Storage diagnostic</strong><p>{storageError}</p></div></div>}
  </div>;
}
