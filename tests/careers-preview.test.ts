import { test, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

test.skipIf(!existsSync("/usr/bin/google-chrome"))("Check the careers banner at phone, tablet and desktop widths", () => {
  const dir = mkdtempSync(join(tmpdir(), "careers-preview-"));
  try {
    const style = ["src/announcements-page.css","src/applicant-discovery.css","src/styles.css","src/premium-theme.css","src/campus-design.css","src/official-application.css","src/apple-inspired-ui.css","src/admin-login.css","src/vibrant-home.css","src/manual-guides.css","src/readability.css","src/admin-frames.css","src/home-concept-two.css","src/footer-links.css","src/campus-map.css","src/home-compact.css","src/christmas.css","src/staff-workspace.css","src/careers.css"].map(file => readFileSync(file, "utf8")).join("\n").replace('@import "tailwindcss";', "");
    const markup = "<!doctype html><html lang=\"th\"><meta charset=\"UTF-8\"><body><header class=\"header\"><div class=\"container header-inner\" data-signed-in=\"true\"><a class=\"brand header-brand\"><img class=\"header-crest\" src=\"logo.png\" width=\"54\" height=\"68\"/><span><strong>RMUTI <span>KHON KAEN</span></strong><small>ระบบรับสมัครบุคลากรออนไลน์</small></span></a><button class=\"icon-btn mobile-only\">☰</button><nav class=\"main-nav\"><a class=\"active\">ตำแหน่งเปิดรับ</a><a>ประกาศ</a><a>ใบสมัครของฉัน</a><a>คู่มือผู้สมัคร / ติดต่อ</a><a class=\"btn small outline\">หน้าสำหรับเจ้าหน้าที่</a><a class=\"header-notification-link\">♧ แจ้งเตือน ❶</a><a class=\"header-profile-link\">♙ โปรไฟล์</a><button class=\"icon-btn\">⇥</button></nav></div></header><main><div class=\"rmuti-apple-home\"><section id=\"careers\" aria-labelledby=\"careers-title\">\n        <div class=\"careers-copy\">\n          <div class=\"careers-label\">RMUTI KHON KAEN &nbsp;/&nbsp; CAREERS</div>\n          <h1 id=\"careers-title\">\n            โอกาสใหม่\n            <span>เริ่มต้นที่ <b>มทร.อีสาน ขอนแก่น</b></span>\n          </h1>\n          <h2>ระบบรับสมัครบุคลากรออนไลน์</h2>\n          <p>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น</p>\n          <div class=\"careers-actions\">\n            <button type=\"button\" >\n              <svg width=\"20\" height=\"20\"><circle cx=\"50%\" cy=\"50%\" r=\"40%\" fill=\"none\" stroke=\"currentColor\"/></svg> ดูตำแหน่งที่เปิดรับ <svg width=\"18\" height=\"18\"><circle cx=\"50%\" cy=\"50%\" r=\"40%\" fill=\"none\" stroke=\"currentColor\"/></svg>\n            </button>\n            <a href=\"/login\">\n              <svg width=\"20\" height=\"20\"><circle cx=\"50%\" cy=\"50%\" r=\"40%\" fill=\"none\" stroke=\"currentColor\"/></svg> เข้าสู่ระบบ\n            </a>\n            <a href=\"#\" class=\"line-oa-button line-oa-hero\"><svg width=\"19\" height=\"19\"><circle cx=\"50%\" cy=\"50%\" r=\"40%\" fill=\"none\" stroke=\"currentColor\"/></svg><span>เพิ่มเพื่อน LINE OA</span><svg width=\"15\" height=\"15\"><circle cx=\"50%\" cy=\"50%\" r=\"40%\" fill=\"none\" stroke=\"currentColor\"/></svg></a>\n          </div>\n          <div class=\"careers-caption\">\n            <svg width=\"18\" height=\"18\"><circle cx=\"50%\" cy=\"50%\" r=\"40%\" fill=\"none\" stroke=\"currentColor\"/></svg> สมัครสมาชิก · กรอกข้อมูล · ติดตามผลได้ในที่เดียว\n          </div>\n        </div>\n        <div class=\"careers-photo\">\n          <img\n            src=\"rmuti-building.webp\"\n            alt=\"อาคารมหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น\"\n            width=\"1536\"\n            height=\"1024\"\n            fetchPriority=\"high\"\n            \n          />\n        </div>\n      </section></div></main></html>";
    const child = markup.replace("<body>", '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700;800&family=Prompt:wght@400;500;600;700;800&family=Sarabun:wght@400;500;600;700;800&display=swap"><style>'+style+"</style><body>").replace(/src="(logo.png|rmuti-building.webp)"/g, (_,name) => 'src="'+("data:image/"+(name.endsWith("png")?"png":"webp")+";base64,"+readFileSync(join("public",name),"base64"))+'"');

    const harness = `<!doctype html><body><pre></pre><script>
      for(const w of [320,360,390,430,540,541,800,801,1024,1131,1200,1301,1440,1720,1920,2560]){
        const f=document.createElement('iframe'); f.width=w; f.height=950;
        f.onload=()=>{
          const d=f.contentDocument, q=s=>d.querySelector(s), box=e=>e.getBoundingClientRect();
          const banner=box(q('#careers')), photo=box(q('.careers-photo')), actions=[...d.querySelectorAll('.careers-actions > *')], last=box(actions.at(-1));
          const clearance=w>800?photo.left+photo.width*(.36-.33*(last.bottom-photo.top)/photo.height)-last.right:photo.top-last.bottom;
          const hit=actions.every(a=>d.elementFromPoint(box(a).x+10,box(a).y+20)?.closest('button,a')===a);
          const overflow=d.documentElement.scrollWidth-w;
          const result=hit && !overflow && clearance>0 && q('.careers-photo img').naturalWidth===1536;
          document.querySelector('pre').textContent+=[w,Math.round(banner.height),Math.round(clearance),overflow,hit,d.fonts.check('700 18px Prompt'),Math.round(last.width),result?'PASS':'FAIL'].join(' ')+'\\n';
        };
        f.srcdoc=${JSON.stringify(child)};document.body.appendChild(f);
      }
    </script>`;
    const file=join(dir,"index.html");
    writeFileSync(file,harness);
    const html=execFileSync("/usr/bin/google-chrome",["--headless","--disable-gpu","--disable-background-networking","--user-data-dir="+join(dir,"profile"),"--dump-dom","--virtual-time-budget=4000",pathToFileURL(file).href],{encoding:"utf8",timeout:42000,maxBuffer:48000000,stdio:["ignore","pipe","pipe"]});
    const out=html.split("<pre>")[1].split("</pre>")[0];
    console.log("Widths / heights / margin / overflow / hit targets",out);
    expect(out.match(/PASS/g)?.length).toBe(16);
  } finally { rmSync(dir,{recursive:true,force:true}); }
},48000);
