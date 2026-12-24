const {chromium}=require('playwright-core'),{pathToFileURL}=require("url"),path=require("path");
async function browserRun(run,opt={}){
const chrome=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:"chrome"}),headless:true});
try{
 const p=await chrome.newPage({viewport:{width:1280,height:800},...opt});
 p.on("pageerror",e=>console.log("ERROR",e.message.slice(0,200),e.stack?.slice(0,300)));
 p.on("console",e=>{if(e.type()==="error")console.log("Console",e.text().slice(0,160))});
 if(!process.env.LIVE)await p.addInitScript(()=>requestAnimationFrame=()=>0);await p.goto(pathToFileURL(path.resolve("dist/Fist-of-Abyss.html")).href);
 await p.waitForFunction(()=>!document.querySelector('#begin').disabled,null,{polling:80});
 const screen=async(name,width,height)=>{
 if(width)await p.setViewportSize({width,height});
 await p.evaluate(async()=>{await document.fonts.ready;if(mode!=="intro"){updateHud();render()}});
 await p.waitForTimeout(125);await p.screenshot({path:'dist/'+name+'.jpg',quality:89,fullPage:true});};
 await run(p,screen);
}finally{await chrome.close()}}
module.exports=browserRun;
