import { NextRequest, NextResponse } from 'next/server';
import { waitForOtherWrites } from '@/lib/api/user-lock';
import { withUser } from '@/lib/api/with-user';
import prisma from '@/lib/prisma';

/** Deletes the account of the signed-in user with all work and the Google link in it. */
export function DELETE(req: NextRequest) {
  return withUser(req, async (id) => {
    await prisma.$transaction(async (db) => {
      await waitForOtherWrites(db, id);
      // The charts go first: the database refuses to delete a table that a chart still shows.
      await db.figure.deleteMany({ where: { userId: id } });
      // The database deletes everything else with the user ("onDelete: Cascade").
      // Unlike "delete", this does not fail when the account is already gone.
      await db.user.deleteMany({ where: { id } });
    });
    return NextResponse.json({ success: true });
  });
}
