// Records a sensitive operation. Pass the transaction client when the change
// itself runs in one, so the entry is kept only if the change is.
export const audit = async (db, { actorId, action, targetType, targetId = null, summary }) => {
  const actor = await db.user.findUnique({ where: { id: actorId }, select: { name: true } });
  return db.auditLog.create({ data: { actorId, actorName: actor?.name ?? '—', action, targetType, targetId, summary } });
};
