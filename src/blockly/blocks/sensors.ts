import * as Blockly from 'blockly';
import { getActiveBoard } from '../../boards';
import { getTranslations } from '../../i18n';

function formatPinLabel(label: string): string {
  const t = getTranslations().blocks;
  return label.replace('Chỉ đọc', t.inputOnlyPinSuffix);
}

function toDropdownOptions(pins: { label: string; value: string }[]): [string, string][] {
  return pins.map((p) => [formatPinLabel(p.label), p.value]);
}

function digitalOutPinField(): Blockly.FieldDropdown {
  return new Blockly.FieldDropdown(() => toDropdownOptions(getActiveBoard().digitalOutputPins));
}

function digitalInPinField(): Blockly.FieldDropdown {
  return new Blockly.FieldDropdown(() => toDropdownOptions(getActiveBoard().digitalInputPins));
}

function adcPinField(): Blockly.FieldDropdown {
  return new Blockly.FieldDropdown(() => toDropdownOptions(getActiveBoard().adcPins));
}

export function registerMarketSensorBlocks(): void {
  // --- Environment & Weather ---
  Blockly.Blocks['esp32_ds18b20_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.ds18b20Label)
        .appendField(digitalOutPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.ds18b20Tip);
    },
  };

  Blockly.Blocks['esp32_bmp280_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.bmp280Read)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.bmp280Temp, 'TEMP'],
              [b.bmp280Pressure, 'PRESSURE'],
              [b.bmp280Altitude, 'ALTITUDE'],
            ];
          }),
          'METRIC',
        )
        .appendField(t.bmp280Label)
        .appendField(
          new Blockly.FieldDropdown([
            ['0x76', '0x76'],
            ['0x77', '0x77'],
          ]),
          'ADDR',
        );
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.bmp280Tip);
    },
  };

  Blockly.Blocks['esp32_soil_moisture_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.soilLabel)
        .appendField(adcPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => {
            const isEn = getTranslations().header.connectUsb === 'Connect USB';
            return [
              [isEn ? 'Resistive' : 'Điện trở', 'RESISTIVE'],
              [isEn ? 'Capacitive' : 'Điện dung', 'CAPACITIVE'],
            ];
          }),
          'TYPE',
        );
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.soilTip);
    },
  };

  Blockly.Blocks['esp32_water_level_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.waterLabel)
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.waterTip);
    },
  };

  // --- Light ---
  Blockly.Blocks['esp32_ldr_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      const modeDropdown = new Blockly.FieldDropdown(
        () => {
          const b = getTranslations().blocks;
          return [
            [b.ldrMode4Pin, 'INVERTED'],
            [b.ldrMode3Pin, 'DIRECT'],
          ];
        },
        (newMode: string) => {
          const src = modeDropdown.getSourceBlock();
          if (src) {
            const curDark = Number(src.getFieldValue('DARK') ?? 92);
            const curBright = Number(src.getFieldValue('BRIGHT') ?? 8);
            if (
              (newMode === 'INVERTED' && curDark < curBright) ||
              (newMode === 'DIRECT' && curDark > curBright)
            ) {
              src.setFieldValue(curBright, 'DARK');
              src.setFieldValue(curDark, 'BRIGHT');
            }
          }
          return newMode;
        },
      );
      this.appendDummyInput()
        .appendField(t.ldrLabel)
        .appendField(adcPinField(), 'PIN')
        .appendField(modeDropdown, 'MODE')
        .appendField(t.ldrDark)
        .appendField(new Blockly.FieldNumber(92, 0, 100, 0.1), 'DARK')
        .appendField(t.ldrBright)
        .appendField(new Blockly.FieldNumber(8, 0, 100, 0.1), 'BRIGHT');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.ldrTip);
    },
  };

  Blockly.Blocks['esp32_ldr_digital_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.ldrDigitalLabel).appendField(digitalInPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.ldrDigitalTip);
    },
  };

  Blockly.Blocks['esp32_bh1750_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.bh1750Label)
        .appendField(
          new Blockly.FieldDropdown([
            ['0x23', '0x23'],
            ['0x5C', '0x5C'],
          ]),
          'ADDR',
        );
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.bh1750Tip);
    },
  };

  // --- Motion, Obstacle & Touch ---
  Blockly.Blocks['esp32_pir_motion'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.pirLabel)
        .appendField(digitalInPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.pirSuffix, 'ACTIVE'],
              [b.pirEdgeSuffix, 'EDGE'],
            ];
          }),
          'TRIGGER',
        );
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.pirTip);
    },
  };

  Blockly.Blocks['esp32_ir_obstacle'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.irLabel)
        .appendField(digitalInPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.irObstacle, 'OBSTACLE'],
              [b.irLine, 'LINE'],
            ];
          }),
          'MODE',
        );
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.irTip);
    },
  };

  Blockly.Blocks['esp32_touch_sensor'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.touchLabel)
        .appendField(digitalInPinField(), 'PIN')
        .appendField(t.touchSuffix);
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.touchTip);
    },
  };

  Blockly.Blocks['esp32_vibration_sensor'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.vibrationLabel)
        .appendField(digitalInPinField(), 'PIN')
        .appendField(t.vibrationSuffix);
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.vibrationTip);
    },
  };

  // --- Gas, Flame & Sound ---
  Blockly.Blocks['esp32_gas_sensor_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.gasLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['MQ-2 (Khói / LPG)', 'MQ2'],
            ['MQ-3 (Cồn / Alcohol)', 'MQ3'],
            ['MQ-4 (Khí Methane / CNG)', 'MQ4'],
            ['MQ-5 (Khí Gas tự nhiên)', 'MQ5'],
            ['MQ-6 (Khí Isobutane / Propane)', 'MQ6'],
            ['MQ-7 (Khí độc CO)', 'MQ7'],
            ['MQ-8 (Khí Hydro H2)', 'MQ8'],
            ['MQ-9 (CO & Khí cháy)', 'MQ9'],
            ['MQ-135 (Không khí / CO2 / NH3)', 'MQ135'],
          ]),
          'MODEL',
        )
        .appendField(t.gasPin)
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.gasTip);
    },
  };

  Blockly.Blocks['esp32_flame_detected'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.flameLabel)
        .appendField(digitalInPinField(), 'PIN')
        .appendField(t.flameSuffix);
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.flameTip);
    },
  };

  Blockly.Blocks['esp32_sound_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.soundLabel)
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.soundTip);
    },
  };

  // --- 6-Axis IMU & Others ---
  Blockly.Blocks['esp32_mpu6050_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.mpu6050Read)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.mpu6050Ax, 'AX'],
              [b.mpu6050Ay, 'AY'],
              [b.mpu6050Az, 'AZ'],
              [b.mpu6050Gx, 'GX'],
              [b.mpu6050Gy, 'GY'],
              [b.mpu6050Gz, 'GZ'],
              [b.mpu6050Temp, 'TEMP'],
            ];
          }),
          'METRIC',
        )
        .appendField(t.mpu6050Label);
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.mpu6050Tip);
    },
  };

  Blockly.Blocks['esp32_magnetic_detected'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.magneticLabel)
        .appendField(digitalInPinField(), 'PIN')
        .appendField(t.magneticSuffix);
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.magneticTip);
    },
  };

  Blockly.Blocks['esp32_joystick_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.joystickLabel)
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.joystickTip);
    },
  };
}
