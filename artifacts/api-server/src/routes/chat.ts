import { Router, type IRouter } from "express";
import { db, messagesTable, usersTable } from "@workspace/db";
import { eq, or, and, desc, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { SendChatMessageBody, ListChatMessagesQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/chat/messages", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: { id: number; role: string } }).user;
  const params = ListChatMessagesQueryParams.safeParse(req.query);

  let messages;
  if (user.role === "admin" && params.success && params.data.userId) {
    const targetUserId = params.data.userId;
    messages = await db
      .select()
      .from(messagesTable)
      .where(
        or(
          and(eq(messagesTable.senderId, targetUserId), eq(messagesTable.isAdmin, false)),
          and(eq(messagesTable.receiverId, targetUserId), eq(messagesTable.isAdmin, true))
        )
      )
      .orderBy(messagesTable.createdAt);
  } else {
    messages = await db
      .select()
      .from(messagesTable)
      .where(
        or(
          eq(messagesTable.senderId, user.id),
          eq(messagesTable.receiverId, user.id)
        )
      )
      .orderBy(messagesTable.createdAt);
  }

  const enriched = await Promise.all(
    messages.map(async (m) => {
      const [sender] = await db.select().from(usersTable).where(eq(usersTable.id, m.senderId));
      return {
        ...m,
        senderName: sender?.name ?? null,
      };
    })
  );

  res.json(enriched);
});

router.post("/chat/messages", requireAuth, async (req, res): Promise<void> => {
  const authUser = (req as typeof req & { user: typeof usersTable.$inferSelect }).user;
  const parsed = SendChatMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const isAdmin = authUser.role === "admin";
  const receiverId = isAdmin ? (parsed.data.receiverId ?? null) : null;

  const [message] = await db
    .insert(messagesTable)
    .values({
      senderId: authUser.id,
      receiverId,
      message: parsed.data.message,
      fileUrl: parsed.data.fileUrl ?? null,
      isAdmin,
    })
    .returning();

  res.status(201).json({
    ...message,
    senderName: authUser.name ?? null,
  });
});

router.get("/chat/conversations", requireAdmin, async (_req, res): Promise<void> => {
  // Get all users who have sent at least one message
  const userIds = await db
    .selectDistinct({ userId: messagesTable.senderId })
    .from(messagesTable)
    .where(eq(messagesTable.isAdmin, false));

  const conversations = await Promise.all(
    userIds.map(async ({ userId }) => {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
      if (!user) return null;

      const [lastMsg] = await db
        .select()
        .from(messagesTable)
        .where(
          or(
            and(eq(messagesTable.senderId, userId), eq(messagesTable.isAdmin, false)),
            and(eq(messagesTable.receiverId, userId), eq(messagesTable.isAdmin, true))
          )
        )
        .orderBy(desc(messagesTable.createdAt))
        .limit(1);

      return {
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        lastMessage: lastMsg?.message ?? "",
        unreadCount: 0,
        lastMessageAt: lastMsg?.createdAt?.toISOString() ?? null,
      };
    })
  );

  res.json(conversations.filter(Boolean));
});

export default router;
