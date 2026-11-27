import json
import sys
import zipfile
import xml.etree.ElementTree as ET

SCHOOL_COL_INDICES = {35, 37, 42, 44, 49, 51, 56, 58, 63, 65, 119, 121}
HOSPITAL_COL_INDICES = {132, 138, 144, 150, 156, 162, 168, 174, 186, 192, 198, 199, 200}
BASE_COL_INDICES = {0, 3, 5, 6, 7, 24, 25, 26, 27}
TARGET_INDICES = BASE_COL_INDICES | SCHOOL_COL_INDICES | HOSPITAL_COL_INDICES

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
TAG_SI = NS + "si"
TAG_T = NS + "t"
TAG_ROW = NS + "row"
TAG_C = NS + "c"
TAG_V = NS + "v"
TAG_IS = NS + "is"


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
                parts = []
                for t in elem.iter(TAG_T):
                    if t.text:
                        parts.append(t.text)
                strings.append("".join(parts))
                elem.clear()
    return strings


def extract_file(xlsx_path: str):
    with zipfile.ZipFile(xlsx_path, "r") as zf:
        shared_strings = read_shared_strings(zf)
        with zf.open("xl/worksheets/sheet1.xml") as f:
            for _, elem in ET.iterparse(f, events=("end",)):
                if elem.tag != TAG_ROW:
                    continue
                row_num = int(elem.attrib.get("r", "0"))
                if row_num <= 1:
                    elem.clear()
                    continue

                cells = {}
                for c in elem:
                    if c.tag != TAG_C:
                        continue
                    ref = c.attrib.get("r", "")
                    if not ref:
                        continue
                    col_idx = col_ref_to_idx(ref)
                    if col_idx not in TARGET_INDICES:
                        continue

                    cell_type = c.attrib.get("t", "")
                    val = ""
                    if cell_type == "s":
                        v_el = c.find(TAG_V)
                        if v_el is not None and v_el.text is not None:
                            s_idx = int(v_el.text)
                            if 0 <= s_idx < len(shared_strings):
                                val = shared_strings[s_idx]
                    elif cell_type == "inlineStr":
                        is_el = c.find(TAG_IS)
                        if is_el is not None:
                            val = "".join(t.text or "" for t in is_el.iter(TAG_T))
                    else:
                        v_el = c.find(TAG_V)
                        if v_el is not None and v_el.text is not None:
                            val = v_el.text

                    cells[col_idx] = val

                elem.clear()

                census_code = str(cells.get(6, "")).strip()
                village_name = str(cells.get(7, "")).strip()
                if not census_code or not village_name:
                    continue

                record = {
                    "row": row_num,
                    "stateCode": str(cells.get(0, "")).strip(),
                    "districtName": str(cells.get(3, "")).strip(),
                    "subdistrictName": str(cells.get(5, "")).strip(),
                    "censusCode": census_code,
                    "villageName": village_name,
                    "totalHouseholds": to_non_neg_int(cells.get(24)),
                    "totalPopulation": to_non_neg_int(cells.get(25)),
                    "malePopulation": to_non_neg_int(cells.get(26)),
                    "femalePopulation": to_non_neg_int(cells.get(27)),
                    "schoolsCount": sum(to_non_neg_int(cells.get(i)) for i in SCHOOL_COL_INDICES),
                    "hospitalsCount": sum(to_non_neg_int(cells.get(i)) for i in HOSPITAL_COL_INDICES),
                }
                sys.stdout.write(json.dumps(record, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.stderr.write("Usage: python extract-dchb-columns.py <path-to-dchb.xlsx>\n")
        sys.exit(1)
    extract_file(sys.argv[1])
