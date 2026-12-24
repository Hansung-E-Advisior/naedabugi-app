// Run at the repo root with playwright-core and Chrome.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  const dir=path.resolve(__dirname,process.env.OUT || 'walk');
  fs.mkdirSync(dir,{recursive:true});
  const errors=[];
  try {
    let p;
    const fresh=async()=>{
      if(p) await p.context().close();
      p=await b.newPage({viewport:{width:1280,height:800},locale:'ko-KR',reducedMotion:'reduce'});
      p.setDefaultTimeout(5000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(process.env.APP_URL || pathToFileURL(path.resolve('Proposal/roadmap.html')).href);
    };
    const click=s=>p.locator(s).first().click();
    const nav=i=>click('#barNav [data-screen-index="'+i+'"]');
    const shot=async n=>{
      await p.waitForTimeout(250);
      await p.screenshot({path:path.join(dir,n+'.png')});
      console.log(n,await p.evaluate(()=>[location.hash,document.activeElement.id,document.documentElement.scrollWidth-innerWidth]));
    };
    await fresh();
    await click('#tryFirst');
    await shot('trial');
    await nav(5);
    await p.fill('#job','공대');
    await click('#rankNow');
    await shot('engineering');
    await nav(5);
    await p.fill('#job','');
    await click('#signals [aria-expanded]');
    await click('#signals button');
    await shot('expanded');
    await click('#rankNow');
    await shot('web');
    await p.reload();
    await shot('reload');
    await fresh();
    await p.selectOption('#startUnit','컴퓨터공학부');
    await click('#startBar button');
    await click('#trackOffers .pinGrid button');
    await click('#generate');
    await click('#saveFirst');
    await click('#toStart');
    await click('.todoTick');
    await shot('done');
    await p.reload();
    await shot('resume');
    await nav(3);
    await shot('credits');
    await click('#addCredit');
    await shot('entry');
    await nav(4);
    await click('.refQuestions button');
    await shot('answer');
    await p.goBack();
    await shot('back');
    await fresh();
    await nav(1);
    await p.fill('#cq','데이터');
    await click('#matches .addCourseRow');
    await shot('added');
    await nav(0);
    await shot('single');
    await click('#recordTools summary');
    await shot('record');
    await fresh();
    await nav(5);
    await p.fill('#job','웹 개발자');
    await p.keyboard.press('Enter');
    await p.waitForSelector('#ranks [data-name]');
    for(const step of ['enter','tab']){
      await shot(step);
      console.log(step, await p.evaluate(()=>({
        focus:document.activeElement.id,
        focusTop:Math.round(document.activeElement.getBoundingClientRect().top),
        ranksTop:Math.round(document.querySelector('#ranks').getBoundingClientRect().top)
      })));
      await p.keyboard.press('Tab');
    }
    if(errors.length) throw new Error(errors.join('\n'));
  } finally {await b.close();}
})();
