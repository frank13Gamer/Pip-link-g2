// Sewn over the existing 384 px portrait. No extra image downloads.
export const outfits = [
  { id: 'dust', name: 'Dustline Ranger' },
  { id: 'coil', name: 'Reactor Mechanic' },
  { id: 'relaySuit', name: 'Radio Scout' },
  { id: 'post', name: 'Mojave Courier' },
]
export function dress(c: CanvasRenderingContext2D, id: string) {
  if (!outfits.some((i) => i.id === id)) return
  c.save()
  c.scale(c.canvas.width / 384, c.canvas.height / 384)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const green = '#72ff85',
    shade = '#103825',
    dark = '#010b05'
  function path(d: string, fill = dark, width = 5) {
    const p = new Path2D(d)
    c.strokeStyle = green
    c.lineWidth = width
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    c.stroke(p)
  }
  const line = (d: string) => path(d, '', 4)
  // Sleeves and belt sit inside the existing hands and legs.
  path('M79 143L161 126L195 142L222 126L309 144L306 177L237 176L236 241L150 241L149 178L80 178Z', shade)
  path('M148 223H238V245H148Z')
  path('M180 222H206V245H180Z', green)
  line('M101 141V176M287 141V176M150 142V179M236 142V179')
  switch (id) {
    case 'dust':
      path('M147 65L161 13L191 21L219 12L239 64Z', shade)
      path('M115 65Q189 49 270 65Q191 80 115 65Z')
      path('M158 128L228 129L191 184Z')
      path('M155 148L180 184L167 274L103 292L146 227ZM228 148L205 184L218 274L277 292L237 227Z')
      line('M158 177L169 188M225 177L216 188')
      break
    case 'coil':
      path('M142 76Q145 13 192 15Q237 13 244 76Z', shade)
      line('M185 17V48M201 17V48M131 75H254')
      path('M168 53H215V81H168Z')
      path('M198 151L172 190H191L183 213L216 171H195Z', green, 2)
      path('M128 137H157V169H120ZM228 137H257L266 169H228Z')
      break
    case 'relaySuit':
      path('M143 82Q136 17 192 12Q248 17 241 82L232 66Q194 30 153 66Z', shade)
      path('M133 66H157V105H133ZM231 66H254V105H231Z')
      line('M137 68L115 16M249 98L223 117H206M164 150V219M219 150V219')
      path('M172 156H211V208H172Z')
      line('M181 168H202M181 180H202M181 193H192')
      break
    case 'post':
      path('M143 54L154 18Q191 6 227 22L243 57Z', shade)
      path('M139 54H242L263 72H182Z')
      path('M158 126L236 201L226 220L141 137Z')
      path('M179 173H252V222H179Z', shade)
      line('M180 177L216 201L250 177')
  }
  c.restore()
}
