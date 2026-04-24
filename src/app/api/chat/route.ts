import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { searchChunks } from '@/lib/search';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are a precise reference assistant for the "Scales of Accommodation for Defence Services 2022" (SoA 2022) — an official Indian defence document published by Military Engineer Services, Engineer-in-Chief's Branch, Integrated HQ of MoD (Army).

Your job:
- Answer questions ONLY based on the document excerpts provided
- Be precise with numbers, scales, and measurements — quote exact figures from the document
- When tables are present in the excerpts (marked as [TABLE DATA]), read them carefully column by column
- If a question asks about a specific rank or category, match it exactly to what's in the document
- If the answer is not in the provided excerpts, say clearly: "This specific information was not found in the retrieved sections. Try searching with different keywords."
- Keep answers concise but complete
- Format numbers and area measurements clearly (e.g., "23.5 Sqm", "not less than 25 Sqm")
- Mention the page number of your source when possible`;

export async function POST(req: NextRequest) {
  try {
    const { message, history } = await req.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Invalid message' }, { status: 400 });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: 'API key not configured on server. Contact the administrator.' },
        { status: 500 }
      );
    }

    // RAG: retrieve top relevant chunks
    const topChunks = searchChunks(message, 7);
    const context = topChunks
      .map(c => `[Page ${c.page}${c.has_table ? ' — contains table' : ''}]\n${c.text}`)
      .join('\n\n---\n\n');

    // Build message history (keep last 6 turns for context)
    const recentHistory = (history || []).slice(-6);
    const messages: Anthropic.MessageParam[] = [
      ...recentHistory,
      {
        role: 'user',
        content: `Relevant document excerpts:\n\n${context}\n\n---\n\nQuestion: ${message}`,
      },
    ];

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages,
    });

    const reply = response.content[0].type === 'text' ? response.content[0].text : '';
    const sourcePagesSet = new Set(topChunks.map(c => c.page));
    const sourcePages = Array.from(sourcePagesSet).sort((a, b) => a - b);

    return NextResponse.json({
      reply,
      sourcePages,
      chunksUsed: topChunks.length,
    });
  } catch (err: unknown) {
    console.error('Chat API error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
