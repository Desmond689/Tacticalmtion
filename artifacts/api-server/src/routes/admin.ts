import { Router, type IRouter } from "express";
import { db, usersTable, ordersTable, orderItemsTable, analyticsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";
import { ToggleUserBanBody, ToggleUserBanParams, DeleteUserParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/admin/stats", requireAdmin, async (_req, res): Promise<void> => {
  const [totalUsersRow] = await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.role, "user"));
  const [totalOrdersRow] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable);
  const [pendingOrdersRow] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(eq(ordersTable.status, "pending"));
  const [revenueRow] = await db.select({ total: sql<number>`coalesce(sum(total::numeric), 0)` }).from(ordersTable);

  const today = new Date().toISOString().split("T")[0];
  const [todayAnalytics] = await db.select().from(analyticsTable).where(eq(analyticsTable.date, today));

  const recentOrders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(10);

  const enrichedOrders = await Promise.all(
    recentOrders.map(async (order) => {
      const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, order.userId));
      return {
        ...order,
        total: parseFloat(order.total),
        userName: user?.name ?? null,
        userEmail: user?.email ?? null,
        items: items.map((i) => ({ ...i, price: parseFloat(i.price) })),
      };
    })
  );

  res.json({
    totalRevenue: Number(revenueRow?.total ?? 0),
    totalOrders: Number(totalOrdersRow?.count ?? 0),
    pendingOrders: Number(pendingOrdersRow?.count ?? 0),
    totalUsers: Number(totalUsersRow?.count ?? 0),
    todayViews: todayAnalytics?.views ?? 0,
    recentOrders: enrichedOrders,
  });
});

router.get("/admin/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
  res.json(
    users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isBanned: u.isBanned,
      createdAt: u.createdAt,
    }))
  );
});

router.delete("/admin/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (user.role === "admin") {
    res.status(403).json({ error: "Cannot delete admin account" });
    return;
  }
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.sendStatus(204);
});

router.patch("/admin/users/:id/ban", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }
  const parsed = ToggleUserBanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [user] = await db
    .update(usersTable)
    .set({ isBanned: parsed.data.isBanned })
    .where(eq(usersTable.id, id))
    .returning();
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isBanned: user.isBanned,
    createdAt: user.createdAt,
  });
});

export default router;
