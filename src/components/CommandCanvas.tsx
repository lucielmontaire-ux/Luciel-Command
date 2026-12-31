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
  {
    id: "emeris",
    position: { x: 350, y: 190 },
    data: { label: "EMERIS", subtitle: "Central intelligence · coordinator", state: "active", icon: "✦" },
    type: "command",
    className: "command-node command-core",
  },
  {
    id: "intake",
    position: { x: 40, y: 45 },
    data: { label: "PROPERTY INTAKE", subtitle: "Links · documents · messages", state: "ready", icon: "↘" },
    type: "command",
    className: "command-node",
  },
  {
    id: "research",
    position: { x: 650, y: 35 },
    data: { label: "ASSET INTELLIGENCE", subtitle: "Public records · sold comps", state: "standby", icon: "⌕" },
    type: "command",
    className: "command-node",
  },
  {
    id: "underwriting",
    position: { x: 675, y: 315 },
    data: { label: "IGNITE UNDERWRITING", subtitle: "Property-level financial model", state: "standby", icon: "▥" },
    type: "command",
    className: "command-node",
  },
  {
    id: "investors",
    position: { x: 35, y: 350 },
    data: { label: "INVESTOR INTELLIGENCE", subtitle: "Buyer criteria · capital fit", state: "standby", icon: "◎" },
    type: "command",
    className: "command-node",
  },
  {
    id: "approval",
    position: { x: 355, y: 420 },
    data: { label: "APPROVAL GATE", subtitle: "Human review before action", state: "guarded", icon: "◇" },
    type: "command",
    className: "command-node command-approval",
  },
];

const initialEdges: Edge[] = [
  { id: "e-intake-emeris", source: "intake", target: "emeris", animated: true, className: "command-edge" },
  { id: "e-emeris-research", source: "emeris", target: "research", animated: true, className: "command-edge" },
  { id: "e-research-underwriting", source: "research", target: "underwriting", className: "command-edge" },
  { id: "e-investors-emeris", source: "investors", target: "emeris", className: "command-edge" },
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
    return {
      nodes: Array.isArray(parsed.nodes) ? parsed.nodes : initialNodes,
      edges: Array.isArray(parsed.edges) ? parsed.edges : initialEdges,
    };
  } catch {
    return { nodes: initialNodes, edges: initialEdges };
  }
}

const savedGraph = loadGraphState();

type WorkspaceDestination = "Research Desk" | "Investor Network" | "Opportunities";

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
          <p className="muted">A visual control surface for intelligence, tools and deal workflows.</p>
        </div>
        <div className="command-heading-status"><span className="command-live-pulse" /> LOCAL CONTROL LAYER</div>
      </div>

      <div className="command-metrics">
        <div><span>CORE</span><strong>EMERIS</strong><small>Coordinator</small></div>
        <div><span>WORKFLOW</span><strong>5 NODES</strong><small>Capability map</small></div>
        <div><span>EXECUTION</span><strong>GUARDED</strong><small>Human approval required</small></div>
        <div><span>CONNECTIONS</span><strong>{edges.length}</strong><small>Editable pathways</small></div>
      </div>

      <section className="command-canvas-frame">
        <div className="command-canvas-toolbar">
          <div><span className="command-live-pulse" /> SYSTEM MAP <span className="command-toolbar-divider">/</span> DRAG NODES · CONNECT PORTS · SELECT TO OPEN</div>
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
              if (node.id === "intake" || node.id === "research" || node.id === "underwriting") {
                onNavigate("Research Desk");
              } else if (node.id === "investors") {
                onNavigate("Investor Network");
              } else if (node.id === "approval") {
                onNavigate("Opportunities");
              }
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
