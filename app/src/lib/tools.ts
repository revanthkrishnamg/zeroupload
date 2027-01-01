import { FileStack, Scissors, Files, ImageDown, FileImage, RotateCw, ArrowLeftRight, Maximize2, FileDown, Crop } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type ToolId = 'merge-pdf' | 'split-pdf' | 'compress-pdf' | 'organise-pdf' | 'image-to-pdf' | 'pdf-to-image' | 'compress-image' | 'convert-image' | 'resize-image' | 'crop-image'
export type Category = 'All tools' | 'PDF' | 'Image' | 'Conversion' | 'Compression'
export type Tool = {
  id: ToolId; name: string; description: string; action: string; input: 'pdf' | 'image';
  multiple: boolean; minFiles: number; tags: Category[]; formats: string; icon: LucideIcon
}

export const categories: Category[] = ['All tools', 'PDF', 'Image', 'Conversion', 'Compression']
export const tools: Tool[] = [
  { id: 'merge-pdf', name: 'Merge PDF', description: 'Combine multiple PDFs in the order you choose.', action: 'Merge PDFs', input: 'pdf', multiple: true, minFiles: 2, tags: ['PDF'], formats: 'PDF → PDF', icon: FileStack },
  { id: 'split-pdf', name: 'Split PDF', description: 'Extract a page range or separate individual pages.', action: 'Split PDF', input: 'pdf', multiple: false, minFiles: 1, tags: ['PDF'], formats: 'PDF → PDF', icon: Scissors },
  { id: 'compress-pdf', name: 'Compress PDF', description: 'Create a compact image-based copy of a PDF.', action: 'Compress PDF', input: 'pdf', multiple: false, minFiles: 1, tags: ['PDF', 'Compression'], formats: 'PDF → PDF', icon: FileDown },
  { id: 'organise-pdf', name: 'Organise PDF', description: 'Reorder, rotate or remove pages.', action: 'Save PDF', input: 'pdf', multiple: false, minFiles: 1, tags: ['PDF'], formats: 'PDF → PDF', icon: RotateCw },
  { id: 'image-to-pdf', name: 'Image to PDF', description: 'Turn photos or scans into one document.', action: 'Create PDF', input: 'image', multiple: true, minFiles: 1, tags: ['PDF', 'Image', 'Conversion'], formats: 'IMAGE → PDF', icon: FileImage },
  { id: 'pdf-to-image', name: 'PDF to Image', description: 'Export document pages as individual images.', action: 'Export images', input: 'pdf', multiple: false, minFiles: 1, tags: ['PDF', 'Image', 'Conversion'], formats: 'PDF → IMAGE', icon: Files },
  { id: 'compress-image', name: 'Compress Image', description: 'Reduce image sizes with adjustable quality.', action: 'Compress images', input: 'image', multiple: true, minFiles: 1, tags: ['Image', 'Compression'], formats: 'JPG · WEBP', icon: ImageDown },
  { id: 'convert-image', name: 'Convert Image', description: 'Convert images between JPG, PNG and WebP.', action: 'Convert images', input: 'image', multiple: true, minFiles: 1, tags: ['Image', 'Conversion'], formats: 'JPG · PNG · WEBP', icon: ArrowLeftRight },
  { id: 'resize-image', name: 'Resize Image', description: 'Change dimensions and retain the aspect ratio.', action: 'Resize images', input: 'image', multiple: true, minFiles: 1, tags: ['Image'], formats: 'PX · IMAGE', icon: Maximize2 },
  { id: 'crop-image', name: 'Crop Image', description: 'Select and crop a specific region of an image.', action: 'Crop Image', input: 'image', multiple: false, minFiles: 1, tags: ['Image'], formats: 'JPG · PNG · WEBP', icon: Crop },
]
export function findTool(id: string) { return tools.find(tool => tool.id === id) }
