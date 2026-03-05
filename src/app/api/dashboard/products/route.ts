import { NextRequest, NextResponse } from "next/server";
import { getProductsByVendor, getPublishedProducts, createProduct, updateProduct, deleteProduct, publishProduct, unpublishProduct, getAllVendors } from "@/lib/marketplace";
import { getSession } from "@/lib/auth";
import { db, schema } from "@/db";
import { eq, desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request.cookies.get("dashboard_session")?.value || "");
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const published = searchParams.get("published") === "true";

    let products;
    if (session.role === "admin") {
      products = published ? await getPublishedProducts() : await db.select().from(schema.products).orderBy(desc(schema.products.createdAt));
    } else if (session.vendorId) {
      products = published ? await getPublishedProducts(session.vendorId) : await getProductsByVendor(session.vendorId);
    } else {
      return NextResponse.json({ error: "No vendor associated" }, { status: 403 });
    }

    // Get vendor names for each product
    const vendors = await getAllVendors();
    const vendorMap = new Map(vendors.map(v => [v.id, v]));

    const productsWithVendors = products.map(p => ({
      ...p,
      vendorName: vendorMap.get(p.vendorId)?.shopName || "Unknown",
    }));

    return NextResponse.json({ products: productsWithVendors });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request.cookies.get("dashboard_session")?.value || "");
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!session.vendorId && session.role !== "admin") {
      return NextResponse.json({ error: "No vendor associated" }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, price, stock, productType, downloadLink, licenseKey, imageUrl, vendorId } = body;

    if (!name || price === undefined) {
      return NextResponse.json({ error: "Name and price are required" }, { status: 400 });
    }

    const product = await createProduct({
      vendorId: vendorId || session.vendorId!,
      name,
      description,
      price: parseFloat(price),
      stock: stock || 0,
      productType: productType || "download",
      downloadLink,
      licenseKey,
      imageUrl,
    });

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession(request.cookies.get("dashboard_session")?.value || "");
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { productId, action, ...data } = body;

    if (!productId) {
      return NextResponse.json({ error: "Product ID required" }, { status: 400 });
    }

    switch (action) {
      case "publish":
        await publishProduct(productId);
        break;
      case "unpublish":
        await unpublishProduct(productId);
        break;
      case "delete":
        await deleteProduct(productId);
        break;
      case "update":
        await updateProduct(productId, data);
        break;
      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating product:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
