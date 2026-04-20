const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const SVG = path.join(__dirname, '..', 'build', 'icon.svg')
const OUT = path.join(__dirname, '..', 'build')

const SIZES = [16, 24, 32, 48, 64, 128, 256, 512]

async function main() {
  const { default: pngToIco } = await import('png-to-ico')
  const svg = fs.readFileSync(SVG)

  const pngs = []
  for (const size of SIZES) {
    const buf = await sharp(svg).resize(size, size).png().toBuffer()
    const file = path.join(OUT, `icon-${size}.png`)
    fs.writeFileSync(file, buf)
    pngs.push(file)
  }

  fs.copyFileSync(path.join(OUT, 'icon-512.png'), path.join(OUT, 'icon.png'))

  const icoBuf = await pngToIco(pngs.filter(p => /icon-(16|24|32|48|64|128|256)\.png$/.test(p)))
  fs.writeFileSync(path.join(OUT, 'icon.ico'), icoBuf)

  for (const p of pngs) {
    if (!p.endsWith('icon-512.png')) fs.unlinkSync(p)
  }
  fs.unlinkSync(path.join(OUT, 'icon-512.png'))

  console.log('Generated build/icon.ico and build/icon.png')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
