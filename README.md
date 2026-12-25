# BatchPix

[Open BatchPix](https://peterkuo.github.io/batch-pix/) · [More apps by TaiOne](https://peterkuo.github.io/webApps/)

**BatchPix** (`v001 · Beta`) is a 100% local browser batch image compressor, social-ratio cropper, watermark tool, and ZIP packer. Drag and drop 100+ photos (or paste with `Ctrl/⌘+V`) with no 20-file cap and zero cloud uploads.

## Key features

- **No 20-file limit, 100% local**: Converts between WebP, JPEG (white background for transparent images), and PNG with adjustable quality (`50–95%`).
- **Social crop presets**: Live 0 ms thumbnail preview for Original, IG Post (`4:5`), Square / Shopee (`1:1`), YouTube (`16:9`), and Reels / Story (`9:16`).
- **Batch text watermark**: Toggleable text watermark with 4-corner placement and live opacity control.
- **iOS Safari & memory safeguards**: Processes 3 images concurrently with a Stop button, defaults to `1920 px` max long edge, and enforces a 16 MP safe canvas ceiling with automatic retry.
- **Zero-dependency ZIP export**: Built-in Store-mode PKZIP + CRC32 packer with UTF-8 filename flag, MS-DOS timestamps, and duplicate-filename deduplication.
- **Honest byte metrics**: Includes 6 locally generated real sample images (PNG/JPEG Blobs) and reports true measured input/output sizes—including `+X%` warnings when an output grows larger.
- **Lightbox preview**: Click any thumbnail to inspect the cropped and watermarked output using Left/Right arrow keys or Escape.
- **Result sharing**: Share or copy a crisp compression summary card once a batch finishes.

## Languages (Beta)

In `v001 · Beta`, BatchPix prioritizes **English** and **Traditional Chinese (`zh-TW`)** for tool-specific UI copy. The shared app chrome supports all 18 languages (falling back to English for BatchPix-specific strings in other locales), and `tools/directory-names.json` includes all 18 localized directory names. Full 18-language UI translation is planned before graduating from Beta.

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
