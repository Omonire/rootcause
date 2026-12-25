import { motion } from 'motion/react';
import type { ResultNode } from '../shared/engine';

interface SkillMapProps {
  nodes: ResultNode[];
  focusPath: string[];
}

interface Positioned {
  node: ResultNode;
  x: number;
  y: number;
}

const STATUS_LABEL: Record<ResultNode['status'], string> = {
  mastered: 'Mastered',
  gap: 'Gap found',
  blocked: 'Blocked by a gap',
  unseen: 'Not tested',
};

/**
 * Layered prerequisite map.
 *
 * Columns are grades, rows are spread inside each grade. Edges curve from a
 * prerequisite to the skill that needs it. Focus-path edges glow.
 */
export function SkillMap({ nodes, focusPath }: SkillMapProps) {
  const grades = [...new Set(nodes.map((node) => node.grade))].sort((a, b) => a - b);
  const colWidth = 190;
  const rowHeight = 92;
  const padX = 70;
  const padY = 46;
  const width = Math.max(720, padX * 2 + colWidth * (grades.length - 1));

  const columns = grades.map((grade) => nodes.filter((node) => node.grade === grade));
  const maxRows = Math.max(...columns.map((column) => column.length), 1);
  const height = padY * 2 + Math.max(maxRows - 1, 0) * rowHeight + 26;

  const positioned: Positioned[] = [];
  grades.forEach((_grade, colIndex) => {
    const column = columns[colIndex] ?? [];
    column.forEach((node, rowIndex) => {
      const offset = (maxRows - column.length) * 0.5;
      positioned.push({
        node,
        x: padX + colIndex * colWidth,
        y: padY + 14 + (rowIndex + offset) * rowHeight,
      });
    });
  });

  const byId = new Map(positioned.map((item) => [item.node.id, item]));
  const focusSet = new Set(focusPath);
  const focusEdge = new Set<string>();
  for (let i = 0; i < focusPath.length - 1; i += 1) {
    focusEdge.add(`${focusPath[i]}->${focusPath[i + 1]}`);
  }

  return (
    <div className="skillmap-scroll">
      <svg
        className="skillmap"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Prerequisite map showing mastered skills, gaps, and the focus path"
        style={{ minWidth: Math.min(width, 720) }}
      >
        <defs>
          <linearGradient id="focusEdge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ff6b57" />
            <stop offset="100%" stopColor="#ffb454" />
          </linearGradient>
        </defs>

        {grades.map((grade, index) => (
          <g key={grade}>
            <text x={padX + index * colWidth} y={20} className="map-grade" textAnchor="middle">
              GRADE {grade}
            </text>
            <line
              x1={padX + index * colWidth}
              x2={padX + index * colWidth}
              y1={30}
              y2={height - 12}
              className="map-guide"
            />
          </g>
        ))}

        {positioned.flatMap(({ node, x, y }) =>
          node.prerequisites.map((prereqId) => {
            const source = byId.get(prereqId);
            if (!source) return null;
            const key = `${prereqId}->${node.id}`;
            const active = focusEdge.has(key);
            const midX = (source.x + x) / 2;
            const d = `M ${source.x} ${source.y} C ${midX} ${source.y}, ${midX} ${y}, ${x} ${y}`;
            return (
              <motion.path
                key={key}
                d={d}
                fill="none"
                stroke={active ? 'url(#focusEdge)' : 'rgba(244,241,234,0.16)'}
                strokeWidth={active ? 2.6 : 1.4}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                whileInView={{ pathLength: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, ease: 'easeInOut' }}
              />
            );
          }),
        )}

        {positioned.map(({ node, x, y }, index) => (
          <motion.g
            key={node.id}
            initial={{ opacity: 0, scale: 0.85 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 + index * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: `${x}px ${y}px` }}
          >
            <g transform={`translate(${x - 76}, ${y - 22})`}>
              <rect
                width="152"
                height="44"
                rx="14"
                className={`map-node map-${node.status} ${focusSet.has(node.id) ? 'is-focus' : ''}`}
              />
              <circle cx="18" cy="22" r="5" className={`map-dot dot-${node.status}`} />
              <text x="31" y={node.isTarget ? 19 : 27} className="map-label">
                {node.short}
              </text>
              {node.isTarget && (
                <text x="31" y="32" className="map-target-tag">
                  TARGET
                </text>
              )}
              {node.status === 'gap' && (
                <circle cx="138" cy="22" r="4.5" className="map-alert" />
              )}
            </g>
            <title>{`${node.name}: ${STATUS_LABEL[node.status]}`}</title>
          </motion.g>
        ))}
      </svg>
    </div>
  );
}

export { STATUS_LABEL };
