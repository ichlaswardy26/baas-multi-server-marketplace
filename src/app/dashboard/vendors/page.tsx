"use client";

import { useEffect, useState } from "react";

interface Vendor {
  id: number;
  discordId: string;
  username: string;
  email: string | null;
  shopName: string;
  shopDescription: string | null;
  isApproved: boolean;
  createdAt: string;
}

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    discordId: "",
    username: "",
    email: "",
    shopName: "",
    shopDescription: "",
    createDashboardAccount: false,
    dashboardPassword: "",
  });

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      const response = await fetch("/api/dashboard/vendors");
      const data = await response.json();
      setVendors(data.vendors || []);
    } catch (error) {
      console.error("Error fetching vendors:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch("/api/dashboard/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        fetchVendors();
        setShowModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Error creating vendor:", error);
    }
  };

  const handleAction = async (vendorId: number, action: string) => {
    try {
      const response = await fetch("/api/dashboard/vendors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorId, action }),
      });

      if (response.ok) {
        fetchVendors();
      }
    } catch (error) {
      console.error("Error updating vendor:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      discordId: "",
      username: "",
      email: "",
      shopName: "",
      shopDescription: "",
      createDashboardAccount: false,
      dashboardPassword: "",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading vendors...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">Vendors</h1>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
        >
          Add Vendor
        </button>
      </div>

      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Shop Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Username</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Joined</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {vendors.map((vendor) => (
              <tr key={vendor.id} className="hover:bg-gray-750">
                <td className="px-6 py-4 text-white font-medium">{vendor.shopName}</td>
                <td className="px-6 py-4 text-gray-300">{vendor.username}</td>
                <td className="px-6 py-4 text-gray-400">{vendor.email || "-"}</td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      vendor.isApproved
                        ? "bg-green-500/20 text-green-500"
                        : "bg-yellow-500/20 text-yellow-500"
                    }`}
                  >
                    {vendor.isApproved ? "Approved" : "Pending"}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-400 text-sm">
                  {new Date(vendor.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4">
                  {!vendor.isApproved && (
                    <button
                      onClick={() => handleAction(vendor.id, "approve")}
                      className="text-green-400 hover:text-green-300 text-sm mr-3"
                    >
                      Approve
                    </button>
                  )}
                  <button
                    onClick={() => handleAction(vendor.id, "update")}
                    className="text-indigo-400 hover:text-indigo-300 text-sm"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {vendors.length === 0 && (
          <div className="p-8 text-center text-gray-400">No vendors yet</div>
        )}
      </div>

      {/* Add Vendor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-gray-800 rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-bold text-white">Add New Vendor</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Discord ID</label>
                  <input
                    type="text"
                    value={formData.discordId}
                    onChange={(e) => setFormData({ ...formData, discordId: e.target.value })}
                    required
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Username</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    required
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Shop Name</label>
                <input
                  type="text"
                  value={formData.shopName}
                  onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
                  required
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Shop Description</label>
                <textarea
                  value={formData.shopDescription}
                  onChange={(e) => setFormData({ ...formData, shopDescription: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                />
              </div>
              <div className="border-t border-gray-700 pt-4">
                <label className="flex items-center text-gray-300">
                  <input
                    type="checkbox"
                    checked={formData.createDashboardAccount}
                    onChange={(e) => setFormData({ ...formData, createDashboardAccount: e.target.checked })}
                    className="mr-2"
                  />
                  Create Dashboard Account
                </label>
              </div>
              {formData.createDashboardAccount && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Dashboard Password</label>
                  <input
                    type="password"
                    value={formData.dashboardPassword}
                    onChange={(e) => setFormData({ ...formData, dashboardPassword: e.target.value })}
                    required={formData.createDashboardAccount}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                  />
                </div>
              )}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded"
                >
                  Create Vendor
                </button>
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
                  className="flex-1 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
