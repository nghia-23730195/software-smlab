interface LightPinProps {
  pins: readonly { name: string; x: number; y: number }[];
}

export function LightPinLabels({ pins }: LightPinProps) {
  return <g pointerEvents="none">
    {pins.filter(pin => pin.name === 'AO' || pin.name === 'DO').map(pin => (
      <g key={pin.name} transform={`translate(${pin.x}, ${pin.y})`}>
        <rect x="-41" y="-5" width="35" height="9.5" rx="2" fill={pin.name === 'AO' ? '#075e59' : '#303944'} />
        <text x="-23.5" y="3" textAnchor="middle" fill="white" fontSize="9" fontWeight="700" fontFamily="monospace">
          {pin.name === 'AO' ? 'A/AO' : 'D/DO'}
        </text>
        <circle r="2" fill="#e5bf69" />
      </g>
    ))}
  </g>;
}
