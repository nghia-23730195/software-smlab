import type { ConnectedModule } from '../wiring/extractConnections';
import { getCustomBreakoutGeometry } from '../wokwi/wokwiGeometry';
import { ModuleFace } from './ModuleFace';

// Traffic light inputs are named R, Y, G
const BREAKOUT_LED: Record<string, string> = { R: '#EF4444', Y: '#FACC15', G: '#22C55E' };

export function CustomBreakoutSvgContent({
  title,
  sourceModule,
  pins,
  activePins,
}: {
  title: string;
  sourceModule?: ConnectedModule;
  pins: string[];
  activePins?: string[];
}) {
  const { width, height, pinInfo } = getCustomBreakoutGeometry(pins);

  return (
    <g>
      <rect
        x="1"
        y="1"
        width={width - 2}
        height={height - 2}
        rx="5"
        fill="#0F4C81"
        stroke="#1E6BB8"
        strokeWidth="1.5"
      />
      <circle cx="8" cy="8" r="2.8" fill="#1B1E23" stroke="#D4AF37" strokeWidth="1" />
      <circle cx={width - 8} cy="8" r="2.8" fill="#1B1E23" stroke="#D4AF37" strokeWidth="1" />
      {sourceModule ? (
        <svg x="8" y="17" width={width - 16} height="37" viewBox="0 0 104 42">
          <ModuleFace module={sourceModule} />
        </svg>
      ) : (
        <rect
          x={width / 2 - 14}
          y="22"
          width="28"
          height="18"
          rx="2"
          fill="#181A1C"
          stroke="#3F4448"
          strokeWidth="1"
        />
      )}
      <text
        x={width / 2}
        y="14"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="9"
        fontWeight="600"
        fontFamily="JetBrains Mono, monospace"
      >
        {title.length > 16 ? `${title.slice(0, 15)}…` : title}
      </text>
      {pinInfo.map((p) => (
        <g key={p.name}>
          <text
            x={p.x}
            y={p.y - 8}
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="7.5"
            fontFamily="JetBrains Mono, monospace"
          >
            {p.name.replace(/\s*\(.*?\)/g, '').slice(0, 4)}
          </text>
          {activePins?.includes(p.name) && (
            <circle cx={p.x} cy={p.y - 24} r="4.5" fill={BREAKOUT_LED[p.name[0]] ?? '#4ADE80'} />
          )}
          <rect
            x={p.x - 3.2}
            y={p.y - 3.2}
            width="6.4"
            height="6.4"
            rx="1"
            fill="#EAB308"
            stroke="#FEF08A"
            strokeWidth="0.7"
          />
        </g>
      ))}
    </g>
  );
}
