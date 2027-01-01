import { useEffect, useRef, useState, type ReactNode } from "react";
import { Activity, ArrowUpRight, AudioLines, Bot, Command, Orbit, Sparkles } from "lucide-react";

export type SpatialSection =
  | "Command Canvas"
  | "Overview"
  | "Opportunities"
  | "Investor Network"
  | "Research Desk"
  | "Content Studio"
  | "Automation"
  | "System";

const destinations: Array<{ name: SpatialSection; code: string; tint: string }> = [
  { name: "Overview", code: "01", tint: "gold" },
  { name: "Command Canvas", code: "02", tint: "cyan" },
  { name: "Opportunities", code: "03", tint: "mint" },
  { name: "Research Desk", code: "04", tint: "blue" },
  { name: "Investor Network", code: "05", tint: "violet" },
  { name: "Content Studio", code: "06", tint: "rose" },
  { name: "Automation", code: "07", tint: "amber" },
  { name: "System", code: "08", tint: "slate" },
];

export default function SpatialCommandShell({
  section,
  onNavigate,
  onOpenCommand,
  children,
}: {
  section: SpatialSection;
  onNavigate: (section: SpatialSection) => void;
  onOpenCommand: () => void;
  children: ReactNode;
}) {
  const [coreOpen, setCoreOpen] = useState(false);
  const wheelDelta = useRef(0);
  const wheelLock = useRef(false);
  const activeDestination = destinations.findIndex((item) => item.name === section);

  useEffect(() => {
    const active = document.querySelector<HTMLElement>(".orbital-destination.active");
    active?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [section]);

  function rotateOrbit(direction: number) {
    const nextIndex = (activeDestination + direction + destinations.length) % destinations.length;
    onNavigate(destinations[nextIndex].name);
  }

  function handleOrbitWheel(event: React.WheelEvent<HTMLElement>) {
    event.preventDefault();
    if (wheelLock.current) return;
    wheelDelta.current += Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (Math.abs(wheelDelta.current) < 48) return;
    const direction = wheelDelta.current > 0 ? 1 : -1;
    wheelDelta.current = 0;
    wheelLock.current = true;
    rotateOrbit(direction);
    window.setTimeout(() => { wheelLock.current = false; }, 460);
  }

  return (
    <div className="ignite-universe">
      <header className="universe-header">
        <div className="universe-brand">
          <div className="universe-brand-symbol"><Orbit size={20} strokeWidth={1.3} /></div>
          <div><strong>LUCIÈL</strong><span>IGNITE · EMERIS INQUILINE <i>TYPE II</i></span></div>
        </div>

        <div className="universe-core-anchor">
          <button className={`universe-core-trigger ${coreOpen ? "is-open" : ""}`} onClick={() => setCoreOpen((value) => !value)} aria-expanded={coreOpen} aria-label="Open primary intelligence core">
            <span className="universe-core-aura" />
            <span className="universe-core-orb"><Sparkles size={21} strokeWidth={1.2} /></span>
            <span className="universe-core-copy"><small>PRIMARY INTELLIGENCE</small><strong>CHATGPT <i>·</i> EMERIS</strong></span>
            <span className="universe-core-state"><i /> CORE INTERFACE</span>
          </button>
          {coreOpen && (
            <section className="universe-core-popover">
              <div className="core-popover-heading"><span className="core-popover-icon"><Bot size={17}/></span><div><small>PRIMARY INTELLIGENCE</small><strong>ChatGPT × Emeris Inquiline</strong></div></div>
              <p>This workstation is being shaped around ChatGPT as its primary reasoning interface. The local app does not yet have a model/API bridge, so no live assistant response or agent execution is being simulated.</p>
              <div className="core-connection-state"><span><Activity size={13}/> Interface foundation</span><b>ACTIVE</b></div>
              <div className="core-connection-state"><span><AudioLines size={13}/> Model connection</span><b className="pending">NOT CONNECTED</b></div>
              <button className="core-command-link" onClick={() => { setCoreOpen(false); onOpenCommand(); }}>OPEN COMMAND PALETTE <ArrowUpRight size={13}/></button>
            </section>
          )}
        </div>

        <div className="universe-header-actions">
          <span className="universe-session"><i /> LOCAL SESSION</span>
          <button className="universe-command-button" onClick={onOpenCommand}><Command size={14}/> <span>COMMAND</span><kbd>CTRL K</kbd></button>
        </div>
      </header>

      <nav
        className="orbital-navigation"
        aria-label="Orbital workspace navigation"
        onWheel={handleOrbitWheel}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            rotateOrbit(1);
          } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            event.preventDefault();
            rotateOrbit(-1);
          }
        }}
        tabIndex={0}
      >
        <div className="orbital-track" aria-hidden="true"><span/><span/><span/></div>
        <span className="orbit-scroll-hint">SCROLL TO ROTATE <i>↕</i></span>
        {destinations.map((item, index) => {
          const rawOffset = index - activeDestination;
          const orbitOffset = ((rawOffset + destinations.length / 2 + destinations.length) % destinations.length) - destinations.length / 2;
          return (
          <button key={item.name} className={`orbital-destination tint-${item.tint} ${section === item.name ? "active" : ""}`} data-sector={item.code} data-orbit-offset={orbitOffset} style={{ "--orbit-offset": orbitOffset } as React.CSSProperties} onClick={() => onNavigate(item.name)} aria-current={section === item.name ? "page" : undefined}>
            <span className="orbital-dot"><i /></span>
            <span className="orbital-destination-copy"><small>{item.code}</small><strong>{item.name}</strong></span>
            {section === item.name && <span className="orbital-active-marker">IN VIEW</span>}
          </button>
          );
        })}
      </nav>

      <main className="universe-stage">
        <div className="universe-stage-atmosphere" aria-hidden="true"><i/><i/><i/></div>
        <div className="universe-stage-meta"><span><i/> SPATIAL WORKSPACE</span><span>SECTOR {destinations.find((item) => item.name === section)?.code ?? "01"} <b>/</b> {section.toUpperCase()}</span><span>CAMERA LINKED</span></div>
        <div className="universe-content" key={section} data-sector={section.toLowerCase().replaceAll(" ", "-")}>{children}</div>
      </main>

      <footer className="universe-footer">
        <span><span className="footer-orbit-mark">◉</span> IGNITE · EMERIS INQUILINE TYPE II</span>
        <span>ONE CONTINUOUS OPERATING ENVIRONMENT <i/> {section.toUpperCase()}</span>
        <span>HUMAN APPROVAL BOUNDARY <b>●</b></span>
      </footer>
    </div>
  );
}
