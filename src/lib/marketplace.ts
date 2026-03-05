import { db, schema } from "@/db";
import { eq, and, desc, sql, like } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

// ==================== VENDORS ====================

export interface CreateVendorInput {
  discordId: string;
  username: string;
  email?: string;
  shopName: string;
  shopDescription?: string;
}

export async function createVendor(input: CreateVendorInput) {
  const [vendor] = await db
    .insert(schema.vendors)
    .values({
      discordId: input.discordId,
      username: input.username,
      email: input.email || null,
      shopName: input.shopName,
      shopDescription: input.shopDescription || null,
      isApproved: false,
    })
    .returning();
  return vendor;
}

export async function getVendorByDiscordId(discordId: string) {
  const [vendor] = await db
    .select()
    .from(schema.vendors)
    .where(eq(schema.vendors.discordId, discordId));
  return vendor || null;
}

export async function getVendorById(id: number) {
  const [vendor] = await db
    .select()
    .from(schema.vendors)
    .where(eq(schema.vendors.id, id));
  return vendor || null;
}

export async function getAllVendors(approvedOnly = false) {
  if (approvedOnly) {
    return db
      .select()
      .from(schema.vendors)
      .where(eq(schema.vendors.isApproved, true))
      .orderBy(desc(schema.vendors.createdAt));
  }
  return db.select().from(schema.vendors).orderBy(desc(schema.vendors.createdAt));
}

export async function approveVendor(id: number) {
  await db
    .update(schema.vendors)
    .set({ isApproved: true, updatedAt: new Date() })
    .where(eq(schema.vendors.id, id));
}

export async function updateVendor(id: number, data: Partial<CreateVendorInput>) {
  await db
    .update(schema.vendors)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(schema.vendors.id, id));
}

// ==================== PRODUCTS ====================

export interface CreateProductInput {
  vendorId: number;
  name: string;
  description?: string;
  price: number;
  stock?: number;
  productType?: "download" | "license_key";
  downloadLink?: string;
  licenseKey?: string;
  imageUrl?: string;
}

export async function createProduct(input: CreateProductInput) {
  const [product] = await db
    .insert(schema.products)
    .values({
      vendorId: input.vendorId,
      name: input.name,
      description: input.description || null,
      price: input.price,
      stock: input.stock || 0,
      productType: input.productType || "download",
      downloadLink: input.downloadLink || null,
      licenseKey: input.licenseKey || null,
      imageUrl: input.imageUrl || null,
      isPublished: false,
    })
    .returning();
  return product;
}

export async function getProductById(id: number) {
  const [product] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, id));
  return product || null;
}

export async function getProductsByVendor(vendorId: number) {
  return db
    .select()
    .from(schema.products)
    .where(eq(schema.products.vendorId, vendorId))
    .orderBy(desc(schema.products.createdAt));
}

export async function getPublishedProducts(vendorId?: number) {
  const conditions = [eq(schema.products.isPublished, true)];
  if (vendorId) {
    conditions.push(eq(schema.products.vendorId, vendorId));
  }
  
  return db
    .select()
    .from(schema.products)
    .where(and(...conditions))
    .orderBy(desc(schema.products.createdAt));
}

export async function updateProduct(id: number, data: Partial<CreateProductInput & { isPublished: boolean }>) {
  await db
    .update(schema.products)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(schema.products.id, id));
}

export async function publishProduct(id: number) {
  await db
    .update(schema.products)
    .set({ isPublished: true, updatedAt: new Date() })
    .where(eq(schema.products.id, id));
}

export async function unpublishProduct(id: number) {
  await db
    .update(schema.products)
    .set({ isPublished: false, updatedAt: new Date() })
    .where(eq(schema.products.id, id));
}

export async function deleteProduct(id: number) {
  await db.delete(schema.products).where(eq(schema.products.id, id));
}

// ==================== USERS ====================

export interface CreateUserInput {
  discordId: string;
  username: string;
  email?: string;
}

export async function getOrCreateUser(input: CreateUserInput) {
  let [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.discordId, input.discordId));
  
  if (!user) {
    [user] = await db
      .insert(schema.users)
      .values({
        discordId: input.discordId,
        username: input.username,
        email: input.email || null,
      })
      .returning();
  }
  
  return user;
}

export async function getUserByDiscordId(discordId: string) {
  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.discordId, discordId));
  return user || null;
}

// ==================== ORDERS ====================

export interface CreateOrderInput {
  userId: number;
  vendorId: number;
  productId: number;
  paymentMethod: string;
  amount: number;
}

function generateOrderNumber(): string {
  return `ORD-${Date.now()}-${uuidv4().substring(0, 4).toUpperCase()}`;
}

export async function createOrder(input: CreateOrderInput) {
  const [order] = await db
    .insert(schema.orders)
    .values({
      orderNumber: generateOrderNumber(),
      userId: input.userId,
      vendorId: input.vendorId,
      productId: input.productId,
      paymentMethod: input.paymentMethod,
      amount: input.amount,
      status: "pending",
      paymentStatus: "pending",
    })
    .returning();
  return order;
}

export async function getOrderById(id: number) {
  const [order] = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.id, id));
  return order || null;
}

export async function getOrderByNumber(orderNumber: string) {
  const [order] = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.orderNumber, orderNumber));
  return order || null;
}

