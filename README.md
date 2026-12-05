<div align="center">
  <img src="./public/favicon.svg" alt="AdyberKit Logo" width="84" height="84" />

  <h1>AdyberKit</h1>

  <p>
    <strong>561 privacy-first utilities right in your browser.</strong><br />
    Processed locally on your device with zero server uploads, no accounts, and no tracking.
  </p>

  <p>
    <img src="https://img.shields.io/badge/release-v1.0.0-ffffff?style=flat-square&labelColor=18181b&color=f4f4f5" alt="Release v1.0.0" />
    <img src="https://img.shields.io/badge/tools-561_local-ffffff?style=flat-square&labelColor=18181b&color=f4f4f5" alt="561 Local Tools" />
    <img src="https://img.shields.io/badge/license-Source--Available-ffffff?style=flat-square&labelColor=18181b&color=f4f4f5" alt="Source-Available License" />
    <img src="https://img.shields.io/badge/privacy-zero_uploads-ffffff?style=flat-square&labelColor=18181b&color=f4f4f5" alt="Zero Uploads" />
  </p>

  <p>
    <a href="#features">Features</a> &nbsp;·&nbsp;
    <a href="#categories">Categories</a> &nbsp;·&nbsp;
    <a href="#getting-started">Getting Started</a> &nbsp;·&nbsp;
    <a href="#author">Author</a> &nbsp;·&nbsp;
    <a href="https://github.com/NaitikGrover/AdyberKit/issues">Report a bug</a>
  </p>
</div>

---

## Features

- **100% Client-Side Processing**: Every file, image, PDF, dataset, and key is processed directly inside your browser using native Web APIs, HTML5 Canvas, Web Audio, Web Crypto, and `pdf-lib`.
- **Universal Drop (`Drop anything`)**: Drag and drop or paste (`Ctrl+V`) images, PDFs, JSON, CSV, Markdown, SVG, ZIP, audio, or video to auto-open the right tool.
- **Command Palette (`Ctrl+K`)**: Instant keyboard-navigable search across all 561 tools and 12 categories.
- **Sharp Neo-Brutalist Dark UI**: Matte dark workspace with `0px` crisp corners, color-coded category badges, and an optional Light mode toggle.
- **Local Data Controls**: Favorites, recent tool history, and storage inspection/erase directly in Settings.

---

## Categories

| # | Category | Highlights |
| --- | --- | --- |
| 01 | **Images** | Photo Editor, Compressor, Converter, Resizer, 23 Canvas Filters, Batch ZIP, Mockups, Background Removal |
| 02 | **PDF** | Merge, Split, Reorder, Rotate, Sign, Watermark, Redact, Protect, Images/DOCX/Markdown to PDF |
| 03 | **Data** | JSON Studio, CSV Studio & SVG Charts, YAML ↔ JSON, JSONPath, Schema & TypeScript Generator |
| 04 | **Developer** | Regex Tester, Diff Checker, JWT Decoder/Signer, Encoders, Hashes, CIDR Subnet, Playgrounds |
| 05 | **Text** | Markdown Editor, Text Cleaner, Analyzer, Case & Slug Converters, Extractors, Unicode Styles |
| 06 | **Design** | Color Picker, WCAG Contrast Checker, Gradients, Shadows, Glassmorphism, Type Scales, SVG Tools |
| 07 | **Files** | ZIP Creator & Extractor, File Inspector, Hex/Hash Checksums, Batch Rename, AES-256-GCM File Lock |
| 08 | **Utilities** | Unit & Base Converters, Scientific & Finance Calculators, QR & Barcodes, Pomodoro, World Clock |
| 09 | **Business** | Invoice, Receipt & Quote Builders, Margin/ROI/Break-Even Calculators, UTM Link Builder |
| 10 | **Social** | Instagram/X/LinkedIn/YouTube Image Presets, Thread Splitter, Open Graph Preview |
| 11 | **Security** | Password & Passphrase Generator, AES-GCM Text Encryptor, 2FA TOTP, EXIF Viewer/Remover |
| 12 | **Media** | Audio Waveform & Trimmer, Tone/Noise/Binaural Synth, Voice/Screen/Webcam Recorder, Video Frames |

---

## Getting Started

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Build for production (outputs to dist/)
npm run build
```

### Environment Variables (Optional)

Copy `.env.example` to `.env` to customize the Partner form endpoint (`VITE_FORMSUBMIT_EMAIL` or `VITE_PARTNER_WEBHOOK_URL`).

---

## Author

Made by **Naitik Grover**

- GitHub: [@NaitikGrover](https://github.com/NaitikGrover) · [AdyberKit Repo](https://github.com/NaitikGrover/AdyberKit)
- X: [@NaitikGrover](https://x.com/NaitikGrover)
- Instagram: [@codenaitik](https://instagram.com/codenaitik)
