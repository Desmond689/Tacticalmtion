import { Router, type IRouter } from "express";
import { db, analyticsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.post("/analytics/view", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const [existing] = await db.select().from(analyticsTable).where(eq(analyticsTable.date, today));
  if (existing) {
    await db
      .update(analyticsTable)
      .set({ views: existing.views + 1 })
      .where(eq(analyticsTable.date, today));
  } else {
    await db.insert(analyticsTable).values({ date: today, views: 1 });
  }
  res.json({ success: true });
});

router.get("/analytics/stats", requireAdmin, async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const [todayRow] = await db.select().from(analyticsTable).where(eq(analyticsTable.date, today));

  const [totalRow] = await db
    .select({ total: sql<number>`coalesce(sum(views), 0)` })
    .from(analyticsTable);

  const last7 = await db
    .select()
    .from(analyticsTable)
    .orderBy(desc(analyticsTable.date))
    .limit(7);

  res.json({
    todayViews: todayRow?.views ?? 0,
    totalViews: Number(totalRow?.total ?? 0),
    last7Days: last7.map((row) => ({ date: row.date, views: row.views })).reverse(),
  });
});

export default router;
