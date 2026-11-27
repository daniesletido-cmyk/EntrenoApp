import os
import glob
from PIL import Image

brain_dir = r"C:\Users\danie\.gemini\antigravity\brain\14a73e55-9808-4ae9-8af3-5331ec3e5471"
opt_dir = os.path.join(brain_dir, "optimized_mobile")
os.makedirs(opt_dir, exist_ok=True)

targets = [
    'dumbbell_chest_flyes_bench_1795771536696.jpg',
    'face_pulls_exercise_1795715253791.jpg',
    'incline_dumbbell_row_1795715262887.jpg',
    'hip_thrust_exercise_1795715270291.jpg',
    'air_bike_sprint_1795715279557.jpg',
    'russian_kettlebell_swing_1795768039043.jpg',
    'abmat_situps_exercise_1795768064302.jpg',
    'couch_stretch_mobility_1795715342732.jpg',
    'pvc_pass_throughs_mobility_1795771487067.jpg',
    'hollow_hold_core_exercise_1795771497213.jpg',
    'overhead_triceps_stretch_1795771476587.jpg',
    'cross_body_shoulder_stretch_1795771535994.jpg',
    'pigeon_stretch_hip_mobility_1795771494269.jpg'
]

total_orig = 0
total_opt = 0

for name in targets:
    src_path = os.path.join(brain_dir, name)
    dst_path = os.path.join(opt_dir, name)
    if not os.path.exists(src_path):
        print(f"Not found: {name}")
        continue
    
    orig_size = os.path.getsize(src_path)
    total_orig += orig_size
    
    img = Image.open(src_path)
    # Convert RGBA to RGB if needed
    if img.mode in ('RGBA', 'P'):
        img = img.convert('RGB')
    
    # Resize to max 480px width/height preserving aspect ratio
    img.thumbnail((480, 480), Image.Resampling.LANCZOS)
    
    # Save optimized progressive jpeg with quality 78
    img.save(dst_path, "JPEG", quality=78, optimize=True)
    
    opt_size = os.path.getsize(dst_path)
    total_opt += opt_size
    print(f"{name}: {orig_size/1024:.1f}KB -> {opt_size/1024:.1f}KB (saved {100*(orig_size-opt_size)/orig_size:.0f}%)")

print(f"\nTotal reduction: {total_orig/1024/1024:.2f} MB -> {total_opt/1024/1024:.2f} MB")
