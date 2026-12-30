// Run from the repository root. Render project artwork and capture the actual local home screen.
import fs from 'node:fs';
import {transformWithOxc} from 'vite';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import sharp from 'sharp';
import {withTestSite} from '../../tests/helpers/browser.mjs';
import {wax} from '../../shared/catalog.mjs';
import * as icons from 'lucide-react';
const dir='promo/studio/cache/';
fs.mkdirSync(dir,{recursive:true});
const jsx=fs.readFileSync('src/components/Art.jsx','utf8').replace('../../shared/','../../../shared/');
const out=await transformWithOxc(jsx,'Art.jsx');
fs.writeFileSync(dir+'art.mjs',out.code);
const A=await import('./cache/art.mjs');
async function svg(name,element,width=380) {
  let raw=typeof element==='string'? element:renderToStaticMarkup(element);
  raw=raw.replace('href="/grain.svg"','href="data:image/svg+xml;base64,'+fs.readFileSync('public/grain.svg').toString('base64')+'"');
  if(!raw.includes('xmlns=')) raw=raw.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
  await sharp(Buffer.from(raw),{density:288}).resize({width}).png().toFile(dir+name+'.png');
}
await svg('logo',fs.readFileSync('public/favicon.svg','utf8'),500);
const h=React.createElement;
for(const [design,color] of [['Heart','Bordeaux'],['Star','Gold'],['Laurel','Jade'],['Butterfly','Plum']]) await svg('wax'+design,h(A.WaxSealArt,{design,color:wax[color]}),620);
for(const type of ['Ivory','Blush','Midnight','Fern','Claret','Honey']) await svg('env'+type,h(A.Envelope,{d:{envelope:type,paper:'Cream',seal:'None'}}),1254);
for(const type of ['Cake','Rose','Balloons','Heart','Sunflower','Crown','Cap','Rings','Holly']) await svg('stamp'+type,h(A.PostageStampArt,{type}),320);
for(const type of ['Cake','Tulip','Bouquet','Gift box','Teddy bear','Sunflower','Balloons','Heart','Music box']) await svg('art'+type,h(A.Art,{type}),530);
for(const type of ['Stars','Sprigs','Hearts','Blooms']) await svg('corner'+type,h(A.CornerArt,{type}),240);
for(const name of ['Camera','AudioLines','Mic','Heart','Feather','Mail','MailOpen','Gift','CalendarHeart','CalendarDays','Check','Link2','Copy','ArrowRight','PenLine','Clock3','Play','CloudCheck','ImagePlus','Music','MousePointer2','ChevronDown','LockKeyhole','Sparkles','Paperclip']) {
 for(const [tag,color] of [['i','#713448'],['w','#fffaf2']]) await svg(tag+name,h(icons[name],{size:120,color,strokeWidth:1.7}),160);
}
await withTestSite(async(browser,base)=>{
 const page=await browser.newPage({reducedMotion:'reduce',deviceScaleFactor:1.75,viewport:{width:1360,height:752}});
 await page.goto(base);await page.locator('h1').waitFor();await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:dir+'homepage.png',animations:'disabled'});
 const cta=await page.locator('.cta-someone').boundingBox();
 fs.writeFileSync(dir+'cta.json',JSON.stringify(cta));console.log(cta);
});
await sharp(dir+'homepage.png').resize(860).toFile(dir+'home-thumb.png');

