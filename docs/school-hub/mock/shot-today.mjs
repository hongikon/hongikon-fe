import { chromium } from '/Users/eliashoon/Documents/project/hongikon/builds/pw/node_modules/playwright-core/index.mjs'
import path from 'path'
const here = path.dirname(new URL(import.meta.url).pathname)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const p = await b.newPage({ viewport: { width: 1900, height: 1100 }, deviceScaleFactor: 2 })
await p.goto('file://' + here + '/today.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
await p.locator('.board').screenshot({ path: here + '/13-오늘시안-전체.png' })
const phones = await p.locator('.row > div').all()
const names = ['13a-오늘홈', '13b-학사일정', '13c-곧마감', '13d-열람실']
for (let i = 0; i < phones.length; i++) await phones[i].screenshot({ path: `${here}/${names[i]}.png` })
await b.close()
