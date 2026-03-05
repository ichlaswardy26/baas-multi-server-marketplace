"use client";

import { useEffect, useState } from "react";

interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  vendorId: number;
  productId: number;
  status: string;
  paymentMethod: string;
  paymentProofUrl: string | null;
  paymentStatus: string;
  amount: number;
  notes: string | null;
  createdAt: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [actionNotes, setActionNotes] = useState("");

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await fetch("/api/dashboard/orders");
      const data = await response.json();
      setOrders(data.orders || []);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (orderId: number, action: string) => {
    try {
      const response = await fetch("/api/dashboard/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, action, notes: actionNotes }),
      });

      if (response.ok) {
        fetchOrders();
        setSelectedOrder(null);
        setActionNotes("");
      }
    } catch (error) {
      console.error("Error updating order:", error);
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (filter === "all") return true;
    return order.status === filter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-500/20 text-yellow-500";
      case "pending_approval":
        return "bg-orange-500/20 text-orange-500";
      case "approved":
        return "bg-blue-500/20 text-blue-500";
      case "rejected":
        return "bg-red-500/20 text-red-500";
      case "fulfilled":
        return "bg-green-500/20 text-green-500";
      case "cancelled":
        return "bg-gray-500/20 text-gray-500";
      default:
        return "bg-gray-500/20 text-gray-500";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading orders...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">Orders</h1>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
        >
          <option value="all">All Orders</option>
          <option value="pending">Pending</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Order #</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Amount</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Payment</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {filteredOrders.map((order) => (
              <tr key={order.id} className="hover:bg-gray-750">
                <td className="px-6 py-4 text-white font-mono text-sm">{order.orderNumber}</td>
                <td className="px-6 py-4 text-white">${order.amount.toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(order.status)}`}>
                    {order.status.replace("_", " ")}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(order.paymentStatus)}`}>
                    {order.paymentStatus}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-400 text-sm">
                  {new Date(order.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4">
                  <button
                    onClick={() => setSelectedOrder(order)}
                    className="text-indigo-400 hover:text-indigo-300 text-sm"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredOrders.length === 0 && (
          <div className="p-8 text-center text-gray-400">No orders found</div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-bold text-white">Order Details</h2>
              <p className="text-gray-400 text-sm mt-1">{selectedOrder.orderNumber}</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-400 text-sm">Status</p>
                  <p className="text-white capitalize">{selectedOrder.status.replace("_", " ")}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Payment Status</p>
                  <p className="text-white capitalize">{selectedOrder.paymentStatus}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Amount</p>
                  <p className="text-white">${selectedOrder.amount.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Payment Method</p>
                  <p className="text-white capitalize">{selectedOrder.paymentMethod}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Created</p>
                  <p className="text-white">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
                </div>
              </div>

              {selectedOrder.paymentProofUrl && (
                <div>
                  <p className="text-gray-400 text-sm mb-2">Payment Proof</p>
                  <a
                    href={selectedOrder.paymentProofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-400 hover:text-indigo-300 text-sm"
                  >
                    View Payment Proof →
                  </a>
                </div>
              )}

              {selectedOrder.notes && (
                <div>
                  <p className="text-gray-400 text-sm">Notes</p>
                  <p className="text-white">{selectedOrder.notes}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-700">
                <p className="text-gray-400 text-sm mb-2">Actions</p>
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.status === "pending_approval" && (
                    <>
                      <button
                        onClick={() => handleAction(selectedOrder.id, "approve")}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm"
                      >
                        Approve Payment
                      </button>
                      <button
                        onClick={() => handleAction(selectedOrder.id, "reject")}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-sm"
                      >
                        Reject Payment
                      </button>
                    </>
                  )}
                  {selectedOrder.paymentStatus === "approved" && selectedOrder.status !== "fulfilled" && (
                    <button
                      onClick={() => handleAction(selectedOrder.id, "fulfill")}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm"
                    >
                      Fulfill Order
                    </button>
                  )}
                  {selectedOrder.status !== "fulfilled" && selectedOrder.status !== "cancelled" && (
                    <button
                      onClick={() => handleAction(selectedOrder.id, "cancel")}
                      className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded text-sm"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-700">
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-full py-2 bg-gray-700 hover:bg-gray-600 text-white rounded"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
