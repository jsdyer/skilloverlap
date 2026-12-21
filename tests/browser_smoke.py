"""Run under a nested path with fresh desktop and mobile pages."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect
import os,threading,shutil,tempfile,json
from functools import partial
ROOT=Path(__file__).resolve().parents[1]

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def main():
    screenshots=ROOT/'browser-checks'
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as root, sync_playwright() as pw:
        shutil.copytree(ROOT/'dist',Path(root)/'project')
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            browser=pw.chromium.launch(executable_path=os.environ.get("BROWSER_PATH"))
            for width in (1280,360):
                page=browser.new_page(viewport={'width':width,'height':900}, extra_http_headers={'Sec-GPC':'1'})
                errors=[]
                page.on("pageerror",lambda e:errors.append(str(e)))
                page.route('**/assets/**',lambda r:r.abort())
                page.route('**/*.workers.dev/**',lambda r:r.fulfill(status=503,json={'error':{'code':'missing'}}))
                home=os.environ.get('BROWSER_SITE',f'http://127.0.0.1:{server.server_port}/project/')
                page.goto(home,timeout=48000)
                expect.set_options(timeout=10000)
                exercise(page,width,screenshots)
                assert not errors, errors
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                page.close()
                print(width,"passed")
            browser.close()
        finally:
            server.shutdown()

def exercise(page,width,screenshots):
    expect(page.locator('#score')).to_have_text("15 of 35")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert page.locator('#mode').bounding_box()['y']<1250
    page.screenshot(path=str(screenshots/f"{width}.png"))
    expect(page.locator("#columns i")).to_have_count(35)
    page.locator('[data-group="onlyB"]').click()
    expect(page.locator("#mode")).to_have_value("onlyB")
    expect(page.locator("#matrix details")).to_have_count(8)
    expect(page.locator("#permalink")).to_have_attribute("href", "#a=15-1254.00&b=15-1244.00&cut=50&sort=onlyB")
    page.locator('#clear-filter').click()
    expect(page.locator("#matrix details")).to_have_count(35)
    page.click('#common')
    expect(page.locator('#matrix details')).to_have_count(15)
    page.locator('#threshold').fill("100")
    expect(page.locator('#matrix')).to_contain_text('Lower')
    page.locator('#threshold').fill("50")
    page.click('#findB')
    page.fill('#search','Nurses registered')
    page.get_by_role('button',name='Registered Nurses · 29-1141.00',exact=True).click()
    expect(page.locator('#right')).to_have_value('29-1141.00')
    page.click('#swap')
    expect(page.locator('#left')).to_have_value('29-1141.00')
    page.click('#onlineA')
    expect(page.locator('#feedback')).to_contain_text('Saved ratings')
    page.route('**/*.workers.dev/**',lambda r:r.fulfill(json={'results':[{'id':'1','name':'<b>Name</b>','importance':79}],'fetchedAt':'2026-12-01T00:00:00Z','truncated':True}))
    page.click('#onlineB')
    expect(page.locator('#live span')).to_have_text('<b>Name</b>')
    expect(page.locator('#feedback')).to_contain_text('Partial')
    page.click('#suggestions button >> nth=0')
    expect(page.locator('#live')).to_be_empty()
    url=page.locator('#permalink').evaluate('el=>el.href')
    page.goto(url)
    page.reload()
    expect(page.locator('#left')).to_have_value('29-1141.00')
    expect(page.locator('#mode')).to_have_value("shared")

if __name__=="__main__":main()
