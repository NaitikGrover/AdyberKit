import type { ToolDefinition, ToolProps } from '../../types/tool';
import { PasswordGeneratorTool } from './PasswordGeneratorTool';
import { TextEncryptorTool } from './TextEncryptorTool';
import { TotpGeneratorTool } from './TotpGeneratorTool';
import { TextRedactorTool } from './TextRedactorTool';
import { RandomGeneratorTool } from './RandomGeneratorsTool';
import { JwtInspectTool } from './JwtInspectTool';
import { ExifRemoverTool, ExifViewerTool } from './ExifTools';

const PassphraseGeneratorTool = (props: ToolProps) => <PasswordGeneratorTool {...props} defaultMode="passphrase" />;
const EncryptTextTool = (props: ToolProps) => <TextEncryptorTool {...props} defaultMode="encrypt" />;
const DecryptTextTool = (props: ToolProps) => <TextEncryptorTool {...props} defaultMode="decrypt" />;
const RandomHexTool = (props: ToolProps) => <RandomGeneratorTool {...props} mode="hex" />;
const RandomBase64Tool = (props: ToolProps) => <RandomGeneratorTool {...props} mode="base64" />;
const PinGeneratorTool = (props: ToolProps) => <RandomGeneratorTool {...props} mode="pin" />;

export const SECURITY_TOOLS: ToolDefinition[] = [
  {
    id: 'password-generator',
    slug: 'password-generator',
    name: 'Password & Passphrase Generator',
    description: 'Generate cryptographically random passwords or Diceware-style passphrases with live entropy & strength meter.',
    category: 'security',
    popular: true,
    featured: true,
    keywords: ['password', 'passphrase', 'entropy', 'random', 'crypto', 'security'],
    component: PasswordGeneratorTool,
  },
  {
    id: 'passphrase-generator',
    slug: 'passphrase-generator',
    name: 'Diceware Passphrase Generator',
    description: 'Generate memorable multi-word passphrases with customizable separators and entropy calculation.',
    category: 'security',
    keywords: ['passphrase', 'diceware', 'words', 'password', 'entropy'],
    component: PassphraseGeneratorTool,
  },
  {
    id: 'pin-generator',
    slug: 'pin-generator',
    name: 'Random PIN Generator',
    description: 'Generate cryptographically random 4 to 12 digit numeric PIN codes locally.',
    category: 'security',
    keywords: ['pin', 'digits', 'numeric', 'random', 'code'],
    component: PinGeneratorTool,
  },
  {
    id: 'random-hex',
    slug: 'random-hex',
    name: 'Random Hex Key Generator',
    description: 'Generate cryptographically secure random hexadecimal keys, salts, and tokens via Web Crypto.',
    category: 'security',
    keywords: ['hex', 'random', 'key', 'secret', 'token', 'crypto'],
    component: RandomHexTool,
  },
  {
    id: 'random-base64',
    slug: 'random-base64',
    name: 'Random Base64 Token Generator',
    description: 'Generate cryptographically random Base64 and Base64URL secret tokens for APIs and sessions.',
    category: 'security',
    keywords: ['base64', 'base64url', 'token', 'secret', 'random', 'api key'],
    component: RandomBase64Tool,
  },
  {
    id: 'text-encryptor',
    slug: 'text-encryptor',
    name: 'AES-GCM Text Encryptor',
    description: 'Encrypt and decrypt sensitive text locally using PBKDF2 key derivation and AES-256-GCM.',
    category: 'security',
    keywords: ['aes', 'encrypt', 'decrypt', 'pbkdf2', 'web crypto', 'cipher'],
    component: TextEncryptorTool,
  },
  {
    id: 'encrypt-text',
    slug: 'encrypt-text',
    name: 'Encrypt Text (AES-256-GCM)',
    description: 'Encrypt confidential text with a password using PBKDF2 and AES-256-GCM in your browser.',
    category: 'security',
    secondaryCategories: ['text'],
    keywords: ['encrypt', 'text', 'aes', 'gcm', 'secret', 'cipher'],
    component: EncryptTextTool,
  },
  {
    id: 'decrypt-text',
    slug: 'decrypt-text',
    name: 'Decrypt Text (AES-256-GCM)',
    description: 'Decrypt AES-256-GCM encrypted Base64 text payloads locally with your passphrase.',
    category: 'security',
    secondaryCategories: ['text'],
    keywords: ['decrypt', 'text', 'aes', 'gcm', 'password', 'decode'],
    component: DecryptTextTool,
  },
  {
    id: 'totp-generator',
    slug: 'totp-generator',
    name: '2FA TOTP Code Generator',
    description: 'Enter a Base32 2FA secret key to generate live 6-digit HMAC-SHA1 TOTP codes with a 30-second countdown ring.',
    category: 'security',
    secondaryCategories: ['developer'],
    keywords: ['totp', '2fa', 'authenticator', 'otp', 'hmac', 'base32'],
    component: TotpGeneratorTool,
  },
  {
    id: 'text-redactor',
    slug: 'text-redactor',
    name: 'Text Redactor',
    description: 'Auto-detect and mask emails, phone numbers, SSNs, credit cards, API keys, or custom regex patterns.',
    category: 'security',
    secondaryCategories: ['text'],
    keywords: ['redact', 'pii', 'mask', 'email', 'ssn', 'sanitize'],
    component: TextRedactorTool,
  },
  {
    id: 'jwt-inspect',
    slug: 'jwt-inspect',
    name: 'JWT Inspector & Decoder',
    description: 'Decode JSON Web Token headers and payloads, inspect claims, and check expiration timestamps locally.',
    category: 'security',
    keywords: ['jwt', 'token', 'decode', 'inspect', 'claims', 'auth'],
    component: JwtInspectTool,
  },
  {
    id: 'exif-viewer',
    slug: 'exif-viewer',
    name: 'EXIF Metadata Viewer',
    description: 'Inspect camera make, model, exposure, ISO, timestamps, and GPS tags embedded in JPEG photos.',
    category: 'security',
    inputKinds: ['Image'],
    keywords: ['exif', 'metadata', 'gps', 'camera', 'privacy', 'photo'],
    component: ExifViewerTool,
  },
  {
    id: 'exif-remover',
    slug: 'exif-remover',
    name: 'EXIF Metadata Remover',
    description: 'Strip EXIF, GPS, and camera metadata from photos locally before sharing online.',
    category: 'security',
    inputKinds: ['Image'],
    keywords: ['exif', 'strip', 'remove', 'metadata', 'privacy', 'sanitize'],
    component: ExifRemoverTool,
  },
];
