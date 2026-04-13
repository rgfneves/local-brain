import { useState, useEffect, useRef, useCallback } from 'react';
import type { Pessoa } from '../types';

interface GrafoRelacoes {
  pessoas: Pessoa[];
  pessoaFoco?: Pessoa | null;
}

interface Node {
  id: number;
  nome: string;
  tag: string | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isFoco: boolean;
}

interface Edge {
  source: number;
  target: number;
  weight: number;
}

const avatarColor = (nome: string) => {
  const colors = [
    '#8b5cf6', '#6366f1', '#3b82f6', '#10b981',
    '#f59e0b', '#ef4444', '#06b6d4', '#d946ef',
  ];
  return colors[nome.charCodeAt(0) % colors.length];
};

export function GrafoRelacoes({ pessoas, pessoaFoco }: GrafoRelacoes) {
  const svgRef = useRef<SVGSVGElement>(null);
  const animRef = useRef<number>(0);
  const nodesRef = useRef<Node[]>([]);
  const edgesRef = useRef<Edge[]>([]);
  const [, setRenderTick] = useState(0);
  const [hoveredNode, setHoveredNode] = useState<number | null>(null);
  const [draggingNode, setDraggingNode] = useState<number | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const WIDTH = 700;
  const HEIGHT = 420;

  const buildGrafo = useCallback(async () => {
    if (pessoas.length === 0) return;

    const notas = await window.electronAPI.getNotas();
    const edgeMap = new Map<string, number>();

    for (const nota of notas) {
      const participantes = await window.electronAPI.getParticipantesByNota(nota.id);
      const ids = participantes.map((p) => p.id);
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const key = [Math.min(ids[i], ids[j]), Math.max(ids[i], ids[j])].join('-');
          edgeMap.set(key, (edgeMap.get(key) ?? 0) + 1);
        }
      }
    }

    const relevantIds = new Set<number>();

    if (pessoaFoco) {
      relevantIds.add(pessoaFoco.id);
      edgeMap.forEach((_, key) => {
        const [a, b] = key.split('-').map(Number);
        if (a === pessoaFoco.id) relevantIds.add(b);
        if (b === pessoaFoco.id) relevantIds.add(a);
      });
    } else {
      pessoas.forEach((p) => relevantIds.add(p.id));
    }

    const relevantPessoas = pessoas.filter((p) => relevantIds.has(p.id));

    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;

    const nodes: Node[] = relevantPessoas.map((p, i) => {
      const angle = (2 * Math.PI * i) / relevantPessoas.length;
      const radius = Math.min(WIDTH, HEIGHT) * 0.3;
      const isFoco = pessoaFoco?.id === p.id;
      return {
        id: p.id,
        nome: p.nome,
        tag: p.tag,
        x: isFoco ? cx : cx + radius * Math.cos(angle),
        y: isFoco ? cy : cy + radius * Math.sin(angle),
        vx: 0,
        vy: 0,
        isFoco,
      };
    });

    const edges: Edge[] = [];
    edgeMap.forEach((weight, key) => {
      const [a, b] = key.split('-').map(Number);
      if (relevantIds.has(a) && relevantIds.has(b)) {
        edges.push({ source: a, target: b, weight });
      }
    });

    nodesRef.current = nodes;
    edgesRef.current = edges;
    setRenderTick((t) => t + 1);
  }, [pessoas, pessoaFoco]);

  useEffect(() => {
    buildGrafo();
  }, [buildGrafo]);

  useEffect(() => {
    const REPULSION = 4000;
    const ATTRACTION = 0.04;
    const DAMPING = 0.82;
    const IDEAL_LENGTH = 140;
    const CENTER_FORCE = 0.015;

    const tick = () => {
      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      if (nodes.length === 0) { animRef.current = requestAnimationFrame(tick); return; }

      for (let i = 0; i < nodes.length; i++) {
        if (draggingNode === nodes[i].id) continue;
        let fx = 0, fy = 0;

        for (let j = 0; j < nodes.length; j++) {
          if (i === j) continue;
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist2 = dx * dx + dy * dy + 0.01;
          const dist = Math.sqrt(dist2);
          const force = REPULSION / dist2;
          fx += (dx / dist) * force;
          fy += (dy / dist) * force;
        }

        for (const edge of edges) {
          let other: Node | undefined;
          if (edge.source === nodes[i].id) other = nodes.find((n) => n.id === edge.target);
          else if (edge.target === nodes[i].id) other = nodes.find((n) => n.id === edge.source);
          if (!other) continue;
          const dx = other.x - nodes[i].x;
          const dy = other.y - nodes[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy) + 0.01;
          const force = ATTRACTION * (dist - IDEAL_LENGTH) * (1 + edge.weight * 0.2);
          fx += (dx / dist) * force;
          fy += (dy / dist) * force;
        }

        fx += (WIDTH / 2 - nodes[i].x) * CENTER_FORCE;
        fy += (HEIGHT / 2 - nodes[i].y) * CENTER_FORCE;

        nodes[i].vx = (nodes[i].vx + fx) * DAMPING;
        nodes[i].vy = (nodes[i].vy + fy) * DAMPING;
        nodes[i].x = Math.max(30, Math.min(WIDTH - 30, nodes[i].x + nodes[i].vx));
        nodes[i].y = Math.max(30, Math.min(HEIGHT - 30, nodes[i].y + nodes[i].vy));
      }

      setRenderTick((t) => t + 1);
      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [draggingNode]);

  const handleMouseDown = (e: React.MouseEvent<SVGCircleElement>, nodeId: number) => {
    e.stopPropagation();
    const svg = svgRef.current;
    if (!svg) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const svgP = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    const node = nodesRef.current.find((n) => n.id === nodeId);
    if (!node) return;
    dragOffset.current = { x: svgP.x - node.x, y: svgP.y - node.y };
    setDraggingNode(nodeId);
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingNode === null) return;
    const svg = svgRef.current;
    if (!svg) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const svgP = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    const node = nodesRef.current.find((n) => n.id === draggingNode);
    if (!node) return;
    node.x = Math.max(30, Math.min(WIDTH - 30, svgP.x - dragOffset.current.x));
    node.y = Math.max(30, Math.min(HEIGHT - 30, svgP.y - dragOffset.current.y));
    node.vx = 0; node.vy = 0;
  };

  const handleMouseUp = () => setDraggingNode(null);

  const nodes = nodesRef.current;
  const edges = edgesRef.current;

  if (pessoas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <span className="text-4xl mb-3">🕸️</span>
        <p className="text-sm">Adicione pessoas para ver o grafo de relações.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-700">Grafo de Relações</span>
          {pessoaFoco && (
            <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full">
              Foco: {pessoaFoco.nome}
            </span>
          )}
        </div>
        <span className="text-xs text-slate-400">{nodes.length} pessoas · {edges.length} conexões</span>
      </div>

      <svg
        ref={svgRef}
        width="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="cursor-default select-none"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <defs>
          <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#cbd5e1" />
          </marker>
        </defs>

        {edges.map((edge) => {
          const s = nodes.find((n) => n.id === edge.source);
          const t = nodes.find((n) => n.id === edge.target);
          if (!s || !t) return null;
          const isHighlighted =
            hoveredNode === edge.source || hoveredNode === edge.target;
          return (
            <line
              key={`${edge.source}-${edge.target}`}
              x1={s.x} y1={s.y} x2={t.x} y2={t.y}
              stroke={isHighlighted ? '#a78bfa' : '#e2e8f0'}
              strokeWidth={isHighlighted ? 2 : Math.min(edge.weight + 1, 4)}
              strokeOpacity={isHighlighted ? 1 : 0.7}
              className="transition-colors"
            />
          );
        })}

        {edges.map((edge) => {
          const s = nodes.find((n) => n.id === edge.source);
          const t = nodes.find((n) => n.id === edge.target);
          if (!s || !t || edge.weight <= 1) return null;
          const mx = (s.x + t.x) / 2;
          const my = (s.y + t.y) / 2;
          return (
            <text
              key={`label-${edge.source}-${edge.target}`}
              x={mx} y={my - 4}
              textAnchor="middle"
              fontSize={9}
              fill="#94a3b8"
              className="pointer-events-none"
            >
              {edge.weight}
            </text>
          );
        })}

        {nodes.map((node) => {
          const isHovered = hoveredNode === node.id;
          const isDragging = draggingNode === node.id;
          const r = node.isFoco ? 22 : 16;
          const color = avatarColor(node.nome);
          return (
            <g
              key={node.id}
              transform={`translate(${node.x},${node.y})`}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredNode(node.id)}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <circle
                r={r + (isHovered || isDragging ? 4 : 0)}
                fill={color}
                fillOpacity={isDragging ? 0.7 : 1}
                stroke="white"
                strokeWidth={node.isFoco ? 3 : 2}
                style={{ filter: isHovered ? `drop-shadow(0 0 6px ${color}80)` : 'none', transition: 'r 0.15s' }}
                onMouseDown={(e) => handleMouseDown(e, node.id)}
              />
              <text
                textAnchor="middle"
                dy="0.35em"
                fontSize={node.isFoco ? 11 : 9}
                fontWeight="700"
                fill="white"
                className="pointer-events-none"
              >
                {node.nome.charAt(0).toUpperCase()}
              </text>
              <text
                y={r + 14}
                textAnchor="middle"
                fontSize={10}
                fontWeight={node.isFoco ? '700' : '500'}
                fill={node.isFoco ? '#7c3aed' : '#475569'}
                className="pointer-events-none"
              >
                {node.nome.split(' ')[0]}
              </text>
              {node.tag && isHovered && (
                <text
                  y={r + 26}
                  textAnchor="middle"
                  fontSize={9}
                  fill="#94a3b8"
                  className="pointer-events-none"
                >
                  {node.tag}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {nodes.length === 0 && (
        <div className="flex flex-col items-center justify-center h-40 text-slate-400 pb-4">
          <span className="text-3xl mb-2">🔗</span>
          <p className="text-xs text-center px-6">
            {pessoaFoco
              ? `${pessoaFoco.nome} ainda não aparece em notas com outras pessoas.`
              : 'Crie notas com múltiplas pessoas para ver as conexões aqui.'}
          </p>
        </div>
      )}
    </div>
  );
}
