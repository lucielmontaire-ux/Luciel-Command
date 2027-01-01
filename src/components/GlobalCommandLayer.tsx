import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Command, Compass, Search, Sparkles, Plus, Workflow, Users, Settings2, LayoutDashboard, Building2, ScanSearch, FileText } from "lucide-react";

type Section = "Command Canvas" | "Overview" | "Opportunities" | "Investor Network" | "Research Desk" | "Content Studio" | "Automation" | "System";

const destinations: Array<{ name: Section; description: string; icon: typeof Compass }> = [
  { name: "Command Canvas", description: "Visual workflow and capability map", icon: Workflow },
  { name: "Overview", description: "Pipeline pulse and operating overview", icon: LayoutDashboard },
  { name: "Opportunities", description: "Property records and deal progression", icon: Building2 },
  { name: "Investor Network", description: "Buyer intelligence and relationships", icon: Users },
  { name: "Research Desk", description: "Property evidence and underwriting", icon: ScanSearch },
  { name: "Content Studio", description: "Investor briefs and buyer introductions", icon: FileText },
  { name: "Automation", description: "Workflow orchestration and approvals", icon: Sparkles },
  { name: "System", description: "Integrations, runtime and safeguards", icon: Settings2 },
];

export default function GlobalCommandLayer({
  open, activeSection, onClose, onNavigate, onNewOpportunity, onSearch,
}: {
  open: boolean;
  activeSection: Section;
  onClose: () => void;
  onNavigate: (section: Section) => void;
  onNewOpportunity: () => void;
  onSearch: (query: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = destinations
      .filter((item) => !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q))
      .map((item) => ({ id: item.name, label: item.name, detail: item.description, icon: item.icon, run: () => onNavigate(item.name) }));
    const actions = [
      { id: "new-opportunity", label: "Create new opportunity", detail: "Open property intake", icon: Plus, run: onNewOpportunity },
      { id: "search-opportunities", label: q ? `Search opportunities for “${query.trim()}”` : "Search opportunities", detail: "Search local property records", icon: Search, run: () => onSearch(query.trim()) },
    ];
    return [...actions.filter((item) => !q || item.label.toLowerCase().includes(q) || item.detail.toLowerCase().includes(q)), ...pages];
  }, [query, onNavigate, onNewOpportunity, onSearch]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelected(0);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  useEffect(() => {
    setSelected((current) => Math.min(current, Math.max(0, commands.length - 1)));
  }, [commands.length]);

  if (!open) return null;

  function runSelected() {
    const command = commands[selected];
    if (command) {
      command.run();
      onClose();
    }
  }

  return (
    <div className="global-command-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="global-command-panel" role="dialog" aria-modal="true" aria-labelledby="global-command-title">
        <div className="global-command-topline">
          <span className="global-command-mark"><Sparkles size={15} /></span>
          <div><span className="eyebrow">IGNITE / EMERIS INQUILINE · TYPE II</span><h2 id="global-command-title">Universal navigation</h2></div>
          <span className="global-command-live"><i /> LOCAL COMMANDS</span>
        </div>
        <div className="global-command-search">
          <Search size={18} />
          <input ref={inputRef} value={query} onChange={(event) => { setQuery(event.target.value); setSelected(0); }} placeholder="Navigate, search records, or launch an action…" aria-label="Search global commands"
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") { event.preventDefault(); setSelected((current) => Math.min(current + 1, commands.length - 1)); }
              if (event.key === "ArrowUp") { event.preventDefault(); setSelected((current) => Math.max(current - 1, 0)); }
              if (event.key === "Enter") { event.preventDefault(); runSelected(); }
              if (event.key === "Escape") onClose();
            }} />
          <kbd>ESC</kbd>
        </div>
        <div className="global-command-context"><span>ACTIVE WORKSPACE</span><strong>{activeSection}</strong><span className="global-command-context-divider" /><span>{commands.length} COMMANDS AVAILABLE</span></div>
        <div className="global-command-list">
          {commands.length ? commands.map((item, index) => {
            const Icon = item.icon;
            return <button key={item.id} className={`global-command-item ${selected === index ? "selected" : ""}`} onMouseEnter={() => setSelected(index)} onClick={() => { item.run(); onClose(); }}>
              <span className="global-command-item-icon"><Icon size={16} /></span>
              <span className="global-command-item-copy"><strong>{item.label}</strong><small>{item.detail}</small></span>
              {index === selected ? <kbd>↵</kbd> : <ArrowUpRight size={14} />}
            </button>;
          }) : <div className="global-command-empty">No matching command. Try a workspace name or search term.</div>}
        </div>
        <div className="global-command-footer"><span><Command size={12} /> K <span>OPEN ANYWHERE</span></span><span>LOCAL ACTIONS ONLY · EXTERNAL EXECUTION NOT ENABLED</span></div>
      </section>
    </div>
  );
}
