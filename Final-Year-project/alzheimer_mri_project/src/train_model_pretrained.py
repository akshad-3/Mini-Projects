"""
Transfer learning: an ImageNet-pretrained backbone (EfficientNetB0 / ResNet50 / DenseNet121)
trained on the SAME patient-level split as Model 3, so the two can be compared fairly.

Run AFTER train_model_oasis.py --merge-moderate has finished (it creates the split):
    python src/train_model_pretrained.py --backbone efficientnetb0
    python src/train_model_pretrained.py --backbone resnet50
    python src/train_model_pretrained.py --backbone densenet121

Needs internet the first time (downloads the pretrained weights).
Saves: models/alzheimer_<backbone>.keras   (Models 1-3 are NOT touched)

How the grayscale 128x128 brain slice is fed to a colour model:
  slice (0..1) -> x255 -> copy into 3 channels (frozen 1x1 conv) -> backbone's own preprocessing -> backbone
Training happens in two steps:
  1. backbone frozen, only the new top layer learns
  2. backbone unfrozen (BatchNorm layers stay frozen), tiny learning rate
"""
import argparse
import json
from pathlib import Path

import numpy as np
import tensorflow as tf
from sklearn.metrics import classification_report
from sklearn.utils.class_weight import compute_class_weight
from tensorflow import keras
from tensorflow.keras import layers

from preprocess import IMG_SIZE, cache_file

ap = argparse.ArgumentParser()
ap.add_argument("--dataset", default="oasis", choices=["oasis", "kaggle4"],
                help="oasis = binary, 347 patients (Model 3 split) | kaggle4 = the 4 classes, original Kaggle scans (Model 2 split)")
ap.add_argument("--backbone", default="efficientnetb0", choices=["efficientnetb0", "resnet50", "densenet121"])
ap.add_argument("--epochs-head", type=int, default=8)
ap.add_argument("--epochs-finetune", type=int, default=12)
ap.add_argument("--lr-head", type=float, default=1e-3)
ap.add_argument("--lr-finetune", type=float, default=3e-5)
ap.add_argument("--input-size", type=int, default=IMG_SIZE,
                help="resize inside the model (e.g. 192 gives finer heatmaps but is slower)")
args = ap.parse_args()

SEED, BATCH = 42, 32
tf.keras.utils.set_random_seed(SEED)

if args.dataset == "oasis":
    out_dir = Path("results") / "oasis"
    split_path = out_dir / "split.npz"
    model_path = Path("models") / f"alzheimer_{args.backbone}.keras"
    need = "python src/train_model_oasis.py --data-dir data_86k --merge-moderate"
else:
    out_dir = Path("results")
    split_path = out_dir / "split_v2.npz"
    model_path = Path("models") / f"alzheimer_{args.backbone}_4class.keras"
    need = "python src/train_model_v2.py"
map_path = out_dir / "class_mapping.json"
model_path.parent.mkdir(exist_ok=True)

# ---------------------------------------------------------------------------
# 1. Same data + same split as the matching small-CNN model
# ---------------------------------------------------------------------------
for p_ in (split_path, map_path):
    if not p_.exists():
        raise SystemExit(f"{p_} not found. Run: {need}")
with open(map_path) as f:
    c2i = json.load(f)
class_names = [k for k, _ in sorted(c2i.items(), key=lambda kv: kv[1])]

s = np.load(split_path)
train_idx, val_idx, test_idx = s["train"], s["val"], s["test"]
if args.dataset == "oasis":
    c = np.load(str(s["cache"]))
    X, y, pat = c["X"], c["y"], c["pat"]
    assert not set(pat[train_idx]) & set(pat[test_idx]), "patient leakage!"
else:
    c = np.load(out_dir / cache_file(), allow_pickle=True)
    X, y = c["X"], c["y"]
    print("Note: these Kaggle files have no patient IDs, so some leakage between train and test can remain.")
num_classes = int(y.max()) + 1
assert num_classes == len(class_names), "class mapping does not match the data"
print(f"Data: {len(X)} slices | train {len(train_idx)}, val {len(val_idx)}, test {len(test_idx)} "
      f"| classes: {class_names}")

augment = keras.Sequential([
    layers.RandomFlip("horizontal"),
    layers.RandomRotation(0.04),
    layers.RandomZoom(0.10),
    layers.RandomTranslation(0.05, 0.05),
    layers.RandomContrast(0.15),
])


def make_ds(idx, training):
    ds = tf.data.Dataset.from_tensor_slices((X[idx][..., None], y[idx]))
    if training:
        ds = ds.shuffle(4096, seed=SEED)
    ds = ds.map(lambda a, b: (tf.cast(a, tf.float32) / 255.0, b), num_parallel_calls=tf.data.AUTOTUNE)
    ds = ds.batch(BATCH)
    if training:
        ds = ds.map(lambda a, b: (augment(a, training=True), b), num_parallel_calls=tf.data.AUTOTUNE)
    return ds.prefetch(tf.data.AUTOTUNE)


