# batch_generate_reports.py
import os, csv
from Infer_RRG_Model import xray_report_generator_impression

# ======= EDIT THIS: point to the folder that contains p10, p11, ... =======
LOCAL_FILES_ROOT = r"C:\Users\krish\Downloads\mini-mimic\mini-mimic"   # <<< change if different
# ==========================================================================

OUT_CSV = r"K:\sem 4\CS\Backend_RRG\reports.csv"   # CheXbert will read this
VALID_EXT = {".dcm", ".png", ".jpg", ".jpeg"}

def is_image(path):
    return os.path.splitext(path)[1].lower() in VALID_EXT

def to_oneline(text: str) -> str:
    # CheXbert expects 1 line per impression
    return " ".join(text.split()).strip()

def find_images(root):
    for dirpath, _, filenames in os.walk(root):
        for fn in filenames:
            if is_image(fn):
                yield os.path.join(dirpath, fn)

def main():
    os.makedirs(os.path.dirname(OUT_CSV), exist_ok=True)
    images = list(find_images(LOCAL_FILES_ROOT))
    if not images:
        raise SystemExit(f"No images found under: {LOCAL_FILES_ROOT}")

    print(f"Found {len(images)} images. Writing: {OUT_CSV}")
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        # Keep this header EXACT — CheXbert looks for it
        w.writerow(["image_path", "Report Impression"])

        for i, img in enumerate(images, 1):
            print(f"[{i}/{len(images)}] RRG -> {img}")
            try:
                cam_img, report = xray_report_generator_impression(img)
                w.writerow([img, to_oneline(report)])
            except Exception as e:
                print(f"!! Failed on {img}: {e}")
                # still write a row so you can see failures later
                w.writerow([img, ""])

if __name__ == "__main__":
    main()
