import { chromium } from '/Users/eliashoon/Documents/project/hongikon/builds/pw/node_modules/playwright-core/index.mjs'
import path from 'path'
const here = path.dirname(new URL(import.meta.url).pathname)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const p = await b.newPage({ viewport: { width: 1900, height: 1100 }, deviceScaleFactor: 2 })
await p.goto('file://' + here + '/home.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
await p.locator('.board').screenshot({ path: here + '/14-홈시안-전체.png' })
const phones = await p.locator('.row > div').all()
const names = ['14a-홈', '14b-전체메뉴', '14c-공지상세', '14d-탭구조']
for (let i = 0; i < phones.length; i++) await phones[i].screenshot({ path: `${here}/${names[i]}.png` })
await b.close()
