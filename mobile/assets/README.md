# Smart Milk brand assets

Palette: **Monsoon Teal & Mist**

| Token | Hex | Use |
| --- | --- | --- |
| Teal | `#0F5C6E` | Primary brand / icon background |
| Deep teal | `#083F4C` | Icon gradient bottom |
| Mist | `#D7EEF5` | Accents, text on teal |
| White | `#FFFFFF` | Milk drop, CTA |

The mark is a **milk drop with a teal tick** (drop = milk, tick = delivery done).

## Files

- `icon.png` – 1024² legacy launcher icon (rounded teal tile).
- `adaptive-icon.png` – 1024² Android adaptive foreground (transparent, safe-zone).
- `splash-icon.png` – 1024² white drop on transparent (native splash on teal).
- `logo-mark.png` – 1024² teal drop on transparent (light backgrounds, docs).
- `logo.svg` – editable vector source of the full icon.

Android copies (generated, do not hand-edit):

- `android/app/src/main/res/mipmap-*/ic_launcher*.png`
- `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher*.xml`
- `android/app/src/main/res/drawable/ic_launcher_foreground.xml`
- `android/app/src/main/res/drawable-*/splashscreen_logo.png`
- `values/colors.xml` → `app_icon_background`, `splashscreen_background`

## Regenerate

```powershell
cd mobile
powershell -ExecutionPolicy Bypass -File .\tools\generate-brand-assets.ps1
```

The script draws everything with `System.Drawing` (no external image tools needed) and
replaces the Android launcher/splash bitmaps in place. Rebuild the APK afterwards.
