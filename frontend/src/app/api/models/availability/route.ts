import fs from 'fs';
import { NextResponse } from 'next/server';
import path from 'path';

function pickExistingModel(modelsDir: string, candidates: string[]): string | null {
  for (const filename of candidates) {
    if (fs.existsSync(path.join(modelsDir, filename))) {
      return `/models/${filename}`;
    }
  }
  return null;
}

export async function GET() {
  const modelsDir = path.join(process.cwd(), 'public', 'models');
  const maleUrl = pickExistingModel(modelsDir, ['avatar-male.glb', 'mannequin-male.glb']);
  const femaleUrl = pickExistingModel(modelsDir, ['avatar-female.glb', 'mannequin-female.glb']);

  return NextResponse.json({
    maleUrl,
    femaleUrl,
  });
}
