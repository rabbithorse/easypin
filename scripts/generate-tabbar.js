const sharp = require('sharp')
const path = require('path')
const fs = require('fs')

const outputDir = path.resolve(__dirname, '../miniprogram/src/static/tabbar')
fs.mkdirSync(outputDir, { recursive: true })

const SIZE = 40
const COLOR_NORMAL = '#999999'
const COLOR_ACTIVE = '#4B7BEC'

// SVG path data for each icon
const svgPaths = {
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  message: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z',
  mine: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
}

function makeSvg(pathData, color) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 24 24">
      <path fill="${color}" d="${pathData}"/>
    </svg>`
  )
}

async function generate() {
  for (const [name, pathData] of Object.entries(svgPaths)) {
    // normal (inactive)
    await sharp(makeSvg(pathData, COLOR_NORMAL))
      .png({ compressionLevel: 9, palette: true })
      .toFile(path.join(outputDir, `${name}.png`))
    console.log(`✓ ${name}.png`)

    // active
    await sharp(makeSvg(pathData, COLOR_ACTIVE))
      .png({ compressionLevel: 9, palette: true })
      .toFile(path.join(outputDir, `${name}-active.png`))
    console.log(`✓ ${name}-active.png`)
  }
  console.log('\nAll tabbar icons generated!')
}

generate().catch(err => {
  console.error('Failed:', err.message)
  process.exit(1)
})
