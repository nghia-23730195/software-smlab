import type { ConnectedModule } from '../wiring/extractConnections';

const metal = '#c4cdd1';
const dark = '#233036';
const copper = '#d7ad63';
const tracks = [0, 1, 2, 3, 4];

/** Component-side recognition drawings. The surrounding connector labels describe the wiring. */
export function componentDrawing(module: ConnectedModule) {
  const type = module.blockType.slice(6);
  if (/ht16k33/.test(type)) return <g><rect x="32" width="40" height="40" fill={dark}/>{Array.from({length:64}, (_,i) => <circle key={i} cx={35+i%8*4.8} cy={3+Math.floor(i/8)*4.8} r="1.7" fill="#e26052"/>)}</g>;
  if (/tm1650/.test(type)) return <g><rect x="12" y="4" width="80" height="32" rx="2" fill={dark}/>{[0,1,2,3].map(i=><path key={i} transform={`translate(${17+i*19} 8) skewX(-6)`} d="M2 0h10m1 1v9m0 3v9m-1 1H2m-1-1v-9m0-3V1m1 10h10" stroke="#e96752" strokeWidth="2.3" fill="none"/>)}</g>;
  if (/sk6812/.test(type)) return <g><rect x="34" y="3" width="36" height="36" rx="4" fill="#ede8cd"/><circle cx="52" cy="21" r="13" fill="#cfbe91"/>{['#b5574f','#639765','#627eab'].map((c,i)=><rect key={c} x={43+i*7} y="18" width="5" height="6" fill={c}/>)}</g>;
  if (/ldr/.test(type)) return <g><circle cx="52" cy="19" r="16" fill="#d39d68"/><path d="M41 14h21l-20 5h20l-20 5h19" fill="none" stroke="#733e33" strokeWidth="2"/><path d="M46 34v7m12-7v7" stroke={metal}/></g>;
  if (/pir_motion/.test(type)) return <g><path d="M28 30a24 24 0 0148 0z" fill="#dee7e2"/><path d="M38 29q3-36 14-22q11-14 14 22M31 21h42m-37-8h32" stroke="#bacbc6" fill="none"/><rect x="25" y="30" width="54" height="6" fill="#537d63"/></g>;
  if (/gps/.test(type)) return <g><rect x="18" y="3" width="43" height="35" rx="4" fill="#c6ae83"/><rect x="23" y="8" width="33" height="25" fill="#e5d5ad"/><circle cx="41" cy="19" r="3" fill="#95928b"/><path d="M61 20q7-9 12 3" fill="none" stroke="#222"/><rect x="73" y="11" width="18" height="21" fill={metal}/></g>;
  if (/fingerprint/.test(type)) return <g><rect x="30" y="1" width="44" height="39" rx="7" fill={dark}/><rect x="35" y="5" width="34" height="30" rx="5" fill="#992f38"/>{[0,1,2,3].map(i=><path key={i} d={`M${39+i*3} 29q0 -${31-i*6} ${26-i*6} -5`} fill="none" stroke="#ef9c88"/>)}</g>;
  if (/motor130/.test(type)) return <g><rect x="23" y="9" width="54" height="25" rx="8" fill={metal}/><rect x="20" y="12" width="9" height="20" rx="3" fill="#47505a"/><path d="M77 21h16M18 15H9m9 13H9" stroke={copper} strokeWidth="3"/><path d="M39 14h11m-11 14h11" stroke="#616f74" strokeWidth="3"/></g>;
  if (/ds1307/.test(type)) return <g><circle cx="39" cy="20" r="18" fill={metal} stroke="#66747a" strokeWidth="2"/><path d="M33 20h12m-6-6v12" stroke="#717b7e"/><rect x="66" y="12" width="18" height="15" fill={dark}/></g>;
  if (/joystick/.test(type)) return <g><rect x="25" y="18" width="54" height="20" rx="4" fill={metal}/><path d="M43 23l3-10h13l4 10" fill="#586562"/><ellipse cx="52" cy="13" rx="18" ry="12" fill="#242828" stroke="#74827a"/></g>;
  if (/laser_module/.test(type)) return <g><rect x="26" y="12" width="51" height="18" rx="5" fill="#ba9750"/><ellipse cx="76" cy="21" rx="5" ry="9" fill="#7b653b"/><circle cx="76" cy="21" r="2.5" fill="#ea5551"/></g>;
  if (/amp8002/.test(type)) return <g><rect x="15" y="10" width="27" height="21" rx="2" fill={dark}/><path d="M42 16q9-7 16 0m-16 9q8 7 16 0" fill="none" stroke={copper}/><circle cx="73" cy="21" r="18" fill="#343a3c" stroke={metal}/><circle cx="73" cy="21" r="7" fill="#191f21"/></g>;
  if (/encoder|potentiometer|adc_read/.test(type)) return <g><rect x="32" y="6" width="40" height="30" fill={metal}/><circle cx="52" cy="21" r="14" fill="#909b9f"/><circle cx="52" cy="21" r="9" fill="#dce2de"/><path d="M52 12v12" stroke="#65716f" strokeWidth="2"/></g>;
  if (/ad_button/.test(type)) return <g>{tracks.map(i=><g key={i}><rect x={4+i*20} y="13" width="16" height="17" fill={metal}/><circle cx={12+i*20} cy="21" r="6" fill={dark}/></g>)}</g>;
  if (/touch_sensor/.test(type)) return <g><circle cx="52" cy="21" r="18" fill="#cdb289"/><circle cx="52" cy="21" r="13" fill="none" stroke="#936d45" strokeWidth="2"/></g>;
  if (/steam|water_level|raindrop/.test(type)) return <g><rect x="12" y="3" width="80" height="36" rx="2" fill={type.includes('rain')?'#334b52':'#943e39'}/>{Array.from({length:12},(_,i)=><path key={i} d={`M${18+i*6} ${i%2?8:12}v23`} stroke={copper} strokeWidth="2"/>)}</g>;
  if (/water_float/.test(type)) return <g><path d="M22 24h62" stroke="#e2dfca" strokeWidth="7"/><rect x="40" y="8" width="30" height="29" rx="9" fill="#f4edda" stroke="#a7a394"/><path d="M19 24H5" stroke="#484646" strokeWidth="3"/></g>;
  if (/water_flow/.test(type)) return <g><path d="M12 22h80" stroke={dark} strokeWidth="14"/><circle cx="53" cy="21" r="20" fill="#34383a" stroke="#85928b"/><circle cx="53" cy="21" r="11" fill="#53595a"/><path d="M48 5l12 -5" stroke="#ca5e50" strokeWidth="3"/></g>;
  if (/ph_read|tds_|ds18b20|max6675/.test(type)) return <g><path d="M8 13q10 18 25 4t20 1" fill="none" stroke="#242a2d" strokeWidth="3"/><rect x="48" y="13" width="40" height="13" rx="5" fill={type.startsWith('ph')?'#5288be':metal}/>{type.startsWith('tds')?<path d="M84 14h12m-12 10h12" stroke={metal} strokeWidth="3"/>:<circle cx="89" cy="20" r="4" fill={type.startsWith('ph')?'#b9d9d9':metal}/>}</g>;
  if (/reed|tilt|vibration/.test(type)) return <g><path d="M12 20h80" stroke={metal} strokeWidth="2"/><rect x="31" y="13" width="43" height="14" rx="7" fill={type.startsWith('reed')?'#b8d6cd':metal}/><path d="M34 18l18 3m-1-2 19 1" stroke="#696d67" fill="none"/></g>;
  if (/fsr/.test(type)) return <g><path d="M51 22h43v6H51z" fill={copper}/><circle cx="36" cy="21" r="19" fill="#30383c" stroke="#b99c72" strokeWidth="3"/><circle cx="36" cy="21" r="13" fill="none" stroke="#566363"/></g>;
  if (/lj12|ljc18/.test(type)) return <g><path d="M16 21H4" stroke="#302f32" strokeWidth="4"/><rect x="18" y="10" width="65" height="22" rx="5" fill={metal}/>{tracks.map(i=><path key={i} d={`M${33+i*8} 10l-6 22`} stroke="#83928e" strokeWidth="2"/>)}<rect x="80" y="10" width="9" height="22" rx="2" fill={type.startsWith('lj12')?'#4085ac':'#d89653'}/></g>;
  if (/pms5003|dust_pm25/.test(type)) return <g><rect x="17" y="3" width="70" height="35" rx="4" fill="#55819a"/><circle cx="35" cy="20" r="12" fill={dark}/>{tracks.map(i=><path key={i} d={`M${55+i*5} 10v21`} stroke="#273f4b" strokeWidth="2"/>)}</g>;
  if (/emg/.test(type)) return <g>{[19,51,83].map((x,i)=><g key={x}><path d={`M52 40L${x} ${14+i%2*7}`} stroke="#aaa" /><circle cx={x} cy={14+i%2*7} r="12" fill="#e4e8dc"/><circle cx={x} cy={14+i%2*7} r="5" fill="#9ba3a2"/></g>)}</g>;
  if (/zmpt101b|acs712|ina219|hx711|voltage_read/.test(type)) return <g><rect x="13" y="7" width="32" height="27" rx="2" fill="#569b84"/>{[22,36].map(x=><g key={x}><circle cx={x} cy="19" r="5" fill={metal}/><path d={`M${x-3} 22l6-6`} stroke="#54605e"/></g>)}<rect x="55" y="8" width="31" height="24" rx="2" fill={type.startsWith('zmpt')?'#3384ae':dark}/><path d="M59 15h22m-22 7h15" stroke="#a8bab2"/></g>;
  if (/ir_|sharp_ir|obstacle|line_tracking|photo_interrupter|flame|turbidity/.test(type)) return <g><rect x="23" y="14" width="59" height="20" rx="4" fill={dark}/>{[36,70].map((x,i)=><circle key={x} cx={x} cy="18" r="9" fill={i?'#495160':'#d1c5da'} stroke="#a4b3bd"/>)}</g>;
  if (/sound_read/.test(type)) return <g><circle cx="40" cy="21" r="16" fill={metal}/><circle cx="40" cy="21" r="5" fill={dark}/><rect x="64" y="13" width="17" height="16" fill="#4599be"/><path d="M68 21h9" stroke={metal} strokeWidth="2"/></g>;
  if (/radar_motion/.test(type)) return <g><path d="M16 26h13V9h27v21H38V16h10v7M61 21h25" stroke={copper} fill="none" strokeWidth="3"/><rect x="70" y="15" width="13" height="13" fill={dark}/></g>;
  if (/ntc_read|lm35|hall_|magnetic_detected|digital_read/.test(type)) return <g><path d="M41 20v19m11-19v20m11-20v19" stroke={metal} strokeWidth="2"/><path d="M34 21V12q18-20 36 0v9z" fill={type.startsWith('ntc')?'#ae754a':dark}/></g>;
  if (/mlx90614/.test(type)) return <g><circle cx="52" cy="20" r="18" fill={metal}/><circle cx="52" cy="20" r="11" fill="#463647"/><circle cx="49" cy="17" r="4" fill="#86748d"/></g>;
  if (/digital_write|pwm_write/.test(type)) return <g><path d="M46 26v14m12-14v12" stroke={metal} strokeWidth="2"/><path d="M40 26V16a12 12 0 0124 0v10z" fill="#db6c53" stroke="#edaa93"/></g>;
  if (/bmp|bme|aht|sht|uv_read|bh1750|tcs|mpu|adxl|5883|ina219|apds|vl53|ccs811|max301|pulse_xd/.test(type)) {
    const name = type.split('_')[0].toUpperCase();
    const optical = /uv_read|bh1750|tcs|apds|vl53|max301|pulse/.test(type);
    const motion = /mpu|adxl|5883/.test(type);
    return <g><rect x="13" y="2" width="78" height="37" rx="4" fill={motion?'#335a89':optical?'#613e55':'#3b7280'}/>
      <rect x="20" y="9" width="24" height="22" rx="2" fill={optical||motion?dark:metal}/>
      {optical ? <g><circle cx="27" cy="19" r="4" fill="#9aafa5"/><circle cx="38" cy="19" r="3" fill="#87454a"/></g> :
        motion ? <path d="M25 26V14m0 12h13m-13 0 8-8" stroke="#c2d0c6" fill="none"/> : <circle cx="28" cy="16" r="2" fill={dark}/>}
      <text x="49" y="24" fontSize="6.5" fontFamily="monospace" fill="white">{name}</text></g>;
  }
  return null;
}
