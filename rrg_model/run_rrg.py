# # K:\sem 4\CS\Radiologist(3)\rrg_model\run_rrg.py
# import argparse, os, shutil, subprocess, sys
# from pathlib import Path

# parser = argparse.ArgumentParser()
# parser.add_argument("--image", required=True)
# parser.add_argument("--out", required=True)
# args = parser.parse_args()

# rrg_root = Path(__file__).parent
# work_out = rrg_root / "CAM-Result" / "demo"   # where your script currently writes

# # 1) run your original script with the flag it expects
# #    If your script also supports an output flag (e.g., --output_path or --out),
# #    add it here; otherwise we’ll copy from its default folder (work_out).
# subprocess.run(
#     [sys.executable, str(rrg_root / "Infer_RRG_Model.py"),
#      "--input_path", args.image],
#     check=True, cwd=str(rrg_root)
# )

# # 2) normalize outputs into the --out folder for the API
# os.makedirs(args.out, exist_ok=True)

# # copy impression.txt (adjust the source filename if your script uses a different one)
# src_imp_txt = work_out / "impression.txt"
# if src_imp_txt.exists():
#     shutil.copy2(src_imp_txt, Path(args.out) / "impression.txt")
# else:
#     # If your script writes JSON, adjust here
#     # e.g., src_json = work_out / "report.json"
#     raise SystemExit("impression.txt not found in CAM-Result/demo; update wrapper with the correct filename/output path.")

# # copy any PNG as gradcam.png
# pngs = sorted(work_out.glob("*.png"))
# if pngs:
#     shutil.copy2(pngs[0], Path(args.out) / "gradcam.png")
# else:
#     print("WARNING: No PNG Grad-CAM found in CAM-Result/demo; continuing without it.")
import argparse, subprocess, sys
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--image", required=True)
parser.add_argument("--out", required=True)
args = parser.parse_args()

rrg_root = Path(__file__).parent
subprocess.run(
    [sys.executable, str(rrg_root / "Infer_RRG_Model.py"),
     "--image", args.image, "--out", args.out],
    cwd=str(rrg_root), check=True
)
