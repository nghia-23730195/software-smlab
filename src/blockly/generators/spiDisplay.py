# Write-only software SPI keeps the selected GPIO assignments portable.
class _SpiTextDisplay:
    def __init__(self, model, clk, din, cs, dc, rst):
        self.model = model
        self.clk = Pin(clk, Pin.OUT, value=0)
        self.din = Pin(din, Pin.OUT)
        self.cs = Pin(cs, Pin.OUT, value=1)
        self.dc = Pin(dc, Pin.OUT)
        reset = Pin(rst, Pin.OUT, value=0)
        time.sleep_ms(20)
        reset(1)
        time.sleep_ms(150)
        if model == 'SSD1309':
            self.width = 128
            for cmd in (0xAE, 0xFD, 0x12, 0xD5, 0xA0, 0xA8, 63, 0xD3, 0, 0x40, 0xA1, 0xC8, 0xDA, 0x12, 0x81, 0x7F, 0x20, 2, 0xA4, 0xA6, 0xAF):
                self.send(0, bytes([cmd]))
            for page in range(8):
                self.send(0, bytes([0xB0 + page, 0, 0x10]))
                self.send(1, bytes(128))
        else:
            self.width = 128 if model == 'ST7735' else 240
            self.command(0x11)
            time.sleep_ms(150)
            self.command(0x3A, bytes([0x05 if model == 'ST7735' else 0x55]))
            self.command(0x36, bytes([0 if model == 'ST7789' else 8]))
            if model == 'ST7789':
                self.command(0x21)
            self.command(0x13)
            self.command(0x29)
            time.sleep_ms(20)

    def send(self, mode, data):
        self.dc(mode)
        self.cs(0)
        try:
            for byte in data:
                for bit in range(7, -1, -1):
                    self.din((byte >> bit) & 1)
                    self.clk(1)
                    self.clk(0)
        finally:
            self.cs(1)

    def command(self, code, data=None):
        self.send(0, bytes([code]))
        if data:
            self.send(1, data)

    def text(self, message):
        buf = bytearray(self.width)
        fb = framebuf.FrameBuffer(buf, self.width, 8, framebuf.MONO_VLSB)
        fb.text(str(message), 0, 0, 1)
        if self.model == 'SSD1309':
            self.send(0, bytes([0xB0, 0, 0x10]))
            self.send(1, buf)
        else:
            # ST7789 240x240 panels use the bottom 240 rows in portrait mode.
            y = 80 if self.model == 'ST7789' else 0
            self.command(0x2A, bytes([0, 0, 0, self.width - 1]))
            self.command(0x2B, bytes([0, y, 0, y + 7]))
            self.command(0x2C)
            line = bytearray(self.width * 2)
            for row in range(8):
                for x in range(self.width):
                    pixel = 255 if buf[x] & (1 << row) else 0
                    line[x * 2] = pixel
                    line[x * 2 + 1] = pixel
                self.send(1, line)
