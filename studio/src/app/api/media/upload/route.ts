import { NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import sharp, { type OutputInfo } from 'sharp';
import { ALLOWED_TYPES, MAX_UPLOAD, UPLOAD_DIR, mediaUrl } from '@/lib/server/media';
import { slugify } from '@/lib/utils';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 });
  }
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Field "file" is required' }, { status: 422 });
  if (!ALLOWED_TYPES.includes(file.type)) return NextResponse.json({ error: `Unsupported type: ${file.type || 'unknown'}` }, { status: 415 });
  if (file.size > MAX_UPLOAD) return NextResponse.json({ error: 'File is larger than 10 MB' }, { status: 413 });

  const input = Buffer.from(await file.arrayBuffer());
  let output: { data: Buffer; info: OutputInfo };
  try {
    output = await sharp(input, { failOn: 'none', animated: false })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return NextResponse.json({ error: 'Could not decode image' }, { status: 422 });
  }

  const base = slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 40) || 'image';
  const name = `${base}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.webp`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), output.data);

  return NextResponse.json(
    {
      name,
      url: mediaUrl(name),
      size: output.info.size,
      width: output.info.width,
      height: output.info.height,
      originalSize: file.size,
      createdAt: new Date().toISOString(),
    },
    { status: 201 },
  );
}
