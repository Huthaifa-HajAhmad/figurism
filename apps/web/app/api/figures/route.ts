import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId || !process.env.DATABASE_URL) {
      return NextResponse.json({ figures: [] });
    }

    const figures = await prisma.figure.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });

    const mapped = figures.map((f) => ({
      id: f.id,
      title: f.title,
      templateId: f.templateId,
      journalPreset: ((f.editorState as Record<string, unknown>)?.journalPreset as string) || 'ajhg',
      createdAt: f.createdAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(),
      dataSnapshot: f.dataSnapshot,
      editorState: f.editorState,
    }));

    return NextResponse.json({ figures: mapped });
  } catch (err) {
    console.error('Error fetching figures:', err);
    return NextResponse.json({ figures: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, title, templateId, journalPreset, dataSnapshot, editorState } = body;

    const session = await auth();
    const userId = session?.user?.id;

    if (!userId || !process.env.DATABASE_URL) {
      // Return accepted with local flag
      return NextResponse.json({ 
        figure: {
          id: id || ('fig_' + Math.random().toString(36).substring(2, 9)),
          title: title || 'Untitled Figure',
          templateId: templateId || 'bar-chart',
          journalPreset: journalPreset || 'ajhg',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          dataSnapshot: dataSnapshot || { headers: [], rows: [] },
          editorState: editorState || {},
        },
        persisted: false,
        message: 'Saved in guest mode',
      });
    }

    const editorStatePayload = {
      ...editorState,
      journalPreset,
    };

    const figure = await prisma.figure.upsert({
      where: { id: id || 'new-dummy-id' },
      update: {
        title: title || 'Untitled Figure',
        templateId: templateId || 'bar-chart',
        dataSnapshot: dataSnapshot || {},
        editorState: editorStatePayload,
      },
      create: {
        id: id && !id.startsWith('fig_') ? id : undefined,
        title: title || 'Untitled Figure',
        templateId: templateId || 'bar-chart',
        dataSnapshot: dataSnapshot || {},
        editorState: editorStatePayload,
        userId,
      },
    });

    return NextResponse.json({
      figure: {
        id: figure.id,
        title: figure.title,
        templateId: figure.templateId,
        journalPreset: ((figure.editorState as Record<string, unknown>)?.journalPreset as string) || 'ajhg',
        createdAt: figure.createdAt.toISOString(),
        updatedAt: figure.updatedAt.toISOString(),
        dataSnapshot: figure.dataSnapshot,
        editorState: figure.editorState,
      },
      persisted: true,
    });
  } catch (err) {
    console.error('Error saving figure:', err);
    return NextResponse.json(
      { error: 'Failed to save figure to database' },
      { status: 500 }
    );
  }
}
