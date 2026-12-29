const LIMIT = 150 * 1024 * 1024
export async function validateFile(file: File, type: 'pdf' | 'image') {
  if (!file.size) throw new Error(file.name + ' is empty.')
  if (file.size > LIMIT) throw new Error(file.name + ' exceeds the 150 MiB per-file limit.')
  const bytes = new Uint8Array(await file.slice(0, 1024).arrayBuffer())
  const head = new TextDecoder().decode(bytes)
  const pdf = head.includes('%PDF-')
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b)
  const webp = head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP'
  if (type === 'pdf' && !pdf) throw new Error(file.name + ' is not a valid PDF file.')
  if (type === 'image' && !jpeg && !png && !webp) throw new Error(file.name + ' is not a supported JPG, PNG or WebP image.')
}
