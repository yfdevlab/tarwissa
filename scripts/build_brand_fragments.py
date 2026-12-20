#!/usr/bin/env python3
"""Split the official ministry SVGs into scoped vector fragments.

Source files live in brand-src/official/ (downloaded from men.gov.ma). The
generated src/brand/fragments.json is consumed by src/brand/lockups.ts to
compose the wide/square, multilingual lockups at runtime.
"""

from __future__ import annotations

import json
import re
from copy import deepcopy
from pathlib import Path

from lxml import etree
from svgpathtools import parse_path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "brand-src" / "official"
OUT = ROOT / "src" / "brand" / "fragments.json"
SVG_NS = "http://www.w3.org/2000/svg"
NS = {"s": SVG_NS}


def qname(element: etree._Element) -> str:
    return etree.QName(element).localname


def bbox_of(element: etree._Element) -> tuple[float, float, float, float]:
    xmin = ymin = float("inf")
    xmax = ymax = float("-inf")
    for path in element.findall(".//s:path", NS):
        d = path.get("d")
        if not d:
            continue
        bounds = parse_path(d).bbox()
        if bounds is None:
            continue
        x0, x1, y0, y1 = bounds
        xmin, xmax = min(xmin, x0), max(xmax, x1)
        ymin, ymax = min(ymin, y0), max(ymax, y1)
    if xmin == float("inf"):
        raise ValueError("Selected fragment contains no path geometry")
    return xmin, ymin, xmax, ymax


def scope_css(style: str, prefix: str) -> str:
    scoped = re.sub(r"\.([A-Za-z_][\w-]*)", lambda m: f".{prefix}-{m.group(1)}", style or "")
    return re.sub(r"\s+", " ", scoped).strip()


def extract(filename: str, finder, prefix: str) -> dict:
    root = etree.parse(str(SRC / filename)).getroot()
    element = deepcopy(finder(root))
    x0, y0, x1, y1 = bbox_of(element)

    for node in element.iter():
        if not isinstance(node.tag, str):
            continue
        if node.get("class"):
            node.set("class", " ".join(f"{prefix}-{token}" for token in node.get("class").split()))
        for attr in list(node.attrib):
            if attr == "id" or attr.startswith("data-") or attr in {"clip-path", "mask"}:
                del node.attrib[attr]

    markup = etree.tostring(element, encoding="unicode")
    markup = re.sub(r'\sxmlns(?::\w+)?="[^"]+"', "", markup)
    markup = re.sub(r"<(/?)[A-Za-z0-9]+:", r"<\1", markup)
    markup = re.sub(r">\s+<", "><", markup).strip()
    # Normalise the fragment so its ink bounding box starts at (0, 0); the
    # runtime composer positions fragments by their visual top-left corner.
    markup = f'<g transform="translate({-x0:.2f} {-y0:.2f})">{markup}</g>'

    return {
        "w": round(x1 - x0, 2),
        "h": round(y1 - y0, 2),
        "markup": markup,
        "css": scope_css(root.find(".//s:style", NS).text or "", prefix),
    }


def unnamed_group(index: int):
    def finder(root: etree._Element):
        return root.xpath("./s:g[not(@id)]", namespaces=NS)[index]

    return finder


def arabic_country(root: etree._Element):
    return root.xpath("./s:g[not(@id)]", namespaces=NS)[0][1]


def arabic_ministry(root: etree._Element):
    return root.xpath("./s:g[not(@id)]", namespaces=NS)[0][0]


def rule(filename: str) -> dict:
    root = etree.parse(str(SRC / filename)).getroot()
    rect = root.find("s:rect", NS)
    style = root.find(".//s:style", NS).text or ""
    match = re.search(
        r"\." + re.escape(rect.get("class")) + r"\s*\{([^}]+)\}", style
    )  # noqa: E501
    fill = re.search(r"fill:\s*([^;}\s]+)", match.group(1)).group(1)
    return {
        "color": fill,
        "w": round(float(rect.get("width")), 2),
        "h": round(float(rect.get("height")), 2),
    }


def main() -> None:
    fragments = {
        "emblem": extract("men-logo-ar.svg", lambda r: r.xpath('./s:g[@id="AR"]', namespaces=NS)[0], "emb"),
        "countryAr": extract("men-logo-ar.svg", arabic_country, "car"),
        "ministryAr": extract("men-logo-ar.svg", arabic_ministry, "mar"),
        "countryFr": extract("men-logo-fr.svg", unnamed_group(1), "cfr"),
        "ministryFr": extract("men-logo-fr.svg", unnamed_group(0), "mfr"),
        "countryAm": extract("men-logo-amz.svg", unnamed_group(0), "cam"),
        "ministryAm": extract("men-logo-amz.svg", unnamed_group(1), "mam"),
    }
    payload = {
        "version": "v19Oct2026",
        "sources": {
            "ar": "https://www.men.gov.ma/themes/custom/men/logo-ar.svg",
            "fr": "https://www.men.gov.ma/themes/custom/men/logo-fr.svg",
            "am": "https://www.men.gov.ma/themes/custom/men/logo-amz.svg",
        },
        "fragments": fragments,
        "rules": {
            "ar": rule("men-logo-ar.svg"),
            "fr": rule("men-logo-fr.svg"),
            "am": rule("men-logo-amz.svg"),
        },
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size:,} bytes)")
    for name, fragment in fragments.items():
        print(f"  {name:12s} {fragment['w']:6.2f} × {fragment['h']:6.2f}  ({len(fragment['markup']):,} bytes)")


if __name__ == "__main__":
    main()