export async function getOrdersByUser(userId: number) {
  return db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.userId, userId))
    .orderBy(desc(schema.orders.createdAt));
}

export async function getOrdersByVendor(vendorId: number) {
  return db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.vendorId, vendorId))
    .orderBy(desc(schema.orders.createdAt));
}

export async function getAllOrders() {
  return db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt));
}

export async function updateOrderStatus(id: number, status: string) {
  await db
    .update(schema.orders)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.orders.id, id));
}

export async function updatePaymentStatus(id: number, paymentStatus: string) {
  await db
    .update(schema.orders)
    .set({ paymentStatus, updatedAt: new Date() })
    .where(eq(schema.orders.id, id));
}

export async function setPaymentProof(id: number, proofUrl: string) {
  await db
    .update(schema.orders)
    .set({ 
      paymentProofUrl: proofUrl, 
      status: "pending_approval",
      updatedAt: new Date() 
    })
    .where(eq(schema.orders.id, id));
}

export async function fulfillOrder(id: number) {
  await db
    .update(schema.orders)
    .set({ 
      status: "fulfilled",
      paymentStatus: "approved",
      deliveredAt: new Date(),
      updatedAt: new Date()
    })
    .where(eq(schema.orders.id, id));
}

export async function rejectOrder(id: number, notes?: string) {
  await db
    .update(schema.orders)
    .set({ 
      status: "rejected",
      paymentStatus: "rejected",
      notes: notes || null,
      updatedAt: new Date()
    })
    .where(eq(schema.orders.id, id));
}

export async function cancelOrder(id: number, notes?: string) {
  await db
    .update(schema.orders)
    .set({ 
      status: "cancelled",
      notes: notes || null,
      updatedAt: new Date()
    })
    .where(eq(schema.orders.id, id));
}

// ==================== SETTINGS ====================

export async function getSetting(key: string) {
  const [setting] = await db
    .select()
    .from(schema.botSettings)
    .where(eq(schema.botSettings.key, key));
  return setting?.value || null;
}

export async function setSetting(key: string, value: string, description?: string) {
  const existing = await getSetting(key);
  
  if (existing) {
    await db
      .update(schema.botSettings)
      .set({ value, description: description || null, updatedAt: new Date() })
      .where(eq(schema.botSettings.key, key));
  } else {
    await db
      .insert(schema.botSettings)
      .values({ key, value, description: description || null });
  }
}

export async function getAllSettings() {
  return db.select().from(schema.botSettings);
}

// ==================== ANALYTICS ====================

export async function getDashboardStats(vendorId?: number) {
  const ordersTable = schema.orders;
  const productsTable = schema.products;
  const vendorsTable = schema.vendors;
  
  let whereClause;
  if (vendorId) {
    whereClause = eq(ordersTable.vendorId, vendorId);
  }
  
  const totalOrders = await db
    .select({ count: sql<number>`count(*)` })
    .from(ordersTable);
  
  const pendingOrders = await db
    .select({ count: sql<number>`count(*)` })
    .from(ordersTable)
    .where(
      vendorId 
        ? and(eq(ordersTable.vendorId, vendorId), eq(ordersTable.status, "pending"))
        : eq(ordersTable.status, "pending")
    );
  
  const fulfilledOrders = await db
    .select({ count: sql<number>`count(*)` })
    .from(ordersTable)
    .where(
      vendorId 
        ? and(eq(ordersTable.vendorId, vendorId), eq(ordersTable.status, "fulfilled"))
        : eq(ordersTable.status, "fulfilled")
    );
  
  const totalRevenue = await db
    .select({ sum: sql<number>`sum(${ordersTable.amount})` })
    .from(ordersTable)
    .where(
      vendorId 
        ? and(eq(ordersTable.vendorId, vendorId), eq(ordersTable.paymentStatus, "approved"))
        : eq(ordersTable.paymentStatus, "approved")
    );
  
  const totalProducts = await db
    .select({ count: sql<number>`count(*)` })
    .from(productsTable)
    .where(vendorId ? eq(productsTable.vendorId, vendorId) : undefined);
  
  const totalVendors = await db
    .select({ count: sql<number>`count(*)` })
    .from(vendorsTable);
  
  return {
    totalOrders: totalOrders[0]?.count || 0,
    pendingOrders: pendingOrders[0]?.count || 0,
    fulfilledOrders: fulfilledOrders[0]?.count || 0,
    totalRevenue: totalRevenue[0]?.sum || 0,
    totalProducts: totalProducts[0]?.count || 0,
    totalVendors: totalVendors[0]?.count || 0,
  };
}

export async function getTopProducts(vendorId?: number, limit = 5) {
  const ordersTable = schema.orders;
  const productsTable = schema.products;
  
  const result = await db
    .select({
      product: productsTable,
      orderCount: sql<number>`count(${ordersTable.id})`,
    })
    .from(ordersTable)
    .innerJoin(productsTable, eq(ordersTable.productId, productsTable.id))
    .where(vendorId ? eq(ordersTable.vendorId, vendorId) : undefined)
    .groupBy(productsTable.id)
    .orderBy(sql<number>`count(${ordersTable.id}) desc`)
    .limit(limit);
  
  return result;
}
