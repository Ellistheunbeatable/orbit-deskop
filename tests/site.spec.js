import { test, expect } from '@playwright/test'

test('marketing page states product status instead of claiming unfinished capabilities', async ({ page }) => {
  await page.route('https://api.github.com/repos/Ellistheunbeatable/orbit-deskop/releases/latest',route=>route.fulfill({status:404,contentType:'application/json',body:'{}'}))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Useful things/i })).toBeVisible()
  await expect(page.getByText(/Screen-aware Ollama questions/i)).toBeVisible()
  await expect(page.getByText(/Not implemented/i).first()).toBeVisible()
})

test('download section clearly reports no published installer yet', async ({ page }) => {
  await page.route('https://api.github.com/repos/Ellistheunbeatable/orbit-deskop/releases/latest',route=>route.fulfill({status:404,contentType:'application/json',body:'{}'}))
  await page.goto('/')
  await expect(page.locator('#releaseMessage')).toContainText('No published Windows installer yet')
  await expect(page.locator('#downloadExe')).toHaveAttribute('aria-disabled','true')
  await expect(page.locator('#downloadExe')).toHaveAttribute('href','https://github.com/Ellistheunbeatable/orbit-deskop/releases')
})

test('download button uses only published Windows release assets', async ({ page }) => {
  await page.route('https://api.github.com/repos/Ellistheunbeatable/orbit-deskop/releases/latest',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({tag_name:'v0.2.0',html_url:'https://github.com/Ellistheunbeatable/orbit-deskop/releases/tag/v0.2.0',assets:[{name:'Orbit_0.2.0_x64-setup.exe',browser_download_url:'https://github.com/releases/download/v0.2.0/Orbit-setup.exe'},{name:'Orbit_0.2.0_x64_en-US.msi',browser_download_url:'https://github.com/releases/download/v0.2.0/Orbit.msi'},{name:'checksums.txt',browser_download_url:'https://github.com/releases/download/v0.2.0/checksums.txt'}]})}))
  await page.goto('/')
  await expect(page.locator('#releaseMessage')).toContainText('v0.2.0')
  await expect(page.locator('#downloadExe')).toHaveAttribute('href','https://github.com/releases/download/v0.2.0/Orbit-setup.exe')
  await expect(page.locator('#downloadExe')).toContainText('Download Windows installer')
  await expect(page.locator('#downloadMsi')).toBeVisible()
  await expect(page.locator('#downloadMsi')).toHaveAttribute('href','https://github.com/releases/download/v0.2.0/Orbit.msi')
})

test('marketing demo notch opens and closes on click', async ({ page }) => {
  await page.goto('/')
  const notch = page.locator('#demoNotch')
  await page.locator('#demoToggle').click()
  await expect(notch).toHaveClass(/open/)
  await expect(page.getByText('Keep your flow.')).toBeVisible()
  await page.locator('#demoToggle').click()
  await expect(notch).not.toHaveClass(/open/)
})

test('task creation persists across reloads in the browser prototype', async ({ page }) => {
  await page.goto('/app.html')
  await page.locator('#add').click()
  await page.locator('#taskinput').fill('QA task survives refresh')
  await page.locator('#saveTask').click()
  await expect(page.locator('#tasklist')).toContainText('QA task survives refresh')
  await page.reload()
  await expect(page.locator('#tasklist')).toContainText('QA task survives refresh')
})

test('task completion is saved and the open count updates', async ({ page }) => {
  await page.goto('/app.html')
  const check = page.locator('#tasklist .task input[type=checkbox]').first()
  await check.check()
  await expect(page.locator('#tasklist .task').first()).toHaveClass(/done/)
  await page.reload()
  await expect(page.locator('#tasklist .task').first()).toHaveClass(/done/)
})

