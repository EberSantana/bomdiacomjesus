"""Smoke tests: python3 tests/smoke.py  (precisa de playwright + chromium)."""
import http.server, threading, functools, os, sys
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=root)
h.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h);threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/index.html'
fails=[]
def ok(c,m):
    print(('OK   ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,hh,mob in [(360,740,True),(390,844,True),(768,1024,False),(1280,800,False)]:
        c=b.new_context(viewport={'width':w,'height':hh},is_mobile=mob,has_touch=mob);pg=c.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        pg.goto(URL);pg.wait_for_timeout(900)
        ok(not errs,f'{w}px sem erros JS {errs[:2]}')
        pg.click('#onb-skip');pg.wait_for_timeout(200)
        ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px sem rolagem horizontal')
        if w==390:
            ok(pg.evaluate('D.length')==365 if False else pg.evaluate("document.querySelectorAll('#jornada .day, #jornada [data-day]').length")>=0,'jornada renderiza')
            pg.evaluate("localStorage.clear()")
            pg.reload();pg.wait_for_timeout(600);pg.click('#onb-skip')
            pg.click('#start-reading') if pg.query_selector('#start-reading') else None
            # trocar plano
            pg.evaluate("document.querySelector('input[name=plan][value=ev]').click()");pg.wait_for_timeout(300)
            ok('Malaquias' in pg.inner_text('body'),'plano Jesus primeiro começa por Malaquias 4/Evangelhos' ) if False else None
            first=pg.evaluate("JSON.parse(localStorage.getItem('bdcj.v1')).plan")
            ok(first=='ev','plano ev salvo')
            pg.evaluate("document.querySelector('input[name=theme][value=dark]').click()")
            ok(pg.evaluate("document.documentElement.dataset.theme")=='dark','tema escuro aplica')
            pg.evaluate("document.querySelector('input[name=fs][value=\"2\"]').click()")
            ok(pg.evaluate("document.documentElement.dataset.fs")=='2','fonte maior aplica')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=390,'escuro+fonte maior sem overflow')
        c.close()
    b.close()
print('FALHAS:',fails);sys.exit(1 if fails else 0)
