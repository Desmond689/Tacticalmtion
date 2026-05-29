import { Router, type IRouter } from "express";
import { db, ordersTable, orderItemsTable, cartItemsTable, productsTable, usersTable, settingsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { CreateOrderBody, GetOrderParams, UpdateOrderStatusBody, UpdateOrderStatusParams } from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichOrder(order: typeof ordersTable.$inferSelect) {
  const items = await db
    .select()
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, order.id));

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, order.userId));

  return {
    ...order,
    total: parseFloat(order.total),
    userName: user?.name ?? null,
    userEmail: user?.email ?? null,
    items: items.map((i) => ({
      ...i,
      price: parseFloat(i.price),
    })),
  };
}

router.get("/orders", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: { id: number; role: string } }).user;

  let orders;
  if (user.role === "admin") {
    orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  } else {
    orders = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.userId, user.id))
      .orderBy(desc(ordersTable.createdAt));
  }

  const enriched = await Promise.all(orders.map(enrichOrder));
  res.json(enriched);
});

router.post("/orders", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: { id: number } }).user;
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Get cart items
  const cartItems = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, user.id));

  if (cartItems.length === 0) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }

  // Get products and calculate total
  let total = 0;
  const orderItems: Array<{
    productId: number;
    quantity: number;
    price: number;
    productName: string;
    productImageUrl: string | null;
  }> = [];

  for (const cartItem of cartItems) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, cartItem.productId));
    if (product) {
      const price = parseFloat(product.price);
      total += price * cartItem.quantity;
      orderItems.push({
        productId: product.id,
        quantity: cartItem.quantity,
        price,
        productName: product.name,
        productImageUrl: product.imageUrl ?? null,
      });
    }
  }

  // Get BTC address from settings
  const [settings] = await db.select().from(settingsTable);
  const btcAddress = settings?.btcAddress ?? "bc1q8veehz4qk49dn9uc04dta9cecggh47vqfh478e";

  // Create order
  const [order] = await db
    .insert(ordersTable)
    .values({
      userId: user.id,
      status: "pending",
      paymentMethod: parsed.data.paymentMethod,
      total: String(total.toFixed(2)),
      shippingName: parsed.data.shippingName,
      shippingAddress: parsed.data.shippingAddress,
      shippingCity: parsed.data.shippingCity,
      shippingCountry: parsed.data.shippingCountry,
      notes: parsed.data.notes ?? null,
      txid: parsed.data.txid ?? null,
      giftCardCode: parsed.data.giftCardCode ?? null,
      proofImageUrl: parsed.data.proofImageUrl ?? null,
      btcAddress,
    })
    .returning();

  // Create order items
  for (const item of orderItems) {
    await db.insert(orderItemsTable).values({
      orderId: order.id,
      productId: item.productId,
      quantity: item.quantity,
      price: String(item.price),
      productName: item.productName,
      productImageUrl: item.productImageUrl,
    });
  }

  // Clear cart
  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, user.id));

  const enriched = await enrichOrder(order);
  res.status(201).json(enriched);
});

router.get("/orders/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as typeof req & { user: { id: number; role: string } }).user;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid order ID" });
    return;
  }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  if (user.role !== "admin" && order.userId !== user.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const enriched = await enrichOrder(order);
  res.json(enriched);
});

router.patch("/orders/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid order ID" });
    return;
  }

  const { status, rejectionReason } = req.body as { status?: string; rejectionReason?: string };
  if (!status || typeof status !== "string") {
    res.status(400).json({ error: "status is required" });
    return;
  }

  const updateData: Partial<typeof ordersTable.$inferInsert> = { status };

  if (status === "rejected" && rejectionReason) {
    updateData.rejectionReason = rejectionReason;
  }

  const [order] = await db
    .update(ordersTable)
    .set(updateData)
    .where(eq(ordersTable.id, id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const enriched = await enrichOrder(order);
  res.json(enriched);
});

export default router;