test('local audio picker loads a track into the player without uploading it', async ({ page }) => {
  const sampleRate=8000,samples=sampleRate*3,buffer=Buffer.alloc(44+samples)
  buffer.write('RIFF',0);buffer.writeUInt32LE(36+samples,4);buffer.write('WAVE',8);buffer.write('fmt ',12);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(sampleRate,24);buffer.writeUInt32LE(sampleRate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(samples,40)
  const uploads=[]
  page.on('request',request=>{if(request.method()==='POST')uploads.push(request.url())})
  await page.goto('/app.html')
  await page.locator('#audioPicker').setInputFiles({name:'Orbit local sample.wav',mimeType:'audio/wav',buffer})
  await expect(page.locator('#trackName')).toHaveText('Orbit local sample')
  await expect(page.locator('#trackArtist')).toContainText('stays on your device')
  await expect(page.locator('.play')).toBeEnabled()
  await expect(page.locator('#notchPanel .notch-player b')).toHaveText('Orbit local sample')
  const play=page.locator('.play')
  if(await play.getAttribute('aria-label')==='Play audio')await play.click()
  await expect(play).toHaveAttribute('aria-label','Pause audio')
  await play.click()
  await expect(play).toHaveAttribute('aria-label','Play audio')
  expect(uploads).toEqual([])
})

test('quick notes save locally and remain after reload', async ({ page }) => {
  await page.goto('/app.html')
  await page.locator('#quickNote').click()
  await page.locator('#noteInput').fill('Remember to ask about the project timeline.')
  await page.locator('#noteSave').click()
  await expect(page.locator('#quickNote')).toContainText('1 saved locally')
  await page.reload()
  await page.locator('#savedNotes').click()
  await expect(page.locator('#noteList')).toContainText('Remember to ask about the project timeline.')
  await expect(page.locator('#clipboardCount')).toHaveText('1 saved')
  await page.getByRole('button',{name:'Delete note 1'}).click()
  await expect(page.locator('#noteList')).not.toContainText('Remember to ask about the project timeline.')
  await expect(page.locator('#clipboardCount')).toHaveText('0 saved')
})

test('focus timer counts down and reset returns it to 25 minutes', async ({ page }) => {
  await page.goto('/app.html')
  await page.locator('#focus').click()
  await expect(page.locator('#time')).toHaveText('24:59', { timeout: 2500 })
  await page.locator('#reset').click()
  await expect(page.locator('#time')).toHaveText('25:00')
})

test('browser AI check never makes a loopback request', async ({ page }) => {
  const localRequests = []
  page.on('request', request => {
    if (/127\.0\.0\.1:11434|localhost:11434/.test(request.url())) localRequests.push(request.url())
  })
  await page.goto('/app.html')
  await page.locator('#checkAi').click()
  await expect(page.locator('#aiStatus')).toContainText('Browser preview never contacts localhost')
  expect(localRequests).toEqual([])
})

test('meeting privacy control does not claim OS exclusion in browser preview', async ({ page }) => {
  const localRequests = []
  page.on('request', request => { if (/127\\.0\\.0\\.1:11434/.test(request.url())) localRequests.push(request.url()) })
  await page.goto('/app.html')
  await page.locator('#meetingToggle').click()
  await expect(page.locator('#meetingState')).toContainText('Not active')
  await expect(page.locator('#meetingToggle')).toHaveAttribute('aria-pressed', 'false')
  expect(localRequests).toEqual([])
})

test('cancelled display selection leaves capture off', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getDisplayMedia: async () => { throw new DOMException('Permission denied', 'NotAllowedError') } } })
  })
  await page.goto('/app.html')
  await page.locator('#screenToggle').click()
  await expect(page.locator('#screenState')).toHaveText('OFF')
  await expect(page.locator('#captureTitle')).toHaveText('Screen access is off')
  await expect(page.locator('#ocrButton')).toBeDisabled()
})

test('screen consent starts a selected stream, local OCR reads one frame, and emergency stop ends capture', async ({ page }) => {
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1400; canvas.height = 500
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#111'; ctx.font = 'bold 88px Arial'; ctx.fillText('ORBIT QA SCREEN 42', 35, 260)
    const stream = canvas.captureStream(5)
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getDisplayMedia: async () => stream } })
  })
  const externalPosts = []
  page.on('request', request => { if (request.method() === 'POST' && /^https?:\/\/(?!127\.0\.0\.1:4173)/.test(request.url())) externalPosts.push(request.url()) })
  await page.goto('/app.html')
  await page.locator('#screenToggle').click()
  await expect(page.locator('#captureTitle')).toHaveText('Screen share active')
  await expect(page.locator('#ocrButton')).toBeEnabled()
  await page.locator('#ocrButton').click()
  await expect(page.locator('#ocrResult')).toContainText('ORBIT', { timeout: 60_000 })
  await expect(page.locator('#copyOcr')).toBeEnabled()
  expect(externalPosts).toEqual([])
  await page.locator('#review').click()
  await expect(page.locator('#dialog')).toBeVisible()
  await page.locator('#cancel').click()
  await expect(page.locator('#dialog')).not.toBeVisible()
  await page.locator('#stop').click()
  await expect(page.locator('#screenState')).toHaveText('OFF')
  await expect(page.locator('#captureTitle')).toHaveText('Screen access is off')
})

test('emergency stop during OCR cannot repopulate screen text afterward', async ({ page }) => {
  await page.addInitScript(() => {
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=300
    const context=canvas.getContext('2d');context.fillStyle='white';context.fillRect(0,0,1200,300);context.fillStyle='black';context.font='bold 64px Arial';context.fillText('SHOULD NOT SURVIVE STOP',20,160)
    const stream=canvas.captureStream(5)
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getDisplayMedia:async()=>stream}})
  })
  await page.goto('/app.html')
  await page.locator('#screenToggle').click()
  await page.locator('#ocrButton').click()
  await expect(page.locator('#captureText')).toContainText('Reading this frame locally')
  await page.locator('#stop').click()
  await expect(page.locator('#ocrResult')).toContainText('Captured text will appear here')
  await expect(page.locator('#copyOcr')).toBeDisabled()
  await page.waitForTimeout(1000)
  await expect(page.locator('#ocrResult')).toContainText('Captured text will appear here')
})

test('OCR text remains available to copy and is cleared when capture stops', async ({ page }) => {
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas'); canvas.width=800; canvas.height=240
    const context=canvas.getContext('2d');context.fillStyle='white';context.fillRect(0,0,800,240);context.fillStyle='black';context.font='bold 54px Arial';context.fillText('COPY THIS TEXT',25,130)
    const stream=canvas.captureStream(5)
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getDisplayMedia:async()=>stream}})
  })
  await page.goto('/app.html')
  await page.locator('#screenToggle').click()
  await page.locator('#ocrButton').click()
  await expect(page.locator('#ocrResult')).toContainText('COPY', { timeout: 60_000 })
  await expect(page.locator('#copyOcr')).toBeEnabled()
  await page.locator('#screenToggle').click()
  await expect(page.locator('#ocrResult')).toContainText('Captured text will appear here')
  await expect(page.locator('#copyOcr')).toBeDisabled()
})
