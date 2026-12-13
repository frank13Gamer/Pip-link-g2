/** Raster treatment inspired by the supplied scanline Pip-Boy reference. */
type Ctx = CanvasRenderingContext2D

export function drawScout(c: Ctx) {
  c.save()
  c.scale(c.canvas.width / 120, c.canvas.height / 144)
  c.strokeStyle = c.fillStyle
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const line = (data: string, width = 2.5) => {
    c.lineWidth = width
    c.stroke(new Path2D(data))
  }
  // Scanlines and a low-contrast tube glow around the character.
  c.shadowColor = c.fillStyle as string
  c.shadowBlur = 5
  c.globalAlpha = .88
  line('M6 20V8H18 M102 8H114V20 M6 124V136H18 M102 136H114V124', 2)
  // Head: open hair, rounded skull, ears, cheerful expression and swept fringe.
  line('M39 36C36 31 35 24 38 18Q43 9 55 8Q69 5 78 14Q84 19 83 30L80 41Q77 48 69 51H49Q41 47 39 36Z', 3)
  line('M40 26Q36 22 37 17Q39 12 45 11Q42 18 49 19Q55 18 60 11Q63 8 66 8Q74 8 78 15Q72 15 69 20Q63 24 58 22Q51 20 47 26Q44 29 40 26Z', 3)
  line('M39 29Q32 28 34 36Q35 41 41 40 M80 29Q87 28 85 36Q84 41 79 40', 2.5)
  line('M45 30Q50 27 54 30 M67 30Q71 27 75 30 M48 34Q50 39 53 35 M67 35Q70 39 72 34 M56 42Q62 47 69 41', 2.2)
  line('M47 48L47 55Q60 62 74 54L74 47', 2.5)
  // Vault suit torso with collar, seams, belt and Pip-Boy wrist computer.
  line('M47 53L38 56Q32 60 29 68L25 81L38 87L43 77L42 102H78L77 77L82 87L95 81L91 68Q88 60 82 56L73 53', 3)
  line('M49 53L60 62L72 53 M60 62V72 M43 76L40 94 M77 76L80 94 M43 97H77', 2)
  // Upright working pose: one hand operating a compact Pip-Boy, the other waving.
  line('M31 66L20 76L17 87L21 91L28 85L39 77 M84 66L96 58L102 51L108 51L110 55L105 58L111 59L112 63L106 64L110 67L108 71L100 69L92 78L81 80', 3)
  line('M17 86L14 89L18 94L25 91L28 85 M101 51Q101 45 105 43Q109 44 108 51', 2.4)
  // Wrist terminal face and bright screen bars.
  line('M27 69L38 73L35 87L24 84Z', 2.3)
  c.fillRect(27, 75, 6, 2)
  c.fillRect(26, 79, 7, 1.5)
  // Trousers and confident wide stance with cuffed boots.
  line('M43 101L41 120L35 132L43 135L58 116L62 108L68 117L80 134L89 131L79 117L77 101', 3)
  line('M36 129L31 133L32 138L48 138L51 133 M79 132L76 137L91 138L94 135L88 130 M42 121L50 124 M76 121L68 124', 2.4)
  // Scanlines clipped to the figure create the phosphor CRT treatment.
  c.save()
  c.globalAlpha = .22
  c.lineWidth = 1
  for (let y = 10; y < 139; y += 3) {
    c.beginPath(); c.moveTo(10, y); c.lineTo(110, y); c.stroke()
  }
  c.restore()
  c.restore()
}
