"""Teste do código de recuperação com um Apps Script simulado: python3 tests/recovery.py"""
import http.server, threading, functools, os, json, sys, re
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=root)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h);threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/index.html'
db={}  # user -> {day: item}
def handle(route):
    req=route.request;u=urlparse(req.url);cors={'access-control-allow-origin':'*'}
    if req.method=='POST':
        b=json.loads(req.post_data);
        for it in b['items']: db.setdefault(b['user'],{})[it['day']]=it
        return route.fulfill(status=200,headers=cors,body='{"ok":true}',content_type='application/json')
    q=parse_qs(u.query)
    if 'user' in q:
        rows=db.get(q['user'][0],{});notes={str(d):{'v':i['v'],'r':i['r']} for d,i in rows.items() if i['v'] or i['r']}
        read={str(d):i['read'] for d,i in rows.items() if i['read']}
        return route.fulfill(status=200,headers=cors,body=json.dumps({'ok':True,'read':read,'notes':notes}),content_type='application/json')
    route.fulfill(status=200,headers=cors,body='{"ok":true}',content_type='application/json')
fails=[]
def ok(c,m):
    print(('OK   ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844});pg=c.new_page()
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/script.google.com/**',handle)
    pg.goto(URL);pg.wait_for_timeout(700);pg.click('#onb-skip')
    pg.fill('#suser','Ana Teste');pg.fill('#spin','4821');pg.click('#sgo');pg.wait_for_timeout(4000)
    code=pg.inner_text('#reccode');ok(re.fullmatch(r'([A-Z2-9]{4}-){4}[A-Z2-9]{4}',code) is not None,f'código gerado ({code})')
    uid1=pg.evaluate("JSON.parse(localStorage.getItem('bdcj.sync')).uid")
    ok('ana teste#rec' in db,'bloco de recuperação enviado cifrado')
    blob=db['ana teste#rec'][1]['v'];ok(blob.startswith('rec1:') and uid1 not in blob,'bloco não expõe o id')
    # outro aparelho: limpa tudo e recupera
    c2=b.new_context(viewport={'width':390,'height':844});p2=c2.new_page();p2.route('**/script.google.com/**',handle)
    p2.goto(URL);p2.wait_for_timeout(700);p2.click('#onb-skip')
    p2.evaluate("document.getElementById('forgot').open=true");p2.fill('#suser','Ana Teste');p2.fill('#srec',code.lower());p2.click('#srecgo');p2.wait_for_timeout(4000)
    s2=p2.evaluate("JSON.parse(localStorage.getItem('bdcj.sync'))")
    ok(s2['uid']==uid1,'recuperação restaura o mesmo acesso')
    p2.fill('#suser','Ana Teste') if False else None
    # código errado
    c3=b.new_context();p3=c3.new_page();p3.route('**/script.google.com/**',handle);p3.goto(URL);p3.wait_for_timeout(700);p3.click('#onb-skip')
    p3.evaluate("document.getElementById('forgot').open=true");p3.fill('#suser','Ana Teste');p3.fill('#srec','AAAA-AAAA-AAAA-AAAA-AAAA');p3.click('#srecgo');p3.wait_for_timeout(3500)
    ok(not p3.evaluate("JSON.parse(localStorage.getItem('bdcj.sync')||'{}').uid"),'código errado não conecta')
    ok(not errs,f'sem erros JS {errs[:2]}')
    b.close()
print('FALHAS:',fails);sys.exit(1 if fails else 0)
