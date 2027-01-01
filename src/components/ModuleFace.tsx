import ultrasonicImage from '../assets/hcsr04.svg?inline';
import servoImage from '../assets/servo.svg?inline';
import soilPhoto from '../assets/resistive-soil-probe.jpg?inline';
import capacitiveProbe from '../assets/capacitive-soil-probe.svg?inline';
import relayModule from '../assets/relay-1ch.svg?inline';
import { componentDrawing } from './ComponentDrawing';
import type { ConnectedModule } from '../wiring/extractConnections';

const illustrations = { ultrasonic: ultrasonicImage, servo: servoImage, 'soil-resistive': soilPhoto, 'soil-capacitive': capacitiveProbe, relay: relayModule };

/** Silkscreen illustrations identify the function; pin labels come from the actual program. */
export function ModuleFace({ module }: { module: ConnectedModule }) {
  if (module.illustration) return <image href={illustrations[module.illustration]} width="104" height="42" />;
  const type = module.blockType;
  const drawing = componentDrawing(module);
  if (drawing) return drawing;
  if (/oled|lcd|spi_display|dot_matrix|ht16k33|tm1650/.test(type)) {
    const color = type.includes('lcd') ? '#b1ce74' : '#17313c';
    return <g><rect x="13" y="2" width="78" height="38" rx="3" fill="#181e1e" /><rect x="18" y="6" width="68" height="30" fill={color} />
      <path d="M24 15h24m-24 8h39" stroke={type.includes('lcd') ? '#496337' : '#85d7e3'} strokeWidth="2" /></g>;
  }
  if (/dht_read/.test(type)) {
    return <g><rect x="30" y="1" width="43" height="39" rx="4" fill="#b7d7df" />
      {[9, 17, 25, 33].map(y => <path key={y} d={`M36 ${y}h9m4 0h7m4 0h7`} stroke="#537681" strokeWidth="3" />)}</g>;
  }
  if (/mq\d|gas_sensor/.test(type)) {
    return <g><circle cx="52" cy="21" r="20" fill="#c8d2d2" /><circle cx="52" cy="21" r="15" fill="#6b7778" />
      {[-9,-3,3,9].map(d => <g key={d} stroke="#cad2d2"><path d={`M${52+d} 11v20 M42 ${21+d}h20`} /></g>)}</g>;
  }
  if (/joystick|potentiometer|encoder|buzzer|speaker|amp8002/.test(type)) {
    return <g><circle cx="52" cy="21" r="19" fill="#152225" stroke="#88a19c" strokeWidth="3" />
      <circle cx="52" cy="21" r="9" fill="#364647" stroke="#61706f" /></g>;
  }
  if (/button|touch|collision/.test(type)) {
    return <g><rect x="35" y="4" width="34" height="34" rx="4" fill="#b6c4bf" /><circle cx="52" cy="21" r="12" fill="#323a38" /></g>;
  }
  if (/led|neopixel|sk6812|laser|traffic/.test(type)) {
    const colors = /traffic/.test(type) ? ['#ed6154','#f1ba54','#76c781'] : ['#d4e8df'];
    return <g>{colors.map((color,i) => <circle key={color} cx={52 + (i-(colors.length-1)/2)*25} cy="20" r="10" fill={color} stroke="#9fb5ae" strokeWidth="2" />)}</g>;
  }
  if (/rfid/.test(type)) {
    return <g>{[0,4,8,12].map(n => <rect key={n} x={17+n} y={2+n} width={70-2*n} height={38-2*n} rx="4" fill="none" stroke="#dbbe77" />)}</g>;
  }
  return null;
}
