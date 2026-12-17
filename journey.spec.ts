import {test,expect} from '@playwright/test'
import type { Page } from '@playwright/test'
test.use({viewport:{width:390,height:844},launchOptions:{executablePath:process.env.CHROME_PATH,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}})

async function touchTarget(page: Page) {
 const result = page.waitForResponse(response =>
   response.url().endsWith('/api/play') && response.request().postDataJSON()?.type==='pulse')
 await page.locator('.orb').first().dispatchEvent('click',{},{timeout:12000})
 const response = await result
 const payload = await response.json()
 expect(response.ok(),payload.error).toBe(true)
 await expect(page.getByText(/1 pts/)).toBeVisible()
}
test('guest plays Orbit Break with a synthetic camera',async({page})=>{
 const base=process.env.BASE_URL||'http://localhost:3000'
 page.on('pageerror',e=>console.log(e.message))
 await page.goto(base)
 await page.getByPlaceholder('Pilot').fill('Sol')
 await page.getByText('Start solo challenge').click()
 await page.getByText('Enable camera overlay').click()
 await page.getByText('Ready up').click()
 await expect(page.getByText('Unready')).toBeVisible()
 await page.getByText('Launch match').click()
 await expect(page.locator('.orb').first()).toBeVisible({timeout:12000})
 await expect.poll(()=>page.locator('video').evaluate((v:HTMLVideoElement)=>v.videoWidth)).toBeGreaterThan(0)
 await touchTarget(page)
 console.log('Live status:',await page.locator('.row small').first().innerText())
 await page.screenshot({path:process.env.PRISM_SCREENSHOT||'test-results/orbit-break.png'})
 await page.reload()
 await expect(page.getByText(/1 pts/)).toBeVisible({timeout:12000})
 await page.getByText('Leave room').click()
 await expect(page.getByRole('heading',{name:'Choose your arena'})).toBeVisible()
})

test('camera denial preserves touch play and scanner recovery',async({page})=>{
 const base=process.env.BASE_URL||'http://localhost:3000'
 await page.addInitScript(()=>{
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')}
 })
 await page.goto(base)
 await page.getByText('Scan invitation').click()
 await expect(page.getByText('Camera unavailable')).toBeVisible()
 await page.getByText('Close scanner').click()
 await page.getByText('Start solo challenge').click()
 await page.getByText('Enable camera overlay').click()
 await page.getByText('Ready up').click()
 await expect(page.getByText('Unready')).toBeVisible()
 await page.getByText('Launch match').click()
 await expect(page.getByText('Retry camera')).toBeVisible()
 await touchTarget(page)
})
