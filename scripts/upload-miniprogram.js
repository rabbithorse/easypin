const ci = require('miniprogram-ci')
const path = require('path')
const pkg = require('../miniprogram/package.json')

const version = pkg.version
const appid = 'wxd2969575854c41ab'
const keyPath = path.resolve(__dirname, '../doc/private.wxd2969575854c41ab.key')
const projectPath = path.resolve(__dirname, '../miniprogram/dist/build/mp-weixin')

async function upload() {
  const project = new ci.Project({
    appid,
    type: 'miniProgram',
    projectPath,
    privateKeyPath: keyPath,
    ignores: ['node_modules/**/*'],
  })

  console.log(`Uploading v${version}...`)

  await ci.upload({
    project,
    version,
    desc: `v${version} - ${new Date().toLocaleString('zh-CN')}`,
    setting: {
      es6: true,
      minify: true,
    },
    onProgressUpdate: console.log,
  })

  console.log(`Upload success: v${version}`)
}

upload().catch((err) => {
  console.error('Upload failed:', err.message)
  process.exit(1)
})
