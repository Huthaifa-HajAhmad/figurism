import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const figure = await prisma.figure.findUnique({
      where: { id },
    });

    if (!figure) {
      return NextResponse.json({ error: 'Figure not found' }, { status: 404 });
    }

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
    });
  } catch (err) {
    console.error('Error fetching figure:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, templateId, journalPreset, dataSnapshot, editorState } = body;

    const session = await auth();
    const userId = session?.user?.id;

    if (!userId || !process.env.DATABASE_URL) {
      return NextResponse.json({ success: true, local: true });
    }

    const editorStatePayload = {
      ...editorState,
      journalPreset,
    };

    const updated = await prisma.figure.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(templateId && { templateId }),
        ...(dataSnapshot && { dataSnapshot }),
        ...(editorState && { editorState: editorStatePayload }),
      },
    });

    return NextResponse.json({
      figure: {
        id: updated.id,
        title: updated.title,
        templateId: updated.templateId,
        journalPreset: ((updated.editorState as Record<string, unknown>)?.journalPreset as string) || 'ajhg',
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        dataSnapshot: updated.dataSnapshot,
        editorState: updated.editorState,
      },
    });
  } catch (err) {
    console.error('Error updating figure:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (process.env.DATABASE_URL) {
      await prisma.figure.delete({
        where: { id },
      });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error deleting figure:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
