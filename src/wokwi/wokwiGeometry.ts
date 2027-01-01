import type { ElementPin } from '@wokwi/elements';

export interface WokwiElementGeometry {
  width: number;
  height: number;
  imageYOffset?: number;
  pins: ElementPin[];
}

export const WOKWI_GEOMETRY: Record<string, WokwiElementGeometry> = {
  "wokwi-analog-joystick": {
    "width": 102.8,
    "height": 120.2,
    "pins": [
      {
        "name": "VCC",
        "x": 33,
        "y": 115.8,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "VERT",
        "x": 42.6,
        "y": 115.8,
        "signals": [
          {
            "type": "analog",
            "channel": 0
          }
        ]
      },
      {
        "name": "HORZ",
        "x": 52.2,
        "y": 115.8,
        "signals": [
          {
            "type": "analog",
            "channel": 1
          }
        ]
      },
      {
        "name": "SEL",
        "x": 61.8,
        "y": 115.8
      },
      {
        "name": "GND",
        "x": 71.4,
        "y": 115.8,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      }
    ]
  },
  "wokwi-arduino-mega": {
    "width": 388,
    "height": 192,
    "pins": [
      {
        "name": "SCL",
        "x": 90,
        "y": 9,
        "signals": [
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      },
      {
        "name": "SDA",
        "x": 100,
        "y": 9,
        "signals": [
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "AREF",
        "x": 109,
        "y": 9
      },
      {
        "name": "GND.1",
        "x": 119,
        "y": 9,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "13",
        "x": 129,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "12",
        "x": 138,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "11",
        "x": 148,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "10",
        "x": 157.5,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "9",
        "x": 167.5,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "8",
        "x": 177,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "7",
        "x": 190,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "6",
        "x": 200,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "5",
        "x": 209.5,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "4",
        "x": 219,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "3",
        "x": 228.5,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "2",
        "x": 238,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "1",
        "x": 247.5,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 0
          }
        ]
      },
      {
        "name": "0",
        "x": 257.5,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 0
          }
        ]
      },
      {
        "name": "14",
        "x": 270.5,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 3
          }
        ]
      },
      {
        "name": "15",
        "x": 280,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 3
          }
        ]
      },
      {
        "name": "16",
        "x": 289.5,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 2
          }
        ]
      },
      {
        "name": "17",
        "x": 299,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 2
          }
        ]
      },
      {
        "name": "18",
        "x": 308.5,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 1
          }
        ]
      },
      {
        "name": "19",
        "x": 318.5,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 1
          }
        ]
      },
      {
        "name": "20",
        "x": 328,
        "y": 9,
        "signals": [
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "21",
        "x": 337.5,
        "y": 9,
        "signals": [
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      },
      {
        "name": "5V.1",
        "x": 361,
        "y": 8,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "5V.2",
        "x": 371,
        "y": 8,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "22",
        "x": 361,
        "y": 17.5
      },
      {
        "name": "23",
        "x": 371,
        "y": 17.5
      },
      {
        "name": "24",
        "x": 361,
        "y": 27.3
      },
      {
        "name": "25",
        "x": 371,
        "y": 27.3
      },
      {
        "name": "26",
        "x": 361,
        "y": 36.8
      },
      {
        "name": "27",
        "x": 371,
        "y": 36.8
      },
      {
        "name": "28",
        "x": 361,
        "y": 46.3
      },
      {
        "name": "29",
        "x": 371,
        "y": 46.3
      },
      {
        "name": "30",
        "x": 361,
        "y": 56
      },
      {
        "name": "31",
        "x": 371,
        "y": 56
      },
      {
        "name": "32",
        "x": 361,
        "y": 65.5
      },
      {
        "name": "33",
        "x": 371,
        "y": 65.5
      },
      {
        "name": "34",
        "x": 361,
        "y": 75
      },
      {
        "name": "35",
        "x": 371,
        "y": 75
      },
      {
        "name": "36",
        "x": 361,
        "y": 84.5
      },
      {
        "name": "37",
        "x": 371,
        "y": 84.5
      },
      {
        "name": "38",
        "x": 361,
        "y": 94.3
      },
      {
        "name": "39",
        "x": 371,
        "y": 94.3
      },
      {
        "name": "40",
        "x": 361,
        "y": 103.8
      },
      {
        "name": "41",
        "x": 371,
        "y": 103.8
      },
      {
        "name": "42",
        "x": 361,
        "y": 113.5
      },
      {
        "name": "43",
        "x": 371,
        "y": 113.5
      },
      {
        "name": "44",
        "x": 361,
        "y": 123,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "45",
        "x": 371,
        "y": 123,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "46",
        "x": 361,
        "y": 132.8,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "47",
        "x": 371,
        "y": 132.8
      },
      {
        "name": "48",
        "x": 361,
        "y": 142.3
      },
      {
        "name": "49",
        "x": 371,
        "y": 142.3
      },
      {
        "name": "50",
        "x": 361,
        "y": 152,
        "signals": [
          {
            "type": "spi",
            "signal": "MISO",
            "bus": 0
          }
        ]
      },
      {
        "name": "51",
        "x": 371,
        "y": 152,
        "signals": [
          {
            "type": "spi",
            "signal": "MOSI",
            "bus": 0
          }
        ]
      },
      {
        "name": "52",
        "x": 361,
        "y": 161.5,
        "signals": [
          {
            "type": "spi",
            "signal": "SCK",
            "bus": 0
          }
        ]
      },
      {
        "name": "53",
        "x": 371,
        "y": 161.5
      },
      {
        "name": "GND.4",
        "x": 361,
        "y": 171.3,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "GND.5",
        "x": 371,
        "y": 171.3,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "IOREF",
        "x": 136,
        "y": 184.5
      },
      {
        "name": "RESET",
        "x": 145.5,
        "y": 184.5
      },
      {
        "name": "3.3V",
        "x": 155,
        "y": 184.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 3.3
          }
        ]
      },
      {
        "name": "5V",
        "x": 164.5,
        "y": 184.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "GND.2",
        "x": 174.3,
        "y": 184.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "GND.3",
        "x": 183.8,
        "y": 184.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VIN",
        "x": 193.5,
        "y": 184.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "A0",
        "x": 208.5,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 0
          }
        ]
      },
      {
        "name": "A1",
        "x": 218,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 1
          }
        ]
      },
      {
        "name": "A2",
        "x": 227.5,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 2
          }
        ]
      },
      {
        "name": "A3",
        "x": 237.3,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 3
          }
        ]
      },
      {
        "name": "A4",
        "x": 246.8,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 4
          }
        ]
      },
      {
        "name": "A5",
        "x": 256.3,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 5
          }
        ]
      },
      {
        "name": "A6",
        "x": 266,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 6
          }
        ]
      },
      {
        "name": "A7",
        "x": 275.5,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 7
          }
        ]
      },
      {
        "name": "A8",
        "x": 290.3,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 8
          }
        ]
      },
      {
        "name": "A9",
        "x": 300,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 9
          }
        ]
      },
      {
        "name": "A10",
        "x": 309.5,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 10
          }
        ]
      },
      {
        "name": "A11",
        "x": 319.3,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 11
          }
        ]
      },
      {
        "name": "A12",
        "x": 328.8,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 12
          }
        ]
      },
      {
        "name": "A13",
        "x": 338.5,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 13
          }
        ]
      },
      {
        "name": "A14",
        "x": 348,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 14
          }
        ]
      },
      {
        "name": "A15",
        "x": 357.8,
        "y": 184.5,
        "signals": [
          {
            "type": "analog",
            "channel": 15
          }
        ]
      }
    ]
  },
  "wokwi-arduino-nano": {
    "width": 169.7,
    "height": 67.3,
    "pins": [
      {
        "name": "12",
        "x": 19.7,
        "y": 4.8,
        "signals": [
          {
            "type": "spi",
            "signal": "MISO",
            "bus": 0
          }
        ]
      },
      {
        "name": "11",
        "x": 29.3,
        "y": 4.8,
        "signals": [
          {
            "type": "spi",
            "signal": "MOSI",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "10",
        "x": 38.9,
        "y": 4.8,
        "signals": [
          {
            "type": "spi",
            "signal": "SS",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "9",
        "x": 48.5,
        "y": 4.8,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "8",
        "x": 58.1,
        "y": 4.8
      },
      {
        "name": "7",
        "x": 67.7,
        "y": 4.8
      },
      {
        "name": "6",
        "x": 77.3,
        "y": 4.8,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "5",
        "x": 86.9,
        "y": 4.8,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "4",
        "x": 96.5,
        "y": 4.8
      },
      {
        "name": "3",
        "x": 106.1,
        "y": 4.8,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "2",
        "x": 115.7,
        "y": 4.8
      },
      {
        "name": "GND.2",
        "x": 125.3,
        "y": 4.8,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "RESET.2",
        "x": 134.9,
        "y": 4.8
      },
      {
        "name": "0",
        "x": 144.5,
        "y": 4.8,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 0
          }
        ]
      },
      {
        "name": "1",
        "x": 154.1,
        "y": 4.8,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 0
          }
        ]
      },
      {
        "name": "13",
        "x": 19.7,
        "y": 62.4,
        "signals": [
          {
            "type": "spi",
            "signal": "SCK",
            "bus": 0
          }
        ]
      },
      {
        "name": "3.3V",
        "x": 29.3,
        "y": 62.4,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 3.3
          }
        ]
      },
      {
        "name": "AREF",
        "x": 38.9,
        "y": 62.4
      },
      {
        "name": "A0",
        "x": 48.5,
        "y": 62.4,
        "signals": [
          {
            "type": "analog",
            "channel": 0
          }
        ]
      },
      {
        "name": "A1",
        "x": 58.1,
        "y": 62.4,
        "signals": [
          {
            "type": "analog",
            "channel": 1
          }
        ]
      },
      {
        "name": "A2",
        "x": 67.7,
        "y": 62.4,
        "signals": [
          {
            "type": "analog",
            "channel": 2
          }
        ]
      },
      {
        "name": "A3",
        "x": 77.3,
        "y": 62.4,
        "signals": [
          {
            "type": "analog",
            "channel": 3
          }
        ]
      },
      {
        "name": "A4",
        "x": 86.9,
        "y": 62.4,
        "signals": [
          {
            "type": "analog",
            "channel": 4
          },
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "A5",
        "x": 96.5,
        "y": 62.4,
        "signals": [
          {
            "type": "analog",
            "channel": 5
          },
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      },
      {
        "name": "A6",
        "x": 106.1,
        "y": 62.4,
        "signals": [
          {
            "type": "analog",
            "channel": 6
          }
        ]
      },
      {
        "name": "A7",
        "x": 115.7,
        "y": 62.4,
        "signals": [
          {
            "type": "analog",
            "channel": 7
          }
        ]
      },
      {
        "name": "5V",
        "x": 125.3,
        "y": 62.4,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "RESET",
        "x": 134.9,
        "y": 62.4
      },
      {
        "name": "GND.1",
        "x": 144.5,
        "y": 62.4,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VIN",
        "x": 154.1,
        "y": 62.4,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "12.2",
        "x": 163.7,
        "y": 43.2,
        "signals": [
          {
            "type": "spi",
            "signal": "MISO",
            "bus": 0
          }
        ]
      },
      {
        "name": "5V.2",
        "x": 154.1,
        "y": 43.2,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "13.2",
        "x": 163.7,
        "y": 33.6,
        "signals": [
          {
            "type": "spi",
            "signal": "SCK",
            "bus": 0
          }
        ]
      },
      {
        "name": "11.2",
        "x": 154.1,
        "y": 33.6,
        "signals": [
          {
            "type": "spi",
            "signal": "MOSI",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "RESET.3",
        "x": 163.7,
        "y": 24
      },
      {
        "name": "GND.3",
        "x": 154.1,
        "y": 24,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      }
    ]
  },
  "wokwi-arduino-uno": {
    "width": 274.3,
    "height": 201.6,
    "pins": [
      {
        "name": "A5.2",
        "x": 87,
        "y": 9,
        "signals": [
          {
            "type": "analog",
            "channel": 5
          },
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      },
      {
        "name": "A4.2",
        "x": 97,
        "y": 9,
        "signals": [
          {
            "type": "analog",
            "channel": 4
          },
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "AREF",
        "x": 106,
        "y": 9
      },
      {
        "name": "GND.1",
        "x": 115.5,
        "y": 9,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "13",
        "x": 125,
        "y": 9,
        "signals": [
          {
            "type": "spi",
            "signal": "SCK",
            "bus": 0
          }
        ]
      },
      {
        "name": "12",
        "x": 134.5,
        "y": 9,
        "signals": [
          {
            "type": "spi",
            "signal": "MISO",
            "bus": 0
          }
        ]
      },
      {
        "name": "11",
        "x": 144,
        "y": 9,
        "signals": [
          {
            "type": "spi",
            "signal": "MOSI",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "10",
        "x": 153.5,
        "y": 9,
        "signals": [
          {
            "type": "spi",
            "signal": "SS",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "9",
        "x": 163,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "8",
        "x": 173,
        "y": 9
      },
      {
        "name": "7",
        "x": 189,
        "y": 9
      },
      {
        "name": "6",
        "x": 198.5,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "5",
        "x": 208,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "4",
        "x": 217.5,
        "y": 9
      },
      {
        "name": "3",
        "x": 227,
        "y": 9,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "2",
        "x": 236.5,
        "y": 9
      },
      {
        "name": "1",
        "x": 246,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 0
          }
        ]
      },
      {
        "name": "0",
        "x": 255.5,
        "y": 9,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 0
          }
        ]
      },
      {
        "name": "IOREF",
        "x": 131,
        "y": 191.5
      },
      {
        "name": "RESET",
        "x": 140.5,
        "y": 191.5
      },
      {
        "name": "3.3V",
        "x": 150,
        "y": 191.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 3.3
          }
        ]
      },
      {
        "name": "5V",
        "x": 160,
        "y": 191.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "GND.2",
        "x": 169.5,
        "y": 191.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "GND.3",
        "x": 179,
        "y": 191.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VIN",
        "x": 188.5,
        "y": 191.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "A0",
        "x": 208,
        "y": 191.5,
        "signals": [
          {
            "type": "analog",
            "channel": 0
          }
        ]
      },
      {
        "name": "A1",
        "x": 217.5,
        "y": 191.5,
        "signals": [
          {
            "type": "analog",
            "channel": 1
          }
        ]
      },
      {
        "name": "A2",
        "x": 227,
        "y": 191.5,
        "signals": [
          {
            "type": "analog",
            "channel": 2
          }
        ]
      },
      {
        "name": "A3",
        "x": 236.5,
        "y": 191.5,
        "signals": [
          {
            "type": "analog",
            "channel": 3
          }
        ]
      },
      {
        "name": "A4",
        "x": 246,
        "y": 191.5,
        "signals": [
          {
            "type": "analog",
            "channel": 4
          },
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "A5",
        "x": 255.5,
        "y": 191.5,
        "signals": [
          {
            "type": "analog",
            "channel": 5
          },
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      }
    ]
  },
  "wokwi-big-sound-sensor": {
    "width": 140.1,
    "height": 50.4,
    "pins": [
      {
        "name": "AOUT",
        "x": 0,
        "y": 11
      },
      {
        "name": "GND",
        "x": 0,
        "y": 20.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 0,
        "y": 30.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "DOUT",
        "x": 0,
        "y": 40.5
      }
    ]
  },
  "wokwi-buzzer": {
    "width": 64.3,
    "height": 75.6,
    "imageYOffset": 8,
    "pins": [
      {
        "name": "1",
        "x": 27,
        "y": 84
      },
      {
        "name": "2",
        "x": 37,
        "y": 84
      }
    ]
  },
  "wokwi-dht22": {
    "width": 57.1,
    "height": 116.7,
    "pins": [
      {
        "name": "VCC",
        "x": 15,
        "y": 114.9,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "SDA",
        "x": 24.5,
        "y": 114.9
      },
      {
        "name": "NC",
        "x": 34.1,
        "y": 114.9
      },
      {
        "name": "GND",
        "x": 43.8,
        "y": 114.9,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      }
    ]
  },
  "wokwi-ds1307": {
    "width": 97.5,
    "height": 84,
    "pins": [
      {
        "name": "GND",
        "x": 9.5,
        "y": 15,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "5V",
        "x": 9.5,
        "y": 25,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "SDA",
        "x": 9.5,
        "y": 34.5,
        "signals": [
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "SCL",
        "x": 9.5,
        "y": 44,
        "signals": [
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      },
      {
        "name": "SQW",
        "x": 9.5,
        "y": 54
      }
    ]
  },
  "wokwi-esp32-devkit-v1": {
    "width": 106.6,
    "height": 204.3,
    "pins": [
      {
        "name": "VIN",
        "x": 5,
        "y": 158.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "GND.2",
        "x": 5,
        "y": 149,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "D13",
        "x": 5,
        "y": 139.5,
        "signals": [
          {
            "type": "spi",
            "signal": "MOSI",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D12",
        "x": 5,
        "y": 130.4,
        "signals": [
          {
            "type": "spi",
            "signal": "MISO",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D14",
        "x": 5,
        "y": 120,
        "signals": [
          {
            "type": "spi",
            "signal": "SCK",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D27",
        "x": 5,
        "y": 110.8,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D26",
        "x": 5,
        "y": 101,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D25",
        "x": 5,
        "y": 91.3,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D33",
        "x": 5,
        "y": 81.7,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D32",
        "x": 5,
        "y": 72.2,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D35",
        "x": 5,
        "y": 62.9
      },
      {
        "name": "D34",
        "x": 5,
        "y": 53.1
      },
      {
        "name": "VN",
        "x": 5,
        "y": 44
      },
      {
        "name": "VP",
        "x": 5,
        "y": 34
      },
      {
        "name": "EN",
        "x": 5,
        "y": 24
      },
      {
        "name": "3V3",
        "x": 101.3,
        "y": 158.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 3.3
          }
        ]
      },
      {
        "name": "GND.1",
        "x": 101.3,
        "y": 149,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "D15",
        "x": 101.3,
        "y": 139.5,
        "signals": [
          {
            "type": "spi",
            "signal": "SS",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D2",
        "x": 101.3,
        "y": 130.4,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D4",
        "x": 101.3,
        "y": 120,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "RX2",
        "x": 101.3,
        "y": 110.8,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 2
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "TX2",
        "x": 101.3,
        "y": 101,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 2
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D5",
        "x": 101.3,
        "y": 91.3,
        "signals": [
          {
            "type": "spi",
            "signal": "SS",
            "bus": 1
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D18",
        "x": 101.3,
        "y": 81.7,
        "signals": [
          {
            "type": "spi",
            "signal": "SCK",
            "bus": 1
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D19",
        "x": 101.3,
        "y": 72.2,
        "signals": [
          {
            "type": "spi",
            "signal": "MISO",
            "bus": 1
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D21",
        "x": 101.3,
        "y": 62.9,
        "signals": [
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "RX0",
        "x": 101.3,
        "y": 53.1,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "TX0",
        "x": 101.3,
        "y": 44,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D22",
        "x": 101.3,
        "y": 34,
        "signals": [
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D23",
        "x": 101.3,
        "y": 24,
        "signals": [
          {
            "type": "spi",
            "signal": "MOSI",
            "bus": 1
          },
          {
            "type": "pwm"
          }
        ]
      }
    ]
  },
  "wokwi-flame-sensor": {
    "width": 200,
    "height": 61.5,
    "pins": [
      {
        "name": "VCC",
        "x": 199,
        "y": 14.6,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "GND",
        "x": 199,
        "y": 24.3,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "DOUT",
        "x": 199,
        "y": 34
      },
      {
        "name": "AOUT",
        "x": 199,
        "y": 43.7
      }
    ]
  },
  "wokwi-gas-sensor": {
    "width": 136.9,
    "height": 62.8,
    "pins": [
      {
        "name": "AOUT",
        "x": 137,
        "y": 16.5
      },
      {
        "name": "DOUT",
        "x": 137,
        "y": 26.4
      },
      {
        "name": "GND",
        "x": 137,
        "y": 36.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 137,
        "y": 46.2,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      }
    ]
  },
  "wokwi-hc-sr04": {
    "width": 170.1,
    "height": 94.5,
    "pins": [
      {
        "name": "VCC",
        "x": 71.3,
        "y": 94.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "TRIG",
        "x": 81.3,
        "y": 94.5
      },
      {
        "name": "ECHO",
        "x": 91.3,
        "y": 94.5
      },
      {
        "name": "GND",
        "x": 101.3,
        "y": 94.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      }
    ]
  },
  "wokwi-heart-beat-sensor": {
    "width": 88.4,
    "height": 79.2,
    "pins": [
      {
        "name": "GND",
        "x": 87,
        "y": 17.8,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 87,
        "y": 27.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "OUT",
        "x": 87,
        "y": 37.5
      }
    ]
  },
  "wokwi-hx711": {
    "width": 219.2,
    "height": 162.5,
    "pins": [
      {
        "name": "VCC",
        "x": 7,
        "y": 55,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "DT",
        "x": 7,
        "y": 36.3
      },
      {
        "name": "SCK",
        "x": 7,
        "y": 46.2
      },
      {
        "name": "GND",
        "x": 7,
        "y": 26.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      }
    ]
  },
  "wokwi-ir-receiver": {
    "width": 61.1,
    "height": 88.8,
    "pins": [
      {
        "name": "GND",
        "x": 21,
        "y": 87.8,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 30.6,
        "y": 87.8,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "DAT",
        "x": 40.2,
        "y": 87.8
      }
    ]
  },
  "wokwi-ks2e-m-dc5": {
    "width": 79.4,
    "height": 37.8,
    "pins": [
      {
        "name": "NO2",
        "x": 5.5,
        "y": 5.1
      },
      {
        "name": "NC2",
        "x": 25,
        "y": 5.1
      },
      {
        "name": "P2",
        "x": 45,
        "y": 5.1
      },
      {
        "name": "COIL2",
        "x": 74,
        "y": 5.1,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "NO1",
        "x": 5.5,
        "y": 32.7
      },
      {
        "name": "NC1",
        "x": 25,
        "y": 32.7
      },
      {
        "name": "P1",
        "x": 45,
        "y": 32.7
      },
      {
        "name": "COIL1",
        "x": 74,
        "y": 32.7
      }
    ]
  },
  "wokwi-ky-040": {
    "width": 116.5,
    "height": 70.4,
    "pins": [
      {
        "name": "CLK",
        "x": 116,
        "y": 7.9
      },
      {
        "name": "DT",
        "x": 116,
        "y": 17.4
      },
      {
        "name": "SW",
        "x": 116,
        "y": 27
      },
      {
        "name": "VCC",
        "x": 116,
        "y": 36.3,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "GND",
        "x": 116,
        "y": 45.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      }
    ]
  },
  "wokwi-lcd1602": {
    "width": 302.4,
    "height": 136.1,
    "pins": [
      {
        "name": "GND",
        "x": 4,
        "y": 32,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 4,
        "y": 41.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "SDA",
        "x": 4,
        "y": 51,
        "signals": [
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "SCL",
        "x": 4,
        "y": 60.5,
        "signals": [
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      }
    ]
  },
  "wokwi-lcd2004": {
    "width": 355.5,
    "height": 179.5,
    "pins": [
      {
        "name": "GND",
        "x": 4,
        "y": 32,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 4,
        "y": 41.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "SDA",
        "x": 4,
        "y": 51,
        "signals": [
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "SCL",
        "x": 4,
        "y": 60.5,
        "signals": [
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      }
    ]
  },
  "wokwi-led-ring": {
    "width": 117.5,
    "height": 128.9,
    "pins": [
      {
        "name": "GND",
        "x": 44.4,
        "y": 128.9,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 54,
        "y": 128.9,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "DIN",
        "x": 63.6,
        "y": 128.9
      },
      {
        "name": "DOUT",
        "x": 73.2,
        "y": 128.9
      }
    ]
  },
  "wokwi-led": {
    "width": 40,
    "height": 50,
    "pins": [
      {
        "name": "A",
        "x": 25,
        "y": 42
      },
      {
        "name": "C",
        "x": 15,
        "y": 42
      }
    ]
  },
  "wokwi-membrane-keypad": {
    "width": 265.8,
    "height": 287.2,
    "pins": [
      {
        "name": "R1",
        "x": 100,
        "y": 338
      },
      {
        "name": "R2",
        "x": 110,
        "y": 338
      },
      {
        "name": "R3",
        "x": 119.5,
        "y": 338
      },
      {
        "name": "R4",
        "x": 129,
        "y": 338
      },
      {
        "name": "C1",
        "x": 138.5,
        "y": 338
      },
      {
        "name": "C2",
        "x": 148,
        "y": 338
      },
      {
        "name": "C3",
        "x": 157.8,
        "y": 338
      },
      {
        "name": "C4",
        "x": 167.5,
        "y": 338
      }
    ]
  },
  "wokwi-mpu6050": {
    "width": 81.6,
    "height": 61.2,
    "pins": [
      {
        "name": "INT",
        "x": 7.3,
        "y": 5.8
      },
      {
        "name": "AD0",
        "x": 16.9,
        "y": 5.8
      },
      {
        "name": "XCL",
        "x": 26.4,
        "y": 5.8
      },
      {
        "name": "XDA",
        "x": 36,
        "y": 5.8
      },
      {
        "name": "SDA",
        "x": 45.6,
        "y": 5.8,
        "signals": [
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "SCL",
        "x": 55.2,
        "y": 5.8,
        "signals": [
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      },
      {
        "name": "GND",
        "x": 64.8,
        "y": 5.8,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 74.4,
        "y": 5.8,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      }
    ]
  },
  "wokwi-nano-rp2040-connect": {
    "width": 168.5,
    "height": 67.9,
    "pins": [
      {
        "name": "D12",
        "x": 20.1,
        "y": 1,
        "signals": [
          {
            "type": "spi",
            "signal": "MISO",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D11",
        "x": 29.8,
        "y": 1,
        "signals": [
          {
            "type": "spi",
            "signal": "MOSI",
            "bus": 0
          },
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D10",
        "x": 39.3,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D9",
        "x": 48.9,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D8",
        "x": 58.5,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D7",
        "x": 68.1,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D6",
        "x": 77.7,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D5",
        "x": 87.3,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D4",
        "x": 96.9,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D3",
        "x": 106.5,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "D2",
        "x": 116.1,
        "y": 1,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      },
      {
        "name": "GND.1",
        "x": 125.2,
        "y": 1,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "RESET",
        "x": 135.3,
        "y": 1
      },
      {
        "name": "RX",
        "x": 153.9,
        "y": 1,
        "signals": [
          {
            "type": "usart",
            "signal": "RX",
            "bus": 0
          }
        ]
      },
      {
        "name": "TX",
        "x": 144.5,
        "y": 1,
        "signals": [
          {
            "type": "usart",
            "signal": "TX",
            "bus": 0
          }
        ]
      },
      {
        "name": "D13",
        "x": 20.1,
        "y": 67.5,
        "signals": [
          {
            "type": "spi",
            "signal": "SCK",
            "bus": 0
          }
        ]
      },
      {
        "name": "3.3V",
        "x": 29.7,
        "y": 67.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 3.3
          }
        ]
      },
      {
        "name": "AREF",
        "x": 39.3,
        "y": 67.5
      },
      {
        "name": "A0",
        "x": 48.8,
        "y": 67.5,
        "signals": [
          {
            "type": "analog",
            "channel": 0
          }
        ]
      },
      {
        "name": "A1",
        "x": 58.5,
        "y": 67.5,
        "signals": [
          {
            "type": "analog",
            "channel": 1
          }
        ]
      },
      {
        "name": "A2",
        "x": 68,
        "y": 67.5,
        "signals": [
          {
            "type": "analog",
            "channel": 2
          }
        ]
      },
      {
        "name": "A3",
        "x": 77.6,
        "y": 67.5,
        "signals": [
          {
            "type": "analog",
            "channel": 3
          }
        ]
      },
      {
        "name": "A4",
        "x": 87.3,
        "y": 67.5,
        "signals": [
          {
            "type": "analog",
            "channel": 4
          }
        ]
      },
      {
        "name": "A5",
        "x": 96.9,
        "y": 67.5,
        "signals": [
          {
            "type": "analog",
            "channel": 5
          }
        ]
      },
      {
        "name": "A6",
        "x": 106.5,
        "y": 67.5,
        "signals": [
          {
            "type": "analog",
            "channel": 6
          }
        ]
      },
      {
        "name": "A7",
        "x": 116.1,
        "y": 67.5,
        "signals": [
          {
            "type": "analog",
            "channel": 7
          }
        ]
      },
      {
        "name": "5V",
        "x": 125.5,
        "y": 67.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 5
          }
        ]
      },
      {
        "name": "RESET.2",
        "x": 134.9,
        "y": 67.5
      },
      {
        "name": "GND.2",
        "x": 145.3,
        "y": 67.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VIN",
        "x": 154.1,
        "y": 67.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      }
    ]
  },
  "wokwi-neopixel-matrix": {
    "width": 197.6,
    "height": 177.6,
    "pins": [
      {
        "name": "GND",
        "x": 86.3,
        "y": 181.4,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 95.9,
        "y": 181.4,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "DIN",
        "x": 105.5,
        "y": 181.4
      },
      {
        "name": "DOUT",
        "x": 115.1,
        "y": 181.4
      }
    ]
  },
  "wokwi-ntc-temperature-sensor": {
    "width": 135.4,
    "height": 71.8,
    "pins": [
      {
        "name": "GND",
        "x": 135,
        "y": 26.2,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 135,
        "y": 35.8,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "OUT",
        "x": 135,
        "y": 45.5,
        "signals": [
          {
            "type": "analog",
            "channel": 0
          }
        ]
      }
    ]
  },
  "wokwi-photoresistor-sensor": {
    "width": 173.7,
    "height": 61.5,
    "pins": [
      {
        "name": "VCC",
        "x": 172,
        "y": 16,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "GND",
        "x": 172,
        "y": 26,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "DO",
        "x": 172,
        "y": 35.8
      },
      {
        "name": "AO",
        "x": 172,
        "y": 45.5,
        "signals": [
          {
            "type": "analog",
            "channel": 0
          }
        ]
      }
    ]
  },
  "wokwi-pir-motion-sensor": {
    "width": 90.7,
    "height": 92.4,
    "pins": [
      {
        "name": "VCC",
        "x": 36.2,
        "y": 92,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "OUT",
        "x": 45.9,
        "y": 92
      },
      {
        "name": "GND",
        "x": 55.6,
        "y": 92,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      }
    ]
  },
  "wokwi-potentiometer": {
    "width": 75.6,
    "height": 75.6,
    "pins": [
      {
        "name": "GND",
        "x": 29,
        "y": 68.5,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "SIG",
        "x": 39,
        "y": 68.5,
        "signals": [
          {
            "type": "analog",
            "channel": 0
          }
        ]
      },
      {
        "name": "VCC",
        "x": 49,
        "y": 68.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      }
    ]
  },
  "wokwi-pushbutton": {
    "width": 67.3,
    "height": 45.4,
    "pins": [
      {
        "name": "1.l",
        "x": 0,
        "y": 13
      },
      {
        "name": "2.l",
        "x": 0,
        "y": 32
      },
      {
        "name": "1.r",
        "x": 67,
        "y": 13
      },
      {
        "name": "2.r",
        "x": 67,
        "y": 32
      }
    ]
  },
  "wokwi-rgb-led": {
    "width": 42.1,
    "height": 72.6,
    "pins": [
      {
        "name": "R",
        "x": 8.5,
        "y": 44
      },
      {
        "name": "COM",
        "x": 18,
        "y": 54
      },
      {
        "name": "G",
        "x": 26.4,
        "y": 44
      },
      {
        "name": "B",
        "x": 35.7,
        "y": 44
      }
    ]
  },
  "wokwi-servo": {
    "width": 170.1,
    "height": 119.5,
    "pins": [
      {
        "name": "GND",
        "x": 0,
        "y": 50,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "V+",
        "x": 0,
        "y": 59.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "PWM",
        "x": 0,
        "y": 69,
        "signals": [
          {
            "type": "pwm"
          }
        ]
      }
    ]
  },
  "wokwi-ssd1306": {
    "width": 150,
    "height": 116,
    "pins": [
      {
        "name": "DATA",
        "x": 36.5,
        "y": 12.5,
        "signals": [
          {
            "type": "i2c",
            "signal": "SDA",
            "bus": 0
          }
        ]
      },
      {
        "name": "CLK",
        "x": 45.5,
        "y": 12.5,
        "signals": [
          {
            "type": "i2c",
            "signal": "SCL",
            "bus": 0
          }
        ]
      },
      {
        "name": "DC",
        "x": 54.5,
        "y": 12.5
      },
      {
        "name": "RST",
        "x": 64.5,
        "y": 12.5
      },
      {
        "name": "CS",
        "x": 74.5,
        "y": 12.5
      },
      {
        "name": "3V3",
        "x": 83.5,
        "y": 12.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC",
            "voltage": 3.3
          }
        ]
      },
      {
        "name": "VIN",
        "x": 93.5,
        "y": 12.5,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "GND",
        "x": 103.5,
        "y": 12,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      }
    ]
  },
  "wokwi-stepper-motor": {
    "width": 220.3,
    "height": 235.5,
    "pins": [
      {
        "name": "A-",
        "x": 95.1,
        "y": 235.5
      },
      {
        "name": "A+",
        "x": 104.7,
        "y": 235.5
      },
      {
        "name": "B+",
        "x": 114.3,
        "y": 235.5
      },
      {
        "name": "B-",
        "x": 123.9,
        "y": 235.5
      }
    ]
  },
  "wokwi-tilt-switch": {
    "width": 88.4,
    "height": 55.6,
    "pins": [
      {
        "name": "GND",
        "x": 88,
        "y": 18,
        "signals": [
          {
            "type": "power",
            "signal": "GND"
          }
        ]
      },
      {
        "name": "VCC",
        "x": 88,
        "y": 27.8,
        "signals": [
          {
            "type": "power",
            "signal": "VCC"
          }
        ]
      },
      {
        "name": "OUT",
        "x": 88,
        "y": 37.5
      }
    ]
  }
} as unknown as Record<string, WokwiElementGeometry>;

export function getWokwiGeometry(tag: string): WokwiElementGeometry {
  return (
    WOKWI_GEOMETRY[tag] ?? {
      width: 140,
      height: 96,
      pins: [],
    }
  );
}

export function getCustomBreakoutGeometry(pins: string[]): {
  width: number;
  height: number;
  pinInfo: ElementPin[];
} {
  const safePins = pins.length > 0 ? pins : ['VCC', 'GND', 'SIG'];
  const width = Math.max(120, safePins.length * 22 + 24);
  const height = 76;
  const startX = Math.round((width - (safePins.length - 1) * 22) / 2);
  const pinInfo: ElementPin[] = safePins.map((name, idx) => ({
    name,
    x: startX + idx * 22,
    y: height - 8,
    signals: [],
  }));
  return { width, height, pinInfo };
}
