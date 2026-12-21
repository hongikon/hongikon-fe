import { chromium } from '/Users/eliashoon/Documents/project/hongikon/builds/pw/node_modules/playwright-core/index.mjs'
import path from 'path'
const here = path.dirname(new URL(import.meta.url).pathname)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const p = await b.newPage({ viewport: { width: 2300, height: 1100 }, deviceScaleFactor: 2 })
await p.goto('file://' + here + '/home7.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
await p.locator('.board').screenshot({ path: here + '/20-홈전체구성-전체.png' })
const cols = await p.locator('.row > div').all()
const names = ['20a-첫화면', '20b-서비스와게시판', '20c-아래쪽', '20d-대응표']
for (let i = 0; i < cols.length; i++) await cols[i].screenshot({ path: `${here}/${names[i]}.png` })
await b.close()
