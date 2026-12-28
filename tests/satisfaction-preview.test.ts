import { test, expect, vi } from "vitest";
import react from "@vitejs/plugin-react";
import { build } from "vite";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

// Use a disposable browser profile and mock both the identity and API.
const chrome = "/usr/bin/google-chrome";
test.skipIf(!existsSync(chrome))("admin preview is repeatable and never submits a rating", async () => {
  const dir = mkdtempSync(join(tmpdir(), "survey-ui-"));
  try {
    const entry = join(process.cwd(), "survey-test-entry.js");
    const fixture = `
      import { createElement as h } from "react";
      import { createRoot } from "react-dom/client";
      import { flushSync } from "react-dom";
      import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
      import Report from "./src/pages/staff/SatisfactionReport";
      let renderError;
      const root = createRoot(document.querySelector("main"), {onUncaughtError: e=>{renderError=e}});
      const client = new QueryClient();
      const render = () => flushSync(() => root.render(h(QueryClientProvider,{client},h(Report))));
      const check = (ok, step) => { if(!ok) throw Error(step) };
      const find = text => [...document.querySelectorAll("button")].find(b=>b.textContent.trim()===text);
      const click = el => flushSync(()=>el.click());
      const output = document.querySelector("output");
      try {
        window.calls = [];
        window.role = "hr";
        render();
        check(!!document.querySelector(".sat-report") && !find("ทดลองกรอกคะแนน"), "staff visibility");
        window.role = "admin";
        render();
        click(find("ทดลองกรอกคะแนน"));
        check(!document.querySelector("form").checkValidity(), "required ratings");
        for(let i=0;i<4;i++) click(document.querySelectorAll("fieldset")[i].querySelectorAll("input")[i+1]);
        check(document.querySelector("form").checkValidity(),"valid ratings");
        click(find("ทดลองส่งคะแนน"));
        check(document.querySelectorAll(".sat-row").length===4 && document.body.innerText.includes("5 / 5"),"summary");
        click(find("ทดลองใหม่"));
        check(!document.querySelector("input:checked") && document.querySelector("textarea").value==="","reset");
        click(find("กลับไปรายงาน"));
        check(!!find("ทดลองกรอกคะแนน") && !document.querySelector("form"),"return");
        check(window.calls.length > 0 && window.calls.every(name=>name==="satisfaction_report"),"unexpected write");
        output.textContent="PASS";
      } catch(e) { output.textContent=String(renderError || e) }
    `;
    // Vite otherwise sees Vitest's NODE_ENV=test and emits jsxDEV with the production runtime.
    vi.stubEnv("NODE_ENV", "production");
    await build({
      configFile:false, logLevel:"error", mode:"production",
      define:{"process.env.NODE_ENV":JSON.stringify("production")},
      plugins:[react(), {
        name:"survey-preview-fixtures", enforce:"pre",
        resolveId(id) {
          if(id===entry) return entry;
          if(id.endsWith("/hooks/useAuth")) return "\0fake-auth";
          if(id.endsWith("/services/api")) return "\0fake-api";
        },
        load(id) {
          if(id===entry) return fixture;
          if(id==="\0fake-auth") return "export const useAuth=()=>({role:window.role,can:()=>true})";
          if(id==="\0fake-api") return "export const rpc=async name=>{window.calls.push(name);return {counts:Array(4).fill([0,0,0,0,0]),rounds:[]}}";
        }
      }],
      build:{outDir:dir,emptyOutDir:false,lib:{entry,name:"SurveyTest",formats:["iife"],fileName:()=>"preview.js"}},
    });
    const page = join(dir,"index.html");
    writeFileSync(page,'<!doctype html><meta charset="utf-8"><main></main><output></output><script src="preview.js"></script>');
    const html = execFileSync(chrome,["--headless","--disable-gpu","--disable-background-networking","--user-data-dir="+join(dir,"profile"),"--dump-dom",pathToFileURL(page).href],
      {encoding:"utf8",timeout:20000,stdio:["ignore","pipe","pipe"]});
    expect(html).toContain("<output>PASS</output>");
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir,{recursive:true,force:true});
  }
},35000);
