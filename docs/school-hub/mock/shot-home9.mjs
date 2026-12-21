import { chromium } from '/Users/eliashoon/Documents/project/hongikon/builds/pw/node_modules/playwright-core/index.mjs'
import path from 'path'
const here = path.dirname(new URL(import.meta.url).pathname)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const p = await b.newPage({ viewport: { width: 1800, height: 1100 }, deviceScaleFactor: 2 })
await p.goto('file://' + here + '/home9.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
await p.locator('.board').screenshot({ path: here + '/22-홈종합안-전체.png' })
const cols = await p.locator('.row > div').all()
const names = ['22a-처음쓰는사람', '22b-이야기와뜨는글', '22c-시간표있는사람']
for (let i = 0; i < cols.length; i++) await cols[i].screenshot({ path: `${here}/${names[i]}.png` })
await b.close()
