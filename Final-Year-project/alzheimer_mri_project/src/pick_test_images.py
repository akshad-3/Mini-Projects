"""
Pick images from the TEST set (patients the OASIS model never saw during training) and make
Grad-CAM pictures for them.

    python src/pick_test_images.py          # just prints the 4 images + the commands
    python src/pick_test_images.py --run    # also makes the 4 heatmap pictures for you

It picks the most confident example of each case:
  1. Dementia patient, model correct
  2. Non Demented patient, model correct
  3. Dementia patient, model MISSED it      (shows a failure honestly)
  4. Non Demented patient, model false alarm
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from tensorflow import keras

ap = argparse.ArgumentParser()
ap.add_argument("--run", action="store_true", help="also generate the Grad-CAM pictures")
ap.add_argument("--model", default="models/alzheimer_oasis.keras", help="which model to explain")
ap.add_argument("--layer", default=None, help="conv layer for Grad-CAM (optional)")
args = ap.parse_args()

out_dir = Path("results") / "oasis"
model_path = Path(args.model)
for p in (out_dir / "split.npz", out_dir / "class_mapping.json", model_path):
    if not p.exists():
        raise FileNotFoundError(f"{p} not found - train the OASIS model first.")

with open(out_dir / "class_mapping.json") as f:
    c2i = json.load(f)
classes = [k for k, _ in sorted(c2i.items(), key=lambda kv: kv[1])]
dem = classes.index("Dementia")
non = classes.index("Non Demented")

s = np.load(out_dir / "split.npz")
test_idx = s["test"]
c = np.load(str(s["cache"]))
X, y, pat, paths = c["X"], c["y"], c["pat"], c["paths"]

model = keras.models.load_model(model_path)
probs = model.predict(X[test_idx][..., None].astype(np.float32) / 255.0, batch_size=64, verbose=0)
pred, true, conf = probs.argmax(1), y[test_idx], probs.max(1)

cases = [
    ("1_dementia_correct", true == dem, pred == dem, "Dementia patient - model correct"),
    ("2_nondemented_correct", true == non, pred == non, "Non Demented patient - model correct"),
    ("3_dementia_missed", true == dem, pred == non, "Dementia patient - model MISSED it"),
    ("4_nondemented_false_alarm", true == non, pred == dem, "Non Demented patient - FALSE ALARM"),
]
picked = []
for tag, a, b, title in cases:
    ok = np.where(a & b)[0]
    if len(ok) == 0:
        print(f"[{tag}] no example found")
        continue
    i = ok[np.argmax(conf[ok])]
    gi = test_idx[i]
    picked.append((tag, str(paths[gi])))
    print(f"\n{title}\n  patient {pat[gi]} | confidence {conf[i]:.1%}\n  {paths[gi]}")

cmds = [[sys.executable, "src/generate_gradcam.py", p, "--model", str(model_path),
         "--mapping", str(out_dir / "class_mapping.json"), "--out", f"results/gradcam/{model_path.stem}"]
        + (["--layer", args.layer] if args.layer else [])
        for _, p in picked]
print("\nCommands:")
for cmd in cmds:
    print("  python " + " ".join(f'"{a}"' if " " in a else a for a in cmd[1:]))

if args.run:
    for cmd in cmds:
        subprocess.run(cmd, check=True)
    print(f"\nDone. Pictures are in results/gradcam/{model_path.stem}/")
