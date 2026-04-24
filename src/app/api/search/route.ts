import { NextRequest, NextResponse } from 'next/server';
import { searchChunksForUI } from '@/lib/search';

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('q') || '';
  if (!query.trim()) {
    return NextResponse.json({ results: [] });
  }
  const results = searchChunksForUI(query, 10);
  return NextResponse.json({ results });
}
