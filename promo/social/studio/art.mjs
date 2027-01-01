// Render the site's SVG keepsakes and opening themes without changing any app files.
import {openBrowser} from '../../../tests/helpers/browser.mjs'
const render=async (p,selector,file,width=880)=>{
 const item=p.locator(selector).first()
 if(!await item.count()){console.log('no art',selector);return}
 const source=await item.evaluate(e=>new XMLSerializer().serializeToString(e))
 const src=source.replaceAll('/grain.svg','data:image/svg+xml;base64,'+fs.readFileSync('public/grain.svg').toString('base64'))
 const img=await sharp(Buffer.from(src),{density:250}).resize(width).png().toBuffer()
 fs.writeFileSync(dir+file+'.png',img)
 await sharp(img).resize(290).toFile(dir+file+'sm.png')
}
import {withTestSite,click,button} from '../../../tests/helpers/browser.mjs'
import {encodeQrMatrix} from '../../../src/features/media/qrEncoder.js'
import fs from 'node:fs'
import sharp from 'sharp'
const dir='promo/social/studio/cache/'
const link='https://a-letter-closer.vercel.app/'
const qr=encodeQrMatrix(link,'Q')
fs.writeFileSync(dir+'qr.json',JSON.stringify({url:link,m:qr.modules.map(r=>Array.from(r))}))
const snap=async(p,name,obj)=>{
 await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready})
 await p.waitForTimeout(270)
 const ref=obj||p
 let buf=await ref.screenshot({path:dir+name+'.png',animations:'disabled',caret:'hide'})
 let {width,height}=await sharp(buf).metadata()
 console.log(name,width,height)
 await sharp(buf).resize(Math.min(390,width)).toFile(dir+name+'sm.png')
}
await withTestSite(async(b,base)=>{
const opts={viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3,reducedMotion:'reduce'}
let p=await b.newPage(opts)
p.setDefaultTimeout(5500)
p.on('pageerror',e=>console.log('page error',e.message))
await p.goto(base)
await click(p,'Write to someone')
await p.getByPlaceholder('Recipient name').fill('Sam')
await p.getByPlaceholder('Your name').fill('Alex')
await p.locator('[name=message]').fill('I don’t even like coffee.\nI just like the walk there with you.')
await p.locator('[name=signature]').fill('Yours,')
await p.locator('[name=inlineSign]').fill('Alex')
await p.evaluate(()=>scrollTo(0,218))

await p.waitForTimeout(600)
await click(p,'Continue')
await p.locator('.sets').waitFor()
await click(p,'Paper')
await click(p,'Lilac')
await click(p,'Linen')
await click(p,'Accents')
const choose=async(label,name)=>{let s=p.getByRole('group',{name:label}).getByRole('button',{name,exact:true});if(await s.count()==1)await s.click()}
await choose('Border','Double')
await choose('Corner flourishes','Stars')
await choose('Postage stamp','Butterfly')
await click(p,'Envelope')
await click(p,'Midnight')
await click(p,'Gold')
await choose('Wax seal design','Butterfly')
await render(p,'.env-view .folds','env',1230)
await click(p,'Typography')
await click(p,'Script')
await choose('Ink color','Indigo')
await click(p,'Go to Gifts & media')
await p.locator('.gift-studio-grid').waitFor()
await render(p,'.gift-studio-grid .gift-flowers-svg','b0')

await p.locator('.gift-studio-grid').getByRole('button',{name:/Flowers/}).click()
let box=p.locator('dialog.gift-studio-dialog[open]')
await box.waitFor()

await box.getByRole('button',{name:'Focal Blooms'}).click()
const flowerBtn=box.getByRole('button',{name:'Add Stargazer Lily stem'})
await flowerBtn.evaluate(el=>{
 let parent=el.parentElement
 while(parent && !(parent.scrollHeight>parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)))parent=parent.parentElement
 if(parent)parent.scrollTop+=el.getBoundingClientRect().top-635
})
await snap(p,'lily')
console.log('Lily position',await flowerBtn.boundingBox())

await box.getByRole('button',{name:'Add Stargazer Lily stem'}).click()
await render(p,'dialog[open] .gift-flowers-svg','b1')
await box.getByRole('button',{name:'Soft Linen'}).click()
await box.getByRole('group',{name:'Wrapper color'}).getByRole('button',{name:'Sage',exact:true}).click()
await box.getByLabel(/Little note/).fill('For our next walk.')

await render(p,'dialog[open] .gift-flowers-svg','b2')
await box.getByRole('button',{name:'Add to letter'}).click()
await p.locator('.gift-tray-card').first().waitFor()

await render(p,'.gift-tray-card .gift-flowers-svg','b3')
})
const browser=await openBrowser()
try{
 const page=await browser.newPage()
 const src=fs.readFileSync('src/features/openings/openingThemes.js','utf8').replaceAll('export function','function')
 await page.addScriptTag({content:src})
 for(const id of ['Butterflies','Sakura','Fireworks']){
 const result=await page.evaluate(id=>{
 let el=document.createElement('canvas');el.width=780;el.height=952
 let ctx=el.getContext('2d')
 let sc=createThemeScene(id,780,952,"poster")
 renderThemeFrame(ctx,id,sc,780,952,1.21,.5,'poster')
 return el.toDataURL('image/png').split(',')[1]
 },id)
 let png=Buffer.from(result,'base64')
 fs.writeFileSync(dir+id+'.png',png)
 await sharp(png).resize(260).toFile(dir+id+'sm.png')
 }
}finally{await browser.close()}
