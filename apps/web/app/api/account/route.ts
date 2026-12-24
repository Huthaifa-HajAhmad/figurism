import { NextResponse } from 'next/server';
import { withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';

/** Deletes the account of the signed-in user. The database deletes the figures and the Google link with it ("onDelete: Cascade"). */
export function DELETE() {
  return withUser(async (id) => {
    // Unlike "delete", this does not fail when the account is already gone.
    await prisma.user.deleteMany({ where: { id } });
    return NextResponse.json({ success: true });
  });
}
