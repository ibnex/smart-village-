import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
TAG_SI = NS + "si"
TAG_T = NS + "t"
TAG_ROW = NS + "row"
TAG_C = NS + "c"
TAG_V = NS + "v"
TAG_IS = NS + "is"

SCHOOL_PATTERNS = [
    r"pre[\s\-]*primary\s+school",
    r"primary\s+school",
    r"middle\s+school",
    r"secondary\s+school",
    r"senior\s+secondary\s+school",
    r"school\s+for\s+disabled",
]

HOSPITAL_PATTERNS = [
    r"community\s+health\s+centre",
    r"primary\s+health\s+centre",
    r"primary\s+health\s+sub\s+centre",
    r"maternity\s+and\s+child\s+welfare",
    r"t\.?\s*b\.?\s*clinic",
    r"hospital[\s\-]*allopathic",
    r"hospital[\s\-]*alternative",
    r"\bdispensary\b",
    r"mobile\s+health\s+clinic",
    r"family\s+welfare\s+centre",
    r"non\s+government\s+medical\s+facilities.*out\s+patient",
    r"non\s+government\s+medical\s+facilities.*in\s+and\s+out\s+patient",
    r"non\s+government\s+medical\s+facilities.*charitable",
]

HOSPITAL_EXCLUDE = [
    "veterinary",
    "doctor",
    "para medical",
    "paramedical",
    "status",
    "distance",
    "traditional",
    "faith healer",
    "medicine shop",
    "shortage",
    "in position",
    "required",
]


def norm_header(h: str) -> str:
    return re.sub(r"\s+", " ", str(h or "")).strip().lower()


def col_ref_to_idx(ref: str) -> int:
    idx = 0
    for ch in ref:
        if "A" <= ch <= "Z":
            idx = idx * 26 + (ord(ch) - 64)
        else:
            break
    return idx - 1


def to_non_neg_int(val) -> int:
    if val is None or val == "":
        return 0
    try:
        n = float(str(val).replace(",", "").strip())
        if n < 0:
            return 0
        return int(round(n))
    except ValueError:
        return 0


def read_shared_strings(zf: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in zf.namelist():
        return []
    strings = []
    with zf.open("xl/sharedStrings.xml") as f:
        for _, elem in ET.iterparse(f, events=("end",)):
            if elem.tag == TAG_SI:
                strings.append("".join(t.text or "" for t in elem.iter(TAG_T)))
                elem.clear()
    return strings


def get_cell_value(c, shared_strings):
    cell_type = c.attrib.get("t", "")
    if cell_type == "s":
        v_el = c.find(TAG_V)
        if v_el is not None and v_el.text is not None:
            s_idx = int(v_el.text)
            if 0 <= s_idx < len(shared_strings):
                return shared_strings[s_idx]
        return ""
    if cell_type == "inlineStr":
        is_el = c.find(TAG_IS)
        if is_el is not None:
            return "".join(t.text or "" for t in is_el.iter(TAG_T))
        return ""
    v_el = c.find(TAG_V)
    return v_el.text if (v_el is not None and v_el.text is not None) else ""


def detect_columns(headers: dict[int, str]):
    cols = {
        "stateCode": None,
        "villageCode": None,
        "villageName": None,
        "households": None,
        "population": None,
        "male": None,
        "female": None,
        "schools": [],
        "hospitals": [],
    }

    for idx, raw in sorted(headers.items()):
        h = norm_header(raw)
        if cols["stateCode"] is None and ("state code" in h):
            cols["stateCode"] = idx
        elif cols["villageCode"] is None and ("village code" in h):
            cols["villageCode"] = idx
        elif cols["villageName"] is None and ("village name" in h):
            cols["villageName"] = idx
        elif cols["households"] is None and "total households" in h:
            cols["households"] = idx
        elif cols["population"] is None and "total population of village" in h:
            cols["population"] = idx
        elif cols["male"] is None and "total male population of village" in h:
            cols["male"] = idx
        elif cols["female"] is None and "total female population of village" in h:
            cols["female"] = idx

        if "(numbers)" in h and "status" not in h and "distance" not in h:
            if any(re.search(p, h) for p in SCHOOL_PATTERNS) and "college" not in h and "training" not in h:
                cols["schools"].append(idx)
            elif any(re.search(p, h) for p in HOSPITAL_PATTERNS) and not any(ex in h for ex in HOSPITAL_EXCLUDE):
                cols["hospitals"].append(idx)

    required = ["villageCode", "villageName", "households", "population", "male", "female"]
    if any(cols[k] is None for k in required):
        return None
    return cols


def extract_file(xlsx_path: str):
    with zipfile.ZipFile(xlsx_path, "r") as zf:
        sheet_member = "xl/worksheets/sheet1.xml"
        if sheet_member not in zf.namelist():
            return
        shared_strings = read_shared_strings(zf)

        cols = None
        target_indices = None

        with zf.open(sheet_member) as f:
            for _, elem in ET.iterparse(f, events=("end",)):
                if elem.tag != TAG_ROW:
                    continue
                row_num = int(elem.attrib.get("r", "0"))

                if cols is None:
                    # Inspect early rows (row 1..5) to find header row
                    if row_num > 5:
                        elem.clear()
                        return
                    row_headers = {}
                    for c in elem:
                        if c.tag != TAG_C:
                            continue
                        ref = c.attrib.get("r", "")
                        if ref:
                            row_headers[col_ref_to_idx(ref)] = get_cell_value(c, shared_strings)
                    elem.clear()
                    detected = detect_columns(row_headers)
                    if detected:
                        cols = detected
                        target_indices = set(
                            [
                                i
                                for i in [
                                    cols["stateCode"],
                                    cols["villageCode"],
                                    cols["villageName"],
                                    cols["households"],
                                    cols["population"],
                                    cols["male"],
                                    cols["female"],
                                ]
                                if i is not None
                            ]
                            + cols["schools"]
                            + cols["hospitals"]
                        )
                        sys.stderr.write(
                            json.dumps(
                                {
                                    "headerRow": row_num,
                                    "schoolCols": len(cols["schools"]),
                                    "hospitalCols": len(cols["hospitals"]),
                                }
                            )
                            + "\n"
                        )
                    continue

                cells = {}
                for c in elem:
                    if c.tag != TAG_C:
                        continue
                    ref = c.attrib.get("r", "")
                    if not ref:
                        continue
                    col_idx = col_ref_to_idx(ref)
                    if col_idx not in target_indices:
                        continue
                    cells[col_idx] = get_cell_value(c, shared_strings)

                elem.clear()

                census_code = str(cells.get(cols["villageCode"], "")).strip()
                village_name = str(cells.get(cols["villageName"], "")).strip()
                if not census_code or not village_name:
                    continue

                record = [
                    str(cells.get(cols["stateCode"], "")).strip() if cols["stateCode"] is not None else "",
                    census_code,
                    to_non_neg_int(cells.get(cols["population"])),
                    to_non_neg_int(cells.get(cols["households"])),
                    to_non_neg_int(cells.get(cols["male"])),
                    to_non_neg_int(cells.get(cols["female"])),
                    sum(to_non_neg_int(cells.get(i)) for i in cols["hospitals"]),
                    sum(to_non_neg_int(cells.get(i)) for i in cols["schools"]),
                ]
                sys.stdout.write(json.dumps(record) + "\n")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.stderr.write("Usage: python extract-dchb-dynamic.py <path-to-dchb.xlsx>\n")
        sys.exit(1)
    extract_file(sys.argv[1])
