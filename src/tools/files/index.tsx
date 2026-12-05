import type { ToolDefinition, ToolProps } from '../../types/tool';
import { ZipStudioTool } from './ZipStudioTool';
import { FileInspectorTool } from './FileInspectorTool';
import { BatchRenameTool } from './BatchRenameTool';
import {
  DuplicateFilesTool,
  FileSizeAnalyzerTool,
  FileTypeDetectorTool,
  FolderInspectorTool,
} from './FileAnalysisTools';
import { FileCompareTool } from './FileCompareTool';
import { FileHashTool } from './FileHashTool';
import { FileCryptoTool } from './FileCryptoTool';

const ZipExtractTool = (props: ToolProps) => <ZipStudioTool {...props} defaultMode="extract" />;
const ZipCreateTool = (props: ToolProps) => <ZipStudioTool {...props} defaultMode="create" />;
const EncryptFileTool = (props: ToolProps) => <FileCryptoTool {...props} mode="encrypt" />;
const DecryptFileTool = (props: ToolProps) => <FileCryptoTool {...props} mode="decrypt" />;

export const FILES_TOOLS: ToolDefinition[] = [
  {
    id: 'zip-studio',
    slug: 'zip-studio',
    name: 'ZIP Creator & Extractor',
    description: 'Bundle multiple files into a compressed .zip archive or inspect and extract entries from any ZIP.',
    category: 'files',
    inputKinds: ['ZIP'],
    popular: true,
    featured: true,
    keywords: ['zip', 'archive', 'compress', 'extract', 'unzip', 'bundle'],
    component: ZipStudioTool,
  },
  {
    id: 'file-inspector',
    slug: 'file-inspector',
    name: 'File Inspector & Hex/Hash',
    description: 'Inspect MIME type, byte size, last modified timestamp, SHA-256 checksum, and a 512-byte hex/ASCII dump.',
    category: 'files',
    secondaryCategories: ['security'],
    keywords: ['hex', 'sha256', 'hash', 'checksum', 'mime', 'inspector', 'binary'],
    component: FileInspectorTool,
  },
  {
    id: 'zip-tool',
    slug: 'zip-tool',
    name: 'ZIP Extractor & Unpacker',
    description: 'Open any .zip archive, preview included files and compression ratios, and extract individual entries.',
    category: 'files',
    inputKinds: ['ZIP'],
    keywords: ['zip', 'unzip', 'extract', 'archive', 'decompress'],
    component: ZipExtractTool,
  },
  {
    id: 'zip-create',
    slug: 'zip-create',
    name: 'Create ZIP Archive',
    description: 'Select or drop multiple files to package them into a single compressed .zip download.',
    category: 'files',
    keywords: ['zip', 'create', 'compress', 'bundle', 'archive'],
    component: ZipCreateTool,
  },
  {
    id: 'zip-browser',
    slug: 'zip-browser',
    name: 'ZIP Archive Browser',
    description: 'Browse directory structure, uncompressed sizes, and timestamps inside any .zip archive.',
    category: 'files',
    inputKinds: ['ZIP'],
    keywords: ['zip', 'browse', 'list', 'contents', 'archive'],
    component: ZipExtractTool,
  },
  {
    id: 'file-type-detector',
    slug: 'file-type-detector',
    name: 'File Type Detector',
    description: 'Detect true file format from magic bytes and binary signatures, even when extensions are missing or wrong.',
    category: 'files',
    keywords: ['magic bytes', 'mime', 'signature', 'file type', 'format', 'detect'],
    component: FileTypeDetectorTool,
  },
  {
    id: 'file-size-analyzer',
    slug: 'file-size-analyzer',
    name: 'File Size Analyzer',
    description: 'Analyze total size, extension breakdown, and largest files across a batch of files.',
    category: 'files',
    keywords: ['size', 'analyzer', 'disk', 'storage', 'breakdown'],
    component: FileSizeAnalyzerTool,
  },
  {
    id: 'batch-rename',
    slug: 'batch-rename',
    name: 'Batch Rename Planner',
    description: 'Apply prefixes, suffixes, find/replace, case changes, and sequence numbering, then download as a ZIP.',
    category: 'files',
    keywords: ['rename', 'batch', 'prefix', 'suffix', 'numbering', 'bulk'],
    component: BatchRenameTool,
  },
  {
    id: 'duplicate-files',
    slug: 'duplicate-files',
    name: 'Duplicate File Finder',
    description: 'Compare files by size and SHA-256 hash locally to identify exact duplicates and reclaimable space.',
    category: 'files',
    keywords: ['duplicate', 'dedupe', 'sha256', 'identical', 'files'],
    component: DuplicateFilesTool,
  },
  {
    id: 'file-compare',
    slug: 'file-compare',
    name: 'File Compare & Diff',
    description: 'Compare two files byte-by-byte or line-by-line to spot differences and first differing offset.',
    category: 'files',
    keywords: ['compare', 'diff', 'binary', 'text', 'bytes'],
    component: FileCompareTool,
  },
  {
    id: 'folder-inspector',
    slug: 'folder-inspector',
    name: 'Folder Inspector',
    description: 'Pick a local folder to inspect total file count, cumulative size, and filterable relative paths.',
    category: 'files',
    keywords: ['folder', 'directory', 'tree', 'inspect', 'files'],
    component: FolderInspectorTool,
  },
  {
    id: 'file-hash',
    slug: 'file-hash',
    name: 'File Checksum & Hash',
    description: 'Compute CRC32, SHA-1, SHA-256, SHA-384, and SHA-512 hashes for any file and verify against expected values.',
    category: 'files',
    secondaryCategories: ['developer', 'security'],
    keywords: ['hash', 'checksum', 'sha256', 'sha512', 'crc32', 'verify'],
    component: FileHashTool,
  },
  {
    id: 'encrypt-file',
    slug: 'encrypt-file',
    name: 'Encrypt File (AES-GCM)',
    description: 'Encrypt any file locally with AES-256-GCM and PBKDF2 password key derivation.',
    category: 'files',
    secondaryCategories: ['security'],
    keywords: ['encrypt', 'file', 'aes', 'gcm', 'password', 'lock'],
    component: EncryptFileTool,
  },
  {
    id: 'decrypt-file',
    slug: 'decrypt-file',
    name: 'Decrypt File (AES-GCM)',
    description: 'Decrypt .enc files encrypted with AES-256-GCM and PBKDF2 locally in your browser.',
    category: 'files',
    secondaryCategories: ['security'],
    keywords: ['decrypt', 'file', 'aes', 'gcm', 'password', 'unlock'],
    component: DecryptFileTool,
  },
];
