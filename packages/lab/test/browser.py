"""Run after pnpm -C packages/lab test. Requires Playwright for Python and Chromium."""
import json
import shutil
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs

from playwright.sync_api import sync_playwright

LAB = Path(__file__).resolve().parents[1]
WIDTHS = [320, 390, 599, 600, 601, 899, 900, 901, 1099, 1100, 1101, 1440, 1599, 1600, 1601]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def settings(page):
    return json.loads(parse_qs(page.evaluate('location.href').split('?')[1])['state'][0])


def gesture(page, kind):
    canvas = page.locator('.stage canvas')
    canvas.scroll_into_view_if_needed()
    box = canvas.bounding_box()
    x, y = box['x'], box['y']
    w, h = box['width'], box['height']
    if kind == 'run':
        page.locator('.primary').click()
        return
    page.mouse.move(x + w * .21, y + h * .32)
    page.mouse.down()
    if kind != 'point':
        page.mouse.move(x + w * .76, y + h * .85, steps=8)
    page.mouse.up()
    points = settings(page)['gesture']
    if kind == 'stroke':
        assert 2 < len(points) <= 256
    else:
        assert len(points) == {'point': 1, 'drag': 2}[kind], points


def layout(page):
    for w in WIDTHS:
        page.set_viewport_size({'width': w, 'height': 900})
        page.wait_for_function('innerWidth === ' + str(w))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (page.url, w)
        assert page.locator('aside').is_visible() == (w > 900)
        assert page.locator('#menu').is_visible() == (w <= 900)
        assert page.evaluate("""[...document.querySelectorAll('header button, .toolbar select, .stage canvas')]
          .every(node => node.getBoundingClientRect().right <= innerWidth + .5)"""), w


def fixtures(page, base):
    for lang in ['en', 'ja']:
        if lang == 'ja':
            page.locator('#locale').click()
        assert page.locator('html').get_attribute('lang') == lang
        for theme in ['dark', 'light']:
            page.locator('#themes [value=' + theme + ']').click()
            assert page.locator('html').get_attribute('data-theme') == theme
            page.goto(base)
            page.locator('.card canvas').first.wait_for()
            layout(page)
            page.goto(base + 'tools/bridge')
            page.locator('.stage canvas').wait_for()
            layout(page)
            page.goto(base)
    for width in [1440, 390]:
        page.set_viewport_size({'width': width, 'height': 900})
        page.keyboard.press('/')
        assert page.locator('#query').evaluate('n=>n===document.activeElement')
        page.locator('#query').fill('年輪 boxes')
        assert page.locator('.card').count() == 1
        page.locator('#query').fill('missing')
        assert page.locator('.card').count() == 0
        page.locator('.grid button').click()
        assert page.locator('.card').count() == 4
        for order in ['createdAsc', 'createdDesc', 'updatedAsc', 'updatedDesc', 'default']:
            page.locator('.toolbar select').last.select_option(order)
        if width == 390:
            page.locator('#menu').click()
            page.locator('dialog input').fill('bridge')
            page.keyboard.press('Tab')
            page.keyboard.press('Escape')
            page.locator("dialog").wait_for(state="hidden")
            assert page.locator('#menu').evaluate('n=>n===document.activeElement')
            page.locator('#menu').click()
            page.locator('dialog input').fill('ribbon')
            page.locator('dialog a').last.click()
            page.locator('.status').wait_for()
            assert page.locator('nav').count() == 1
        for name, kind in [('rings', 'run'), ('rays', 'point'), ('ribbon', 'stroke'), ('bridge', 'drag')]:
            page.goto(base + 'tools/' + name)
            page.locator('.status').wait_for()
            gesture(page, kind)
            assert page.locator('.status').inner_text()
            if name == 'ribbon':
                assert page.locator('fieldset input').count() == 0
                page.locator('.controls section').last.locator('button').click()
                assert page.locator('input[name=source]').count() == 2
                page.locator('input[name=source]').first.check()
                assert settings(page)['refs']['source'] == ['oval-a']
        page.locator('input[name=from]:checked').uncheck()
        assert page.locator('.preview .error').is_visible()
        assert page.locator('.preview button').first.is_disabled()
        page.locator('input[name=to]:checked').uncheck()
        page.locator('input[name=from][value=oval-b]').check()
        page.locator('input[name=to][value=oval-a]').check()
        page.locator('input[name=avoid][value=label]').uncheck()
        page.locator('.parameter select').select_option('mono')
        page.locator('.parameter input[type=checkbox]').check()
        page.locator('.parameter input[type=number]').fill('5.5')
        seed = page.locator('.controls input[type=number]').first
        seed.fill('-1')
        assert page.locator('.preview .error').is_visible()
        seed.fill('0')
        params = settings(page)
        assert params['seed'] == 0 and params['params'] == {'bold': True, 'mode': 'mono', 'gap': 5.5}
        assert params['refs'] == {'from': ['oval-b'], 'to': ['oval-a'], 'avoid': []}
        page.reload()
        page.locator('.status').wait_for()
        assert settings(page) == params and seed.input_value() == '0'
        for summary in page.locator('summary').all():
            summary.click()
        page.locator('details').last.locator('pre').wait_for()
        assert 'path-group' in page.locator('pre').last.inner_text()
        assert 'const group = run(' in page.locator('pre').nth(1).inner_text()
        with page.expect_download() as download:
            page.locator('details button').click()
        assert json.loads(download.value.path().read_text())['type'] == 'path-group'
        page.goto(base + 'tools/bridge?state=bad')
        page.locator('main > .error').wait_for()
        page.goto(base + 'tools/unknown')
        page.locator('main > a').click()
        page.locator('#query').wait_for()


def products(page, base):
    ids = page.locator('.picture').evaluate_all('nodes => nodes.map(n=>n.dataset.id)')
    if not ids:
        assert page.locator('.grid p').count() == 1 and not page.locator('#fixture').is_visible()
    for i, name in enumerate(ids):
        card = page.locator('.card').nth(i)
        card.scroll_into_view_if_needed()
        card.locator('canvas').wait_for()
    for name in ids:
        page.goto(base + 'tools/' + name)
        page.locator('.status').wait_for()
        assert page.locator('.status').inner_text() and not page.locator('.preview .error').is_visible()
        page.locator('summary').first.click()
        page.wait_for_function("document.querySelector('pre')?.textContent.includes('export')")
    print('Product previews, details and source checked:', len(ids))


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which('chromium'))
    for directory, check in [('fixture-dist', fixtures), ('dist', products)]:
        handler = partial(Handler, directory=str(LAB / directory))
        with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            page = browser.new_page()
            page.set_default_timeout(10000)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            base = f'http://127.0.0.1:{server.server_port}/#/'
            page.goto(base)
            page.locator('#query').wait_for()
            check(page, base)
            assert not errors, errors
            page.close()
            server.shutdown()
    browser.close()
