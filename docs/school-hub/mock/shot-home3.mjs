import { chromium } from '/Users/eliashoon/Documents/project/hongikon/builds/pw/node_modules/playwright-core/index.mjs'
import path from 'path'
const here = path.dirname(new URL(import.meta.url).pathname)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const p = await b.newPage({ viewport: { width: 1900, height: 1100 }, deviceScaleFactor: 2 })
await p.goto('file://' + here + '/home3.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
await p.locator('.board').screenshot({ path: here + '/16-홈시안4-전체.png' })
const phones = await p.locator('.row > div').all()
const names = ['16a-홈-다음일정', '16b-다가오는일정', '16c-시험일정확인']
for (let i = 0; i < phones.length; i++) await phones[i].screenshot({ path: `${here}/${names[i]}.png` })
await b.close()
