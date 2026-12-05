import type { ComponentType } from 'react';
import type { CategoryId, InputKind, ToolDefinition, ToolProps } from '../../types/tool';
import { BackgroundRemoverTool, type BackgroundMode } from './BackgroundTools';
import {
  BatchImageProcessor,
  ContactSheetTool,
  ImageCombineStitch,
  ImageSplitTool,
  type BatchMode,
} from './BatchImageTools';
import { ColorExtractor } from './ColorExtractor';
import {
  ImageBorderRounded,
  ImageCompareTool,
  ImageCropper,
  ImageRedactPixelate,
  ImageViewerTool,
  ImageWatermark,
  PhotoEditor,
} from './CoreImageTools';
import { FaviconGenerator } from './FaviconGenerator';
import { FilterEngineTool, type FilterPreset } from './FilterEngine';
import {
  GifFramesTool,
  GifMakerTool,
  ImageToAsciiTool,
  ImageToBase64Tool,
  PresetImageConverter,
  type ConvertTarget,
} from './FormatSpecialTools';
import { ImageCompressor } from './ImageCompressor';
import { ImageMetadata } from './ImageMetadata';
import { ImageResizer } from './ImageResizer';
import {
  AppIconGeneratorTool,
  BackgroundPatternGenerator,
  MemeCaptionTextTool,
  SpriteSheetTool,
  WebcamPhotoTool,
  WindowMockupTool,
  type GeneratorMode,
  type MockupFrameType,
} from './MockupGeneratorTools';
import { ScreenshotMockup } from './ScreenshotMockup';

function def(
  slug: string,
  name: string,
  description: string,
  component: ComponentType<ToolProps>,
  opts?: {
    secondaryCategories?: CategoryId[];
    inputKinds?: InputKind[];
    popular?: boolean;
    featured?: boolean;
    keywords?: string[];
  },
): ToolDefinition {
  return {
    id: slug,
    slug,
    name,
    description,
    category: 'images',
    inputKinds: opts?.inputKinds ?? ['Image'],
    secondaryCategories: opts?.secondaryCategories,
    popular: opts?.popular,
    featured: opts?.featured,
    keywords: opts?.keywords,
    component,
  };
}

const withBatch =
  (mode: BatchMode): ComponentType<ToolProps> =>
  (props) => <BatchImageProcessor {...props} mode={mode} />;

const withConvert =
  (
    defaultTarget: ConvertTarget,
    accept = 'image/*',
    isSvg = false,
  ): ComponentType<ToolProps> =>
  (props) => (
    <PresetImageConverter
      {...props}
      defaultTarget={defaultTarget}
      accept={accept}
      isSvg={isSvg}
    />
  );

const withFilter =
  (preset: FilterPreset): ComponentType<ToolProps> =>
  (props) => <FilterEngineTool {...props} preset={preset} />;

const withBg =
  (mode: BackgroundMode): ComponentType<ToolProps> =>
  (props) => <BackgroundRemoverTool {...props} mode={mode} />;

const withMockup =
  (defaultFrame: MockupFrameType): ComponentType<ToolProps> =>
  (props) => <WindowMockupTool {...props} defaultFrame={defaultFrame} />;

const withGenerator =
  (mode: GeneratorMode): ComponentType<ToolProps> =>
  (props) => <BackgroundPatternGenerator {...props} mode={mode} />;

