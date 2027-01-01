import spiDisplayDriver from './spiDisplay.py?raw';
import { SPI_SIGNALS } from '../../boards/spiDisplays';
import { Order, pythonGenerator } from 'blockly/python';
import { formatMicroPythonPin, getActiveBoard } from '../../boards';

function addDef(name: string, code: string, replace = false): void {
  const defs = (pythonGenerator as unknown as { definitions_: Record<string, string> }).definitions_;
  if (defs && (replace || !defs[name])) {
    defs[name] = code;
  }
}

function ensureI2c(): void {
  const board = getActiveBoard();
  addDef('import_pin', 'from machine import Pin');
  addDef('import_softi2c', 'from machine import SoftI2C');
  addDef(
    'i2c_default',
    `_i2c = SoftI2C(scl=Pin(${formatMicroPythonPin(board.defaultI2c.scl)}), sda=Pin(${formatMicroPythonPin(board.defaultI2c.sda)}), freq=100000)`,
    true,
  );
  addDef('import_time', 'import time');
  addDef('display_bus', [
    'def _probe_display(i2c, addr, model):',
    '  time.sleep_ms(50)',
    '  for attempt in range(2):',
    '    try:',
    '      devices = i2c.scan()',
    '    except OSError as err:',
    '      if attempt: raise OSError("%s %s: I2C scan failed: %s" % (model, hex(addr), err))',
    '    else:',
    '      if addr in devices: return',
    '      if attempt: raise OSError("%s %s: no response. I2C scan: %s" % (model, hex(addr), [hex(a) for a in devices]))',
    '    time.sleep_ms(100)',
    'def _display_write(i2c, addr, data):',
    '  try:',
    '    i2c.writeto(addr, data)',
    '  except OSError as err:',
    '    raise OSError("I2C write to %s failed: %s" % (hex(addr), err))',
  ].join('\n'));
}

function ensureOledDriver(): void {
  ensureI2c();
  addDef('import_framebuf', 'import framebuf');
  addDef(
    'driver_ssd1306',
    [
      'class _SSD1306:',
      '  def __init__(self, w, h, i2c, addr=0x3C):',
      '    self.w, self.h, self.i2c, self.addr = w, h, i2c, addr',
      '    _probe_display(i2c, addr, "SSD1306")',
      '    self.pages = h // 8',
      '    self.buf = bytearray(self.pages * w)',
      '    self.fb = framebuf.FrameBuffer(self.buf, w, h, framebuf.MONO_VLSB)',
      '    for c in (0xAE, 0xA8, h - 1, 0xD3, 0x00, 0x20, 0x00, 0x40, 0xA1, 0xC8, 0xDA, 0x02 if h == 32 else 0x12, 0x81, 0xCF, 0xA4, 0xA6, 0xD5, 0x80, 0x8D, 0x14, 0xAF):',
      '      self.cmd(c)',
      '    self.fill(0); self.show()',
      '  def cmd(self, c): _display_write(self.i2c, self.addr, bytearray([0x80, c]))',
      '  def fill(self, c): self.fb.fill(c)',
      '  def text(self, s, x, y, c=1): self.fb.text(str(s), int(x), int(y), c)',
      '  def line(self, x1, y1, x2, y2, c=1): self.fb.line(int(x1), int(y1), int(x2), int(y2), c)',
      '  def rect(self, x, y, w, h, c=1): self.fb.rect(int(x), int(y), int(w), int(h), c)',
      '  def fill_rect(self, x, y, w, h, c=1): self.fb.fill_rect(int(x), int(y), int(w), int(h), c)',
      '  def invert(self, v): self.cmd(0xA7 if v else 0xA6)',
      '  def show(self):',
      '    for c in (0x21, 0, self.w - 1, 0x22, 0, self.pages - 1): self.cmd(c)',
      '    _display_write(self.i2c, self.addr, b"\\x40" + self.buf)',
      '_oled = None',
      'def _get_oled():',
      '  global _oled',
      '  if _oled is None: _oled = _SSD1306(128, 64, _i2c, 0x3C)',
      '  return _oled',
    ].join('\n'),
  );
}

