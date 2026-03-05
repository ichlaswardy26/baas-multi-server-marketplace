import { NextRequest, NextResponse } from "next/server";
import { getAllOrders, getOrdersByVendor, fulfillOrder, rejectOrder, cancelOrder, updateOrderStatus, updatePaymentStatus } from "@/lib/marketplace";
import { getSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request.cookies.get("dashboard_session")?.value || "");
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let orders;
    if (session.role === "admin") {
      orders = await getAllOrders();
    } else if (session.vendorId) {
      orders = await getOrdersByVendor(session.vendorId);
    } else {
      return NextResponse.json({ error: "No vendor associated" }, { status: 403 });
    }

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Error fetching orders:", error);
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
    const { orderId, action, notes } = body;

    if (!orderId || !action) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    switch (action) {
      case "approve":
        await updatePaymentStatus(orderId, "approved");
        await updateOrderStatus(orderId, "approved");
        break;
      case "reject":
        await updatePaymentStatus(orderId, "rejected");
        await rejectOrder(orderId, notes);
        break;
      case "fulfill":
        await fulfillOrder(orderId);
        break;
      case "cancel":
        await cancelOrder(orderId, notes);
        break;
      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating order:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
