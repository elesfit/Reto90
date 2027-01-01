"""Pantalla de carga de Android (API <= 30 y transición negro a negro).

Reemplaza los splash.png por defecto que genera `npx cap add android` usando
assets/logo-elesfit.png (EF rojo) centrado sobre fondo negro puro #000000, y
ajusta styles.xml (base y v31) para pasar de negro a negro sin destello blanco.
"""
from __future__ import annotations

import argparse
from pathlib import Path
import xml.etree.ElementTree as ET
from PIL import Image

ANDROID_NS = "http://schemas.android.com/apk/res/android"
ET.register_namespace("android", ANDROID_NS)

# Buckets estándar que genera la plantilla Android de Capacitor.
STANDARD_SPLASHES: dict[str, tuple[int, int]] = {
    "drawable": (480, 320),
    "drawable-port-mdpi": (320, 480),
    "drawable-port-hdpi": (480, 800),
    "drawable-port-xhdpi": (720, 1280),
    "drawable-port-xxhdpi": (960, 1600),
    "drawable-port-xxxhdpi": (1280, 1920),
    "drawable-land-mdpi": (480, 320),
    "drawable-land-hdpi": (800, 480),
    "drawable-land-xhdpi": (1280, 720),
    "drawable-land-xxhdpi": (1600, 960),
    "drawable-land-xxxhdpi": (1920, 1280),
}

# El EF ocupa el 40 % del lado menor, sin deformarse.
ICON_SCALE_RATIO = 0.40


def render_splash(icon: Image.Image, width: int, height: int) -> Image.Image:
    canvas = Image.new("RGB", (width, height), (0, 0, 0))
    side = max(48, min(width, height, round(min(width, height) * ICON_SCALE_RATIO)))
    alto = round(side * icon.height / icon.width)
    resized = icon.resize((side, alto), Image.LANCZOS)
    x = (width - side) // 2
    y = (height - alto) // 2
    canvas.paste(resized, (x, y), resized)
    return canvas


def generate_splashes(res_dir: Path, icon_path: Path) -> int:
    icon = Image.open(icon_path).convert("RGBA")
    targets: dict[Path, tuple[int, int]] = {
        res_dir / folder / "splash.png": size
        for folder, size in STANDARD_SPLASHES.items()
    }
    # Reemplazar también cualquier otro drawable*/splash.png existente.
    for existing in sorted(res_dir.glob("drawable*/splash.png")):
        if existing not in targets:
            with Image.open(existing) as prev:
                targets[existing] = prev.size

    count = 0
    for dest, (width, height) in targets.items():
        dest.parent.mkdir(parents=True, exist_ok=True)
        render_splash(icon, width, height).save(dest, format="PNG", optimize=True)
        count += 1
    return count


def _upsert_style(root: ET.Element, name: str, default_parent: str) -> ET.Element:
    for style in root.findall("style"):
        if style.get("name") == name:
            return style
    return ET.SubElement(root, "style", {"name": name, "parent": default_parent})


def _set_item(style: ET.Element, name: str, value: str) -> None:
    for item in style.findall("item"):
        if item.get("name") == name:
            item.text = value
            return
    item = ET.SubElement(style, "item", {"name": name})
    item.text = value


def _write_xml(tree: ET.ElementTree, dest: Path) -> None:
    ET.indent(tree, space="    ")
    dest.parent.mkdir(parents=True, exist_ok=True)
    xml_bytes = ET.tostring(tree.getroot(), encoding="utf-8", xml_declaration=True)
    dest.write_bytes(xml_bytes + b"\n")


def patch_styles(res_dir: Path) -> None:
    styles_path = res_dir / "values/styles.xml"
    if styles_path.is_file():
        tree = ET.parse(styles_path)
        root = tree.getroot()
    else:
        root = ET.Element("resources")
        tree = ET.ElementTree(root)

    no_action_bar = _upsert_style(
        root,
        "AppTheme.NoActionBar",
        "Theme.AppCompat.DayNight.NoActionBar",
    )
    _set_item(no_action_bar, "android:windowBackground", "#000000")
    _set_item(no_action_bar, "android:colorBackground", "#000000")
    _set_item(no_action_bar, "android:statusBarColor", "#000000")
    _set_item(no_action_bar, "android:navigationBarColor", "#000000")

    launch = _upsert_style(root, "AppTheme.NoActionBarLaunch", "Theme.SplashScreen")
    launch_parent = launch.get("parent") or "Theme.SplashScreen"
    _set_item(launch, "android:background", "@drawable/splash")
    _set_item(launch, "android:windowBackground", "#000000")
    _set_item(launch, "android:windowActionBar", "false")
    _set_item(launch, "android:windowNoTitle", "true")
    _set_item(launch, "android:statusBarColor", "#000000")
    _set_item(launch, "android:navigationBarColor", "#000000")
    if "SplashScreen" in launch_parent:
        _set_item(launch, "windowSplashScreenBackground", "#000000")
        _set_item(launch, "postSplashScreenTheme", "@style/AppTheme.NoActionBar")

    _write_xml(tree, styles_path)

    # Android 12+ (API 31+): fondo negro en la ventana del sistema sin pintar
    # el bitmap detrás del ícono adaptativo.
    v31_path = res_dir / "values-v31/styles.xml"
    v31_root = ET.Element("resources")
    v31_launch = ET.SubElement(
        v31_root,
        "style",
        {"name": "AppTheme.NoActionBarLaunch", "parent": launch_parent},
    )
    _set_item(v31_launch, "android:windowSplashScreenBackground", "#000000")
    _set_item(v31_launch, "android:windowBackground", "#000000")
    _set_item(v31_launch, "android:windowActionBar", "false")
    _set_item(v31_launch, "android:windowNoTitle", "true")
    _set_item(v31_launch, "android:statusBarColor", "#000000")
    _set_item(v31_launch, "android:navigationBarColor", "#000000")
    if "SplashScreen" in launch_parent:
        _set_item(v31_launch, "windowSplashScreenBackground", "#000000")
        _set_item(v31_launch, "postSplashScreenTheme", "@style/AppTheme.NoActionBar")

    _write_xml(ET.ElementTree(v31_root), v31_path)


def main() -> None:
    native_root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description="Genera splash.png negro y temas sin destello blanco")
    parser.add_argument("--res", type=Path, default=native_root / "android/app/src/main/res")
    parser.add_argument("--icon", type=Path, default=native_root.parent / "assets/logo-elesfit.png")
    args = parser.parse_args()

    if not args.res.is_dir():
        raise SystemExit(f"No existe el directorio de recursos Android: {args.res}")
    if not args.icon.is_file():
        raise SystemExit(f"No existe el ícono base: {args.icon}")

    count = generate_splashes(args.res, args.icon)
    patch_styles(args.res)
    print(f"Splash Android generados: {count} imágenes y temas en negro (#000000)")


if __name__ == "__main__":
    main()