function ensureLcdDriver(): void {
  ensureI2c();
  addDef('import_time', 'import time');
  addDef(
    'driver_lcd_i2c',
    [
      'class _LcdI2c:',
      '  def __init__(self, i2c, addr=0x27, cols=16, rows=2):',
      '    self.i2c, self.addr, self.cols, self.rows, self.bl = i2c, addr, cols, rows, 0x08',
      '    _probe_display(i2c, addr, "LCD")',
      '    for v in (0x30, 0x30, 0x30, 0x20): self._w4(v); time.sleep_ms(5)',
      '    for c in (0x28, 0x0C, 0x06, 0x01): self.cmd(c)',
      '    time.sleep_ms(2)',
      '  def _w4(self, d):',
      '    _display_write(self.i2c, self.addr, bytearray([d | self.bl | 0x04]))',
      '    _display_write(self.i2c, self.addr, bytearray([(d | self.bl) & ~0x04]))',
      '  def _send(self, v, mode):',
      '    self._w4((v & 0xF0) | mode); self._w4(((v << 4) & 0xF0) | mode)',
      '  def cmd(self, c): self._send(c, 0)',
      '  def clear(self): self.cmd(0x01); time.sleep_ms(2)',
      '  def backlight(self, on):',
      '    self.bl = 0x08 if on else 0x00',
      '    _display_write(self.i2c, self.addr, bytearray([self.bl]))',
      '  def scroll(self, left=True): self.cmd(0x18 if left else 0x1C)',
      '  def cursor_mode(self, mode):',
      '    self.cmd(0x0F if mode == "BLINK" else (0x0E if mode == "LINE" else 0x0C))',
      '  def print_at(self, s, row=0, col=0):',
      '    offs = (0x00, 0x40, self.cols, 0x40 + self.cols)',
      '    r = max(0, min(self.rows - 1, int(row)))',
      '    c = max(0, min(self.cols - 1, int(col)))',
      '    self.cmd(0x80 | (offs[r] + c))',
      '    for ch in str(s)[:self.cols - c]: self._send(ord(ch), 1)',
      '  def print_line_padded(self, row, s):',
      '    txt = str(s)',
      '    txt = (txt + (" " * self.cols))[:self.cols]',
      '    self.print_at(txt, row, 0)',
      '_lcd = None',
      '_lcd1602 = None',
      '_lcd2004 = None',
      'def _get_lcd():',
      '  global _lcd',
      '  if _lcd is None: _lcd = _LcdI2c(_i2c, 0x27, 16, 2)',
      '  return _lcd',
      'def _get_lcd1602(addr=None):',
      '  global _lcd1602',
      '  if addr is None: addr = _lcd1602.addr if _lcd1602 is not None else 0x27',
      '  if _lcd1602 is None or _lcd1602.addr != addr: _lcd1602 = _LcdI2c(_i2c, addr, 16, 2)',
      '  return _lcd1602',
      'def _get_lcd2004(addr=None):',
      '  global _lcd2004',
      '  if addr is None: addr = _lcd2004.addr if _lcd2004 is not None else 0x27',
      '  if _lcd2004 is None or _lcd2004.addr != addr: _lcd2004 = _LcdI2c(_i2c, addr, 20, 4)',
      '  return _lcd2004',
    ].join('\n'),
  );
}

