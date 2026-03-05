import { NextRequest, NextResponse } from "next/server";
import { getAllVendors, createVendor, approveVendor, updateVendor, getVendorById } from "@/lib/marketplace";
import { createDashboardUser, hashPassword } from "@/lib/auth";
import { getSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request.cookies.get("dashboard_session")?.value || "");
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const vendors = await getAllVendors();
    return NextResponse.json({ vendors });
  } catch (error) {
    console.error("Error fetching vendors:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request.cookies.get("dashboard_session")?.value || "");
    
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { discordId, username, email, shopName, shopDescription, createDashboardAccount, dashboardPassword } = body;

    if (!discordId || !username || !shopName) {
      return NextResponse.json({ error: "Required fields missing" }, { status: 400 });
    }

    // Check if vendor already exists
    const existingVendor = await getVendorById(body.id || 0);
    if (existingVendor) {
      return NextResponse.json({ error: "Vendor already exists" }, { status: 400 });
    }

    // Create vendor
    const vendor = await createVendor({
      discordId,
      username,
      email,
      shopName,
      shopDescription,
    });

    // Create dashboard account if requested
    if (createDashboardAccount && email && dashboardPassword) {
      await createDashboardUser(
        email,
        dashboardPassword,
        "vendor",
        vendor.id
      );
    }

    return NextResponse.json({ vendor });
  } catch (error) {
    console.error("Error creating vendor:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession(request.cookies.get("dashboard_session")?.value || "");
    
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { vendorId, action, ...data } = body;

    if (!vendorId) {
      return NextResponse.json({ error: "Vendor ID required" }, { status: 400 });
    }

    switch (action) {
      case "approve":
        await approveVendor(vendorId);
        break;
      case "update":
        await updateVendor(vendorId, data);
        break;
      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating vendor:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
