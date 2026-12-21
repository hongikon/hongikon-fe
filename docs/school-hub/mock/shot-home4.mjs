import { chromium } from '/Users/eliashoon/Documents/project/hongikon/builds/pw/node_modules/playwright-core/index.mjs'
import path from 'path'
const here = path.dirname(new URL(import.meta.url).pathname)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const p = await b.newPage({ viewport: { width: 2100, height: 1100 }, deviceScaleFactor: 2 })
await p.goto('file://' + here + '/home4.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
await p.locator('.board').screenshot({ path: here + '/17-UX개선시안-전체.png' })
const phones = await p.locator('.row > div').all()
const names = ['17a-담기시트', '17b-변경제안', '17c-수강신청직전홈', '17d-일정상세']
for (let i = 0; i < phones.length; i++) await phones[i].screenshot({ path: `${here}/${names[i]}.png` })
await b.close()