export function registerDisplayGenerators(): void {
  pythonGenerator.forBlock['esp32_spi_display_text'] = (block, generator) => {
    const model = block.getFieldValue('MODEL');
    const pins = SPI_SIGNALS.map(name => block.getFieldValue(name));
    const id = `_screen_${model}_${pins.join('_')}`;
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time', 'import time');
    addDef('import_framebuf', 'import framebuf');
    addDef('driver_spi_text', spiDisplayDriver);
    addDef(id, `${id} = _SpiTextDisplay("${model}", ${pins.map(formatMicroPythonPin).join(', ')})`);
    return `${id}.text(${generator.valueToCode(block, 'TEXT', Order.NONE) || '""'})\n`;
  };
  // --- OLED SSD1306 ---
  pythonGenerator.forBlock['esp32_oled_init'] = (block) => {
    ensureOledDriver();
    const size = block.getFieldValue('SIZE');
    const addr = block.getFieldValue('ADDR');
    const height = size === '128x32' ? 32 : 64;
    return `_oled = _SSD1306(128, ${height}, _i2c, ${addr})\n`;
  };

  pythonGenerator.forBlock['esp32_oled_text'] = (block, generator) => {
    ensureOledDriver();
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    const x = generator.valueToCode(block, 'X', Order.NONE) || '0';
    const y = generator.valueToCode(block, 'Y', Order.NONE) || '0';
    return `_get_oled().text(${text}, ${x}, ${y})\n_get_oled().show()\n`;
  };

  pythonGenerator.forBlock['esp32_oled_shape'] = (block, generator) => {
    ensureOledDriver();
    const shape = block.getFieldValue('SHAPE');
    const x1 = generator.valueToCode(block, 'X1', Order.NONE) || '0';
    const y1 = generator.valueToCode(block, 'Y1', Order.NONE) || '0';
    const x2 = generator.valueToCode(block, 'X2', Order.NONE) || '32';
    const y2 = generator.valueToCode(block, 'Y2', Order.NONE) || '16';
    const fn = shape === 'LINE' ? 'line' : shape === 'FILL_RECT' ? 'fill_rect' : 'rect';
    return `_get_oled().${fn}(${x1}, ${y1}, ${x2}, ${y2})\n_get_oled().show()\n`;
  };

  pythonGenerator.forBlock['esp32_oled_clear'] = () => {
    ensureOledDriver();
    return `_get_oled().fill(0)\n_get_oled().show()\n`;
  };

  pythonGenerator.forBlock['esp32_oled_invert'] = (block) => {
    ensureOledDriver();
    const inv = block.getFieldValue('INV');
    return `_get_oled().invert(${inv})\n`;
  };

  // --- LCD 1602 / 2004 (I2C) ---
  pythonGenerator.forBlock['esp32_lcd_init'] = (block) => {
    ensureLcdDriver();
    const size = block.getFieldValue('SIZE');
    const addr = block.getFieldValue('ADDR');
    const [cols, rows] = size === '20x4' ? [20, 4] : [16, 2];
    return `_lcd = _LcdI2c(_i2c, ${addr}, ${cols}, ${rows})\n`;
  };

  pythonGenerator.forBlock['esp32_lcd_print'] = (block, generator) => {
    ensureLcdDriver();
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    const row = generator.valueToCode(block, 'ROW', Order.NONE) || '0';
    const col = generator.valueToCode(block, 'COL', Order.NONE) || '0';
    return `_get_lcd().print_at(${text}, ${row}, ${col})\n`;
  };

  pythonGenerator.forBlock['esp32_lcd_clear'] = () => {
    ensureLcdDriver();
    return `_get_lcd().clear()\n`;
  };

  pythonGenerator.forBlock['esp32_lcd_backlight'] = (block) => {
    ensureLcdDriver();
    const state = block.getFieldValue('STATE');
    return `_get_lcd().backlight(${state === '1' ? 'True' : 'False'})\n`;
  };

  // --- Dedicated LCD 1602 I2C (16x2) ---
  pythonGenerator.forBlock['esp32_lcd1602_init'] = (block) => {
    ensureLcdDriver();
    const addr = block.getFieldValue('ADDR');
    return `_lcd1602 = _LcdI2c(_i2c, ${addr}, 16, 2)\n`;
  };

  pythonGenerator.forBlock['esp32_lcd1602_lines'] = (block, generator) => {
    ensureLcdDriver();
    const addr = block.getFieldValue('ADDR');
    const l1 = generator.valueToCode(block, 'LINE1', Order.NONE) || '""';
    const l2 = generator.valueToCode(block, 'LINE2', Order.NONE) || '""';
    return `_get_lcd1602(${addr}).print_line_padded(0, ${l1})\n_get_lcd1602(${addr}).print_line_padded(1, ${l2})\n`;
  };

  pythonGenerator.forBlock['esp32_lcd1602_print'] = (block, generator) => {
    ensureLcdDriver();
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    const row = block.getFieldValue('ROW') || '0';
    const col = generator.valueToCode(block, 'COL', Order.NONE) || '0';
    return `_get_lcd1602().print_at(${text}, ${row}, ${col})\n`;
  };

  pythonGenerator.forBlock['esp32_lcd1602_clear'] = () => {
    ensureLcdDriver();
    return '_get_lcd1602().clear()\n';
  };

  pythonGenerator.forBlock['esp32_lcd1602_backlight'] = (block) => {
    ensureLcdDriver();
    return `_get_lcd1602().backlight(${block.getFieldValue('STATE') === '1' ? 'True' : 'False'})\n`;
  };

  // --- Dedicated LCD 2004 I2C (20x4) ---
  pythonGenerator.forBlock['esp32_lcd2004_init'] = (block) => {
    ensureLcdDriver();
    const addr = block.getFieldValue('ADDR');
    return `_lcd2004 = _LcdI2c(_i2c, ${addr}, 20, 4)\n`;
  };

  pythonGenerator.forBlock['esp32_lcd2004_lines'] = (block, generator) => {
    ensureLcdDriver();
    const addr = block.getFieldValue('ADDR');
    const l1 = generator.valueToCode(block, 'LINE1', Order.NONE) || '""';
    const l2 = generator.valueToCode(block, 'LINE2', Order.NONE) || '""';
    const l3 = generator.valueToCode(block, 'LINE3', Order.NONE) || '""';
    const l4 = generator.valueToCode(block, 'LINE4', Order.NONE) || '""';
    return [
      `_get_lcd2004(${addr}).print_line_padded(0, ${l1})`,
      `_get_lcd2004(${addr}).print_line_padded(1, ${l2})`,
      `_get_lcd2004(${addr}).print_line_padded(2, ${l3})`,
      `_get_lcd2004(${addr}).print_line_padded(3, ${l4})`,
    ].join('\n') + '\n';
  };

  pythonGenerator.forBlock['esp32_lcd2004_print'] = (block, generator) => {
    ensureLcdDriver();
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    const row = block.getFieldValue('ROW') || '0';
    const col = generator.valueToCode(block, 'COL', Order.NONE) || '0';
    return `_get_lcd2004().print_at(${text}, ${row}, ${col})\n`;
  };

  pythonGenerator.forBlock['esp32_lcd2004_clear'] = () => {
    ensureLcdDriver();
    return '_get_lcd2004().clear()\n';
  };

  pythonGenerator.forBlock['esp32_lcd2004_backlight'] = (block) => {
    ensureLcdDriver();
    return `_get_lcd2004().backlight(${block.getFieldValue('STATE') === '1' ? 'True' : 'False'})\n`;
  };

  // --- Shared LCD Scroll & Cursor ---
  pythonGenerator.forBlock['esp32_lcd_scroll'] = (block) => {
    ensureLcdDriver();
    const getter = block.getFieldValue('MODEL') === '2004' ? '_get_lcd2004()' : '_get_lcd1602()';
    const left = block.getFieldValue('DIR') === 'LEFT' ? 'True' : 'False';
    return `${getter}.scroll(${left})\n`;
  };

  pythonGenerator.forBlock['esp32_lcd_cursor'] = (block) => {
    ensureLcdDriver();
    const getter = block.getFieldValue('MODEL') === '2004' ? '_get_lcd2004()' : '_get_lcd1602()';
    const mode = block.getFieldValue('MODE');
    return `${getter}.cursor_mode("${mode}")\n`;
  };
}
