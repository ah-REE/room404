// Run against `npm run dev` with a local Chrome installation. No gameplay state is written.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const out=process.env.CAPTURES||'test-output'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const press=key=>page.keyboard.press(key)
const capture=async name=>{
  await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))))
  await page.screenshot({path:`${out}/${name}.jpg`,quality:93})
}
const text=()=>page.locator('body').innerText()
const click=id=>page.locator(`[data-action="${id}"]:not(.close)`).click({timeout:5000})
async function go(id){
  await page.evaluate(async id=>{
    const map=await import('/src/map.ts')
    const r=window.world.run
    const held=new Set()
    const input=codes=>{
      for(const code of held)if(!codes.includes(code)){
        window.dispatchEvent(new KeyboardEvent('keyup',{code}));held.delete(code)
      }
      for(const code of codes)if(!held.has(code)){
        window.dispatchEvent(new KeyboardEvent('keydown',{code}));held.add(code)
      }
    }
    const end=performance.now()+16000
    try{
      while(performance.now()<end){
        if(r.nearest===id)return
        const target=map.sites[id]?.approach??r.actor(id).pos
        const next=map.route(r.pos,target).find(p=>map.dist(p,r.pos)>6)??target
        const dx=next.x-r.pos.x,dy=next.y-r.pos.y
        const threshold=Math.max(3,Math.min(15,Math.max(Math.abs(dx),Math.abs(dy))*.43))
        const codes=['ShiftLeft']
        if(Math.abs(dx)>threshold)codes.push(dx>0?'KeyD':'KeyA')
        if(Math.abs(dy)>threshold)codes.push(dy>0?'KeyS':'KeyW')
        if(codes.length===1&&map.sites[id])codes.push(map.sites[id].x>r.pos.x?'KeyD':'KeyA')
        input(codes)
        await new Promise(requestAnimationFrame)
      }
      throw Error(`Could not reach ${id} from ${JSON.stringify(r.pos)}; closest ${r.nearest}`)
    }finally{input([])}
  },id)
}
try{
  await page.goto('http://127.0.0.1:5173')
  await page.getByText('Play',{exact:true}).waitFor({timeout:8000})
  await page.evaluate(()=>document.fonts.ready)
  await capture('thumbnail')
  for(let i=0;i<3;i++){
    if(i===0)await click('play')
    else{await click('modes');await click('mode'+i)}
    await press('Enter')
    await page.waitForSelector('.hud')
    if(i===0){
      await capture('01-bedroom')
      await press('Tab');assert.match(await text(),/Your backpack/);await press('Tab')
      await press('Escape');assert.match(await text(),/Paused/);await click('back')
    }
    await go('bag');await press('e')
    assert.ok(await page.evaluate(()=>window.world.run.extras.has('Power bank')))
    for(let k=0;k<12;k++){
      const goal=await page.evaluate(()=>[...window.world.run.items].find(([,v])=>v!=='you')?.[1])
      if(!goal)break
      await go(goal);await press('e')
      if(await page.locator('.dialog').count()){
        if(i===0&&goal==='Gamer')await capture('02-trade')
        if(i===1&&goal==='Athlete')await capture('03-chase')
        await press('Enter')
      }
    }
    if(i===0){await go('board');await capture('04-common-room')}
    await go('exit');await press('e')
    await page.getByText('Made it to class!').waitFor({timeout:3000})
    console.log(await text())
    if(i===0)await capture('05-victory')
    assert.ok(await page.evaluate(()=>Number(localStorage.getItem(window.world.run.scoreKey))>=window.world.run.score))
    if(i===2){
      await click('restart');await press('Enter')
      assert.ok(await page.evaluate(()=>window.world.run.count===0&&window.world.run.time>298))
      await press('Escape')
    }
    await click('menu')
  }
  await page.reload()
  await page.waitForSelector('.best')
  assert.ok(Number(await page.locator('.best strong').textContent())>0)
  assert.deepEqual(errors,[])
  console.log('Chrome: three wins, pause, restart and stored scores verified.')
}catch(e){
  await capture('failure')
  console.error(await text(),errors)
  throw e
}finally{await browser.close()}
