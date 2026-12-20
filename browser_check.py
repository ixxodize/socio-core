"""Run against the local docs server using Playwright and Chrome."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    for width in (375, 1280):
        t = browser.new_page(viewport=dict(width=width, height=850))
        t.set_default_timeout(5000)
        t.goto("http://127.0.0.1:8777")
        t.click("#demo")
        t.wait_for_selector("#list article")
        t.select_option("#reply", label="Belum dibalas")
        assert t.locator("#list article").count() == 3
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
        t.click("#reset")
        t.wait_for_selector("#upload")
        requests = []
        t.on("request", lambda r: requests.append(r.url))
        t.set_input_files("#file", dict(name="test.csv", mimeType="text/csv",
                         buffer=b'komentar\n"halo, kapan?"\n=3+4'))
        t.wait_for_selector("#list article")
        t.fill("#search", "=3")
        with t.expect_download() as download:
            t.click("#save")
        text = download.value.path().read_text()
        assert "'=3+4" in text and "halo" not in text
        assert not requests, requests
        print(width, "passed")
        t.close()
