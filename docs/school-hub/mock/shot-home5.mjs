import { chromium } from '/Users/eliashoon/Documents/project/hongikon/builds/pw/node_modules/playwright-core/index.mjs'
import path from 'path'
const here = path.dirname(new URL(import.meta.url).pathname)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const p = await b.newPage({ viewport: { width: 2100, height: 1100 }, deviceScaleFactor: 2 })
await p.goto('file://' + here + '/home5.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
await p.locator('.board').screenshot({ path: here + '/18-학교서비스접근지도-전체.png' })
const phones = await p.locator('.row > div').all()
const names = ['18a-학교서비스', '18b-열람실', '18c-수강신청일정', '18d-접근지도']
for (let i = 0; i < phones.length; i++) await phones[i].screenshot({ path: `${here}/${names[i]}.png` })
await b.close()
