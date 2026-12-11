#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""명리안 v12.9 — 궁합(커플) 화면 글자 겹침 점검 (프로덕션 코드 아님)"""
import os, json, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
ROOT = '/workspace/saju-push'; PORT = 8841
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class S(socketserver.TCPServer): allow_reuse_address = True
srv = S(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

CHECK = open('/workspace/saju-push/_collide.js', encoding='utf-8').read() if os.path.exists('/workspace/saju-push/_collide.js') else None

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, sc in ((360, 1.0), (320, 1.6)):
        pg = b.new_page(viewport={'width': w, 'height': 900}, device_scale_factor=2)
        pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='networkidle')
        pg.evaluate("(s)=>document.documentElement.style.setProperty('--user-font-scale',String(s))", sc)
        pg.click('#compatModeToggle .toggle-btn[data-mode="couple"]')
        pg.wait_for_timeout(400)
        pg.evaluate("""() => {
            const set=(id,v)=>{const e=document.querySelector(id);if(!e)return;e.removeAttribute('readonly');e.value=v;
                e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));};
            set('#satu_val_dummy','');
            set('#saju_val_1','홍길동'); set('#saju_val_3','1978-10-30'); set('#saju_val_hour','10:30');
            set('#saju_val_5','김영희'); set('#saju_val_6','1982-04-09');
        }""")
        pg.wait_for_timeout(300)
        pg.click('#fortuneForm button[type=submit]')
        try:
            pg.wait_for_selector('.master-reading, #compatResultSection', timeout=30000)
        except Exception as e:
            print(w, sc, 'no result', e)
        pg.wait_for_timeout(1500)
        out = pg.evaluate("""() => {
          const W=document.documentElement.clientWidth, res=[];
          const pieces=[];
          const walker=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let n;
          while((n=walker.nextNode())){
            if(!n.nodeValue||!n.nodeValue.trim()) continue;
            const el=n.parentElement; if(!el) continue;
            if(el.closest('.toast,#toast,#zoomToolbar,.zoom-toolbar,.sr-only,script,style')) continue;
            const r0=el.getBoundingClientRect(); if(r0.width===0) continue;
            let fx=false; for(let q=el;q&&q!==document.body;q=q.parentElement){const pos=getComputedStyle(q).position; if(pos==='fixed'||pos==='sticky'){fx=true;break;}}
            if(fx) continue;
            const rg=document.createRange(); rg.selectNodeContents(n);
            for(const r of rg.getClientRects()){ if(r.width<1||r.height<1) continue;
              pieces.push({x:r.left,y:r.top,w:r.width,h:r.height,t:n.nodeValue.trim().slice(0,50),el}); }
          }
          let pairs=0, sample=null;
          for(let i=0;i<pieces.length;i++) for(let j=i+1;j<pieces.length;j++){
            const a=pieces[i], c=pieces[j];
            if(a.el===c.el||a.el.contains(c.el)||c.el.contains(a.el)) continue;
            if(Math.abs(a.y-c.y)>Math.max(a.h,c.h)*2) continue;
            const ox=Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x);
            const oy=Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y);
            if(ox>1.5&&oy>1.5){ const area=ox*oy, minA=Math.min(a.w*a.h,c.w*c.h);
              if(area/minA>=0.15){ pairs++; if(!sample) sample=[a.t,c.t]; } }
          }
          const clipped=[];
          for(const el of document.querySelectorAll('*')){ const cs=getComputedStyle(el);
            if(!/hidden|clip/.test(cs.overflowX+cs.overflowY)) continue;
            if(el.scrollWidth>el.clientWidth+1 && el.textContent.trim().length>1){ const r=el.getBoundingClientRect(); if(r.width>0) clipped.push({cls:String(el.className).slice(0,30), over:el.scrollWidth-el.clientWidth}); } }
          return {pieces:pieces.length, pairs, sample, clipped:clipped.slice(0,4), docOverflow: document.documentElement.scrollWidth-W, hasCompat: !!document.querySelector('#compatResultSection, .compat-result')};
        }""")
        print(f'{w}px/{int(sc*100)}%: 겹침={out["pairs"]} {out["sample"] or ""} 잘림={len(out["clipped"])} {out["clipped"]} 가로스크롤={out["docOverflow"]} pieces={out["pieces"]} 궁합결과={out["hasCompat"]}')
        pg.close()
    b.close()