export const IMAGE_TOOLS: ToolDefinition[] = [
  // 1. Core & Photo Studio
  def('image-compressor', 'Image Compressor', 'Compress PNG, JPEG, and WebP images with live size savings and quality control.', ImageCompressor, {
    popular: true,
    featured: true,
    keywords: ['compress', 'optimize', 'shrink', 'webp', 'jpeg', 'png', 'size'],
  }),
  def('image-compress', 'Compress Image', 'Shrink PNG, JPEG, and WebP file sizes locally with quality control.', ImageCompressor, {
    keywords: ['compress', 'reduce', 'size', 'jpeg', 'webp', 'png'],
  }),
  def('image-optimizer', 'Image Optimizer', 'Optimize images for web delivery with smart format & quality compression.', ImageCompressor, {
    keywords: ['optimize', 'web', 'compress', 'lightweight'],
  }),
  def('photo-editor', 'Photo Editor', 'Adjust brightness, contrast, saturation, warmth, vignette, blur, and transform.', PhotoEditor, {
    popular: true,
    featured: true,
    keywords: ['photo', 'editor', 'brightness', 'contrast', 'saturation', 'warmth'],
  }),
  def('screenshot-studio', 'Screenshot Studio', 'Frame screenshots in macOS or browser windows with padding, shadow, and gradient backdrops.', ScreenshotMockup, {
    secondaryCategories: ['social', 'design'],
    featured: true,
    keywords: ['screenshot', 'mockup', 'frame', 'macos', 'browser', 'shadow'],
  }),
  def('image-convert', 'Image Converter', 'Convert images between PNG, JPEG, WebP, BMP, and multi-size ICO.', withConvert('png'), {
    popular: true,
    keywords: ['convert', 'format', 'png', 'jpg', 'webp', 'bmp', 'ico'],
  }),
  def('image-resize', 'Image Resizer', 'Resize images to exact pixel dimensions with aspect ratio lock.', ImageResizer, {
    popular: true,
    keywords: ['resize', 'dimensions', 'scale', 'width', 'height'],
  }),
  def('image-rotate', 'Rotate Image', 'Rotate images 90°, 180°, 270° and export losslessly.', ImageResizer, {
    keywords: ['rotate', '90', '180', '270', 'orientation'],
  }),
  def('image-flip', 'Flip Image', 'Mirror and flip images horizontally or vertically.', ImageResizer, {
    keywords: ['flip', 'mirror', 'horizontal', 'vertical'],
  }),
  def('image-transform', 'Image Transform', 'Resize, rotate, and flip images in a single workspace.', ImageResizer, {
    keywords: ['transform', 'resize', 'rotate', 'flip'],
  }),
  def('image-dimensions', 'Image Dimensions', 'Check exact image pixel dimensions and resize to presets.', ImageResizer, {
    keywords: ['dimensions', 'width', 'height', 'size', 'resolution'],
  }),
  def('image-crop', 'Crop Image', 'Crop images to exact pixel coordinates or preset aspect ratios.', (p) => <ImageCropper {...p} />, {
    popular: true,
    keywords: ['crop', 'trim', 'aspect', 'ratio', 'cut'],
  }),
  def('circle-crop', 'Circle Crop Image', 'Crop images into crisp circles or ovals with transparent PNG background.', (p) => <ImageCropper {...p} circleOnly />, {
    keywords: ['circle', 'avatar', 'round', 'crop', 'transparent'],
  }),
  def('image-viewer', 'Image Viewer', 'Inspect images at up to 300% zoom with pixel-perfect rendering and grid toggle.', ImageViewerTool, {
    keywords: ['view', 'inspect', 'zoom', 'pixel'],
  }),
  def('image-compare', 'Image Compare', 'Compare two images side-by-side with an interactive split-screen slider.', ImageCompareTool, {
    keywords: ['compare', 'diff', 'before', 'after', 'slider'],
  }),
  def('image-metadata', 'Image Inspector & EXIF Stripper', 'Inspect dimensions, binary headers, and strip EXIF/GPS metadata.', ImageMetadata, {
    secondaryCategories: ['security'],
    keywords: ['exif', 'metadata', 'gps', 'strip', 'privacy', 'inspect'],
  }),
  def('remove-metadata', 'Remove EXIF Metadata', 'Strip all EXIF, GPS, and camera metadata from images locally.', ImageMetadata, {
    secondaryCategories: ['security'],
    keywords: ['remove', 'exif', 'strip', 'gps', 'privacy', 'clean'],
  }),
  def('image-redact', 'Image Redactor', 'Draw black-out, blur, or pixelated redaction boxes over sensitive regions.', (p) => <ImageRedactPixelate {...p} defaultMode="redact" />, {
    secondaryCategories: ['security'],
    keywords: ['redact', 'censor', 'blur', 'privacy', 'hide'],
  }),
  def('image-pixelate', 'Pixelate Image', 'Pixelate full images or selected regions with adjustable block size.', (p) => <ImageRedactPixelate {...p} defaultMode="pixelate" />, {
    keywords: ['pixelate', 'mosaic', 'censor', 'blocks'],
  }),
  def('image-watermark', 'Add Watermark', 'Add positioned or tiled text watermarks with custom opacity and color.', ImageWatermark, {
    keywords: ['watermark', 'copyright', 'stamp', 'text', 'tile'],
  }),
  def('image-border', 'Add Image Border', 'Add custom colored borders and frames around any image.', (p) => <ImageBorderRounded {...p} mode="border" />, {
    keywords: ['border', 'frame', 'padding', 'outline'],
  }),
  def('rounded-corners', 'Rounded Corners', 'Round image corners with transparent PNG output.', (p) => <ImageBorderRounded {...p} mode="rounded" />, {
    keywords: ['rounded', 'corners', 'radius', 'transparent'],
  }),

  // 2. Batch Tools (multi-file + ZIP)
  def('batch-resize', 'Batch Resize Images', 'Resize multiple images at once and download as a ZIP archive.', withBatch('resize'), {
    keywords: ['batch', 'resize', 'bulk', 'zip', 'multiple'],
  }),
  def('batch-convert', 'Batch Convert Images', 'Convert multiple images to PNG, JPEG, or WebP and download as ZIP.', withBatch('convert'), {
    keywords: ['batch', 'convert', 'bulk', 'zip', 'format'],
  }),
  def('batch-compress', 'Batch Compress Images', 'Compress multiple images locally and download all as a ZIP.', withBatch('compress'), {
    keywords: ['batch', 'compress', 'bulk', 'zip', 'shrink'],
  }),
  def('batch-rotate', 'Batch Rotate Images', 'Rotate multiple images by 90°, 180°, or 270° in one batch.', withBatch('rotate'), {
    keywords: ['batch', 'rotate', 'bulk', 'zip'],
  }),
  def('batch-crop', 'Batch Crop Images', 'Center-crop multiple images to 1:1, 16:9, or 4:3 and export as ZIP.', withBatch('crop'), {
    keywords: ['batch', 'crop', 'bulk', 'aspect', 'zip'],
  }),
  def('batch-images', 'Batch Image Studio', 'Resize, convert, compress, rotate, and crop multiple images into a ZIP.', withBatch('all'), {
    secondaryCategories: ['files'],
    keywords: ['batch', 'bulk', 'images', 'zip', 'studio'],
  }),
  def('contact-sheet', 'Contact Sheet Generator', 'Arrange multiple images into a labeled grid contact sheet.', ContactSheetTool, {
    secondaryCategories: ['files'],
    keywords: ['contact', 'sheet', 'grid', 'thumbnails', 'gallery'],
  }),
  def('image-split', 'Image Splitter', 'Split an image into a rows × columns tile grid and download as ZIP.', ImageSplitTool, {
    keywords: ['split', 'slice', 'grid', 'tiles', 'instagram'],
  }),
  def('image-combine', 'Combine Images', 'Combine multiple images vertically or horizontally into one image.', (p) => <ImageCombineStitch {...p} defaultDirection="vertical" />, {
    keywords: ['combine', 'merge', 'join', 'stitch'],
  }),
  def('screenshot-stitch-vertical', 'Stitch Screenshots Vertically', 'Stitch multiple screenshots top-to-bottom into one tall image.', (p) => <ImageCombineStitch {...p} defaultDirection="vertical" />, {
    keywords: ['stitch', 'vertical', 'screenshot', 'long', 'scroll'],
  }),
  def('screenshot-stitch-horizontal', 'Stitch Screenshots Horizontally', 'Stitch multiple screenshots side-by-side into one wide image.', (p) => <ImageCombineStitch {...p} defaultDirection="horizontal" />, {
    keywords: ['stitch', 'horizontal', 'side by side', 'screenshot'],
  }),

  // 3. Format Converters
  def('jpg-to-png', 'JPG to PNG', 'Convert JPEG images to lossless PNG format locally.', withConvert('png', 'image/jpeg,.jpg,.jpeg'), {
    keywords: ['jpg', 'jpeg', 'png', 'convert'],
  }),
  def('png-to-jpg', 'PNG to JPG', 'Convert PNG images to compressed JPEG with white background fill.', withConvert('jpeg', 'image/png,.png'), {
    keywords: ['png', 'jpg', 'jpeg', 'convert'],
  }),
  def('jpg-to-webp', 'JPG to WebP', 'Convert JPEG images to modern WebP format for smaller file sizes.', withConvert('webp', 'image/jpeg,.jpg,.jpeg'), {
    keywords: ['jpg', 'webp', 'convert'],
  }),
  def('png-to-webp', 'PNG to WebP', 'Convert PNG images (including transparency) to WebP.', withConvert('webp', 'image/png,.png'), {
    keywords: ['png', 'webp', 'convert'],
  }),
  def('webp-to-jpg', 'WebP to JPG', 'Convert WebP images to universally compatible JPEG.', withConvert('jpeg', 'image/webp,.webp'), {
    keywords: ['webp', 'jpg', 'jpeg', 'convert'],
  }),
  def('webp-to-png', 'WebP to PNG', 'Convert WebP images to lossless PNG.', withConvert('png', 'image/webp,.webp'), {
    keywords: ['webp', 'png', 'convert'],
  }),
  def('avif-to-jpg', 'AVIF to JPG', 'Convert AVIF images to standard JPEG locally.', withConvert('jpeg', 'image/avif,.avif'), {
    keywords: ['avif', 'jpg', 'jpeg', 'convert'],
  }),
  def('avif-to-png', 'AVIF to PNG', 'Convert AVIF images to lossless PNG.', withConvert('png', 'image/avif,.avif'), {
    keywords: ['avif', 'png', 'convert'],
  }),
  def('bmp-to-png', 'BMP to PNG', 'Convert bitmap (.bmp) images to compact PNG.', withConvert('png', 'image/bmp,.bmp'), {
    keywords: ['bmp', 'png', 'convert'],
  }),
  def('gif-to-png', 'GIF to PNG', 'Convert GIF images to crisp PNG.', withConvert('png', 'image/gif,.gif'), {
    keywords: ['gif', 'png', 'convert'],
  }),
  def('svg-to-png', 'SVG to PNG', 'Render vector SVG files to high-DPI raster PNG images.', withConvert('png', 'image/svg+xml,.svg', true), {
    secondaryCategories: ['design'],
    inputKinds: ['SVG', 'Image'],
    keywords: ['svg', 'png', 'rasterize', 'vector', 'scale'],
  }),
  def('image-to-base64', 'Image to Base64', 'Encode any image into Base64 Data URI, HTML <img>, and CSS url().', ImageToBase64Tool, {
    secondaryCategories: ['developer'],
    keywords: ['base64', 'data uri', 'encode', 'html', 'css'],
  }),
  def('image-to-ico', 'Image to ICO', 'Convert images into multi-resolution Windows/favicon .ico files.', withConvert('ico'), {
    keywords: ['ico', 'favicon', 'icon', 'windows'],
  }),
  def('image-to-ascii', 'Image to ASCII Art', 'Convert photos into customizable monospace ASCII text art.', ImageToAsciiTool, {
    secondaryCategories: ['text'],
    keywords: ['ascii', 'art', 'text', 'monospace'],
  }),
  def('gif-maker', 'GIF Maker', 'Combine multiple images into a real animated GIF with FPS control.', GifMakerTool, {
    secondaryCategories: ['media'],
    keywords: ['gif', 'animated', 'maker', 'frames', 'fps'],
  }),
  def('gif-frames', 'GIF Frame Extractor', 'Extract all frames from an animated GIF as PNGs or a ZIP.', GifFramesTool, {
    secondaryCategories: ['media'],
    keywords: ['gif', 'frames', 'extract', 'split', 'png'],
  }),

  // 4. 23 Canvas Filters & Effects
  def('image-filters', 'Image Filters', 'Apply grayscale, sepia, duotone, emboss, halftone, and 20+ filters.', withFilter('all'), {
    popular: true,
    keywords: ['filter', 'effects', 'grayscale', 'sepia', 'duotone', 'blur'],
  }),
  def('image-effects', 'Image Effects Studio', 'Apply artistic pixel & convolution effects with live preview.', withFilter('effects'), {
    keywords: ['effects', 'artistic', 'shader', 'canvas'],
  }),
  def('grayscale-image', 'Grayscale Image', 'Convert color images to black-and-white grayscale.', withFilter('grayscale'), {
    keywords: ['grayscale', 'black and white', 'monochrome'],
  }),
  def('sepia-filter', 'Sepia Filter', 'Give photos a warm vintage sepia tone.', withFilter('sepia'), {
    keywords: ['sepia', 'vintage', 'retro', 'warm'],
  }),
  def('invert-image', 'Invert Image Colors', 'Create a negative by inverting RGB image colors.', withFilter('invert'), {
    keywords: ['invert', 'negative', 'reverse'],
  }),
  def('duotone-generator', 'Duotone Generator', 'Map image shadows and highlights to any two custom colors.', withFilter('duotone'), {
    keywords: ['duotone', 'two-tone', 'gradient map', 'spotify'],
  }),
  def('posterize-image', 'Posterize Image', 'Reduce color levels for a bold graphic poster effect.', withFilter('posterize'), {
    keywords: ['posterize', 'quantize', 'levels', 'flat'],
  }),
  def('threshold-image', 'Threshold Image', 'Convert images to pure high-contrast black & white.', withFilter('threshold'), {
    keywords: ['threshold', 'binary', 'black and white', 'stencil'],
  }),
  def('emboss-image', 'Emboss Image', 'Apply a 3D relief emboss convolution filter.', withFilter('emboss'), {
    keywords: ['emboss', 'relief', '3d', 'convolution'],
  }),
  def('edge-detection', 'Edge Detection', 'Highlight outlines and edges using a Laplacian kernel.', withFilter('edge'), {
    keywords: ['edge', 'detect', 'outline', 'sobel', 'laplacian'],
  }),
  def('photo-to-sketch', 'Photo to Sketch', 'Transform photos into pencil-style line sketches.', withFilter('sketch'), {
    keywords: ['sketch', 'pencil', 'drawing', 'line art'],
  }),
  def('halftone-generator', 'Halftone Generator', 'Convert images into retro print-style halftone dot screens.', withFilter('halftone'), {
    keywords: ['halftone', 'dots', 'print', 'comic'],
  }),
  def('pixel-art-maker', 'Pixel Art Maker', 'Downsample and quantize photos into crisp retro pixel art.', withFilter('pixel-art'), {
    keywords: ['pixel art', '8bit', 'retro', 'mosaic'],
  }),
  def('colorize-image', 'Colorize Image', 'Tint and colorize monochrome or color images.', withFilter('colorize'), {
    keywords: ['colorize', 'tint', 'hue', 'wash'],
  }),
  def('vignette-effect', 'Vignette Effect', 'Add a smooth dark radial vignette around image edges.', withFilter('vignette'), {
    keywords: ['vignette', 'radial', 'dark', 'focus'],
  }),
  def('film-grain', 'Film Grain Effect', 'Add organic analog film grain texture to photos.', withFilter('grain'), {
    keywords: ['film grain', 'noise', 'analog', 'texture'],
  }),
  def('blur-image', 'Blur Image', 'Apply smooth Gaussian blur with adjustable radius.', withFilter('blur'), {
    keywords: ['blur', 'gaussian', 'soften', 'defocus'],
  }),
  def('sharpen-image', 'Sharpen Image', 'Enhance crispness and fine details with a sharpen kernel.', withFilter('sharpen'), {
    keywords: ['sharpen', 'crisp', 'detail', 'clarity'],
  }),
  def('gamma-correction', 'Gamma Correction', 'Adjust midtone luminance curve with gamma correction.', withFilter('gamma'), {
    keywords: ['gamma', 'exposure', 'midtones', 'luminance'],
  }),
  def('hue-shift', 'Hue Shift', 'Rotate image color hues 0–360° with saturation control.', withFilter('hue'), {
    keywords: ['hue', 'shift', 'rotate', 'colors'],
  }),
  def('solarize-image', 'Solarize Image', 'Apply a classic darkroom Sabattier solarization effect.', withFilter('solarize'), {
    keywords: ['solarize', 'sabattier', 'invert', 'art'],
  }),
  def('image-color-blindness', 'Image Color Blindness Check', 'Simulate how images look with protanopia, deuteranopia, or tritanopia.', withFilter('colorblind'), {
    keywords: ['color blindness', 'accessibility', 'protanopia', 'deuteranopia'],
  }),
  def('color-blindness-simulator', 'Color Blindness Simulator', 'Test designs for color vision deficiency accessibility.', withFilter('colorblind'), {
    secondaryCategories: ['design'],
    keywords: ['color blindness', 'a11y', 'accessibility', 'simulator'],
  }),

  // 5. Background & Extraction
  def('remove-background', 'Remove Background', 'Remove solid or corner-sampled backgrounds to transparent PNG.', withBg('auto'), {
    popular: true,
    keywords: ['remove background', 'transparent', 'cutout', 'png'],
  }),
  def('remove-white-background', 'Remove White Background', 'Make white and near-white backgrounds transparent with soft edges.', withBg('white'), {
    keywords: ['white', 'background', 'remove', 'transparent'],
  }),
  def('signature-extractor', 'Signature Extractor', 'Extract clean transparent ink signatures from scanned paper.', withBg('signature'), {
    secondaryCategories: ['business'],
    keywords: ['signature', 'extract', 'ink', 'transparent', 'scan'],
  }),
  def('green-screen-remover', 'Green Screen Remover', 'Chroma-key out green, blue, or custom screen colors locally.', withBg('greenscreen'), {
    keywords: ['green screen', 'chroma key', 'blue screen', 'remove'],
  }),

  // 6. Mockups, Text, Icons & Generators
  def('browser-mockup', 'Browser Mockup', 'Place screenshots inside a clean browser window with URL bar.', withMockup('browser'), {
    keywords: ['browser', 'mockup', 'frame', 'chrome', 'safari'],
  }),
  def('macos-window-frame', 'macOS Window Frame', 'Frame screenshots in a macOS window with traffic-light controls.', withMockup('macos'), {
    keywords: ['macos', 'window', 'frame', 'mockup'],
  }),
  def('windows-window-frame', 'Windows Window Frame', 'Frame screenshots in a Windows 11 desktop window.', withMockup('windows'), {
    keywords: ['windows', 'window', 'frame', 'mockup'],
  }),
  def('phone-mockup', 'Phone Mockup', 'Frame mobile screenshots inside a sleek smartphone bezel.', withMockup('phone'), {
    keywords: ['phone', 'iphone', 'mobile', 'mockup'],
  }),
  def('laptop-mockup', 'Laptop Mockup', 'Frame desktop screenshots inside a modern laptop display.', withMockup('laptop'), {
    keywords: ['laptop', 'macbook', 'mockup', 'screen'],
  }),
  def('meme-generator', 'Meme Generator', 'Add classic top and bottom Impact-style stroked meme text.', (p) => <MemeCaptionTextTool {...p} mode="meme" />, {
    secondaryCategories: ['social'],
    keywords: ['meme', 'text', 'impact', 'funny', 'caption'],
  }),
  def('add-caption', 'Add Caption to Image', 'Add a clean top caption bar above any image.', (p) => <MemeCaptionTextTool {...p} mode="caption" />, {
    secondaryCategories: ['social'],
    keywords: ['caption', 'bar', 'social', 'text'],
  }),
  def('add-text-to-image', 'Add Text to Image', 'Overlay custom positioned text with color and shadow.', (p) => <MemeCaptionTextTool {...p} mode="text" />, {
    keywords: ['text', 'overlay', 'label', 'typography'],
  }),
  def('sprite-sheet-generator', 'Sprite Sheet Generator', 'Pack multiple sprites into one PNG + CSS background-position rules.', SpriteSheetTool, {
    keywords: ['sprite', 'sheet', 'css', 'game', 'pack'],
  }),
  def('placeholder-image', 'Placeholder Image Generator', 'Generate custom-sized placeholder PNG images with dimensions text.', FaviconGenerator, {
    secondaryCategories: ['design'],
    keywords: ['placeholder', 'dummy', 'size', 'png'],
  }),
  def('favicon-generator', 'Favicon Generator', 'Generate crisp PNG favicons from initials or uploaded images.', FaviconGenerator, {
    secondaryCategories: ['design'],
    keywords: ['favicon', 'icon', 'initials', 'png'],
  }),
  def('text-favicon', 'Text & Emoji Favicon', 'Create rounded text or emoji favicons as PNG and .ICO.', (p) => <AppIconGeneratorTool {...p} textOnly />, {
    secondaryCategories: ['design'],
    keywords: ['text', 'emoji', 'favicon', 'ico'],
  }),
  def('app-icon-generator', 'App Icon Generator', 'Generate iOS, Android, macOS, and Web icon sizes (16–1024px) as ZIP.', (p) => <AppIconGeneratorTool {...p} />, {
    keywords: ['app icon', 'ios', 'android', 'zip', 'ico'],
  }),
  def('color-extractor', 'Color Extractor & Palette', 'Extract dominant color swatches from any image with one-click HEX and RGB copy.', ColorExtractor, {
    secondaryCategories: ['design'],
    keywords: ['palette', 'colors', 'swatches', 'hex', 'rgb', 'extract'],
  }),
  def('image-palette', 'Image Color Palette', 'Generate a harmonious color palette from any uploaded photo.', ColorExtractor, {
    secondaryCategories: ['design'],
    keywords: ['palette', 'colors', 'theme', 'swatches'],
  }),
  def('background-generator', 'Background Generator', 'Generate multi-stop gradient backgrounds as PNG and CSS.', withGenerator('background'), {
    secondaryCategories: ['design'],
    keywords: ['background', 'gradient', 'wallpaper', 'css'],
  }),
  def('mesh-gradient-generator', 'Mesh Gradient Generator', 'Create organic multi-color mesh gradients as PNG and CSS.', withGenerator('mesh'), {
    secondaryCategories: ['design'],
    keywords: ['mesh', 'gradient', 'aurora', 'blur'],
  }),
  def('pattern-generator', 'Pattern Generator', 'Generate seamless dots, grid, stripes, and checker patterns.', withGenerator('pattern'), {
    secondaryCategories: ['design'],
    keywords: ['pattern', 'dots', 'grid', 'stripes', 'seamless'],
  }),
  def('noise-texture-generator', 'Noise Texture Generator', 'Create customizable film grain and noise texture PNGs.', withGenerator('noise'), {
    secondaryCategories: ['design'],
    keywords: ['noise', 'grain', 'texture', 'png'],
  }),
  def('css-pattern-generator', 'CSS Pattern Generator', 'Design repeating geometric patterns with live CSS code and PNG export.', withGenerator('css-pattern'), {
    secondaryCategories: ['design'],
    keywords: ['css', 'pattern', 'background', 'geometric'],
  }),
  def('webcam-photo', 'Webcam Photo Booth', 'Capture photos from your webcam locally with mirror toggle and PNG download.', WebcamPhotoTool, {
    secondaryCategories: ['media'],
    keywords: ['webcam', 'camera', 'photo', 'selfie', 'capture'],
  }),
];
