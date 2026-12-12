"""Real Chromium qualification of the checked-in UI with isolated fixture APIs.

No database, game data, or localization files are modified. Screenshots are
evidence of browser rendering, not evidence of PostgreSQL integration.
"""
import contextlib
import sys
import functools
import http.server
import json
import pathlib
import subprocess
import threading
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "artifacts" / "data-studio-ux"
OUT.mkdir(parents=True, exist_ok=True)
STAMP = "2026-12-01T10:00:00Z"


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def flatten(value, prefix):
    for key, child in value.items():
        name = f"{prefix}.{key}"
        if isinstance(child, str):
            yield name, child
        elif isinstance(child, dict):
            yield from flatten(child, name)


def fixture(language_count):
    cfg = read("admin/data-studio/config/localization.json")
    if language_count == 17:
        for code in ["de", "es", "it", "pt", "nl", "pl", "cs", "sk", "sv", "da", "fi", "tr", "ja", "ko", "ar"]:
            cfg["languages"].append({"code": code, "label": code.upper(), "locale": code})
    rows = {}
    for language in ["en", "fr"]:
        for domain in cfg["domains"]:
            path = ROOT / "locales" / language / (domain + ".json")
            if not path.exists():
                continue
            for key, text in flatten(json.loads(path.read_text(encoding="utf-8")), domain):
                rows.setdefault(key, {})[language] = text
    data = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {placeTypes,pitchModifiers,contextsByFamily} from './src/data-studio/services/places-core.mjs'; console.log(JSON.stringify({types:placeTypes,pitchModifiers,contextsByFamily}));"
    ], cwd=ROOT, text=True))
    region = {"code": "R01", "reference_name": "Pacifique", "name_key": "regions.r01.name", "description_key": None, "created_at": STAMP}
    rows.pop(region['name_key'], None)
    territory = {"code": "AK", "reference_name": "Alaska", "region_id": "R01", "name_key": "territories.ak.name", "description_key": None, "capital_destination_id": "BB-D0001", "coat_of_arms_file": None, "created_at": STAMP}
    destination = {"code": "BB-D0001", "territory_id": "AK", "american_name": "Juneau", "name_key": "destinations.bb_d0001.name", "description_key": None, "category": "M", "illustration_file": None, "created_at": STAMP}
    parameters = {"stock_size": 4, "refresh_minutes": 360, "price_modifier": 0}
    template = {"code": "tpl_fixture", "place_type_code": "shop", "name_key": "place_templates.tpl_fixture.name", "description_key": None, "parameters": parameters, "created_at": STAMP, "items": [], "events": []}
    place = {"id": "place_fixture", "place_type_code": "shop", "destination_id": "BB-D0001", "template_code": None, "name_key": "places.place_fixture.name", "description_key": None, "illustration_file": None, "parameters": dict(parameters), "created_at": STAMP, "items": [], "events": []}
    items = [{"code": "fixture_potion", "name_key": "items.fixture_potion.name", "kind": "consumable", "price": 100}, {"code": "fixture_talisman", "name_key": "items.fixture_talisman.name", "kind": "equipment", "price": 500}]
    events = [{"code": "fixture_sale", "name_key": "events.fixture_sale.name", "probability": 10}]
    for key, en, fr in [(template["name_key"], "Fixture shop", "Échoppe modèle"), (place["name_key"], "Fixture establishment", "Établissement modèle"), (items[0]["name_key"], "Potion", "Potion"), (items[1]["name_key"], "Talisman", "Talisman"), (events[0]["name_key"], "Sale", "Promotion")]:
        rows[key] = {"en": en, "fr": fr}
    data.update(templates=[template], places=[place], items=items, events=events, destinations=[dict(destination, id=destination["code"])])
    refs = {"regions": [region], "territories": [territory], "destinations": [destination], "items": items, "events": events}
    return cfg, rows, data, refs