train_ds, val_ds, test_ds = make_ds(train_idx, True), make_ds(val_idx, False), make_ds(test_idx, False)

# ---------------------------------------------------------------------------
# 2. Model
# ---------------------------------------------------------------------------
def build_backbone(name, size):
    shape = (size, size, 3)
    if name == "efficientnetb0":      # has its own preprocessing inside (expects 0..255)
        return None, keras.applications.EfficientNetB0(include_top=False, weights="imagenet", input_shape=shape)
    if name == "resnet50":            # "caffe" style: subtract the ImageNet channel means
        pre = layers.Normalization(mean=[103.939, 116.779, 123.68], variance=[1.0, 1.0, 1.0], name="resnet_pre")
        return pre, keras.applications.ResNet50(include_top=False, weights="imagenet", input_shape=shape)
    # densenet121: "torch" style: /255, then ImageNet mean/std
    mean = [0.485 * 255, 0.456 * 255, 0.406 * 255]
    var = [(0.229 * 255) ** 2, (0.224 * 255) ** 2, (0.225 * 255) ** 2]
    pre = layers.Normalization(mean=mean, variance=var, name="densenet_pre")
    return pre, keras.applications.DenseNet121(include_top=False, weights="imagenet", input_shape=shape)


size = args.input_size
pre, base = build_backbone(args.backbone, size)

inp = keras.Input(shape=(IMG_SIZE, IMG_SIZE, 1))
x = layers.Rescaling(255.0, name="to_0_255")(inp)
if size != IMG_SIZE:
    x = layers.Resizing(size, size, name="resize")(x)
x = layers.Conv2D(3, 1, use_bias=False, kernel_initializer="ones", trainable=False, name="gray_to_rgb")(x)
if pre is not None:
    x = pre(x)
x = base(x)
x = layers.GlobalAveragePooling2D()(x)
x = layers.Dropout(0.4)(x)
out = layers.Dense(num_classes, activation="softmax")(x)
model = keras.Model(inp, out, name=f"alzheimer_{args.backbone}")

cw = compute_class_weight("balanced", classes=np.arange(num_classes), y=y[train_idx])
class_weight = {i: float(w) for i, w in enumerate(cw)}
print("Class weights:", class_weight)


def compile_model(lr):
    model.compile(optimizer=keras.optimizers.Adam(lr),
                  loss="sparse_categorical_crossentropy", metrics=["accuracy"])


# ---------------------------------------------------------------------------
# 3. Step 1: train only the new top layer (backbone frozen)
# ---------------------------------------------------------------------------
base.trainable = False
compile_model(args.lr_head)
model.summary()
print(f"\n=== STEP 1/2: training the new top layer ({args.epochs_head} epochs max) ===")
h1 = model.fit(
    train_ds, validation_data=val_ds, epochs=args.epochs_head, class_weight=class_weight,
    callbacks=[
        keras.callbacks.ModelCheckpoint(str(model_path), monitor="val_loss", save_best_only=True, verbose=1),
        keras.callbacks.EarlyStopping(monitor="val_loss", patience=4, restore_best_weights=True, verbose=1),
    ])
best_val = float(min(h1.history["val_loss"]))

# ---------------------------------------------------------------------------
# 4. Step 2: fine-tune the whole backbone gently (BatchNorm stays frozen)
# ---------------------------------------------------------------------------
base.trainable = True
for layer in base.layers:
    if isinstance(layer, layers.BatchNormalization):
        layer.trainable = False
compile_model(args.lr_finetune)
print(f"\n=== STEP 2/2: fine-tuning the backbone ({args.epochs_finetune} epochs max) ===")
model.fit(
    train_ds, validation_data=val_ds, epochs=args.epochs_finetune, class_weight=class_weight,
    callbacks=[
        keras.callbacks.ModelCheckpoint(str(model_path), monitor="val_loss", save_best_only=True,
                                        initial_value_threshold=best_val, verbose=1),
        keras.callbacks.EarlyStopping(monitor="val_loss", patience=5, restore_best_weights=True, verbose=1),
        keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2, min_lr=1e-7, verbose=1),
    ])

# ---------------------------------------------------------------------------
# 5. Quick test result on the held-out patients
# ---------------------------------------------------------------------------
best = keras.models.load_model(model_path)
pred = best.predict(test_ds).argmax(axis=1)
print("\n=== TEST RESULTS (patients never seen in training) ===")
print(classification_report(y[test_idx], pred, target_names=class_names, digits=3, zero_division=0))
print(f"Saved: {model_path}")
if args.dataset == "oasis":
    print(f"Full report : python src/evaluate_model_oasis.py --model {model_path}")
else:
    print(f"Full report : python src/evaluate_model_v2.py --model {model_path}")
print(f"Heatmap     : python src/generate_gradcam.py <image> --model {model_path} --mapping {map_path}")
