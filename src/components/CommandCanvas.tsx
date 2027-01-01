import { useCallback, useEffect } from "react";
import {
  addEdge,
  Background,
  Controls,
  Handle,
  MiniMap,
  Panel,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "./CommandCanvas.css";

const initialNodes: Node[] = [
  { id: "emeris", position: { x: 500, y: 285 }, data: { label: "EMERIS INQUILINE", subtitle: "Central intelligence · orchestration", state: "active", icon: "✧" }, type: "command", className: "command-node command-core" },
  { id: "intake", position: { x: 80, y: 65 }, data: { label: "OPPORTUNITY INTAKE", subtitle: "Property leads · documents · links", state: "ready", icon: "↘" }, type: "command", className: "command-node command-node-intake" },
  { id: "research", position: { x: 440, y: 25 }, data: { label: "ASSET INTELLIGENCE", subtitle: "Evidence · sold comps · market", state: "standby", icon: "⌕" }, type: "command", className: "command-node command-node-research" },
  { id: "underwriting", position: { x: 850, y: 75 }, data: { label: "IGNITE UNDERWRITING", subtitle: "Deal math · finance structures", state: "standby", icon: "▥" }, type: "command", className: "command-node command-node-ignite" },
  { id: "investors", position: { x: 80, y: 340 }, data: { label: "INVESTOR INTELLIGENCE", subtitle: "Buyer criteria · qualification", state: "standby", icon: "◎" }, type: "command", className: "command-node command-node-investor" },
  { id: "matching", position: { x: 440, y: 500 }, data: { label: "DEAL MATCHING", subtitle: "Property-to-buyer fit analysis", state: "standby", icon: "⟷" }, type: "command", className: "command-node command-node-match" },
  { id: "communications", position: { x: 850, y: 350 }, data: { label: "COMMUNICATIONS", subtitle: "Message review · draft preparation", state: "standby", icon: "✉" }, type: "command", className: "command-node command-node-comms" },
  { id: "followup", position: { x: 80, y: 620 }, data: { label: "FOLLOW-UP OPERATIONS", subtitle: "Next actions · milestone tracking", state: "standby", icon: "◷" }, type: "command", className: "command-node command-node-followup" },
  { id: "capital", position: { x: 850, y: 620 }, data: { label: "CAPITAL & REFERRALS", subtitle: "Introductions · fee outcomes", state: "standby", icon: "◇" }, type: "command", className: "command-node command-node-capital" },
  { id: "approval", position: { x: 500, y: 760 }, data: { label: "APPROVAL GATE", subtitle: "Human review before external action", state: "guarded", icon: "⬡" }, type: "command", className: "command-node command-approval" },
];

const initialEdges: Edge[] = [
  { id: "e-intake-emeris", source: "intake", target: "emeris", animated: true, className: "command-edge command-edge-cyan" },
  { id: "e-emeris-research", source: "emeris", target: "research", animated: true, className: "command-edge command-edge-blue" },
  { id: "e-research-underwriting", source: "research", target: "underwriting", animated: true, className: "command-edge command-edge-violet" },
  { id: "e-investors-emeris", source: "investors", target: "emeris", animated: true, className: "command-edge command-edge-mint" },
  { id: "e-emeris-matching", source: "emeris", target: "matching", animated: true, className: "command-edge command-edge-blue" },
  { id: "e-matching-investors", source: "matching", target: "investors", className: "command-edge command-edge-rose" },
  { id: "e-emeris-comms", source: "emeris", target: "communications", animated: true, className: "command-edge command-edge-amber" },
  { id: "e-comms-followup", source: "communications", target: "followup", className: "command-edge command-edge-mint" },
  { id: "e-followup-capital", source: "followup", target: "capital", className: "command-edge" },
  { id: "e-emeris-approval", source: "emeris", target: "approval", animated: true, className: "command-edge command-edge-guarded" },
];

function CommandNode({ data }: { data: { label: string; subtitle: string; state: string; icon: string } }) {
  return (
    <div className={`command-node-inner state-${data.state}`}>
      <Handle type="target" position={Position.Top} id="target-top" />
      <Handle type="source" position={Position.Top} id="source-top" />
      <Handle type="target" position={Position.Right} id="target-right" />
      <Handle type="source" position={Position.Right} id="source-right" />
      <Handle type="target" position={Position.Bottom} id="target-bottom" />
      <Handle type="source" position={Position.Bottom} id="source-bottom" />
      <Handle type="target" position={Position.Left} id="target-left" />
      <Handle type="source" position={Position.Left} id="source-left" />
      <div className="command-node-top">
        <span className="command-node-icon">{data.icon}</span>
        <span className="command-node-indicator" />
      </div>
      <strong>{data.label}</strong>
      <span>{data.subtitle}</span>
      <div className="command-node-state">{data.state === "active" ? "COORDINATING" : data.state === "guarded" ? "HUMAN GATE" : data.state.toUpperCase()}</div>
    </div>
  );
}

const nodeTypes = { command: CommandNode };
const GRAPH_STORAGE_KEY = "luciel-command-canvas-v1";

function loadGraphState(): { nodes: Node[]; edges: Edge[] } {
  if (typeof window === "undefined") return { nodes: initialNodes, edges: initialEdges };

  try {
    const saved = window.localStorage.getItem(GRAPH_STORAGE_KEY);
    if (!saved) return { nodes: initialNodes, edges: initialEdges };

    const parsed = JSON.parse(saved) as { nodes?: Node[]; edges?: Edge[] };
    const savedNodes = Array.isArray(parsed.nodes) ? parsed.nodes : [];
    const savedEdges = Array.isArray(parsed.edges) ? parsed.edges : [];
    const savedNodeIds = new Set(savedNodes.map((node) => node.id));
    const savedEdgeIds = new Set(savedEdges.map((edge) => edge.id));
    const defaultsById = new Map(initialNodes.map((node) => [node.id, node]));
    return {
      // Preserve user positions and custom graph state while refreshing known agent identity.
      nodes: [
        ...savedNodes.map((node) => {
          const defaults = defaultsById.get(node.id);
          return defaults
            ? { ...node, data: defaults.data, type: defaults.type, className: defaults.className }
            : node;
        }),
        ...initialNodes.filter((node) => !savedNodeIds.has(node.id)),
      ],
      edges: [
        ...savedEdges.map((edge) => {
          const defaults = initialEdges.find((item) => item.id === edge.id);
          return defaults ? { ...edge, className: defaults.className, animated: defaults.animated } : edge;
        }),
        ...initialEdges.filter((edge) => !savedEdgeIds.has(edge.id)),
      ],
    };
  } catch {
    return { nodes: initialNodes, edges: initialEdges };
  }
}

const savedGraph = loadGraphState();

type WorkspaceDestination = "Research Desk" | "Investor Network" | "Opportunities" | "Content Studio" | "Automation";

export default function CommandCanvas({
  onNavigate,
}: {
  onNavigate: (section: WorkspaceDestination) => void;
}) {
  const [nodes, , onNodesChange] = useNodesState(savedGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(savedGraph.edges);

  useEffect(() => {
    try {
      window.localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify({ nodes, edges }));
    } catch {
      // Keep the canvas usable if browser storage is unavailable or full.
    }
  }, [nodes, edges]);
  const onConnect = useCallback(
    (connection: Connection) => setEdges((current) => addEdge({ ...connection, animated: true }, current)),
    [setEdges],
  );

  return (
    <div className="command-environment">
      <div className="command-heading">
        <div>
          <span className="eyebrow">EMERIS COMMAND ENVIRONMENT / 01</span>
          <h2>Command Canvas</h2>
          <p className="muted">Emeris Inquiline coordinates the intelligence network. Select an agent to open its operating workspace.</p>
        </div>
        <div className="command-heading-status"><span className="command-live-pulse" /> LOCAL CONTROL LAYER</div>
      </div>

      <div className="command-metrics">
        <div><span>CORE</span><strong>EMERIS INQUILINE</strong><small>AI orchestrator</small></div>
        <div><span>WORKFLOW</span><strong>10 NODES</strong><small>Agent & control map</small></div>
        <div><span>EXECUTION</span><strong>GUARDED</strong><small>Human approval required</small></div>
        <div><span>CONNECTIONS</span><strong>{edges.length}</strong><small>Editable pathways</small></div>
      </div>

      <section className="command-canvas-frame">
        <div className="command-canvas-toolbar">
          <div><span className="command-live-pulse" /> SYSTEM MAP <span className="command-toolbar-divider">/</span> DRAG NODES · CONNECT PORTS · SELECT AN AGENT</div>
          <span>WORKSPACE GRAPH · AUTO-SAVED LOCALLY</span>
        </div>
        <div className="command-flow">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => {
              const destinations: Record<string, WorkspaceDestination> = {
                intake: "Opportunities",
                research: "Research Desk",
                underwriting: "Research Desk",
                investors: "Investor Network",
                matching: "Investor Network",
                communications: "Content Studio",
                followup: "Automation",
                capital: "Investor Network",
                approval: "Opportunities",
              };
              const destination = destinations[node.id];
              if (destination) onNavigate(destination);
            }}
            fitView
            fitViewOptions={{ padding: 0.18 }}
            minZoom={0.35}
            maxZoom={1.5}
            defaultEdgeOptions={{ type: "smoothstep" }}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#24404a" gap={24} size={1} />
            <Controls position="bottom-left" showInteractive={false} />
            <MiniMap position="bottom-right" pannable zoomable nodeColor={(node) => node.id === "emeris" ? "#62d8d1" : node.id === "approval" ? "#d2ad74" : "#557e91"} maskColor="rgba(5, 12, 18, .72)" />
            <Panel position="top-right" className="command-canvas-hint">EDITABLE GRAPH <span>·</span> NO LIVE ACTIONS</Panel>
          </ReactFlow>
        </div>
      </section>

      <div className="command-lower-grid">
        <section className="command-info-panel">
          <div className="command-section-title"><span className="eyebrow">OPERATING MODEL</span><strong>Two connected surfaces</strong></div>
          <div className="command-surface-row"><span className="command-surface-index">01</span><div><strong>Command Canvas</strong><p>Configure capabilities, direct work and inspect flow.</p></div><span className="command-surface-state">ACTIVE VIEW</span></div>
          <div className="command-surface-row"><span className="command-surface-index">02</span><div><strong>Operations Desk</strong><p>Execute intake, verification, underwriting and deal progression.</p></div><span className="command-surface-state">OPPORTUNITIES</span></div>
        </section>
        <section className="command-info-panel">
          <div className="command-section-title"><span className="eyebrow">TRUST & CONTROL</span><strong>Approval boundaries</strong></div>
          <div className="command-guard-row"><span className="command-guard-icon">◇</span><p>Connections and layout changes stay local to this canvas.</p></div>
          <div className="command-guard-row"><span className="command-guard-icon">⌁</span><p>No messages, offers, financial changes or CRM writes are triggered by graph interactions.</p></div>
          <div className="command-guard-row"><span className="command-guard-icon">✓</span><p>External actions remain behind explicit human approval.</p></div>
        </section>
      </div>
    </div>
  );
}