def qualify(browser, url, theme, language_count, effects_only=False, csv_only=False):
    cfg, texts, catalog, refs = fixture(language_count)
    writes = []
    errors = []
    context = browser.new_context(viewport={"width": 1366, "height": 768}, color_scheme=theme, accept_downloads=True)
    context.add_init_script(f"localStorage.setItem('bb-content-language','fr');localStorage.setItem('bb.ds.theme','{theme}');")
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())

    def route_handler(route):
        path = urlparse(route.request.url).path
        method = route.request.method
        payload = route.request.post_data_json if method in ("POST", "PUT") else None
        response = None
        if path == "/api/config":
            response = {"config": read("admin/data-studio/config/references.json"), "domain": read("admin/data-studio/config/domain.json"), "token": "fixture"}
        elif path == "/api/localization/catalog":
            response = {"config": cfg, "rows": [{"key": k, "values": v} for k, v in texts.items()], "revision": "fixture"}
        elif path == "/api/localization/business":
            response = {"coverage": [], "invalidKeys": []}
        elif path == "/api/localization" and method == "POST":
            writes.append((path, payload))
            texts.setdefault(payload["key"], {})[payload["language"]] = payload["value"]
            response = {"ok": True}
        elif path.startswith("/api/image-files/"):
            family = path.split("/")[3]
            folder = ROOT / "assets" / family
            if len(path.split("/")) == 4:
                response = sorted(p.name for p in folder.iterdir() if p.suffix in (".png", ".webp")) if folder.is_dir() else []
            else:
                file = folder / path.split("/")[4]
                if file.is_file():
                    route.fulfill(path=file, content_type="image/png" if file.suffix == ".png" else "image/webp")
                    return
                route.fulfill(status=404, json={"error": "Image unavailable"})
                return
        elif path.startswith("/api/references/"):
            parts = path.split("/")
            records = refs.setdefault(parts[3], [])
            if path.endswith("/dependencies"):
                response = [{"label": "Destinations", "codes": ["BB-D0001"]}] if parts[3] == "territories" else []
            elif method in ("POST", "PUT"):
                writes.append((path, payload))
                saved = dict(payload, created_at=STAMP)
                records[:] = [r for r in records if r["code"] != saved["code"]] + [saved]
                response = saved
            else:
                response = records
        elif path == "/api/places/catalog":
            response = catalog
        elif path.startswith("/api/places/place_types/") and path.endswith("/defaults"):
            writes.append((path, payload))
            code = path.split("/")[4]
            record = next(t for t in catalog["types"] if t["code"] == code)
            for k, v in payload["defaults"].items():
                record["parameter_schema"][k]["default"] = v
            response = record
        elif path.startswith("/api/places/") and not path.startswith("/api/places/csv/"):
            parts = path.split("/")
            key = "templates" if parts[3] == "place_templates" else "places"
            pk = "code" if key == "templates" else "id"
            records = catalog[key]
            if method in ("POST", "PUT"):
                writes.append((path, payload))
                saved = dict(payload, created_at=STAMP)
                saved[pk] = saved.get(pk) or saved["code"]
                saved["name_key"] = f"{parts[3]}.{saved[pk]}.name"
                saved["description_key"] = f"{parts[3]}.{saved[pk]}.description" if saved.get("description_key") else None
                if pk == "id":
                    saved.pop("code", None)
                records[:] = [r for r in records if r[pk] != saved[pk]] + [saved]
                response = saved
            else:
                response = next(r for r in records if r[pk] == parts[4])
        elif "/csv/" in path:
            route.fulfill(status=200, content_type="text/csv; charset=utf-8", body="code;name\r\nfixture;Fixture\r\n")
            return
        if response is None:
            route.fulfill(status=404, json={"error": "Fixture route unavailable: " + path})
        else:
            route.fulfill(status=200, json=response)

    page.route("**/api/**", route_handler)
    page.goto(url)
    page.locator('[data-table="regions"]').wait_for()
    page.locator("#contentLanguage option[value=fr]").wait_for(state="attached")
    page.locator("#contentLanguage").select_option("fr")

    def snapshot(dialog, name):
        assert dialog.is_visible()
        footer = dialog.locator(".dialog-footer").bounding_box()
        assert footer and footer["y"] + footer["height"] <= 769, name
        assert dialog.evaluate("e => e.scrollWidth <= e.clientWidth + 2"), name
        page.screenshot(path=str(OUT / f"{theme}-{language_count}-{name}.png"))

    def open_geo(kind):
        page.locator(f'[data-table="{kind}"]').click()
        page.locator("#rows").get_by_role("button", name="Modifier", exact=True).first.click()
        d = page.locator("#editor")
        d.wait_for(state="visible")
        assert "traduction manquante" not in d.locator("h2").inner_text()
        return d

    def close(dialog):
        dialog.get_by_role("button", name="Annuler", exact=True).click()
        dialog.wait_for(state="hidden")

    def tabs(dialog, key):
        dialog.locator(f'[role=tab][aria-controls$="-panel-{key}"]').click()
        assert dialog.locator(f'[data-record-tab="{key}"]').is_visible()

    if csv_only:
        # Use the real UI and browser download API, with isolated fixture HTTP responses.
        for kind in ["regions", "territories", "destinations", "items", "effects"]:
            page.locator(f'[data-table="{kind}"]').click()
            page.locator("#referenceArea").wait_for(state="visible")
            page.wait_for_function("() => document.querySelector('#csvAll').onclick !== null")
            for button, suffix in [("csvTemplate", "_modele"), ("csvAll", ""), ("csvFiltered", "_filtre")]:
                with page.expect_download(timeout=10000) as event:
                    page.locator("#" + button).click()
                result = event.value
                assert result.suggested_filename == kind + suffix + ".csv", result.suggested_filename
                assert result.failure() is None
                assert result.path().stat().st_size > 0
                assert page.locator("#csvDownload a").is_visible()
            # Import listener is installed as well (no import or database write).
            with page.expect_file_chooser(timeout=5000) as chooser:
                page.locator("#csvImport").click()
            assert chooser.value.element.get_attribute("id") == "csvFile"
        page.locator('[data-table="destinations"]').click()
        page.locator("#rows").get_by_text("Juneau", exact=True).first.wait_for()
        with page.expect_download() as event:
            page.locator("#csvFiltered").click()
        assert "BB-D0001" in event.value.path().read_text(encoding="utf-8-sig")
        # Simulate HTTP rejection; the error must be visible beside the buttons.
        page.route("**/api/csv/destinations/export", lambda route: route.fulfill(status=400, json={"error":"Fixture CSV error"}))
        page.locator("#csvAll").click()
        page.locator("#csvDownload").get_by_text("Fixture CSV error", exact=False).wait_for()
        assert not errors, errors
        page.screenshot(path=str(OUT / f"{theme}-{language_count}-csv-error.png"))
        assert not writes, writes
        context.close()
        print(f"PASS: reference CSV buttons / {theme} / {language_count} languages", flush=True)
        return

    if effects_only:
        page.locator('[data-table="effects"]').click()
        page.locator("#new").click()
        d = page.locator("#editor")
        d.wait_for(state="visible")
        field = lambda key: d.locator(f'[data-field="{key}"]')
        control = lambda key: d.locator(f'[name="{key}"]')
        assert field("reference_code").is_hidden()
        assert field("metric").is_hidden()
        assert field("modality").is_hidden()
        snapshot(d, "effects-empty")
        control("type").select_option("stat_delta")
        assert field("reference_code").is_hidden()
        assert field("metric").is_visible()
        control("metric").select_option("ma")
        control("value").fill("-1")
        control("modality").select_option("days")
        assert field("duration").is_visible()
        control("duration").fill("3")
        control("modality").select_option("condition")
        assert field("duration").is_hidden()
        assert field("duration_condition_code").is_visible()
        control("type").select_option("item_add")
        assert control("target").input_value() == "team"
        assert control("modality").input_value() == "instant"
        assert field("metric").is_hidden()
        assert field("duration_condition_code").is_hidden()
        assert field("reference_code").get_by_role("combobox", name="Objet", exact=True).is_visible()
        item = field("reference_code").get_by_role("combobox", name="Objet", exact=True)
        item.fill("Potion")
        item.press("ArrowDown")
        item.press("Enter")
        assert control("reference_code").input_value() == "fixture_potion"
        control("value").fill("2")
        snapshot(d, "effects-item")
        control("type").select_option("skill_add")
        assert control("reference_code").input_value() == ""
        assert field("value").is_hidden()
        assert field("reference_code").get_by_role("combobox", name="Compétence", exact=True).is_visible()
        for kind in ["skill_remove", "injury_add", "injury_remove", "item_remove", "item_add"]:
            control("type").select_option(kind)
            assert field("reference_code").is_visible()
        item = field("reference_code").get_by_role("combobox", name="Objet", exact=True)
        item.fill("Potion")
        item.press("ArrowDown")
        item.press("Enter")
        control("value").fill("2")
        d.locator("#businessName").fill("Grant two potions")
        tabs(d, "effect_names")
        language = d.locator(".record-translation-head select")
        assert language.locator("option").count() == language_count
        language.select_option("fr")
        d.locator('[data-sponsor-text="name_key"][data-language="fr"]').fill("Donner deux potions")
        tabs(d, "effect")
        assert control("reference_code").input_value() == "fixture_potion"
        assert control("value").input_value() == "2"
        tabs(d, "effect_test")
        assert d.locator("#effectPreview").is_visible()
        tabs(d, "effect")
        d.locator('button[type=submit]').click()
        d.wait_for(state="hidden")
        saved = refs["effects"][0]
        assert saved["type"] == "item_add" and saved["value"] == 2, saved
        assert saved["metric"] is None and saved["duration"] is None and saved["duration_condition_code"] is None, saved
        assert texts[f"effects.{saved['code']}.name"]["fr"] == "Donner deux potions"
        # Empty item catalogue must explain the empty list.
        refs["items"].clear()
        page.locator("#new").click()
        d.wait_for(state="visible")
        control("type").select_option("item_add")
        assert field("reference_code").locator("[data-effect-empty]").is_visible()
        assert not errors, errors
        snapshot(d, "effects-empty-catalogue")
        context.close()
        print(f"PASS: contextual effects / {theme} / {language_count} languages", flush=True)
        return

    d = open_geo("regions")
    snapshot(d, "01-regions-initial")
    size = d.locator(".dialog-body").evaluate("e => ({scroll: e.scrollHeight, client: e.clientHeight})")
    assert size["scroll"] <= size["client"] + 4, size
    select = d.locator(".record-translation-head select")
    assert select.locator("option").count() == language_count
    select.select_option("fr")
    field = d.locator('[data-sponsor-text="name_key"][data-language="fr"]')
    field.fill("Région de test")
    select.select_option("en")
    select.select_option("fr")
    assert field.input_value() == "Région de test"
    snapshot(d, "01-regions")
    d.locator('button[type=submit]').click()
    d.wait_for(state="hidden")
    assert texts["regions.r01.name"]["fr"] == "Région de test"
    assert "en" not in texts["regions.r01.name"]

    d = open_geo("territories")
    assert d.locator("#dependencies details:not([open])").count() == 1
    combo = d.get_by_role("combobox", name="Capitale", exact=True)
    combo.fill("Juneau")
    combo.press("ArrowDown")
    combo.press("Enter")
    assert d.locator('[name=capital_destination_id]').input_value() == "BB-D0001"
    snapshot(d, "02-territories")
    tabs(d, "visual")
    assert d.locator(".record-image-picker").is_visible()
    close(d)

    d = open_geo("destinations")
    assert d.locator("output").inner_text() == "Région de test"
    snapshot(d, "03-destinations")
    tabs(d, "translations")
    assert d.locator(".record-translation-head select option").count() == language_count
    close(d)

    page.locator("#placeTypesOpen").click()
    page.locator(".ds-place-type-card").filter(has_text="Échoppe").get_by_role("button").click()
    d = page.locator("#placeArea dialog")
    d.wait_for(state="visible")
    assert d.locator(".ds-place-duration").is_visible()
    d.locator(".ds-place-duration input").fill("4")
    d.locator(".ds-place-duration select").select_option("hours")
    snapshot(d, "04-types")
    d.locator('button[type=submit]').click()
    d.wait_for(state="hidden")
    assert next(t for t in catalog["types"] if t["code"] == "shop")["parameter_schema"]["refresh_minutes"]["default"] == 240

    page.locator("#placeTemplatesOpen").click()
    page.locator("#placeArea tbody").get_by_role("button", name="Modifier", exact=True).first.click()
    d = page.locator("#placeArea dialog")
    d.wait_for(state="visible")
    tabs(d, "items")
    d.locator(".record-add-items summary").click()
    d.locator(".record-multi-options label").filter(has_text="Potion").locator("input").check()
    d.locator(".record-multi-options label").filter(has_text="Talisman").locator("input").check()
    d.get_by_role("button", name="Ajouter la sélection").click()
    assert d.locator('[data-record-tab=items] tbody tr').count() == 2
    snapshot(d, "05-gabarits")
    tabs(d, "parameters")
    tabs(d, "items")
    assert d.locator('[data-record-tab=items] tbody tr').count() == 2
    d.locator('button[type=submit]').click()
    d.wait_for(state="hidden")
    assert len(catalog["templates"][0]["items"]) == 2

    page.locator("#placesOpen").click()
    page.locator("#placeArea tbody").get_by_role("button", name="Modifier", exact=True).first.click()
    d = page.locator("#placeArea dialog")
    d.wait_for(state="visible")
    snapshot(d, "06-etablissements")
    tabs(d, "names")
    assert d.locator(".record-translation-head select option").count() == language_count
    tabs(d, "visual")
    assert d.locator(".record-image-picker").is_visible()
    close(d)
    with page.expect_download() as download:
        page.locator("#placeArea").get_by_role("button", name="Exporter tout", exact=True).click()
    assert download.value.suggested_filename == "places.csv"
    assert page.locator("#placeArea .ds-csv-download a").is_visible()
    assert not errors, errors
    assert writes, "No save was exercised"
    context.close()
    print(f"PASS: six forms / {theme} / {language_count} languages", flush=True)


if __name__ == "__main__":
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT / "admin/data-studio")
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(headless=True)
                for theme, languages in [("light", 2), ("dark", 2), ("light", 17)]:
                    qualify(browser, f"http://127.0.0.1:{server.server_port}/", theme, languages, effects_only='--effects' in sys.argv, csv_only='--csv' in sys.argv)
                browser.close()
        finally:
            server.shutdown()
