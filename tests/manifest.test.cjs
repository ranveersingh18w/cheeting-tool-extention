const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
for (const dir of ['.', 'hybrid']) {
  if (dir === 'hybrid' && !fs.existsSync(dir)) continue
  test(dir + ' MV3 entry points and icons exist', () => {
    const m = JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')))
    assert.equal(m.manifest_version, 3)
    for (const file of [m.action.default_popup, m.background.service_worker,
      ...Object.values(m.icons), ...m.content_scripts.flatMap(group => group.js)]) {
      assert.ok(fs.existsSync(path.join(dir,file)), file)
    }
  })
}
