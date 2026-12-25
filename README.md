# BatchPix

[Open BatchPix](https://peterkuo.github.io/batch-pix/) · [More apps by TaiOne](https://peterkuo.github.io/webApps/)

**BatchPix** (`v003 · Beta`) is a 100% local browser batch image compressor, social-ratio cropper, watermark tool, and ZIP packer. Drag and drop 100+ photos (or paste with `Ctrl/⌘+V`) with no 20-file cap and zero cloud uploads.

## Key features

- **No 20-file limit, 100% local**: Converts between WebP, JPEG (white background for transparent images), and PNG with adjustable quality (`50–95%`).
- **Social crop presets**: Live 0 ms thumbnail preview for Original, IG Post (`4:5`), Square / Shopee (`1:1`), YouTube (`16:9`), and Reels / Story (`9:16`).
- **Customizable batch watermark**: Toggleable text watermark with 4-corner placement, live opacity, preset/custom text color (with automatic light/dark backing contrast), and adjustable font size (`50–180%`).
- **Batch rename rules**: Optional prefix and starting sequential number (`photo-001.webp`, `photo-002.webp`, …) with live preview and safe filename sanitization.
- **Before / After comparison slider**: Click any compressed thumbnail to drag a split slider comparing the cropped original against the actual decoded compressed output (with Left/Right arrow keys and Escape support).
- **iOS Safari & memory safeguards**: Processes 3 images concurrently with a Stop button, defaults to `1920 px` max long edge, and enforces a 16 MP safe canvas ceiling with automatic retry.
- **Zero-dependency ZIP export**: Built-in Store-mode PKZIP + CRC32 packer with UTF-8 filename flag, MS-DOS timestamps, and duplicate-filename deduplication.
- **Honest byte metrics**: Includes 6 locally generated real sample images (PNG/JPEG Blobs) and reports true measured input/output sizes—including `+X%` warnings when an output grows larger.
- **Result sharing**: Share or copy a crisp compression summary card once a batch finishes.

## Languages

BatchPix supports **all 18 languages** across both tool-specific UI copy and shared app chrome (`en`, `zh-TW`, `zh-CN`, `ja`, `ko`, `es`, `pt`, `fr`, `de`, `it`, `ru`, `tr`, `ar`, `hi`, `bn`, `id`, `vi`, `th`), including RTL layout for Arabic. `tools/directory-names.json` also includes all 18 localized directory names.

The `Beta` label remains in `v003` pending physical iPhone/Android 100+ 4K photo stress tests and cross-platform Chinese-filename ZIP extraction verification.

Automatic mode uses the browser’s primary language or English if unsupported. Your chosen language and compression preferences are stored locally in `localStorage`.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/batch-pix/`. The request uses a fixed title and a random cache buster, excluding URL parameters, fragments, filenames, images, and user actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release when opened or reloaded. An installed app keeps a separate copy—use **? → Check for updates and install** inside the installed app to upgrade it. Both modes can run offline after loading once online.

Use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone `BatchPix.html` file. Downloaded files never update automatically, even online.

- **iPhone / iPad**: Open in Safari → Share → **Add to Home Screen** → Add.
- **Android**: Open in Chrome → `⋮` menu → **Install** or **Add to Home screen**.

## Version history

Open Help (`?`) and expand **Version history** while online to open or download older releases separately. On authorized releases, `node tools/publish.mjs` archives the previous published build before pushing.

## Privacy

All image decoding, resizing, cropping, watermarking, and ZIP packaging happen entirely inside your browser. No images or metadata leave your device.

## Development

Requires Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Rights](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)
