import { getActiveBoard } from '../../boards';
import { displayPins, SPI_DISPLAYS, SPI_SIGNALS } from '../../boards/spiDisplays';
import * as Blockly from 'blockly';
import { getActiveLanguage, getTranslations } from '../../i18n';

function L(vi: string, en: string): string {
  return getActiveLanguage() === 'en' ? en : vi;
}

const LCD_I2C_ADDRS: [string, string][] = [
  ['0x27', '0x27'],
  ['0x3F', '0x3F'],
  ['0x20', '0x20'],
];

export function registerDisplayBlocks(): void {
  Blockly.Blocks['esp32_spi_display_text'] = {
    init(this: Blockly.Block) {
      const board = getActiveBoard();
      const pins = displayPins(board);
      this.appendValueInput('TEXT')
        .appendField(L('Màn hình SPI', 'SPI display'))
        .appendField(new Blockly.FieldDropdown(Object.entries(SPI_DISPLAYS).map(([id, label]) => [label, id])), 'MODEL')
        .appendField(L('hiện chữ', 'show text'));
      const row = this.appendDummyInput();
      for (const name of SPI_SIGNALS) {
        const field = new Blockly.FieldDropdown(board.digitalOutputPins.map(p => [p.label, p.value]));
        row.appendField(name).appendField(field, name);
        field.setValue(pins[name]);
      }
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setStyle('oled_blocks');
    },
  };
  // --- OLED SSD1306 (I2C) ---
  Blockly.Blocks['esp32_oled_init'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.oledInitLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['128 x 64', '128x64'],
            ['128 x 32', '128x32'],
          ]),
          'SIZE',
        )
        .appendField(t.oledAddrLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['0x3C', '0x3C'],
            ['0x3D', '0x3D'],
          ]),
          'ADDR',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledInitTip);
    },
  };

  Blockly.Blocks['esp32_oled_text'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('TEXT').appendField(t.oledTextLabel);
      this.appendValueInput('X').setCheck('Number').appendField('X');
      this.appendValueInput('Y').setCheck('Number').appendField('Y');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledTextTip);
    },
  };

  Blockly.Blocks['esp32_oled_shape'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.oledShapeDraw)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.oledShapeLine, 'LINE'],
              [b.oledShapeRect, 'RECT'],
              [b.oledShapeFillRect, 'FILL_RECT'],
            ];
          }),
          'SHAPE',
        );
      this.appendValueInput('X1').setCheck('Number').appendField('X');
      this.appendValueInput('Y1').setCheck('Number').appendField('Y');
      this.appendValueInput('X2').setCheck('Number').appendField('W/X2');
      this.appendValueInput('Y2').setCheck('Number').appendField('H/Y2');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledShapeTip);
    },
  };

  Blockly.Blocks['esp32_oled_clear'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.oledClearLabel);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledClearTip);
    },
  };

  Blockly.Blocks['esp32_oled_invert'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.oledInvertLabel)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.oledNormal, '0'],
              [b.oledInverted, '1'],
            ];
          }),
          'INV',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledInvertTip);
    },
  };

  // --- LCD 1602 / 2004 (I2C PCF8574) ---
  Blockly.Blocks['esp32_lcd_init'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.lcdInitLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['16 x 2 (LCD1602)', '16x2'],
            ['20 x 4 (LCD2004)', '20x4'],
          ]),
          'SIZE',
        )
        .appendField(t.lcdAddrLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['0x27', '0x27'],
            ['0x3F', '0x3F'],
          ]),
          'ADDR',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(t.lcdInitTip);
    },
  };

  Blockly.Blocks['esp32_lcd_print'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('TEXT').appendField(t.lcdPrintLabel);
      this.appendValueInput('ROW').setCheck('Number').appendField(t.lcdRowLabel);
      this.appendValueInput('COL').setCheck('Number').appendField(t.lcdColLabel);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(t.lcdPrintTip);
    },
  };

  Blockly.Blocks['esp32_lcd_clear'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.lcdClearLabel);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(t.lcdClearTip);
    },
  };

  Blockly.Blocks['esp32_lcd_backlight'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.lcdBacklightLabel)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.ledOn, '1'],
              [b.ledOff, '0'],
            ];
          }),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(t.lcdBacklightTip);
    },
  };

  // =========================================================================
  // Dedicated LCD 1602 I2C (16 columns x 2 rows) Blocks
  // =========================================================================
  Blockly.Blocks['esp32_lcd1602_init'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Khởi tạo màn hình LCD 1602 I2C (16×2) địa chỉ', 'Init LCD 1602 I2C (16×2) addr'))
        .appendField(new Blockly.FieldDropdown(LCD_I2C_ADDRS), 'ADDR');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'Khởi tạo màn hình ký tự LCD 1602 (16 cột × 2 dòng) giao tiếp I2C PCF8574 (thường là 0x27 hoặc 0x3F).',
          'Initialize a 16×2 character LCD 1602 with PCF8574 I2C backpack (0x27, 0x3F, or 0x20).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd1602_lines'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('LCD 1602 I2C địa chỉ', 'LCD 1602 I2C addr'))
        .appendField(new Blockly.FieldDropdown(LCD_I2C_ADDRS), 'ADDR');
      this.appendValueInput('LINE1').appendField(L('Dòng 1', 'Line 1'));
      this.appendValueInput('LINE2').appendField(L('Dòng 2', 'Line 2'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'Hiển thị nhanh cả 2 dòng (mỗi dòng tối đa 16 ký tự, tự động xóa ký tự thừa chống lưu ảnh) trên màn hình LCD 1602 I2C.',
          'Display both Line 1 and Line 2 (auto-padded to 16 chars to prevent ghost characters) on an LCD 1602 I2C screen.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd1602_print'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('TEXT').appendField(L('LCD 1602 I2C in chữ', 'LCD 1602 I2C print'));
      this.appendDummyInput()
        .appendField(L('hàng', 'row'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('0 (Dòng 1)', '0 (Line 1)'), '0'],
            [L('1 (Dòng 2)', '1 (Line 2)'), '1'],
          ]),
          'ROW',
        );
      this.appendValueInput('COL').setCheck('Number').appendField(L('cột (0-15)', 'col (0-15)'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'In chuỗi chữ hoặc số tại hàng (0..1) và cột (0..15) trên màn hình LCD 1602 I2C.',
          'Print text or numbers at row (0..1) and column (0..15) on the LCD 1602 I2C.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd1602_clear'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(L('Xóa sạch màn hình LCD 1602 I2C', 'Clear LCD 1602 I2C display'));
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(L('Xóa trắng cả 2 dòng trên LCD 1602 I2C.', 'Clear both rows on the LCD 1602 I2C display.'));
    },
  };

  Blockly.Blocks['esp32_lcd1602_backlight'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đèn nền LCD 1602 I2C', 'LCD 1602 I2C backlight'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('BẬT SÁNG', 'ON'), '1'],
            [L('TẮT', 'OFF'), '0'],
          ]),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(L('Bật hoặc tắt đèn nền của màn hình LCD 1602 I2C.', 'Turn LCD 1602 I2C backlight ON or OFF.'));
    },
  };

  // =========================================================================
  // Dedicated LCD 2004 I2C (20 columns x 4 rows) Blocks
  // =========================================================================
  Blockly.Blocks['esp32_lcd2004_init'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Khởi tạo màn hình LCD 2004 I2C (20×4) địa chỉ', 'Init LCD 2004 I2C (20×4) addr'))
        .appendField(new Blockly.FieldDropdown(LCD_I2C_ADDRS), 'ADDR');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'Khởi tạo màn hình ký tự cỡ lớn LCD 2004 (20 cột × 4 dòng) giao tiếp I2C PCF8574 (0x27, 0x3F hoặc 0x20).',
          'Initialize a 20×4 character LCD 2004 with PCF8574 I2C backpack (0x27, 0x3F, or 0x20).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd2004_lines'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('LCD 2004 I2C (20×4) địa chỉ', 'LCD 2004 I2C (20×4) addr'))
        .appendField(new Blockly.FieldDropdown(LCD_I2C_ADDRS), 'ADDR');
      this.appendValueInput('LINE1').appendField(L('Dòng 1', 'Line 1'));
      this.appendValueInput('LINE2').appendField(L('Dòng 2', 'Line 2'));
      this.appendValueInput('LINE3').appendField(L('Dòng 3', 'Line 3'));
      this.appendValueInput('LINE4').appendField(L('Dòng 4', 'Line 4'));
      this.setInputsInline(false);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'Hiển thị đồng thời cả 4 dòng thông số (mỗi dòng 20 ký tự, tự động xóa ký tự thừa) lên màn hình LCD 2004 I2C.',
          'Display all 4 lines (auto-padded to 20 chars per row) simultaneously on an LCD 2004 I2C screen.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd2004_print'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('TEXT').appendField(L('LCD 2004 I2C in chữ', 'LCD 2004 I2C print'));
      this.appendDummyInput()
        .appendField(L('hàng', 'row'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('0 (Dòng 1)', '0 (Line 1)'), '0'],
            [L('1 (Dòng 2)', '1 (Line 2)'), '1'],
            [L('2 (Dòng 3)', '2 (Line 3)'), '2'],
            [L('3 (Dòng 4)', '3 (Line 4)'), '3'],
          ]),
          'ROW',
        );
      this.appendValueInput('COL').setCheck('Number').appendField(L('cột (0-19)', 'col (0-19)'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'In chuỗi chữ hoặc giá trị cảm biến tại hàng (0..3) và cột (0..19) trên màn hình LCD 2004 I2C.',
          'Print text or sensor values at row (0..3) and column (0..19) on the LCD 2004 I2C.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd2004_clear'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(L('Xóa sạch màn hình LCD 2004 I2C', 'Clear LCD 2004 I2C display'));
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(L('Xóa trắng cả 4 dòng trên LCD 2004 I2C.', 'Clear all 4 rows on the LCD 2004 I2C display.'));
    },
  };

  Blockly.Blocks['esp32_lcd2004_backlight'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đèn nền LCD 2004 I2C', 'LCD 2004 I2C backlight'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('BẬT SÁNG', 'ON'), '1'],
            [L('TẮT', 'OFF'), '0'],
          ]),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(L('Bật hoặc tắt đèn nền của màn hình LCD 2004 I2C.', 'Turn LCD 2004 I2C backlight ON or OFF.'));
    },
  };

  // =========================================================================
  // Shared LCD 1602 / 2004 Effects (Scroll & Cursor Mode)
  // =========================================================================
  Blockly.Blocks['esp32_lcd_scroll'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cuộn chữ màn hình LCD', 'Scroll I2C LCD'))
        .appendField(
          new Blockly.FieldDropdown([
            ['LCD 1602 (16×2)', '1602'],
            ['LCD 2004 (20×4)', '2004'],
          ]),
          'MODEL',
        )
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('sang Trái 1 ô', 'Left 1 step'), 'LEFT'],
            [L('sang Phải 1 ô', 'Right 1 step'), 'RIGHT'],
          ]),
          'DIR',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'Dịch chuyển toàn bộ dòng chữ trên LCD 1602 hoặc LCD 2004 sang trái hoặc sang phải.',
          'Scroll all displayed text one character left or right on LCD 1602 or LCD 2004.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd_cursor'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Con trỏ màn hình LCD', 'I2C LCD cursor'))
        .appendField(
          new Blockly.FieldDropdown([
            ['LCD 1602 (16×2)', '1602'],
            ['LCD 2004 (20×4)', '2004'],
          ]),
          'MODEL',
        )
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Ẩn con trỏ', 'Hidden'), 'HIDE'],
            [L('Hiện gạch chân (_)', 'Underline (_)'), 'LINE'],
            [L('Nhấp nháy ô vuông', 'Blinking block'), 'BLINK'],
          ]),
          'MODE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'Tùy chỉnh kiểu hiển thị con trỏ văn bản trên màn hình LCD 1602 / 2004 I2C.',
          'Configure cursor visibility and blink mode on LCD 1602 / 2004 I2C.',
        ),
      );
    },
  };
}
