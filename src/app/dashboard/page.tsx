import { getDashboardStats, getTopProducts, getAllSettings } from "@/lib/marketplace";

export default async function DashboardPage() {
  const stats = await getDashboardStats();
  const topProducts = await getTopProducts(undefined, 5);
  const settings = await getAllSettings();

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-8">Dashboard Overview</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Total Orders</p>
          <p className="text-3xl font-bold text-white mt-2">{stats.totalOrders}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Pending Orders</p>
          <p className="text-3xl font-bold text-yellow-500 mt-2">{stats.pendingOrders}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Completed Orders</p>
          <p className="text-3xl font-bold text-green-500 mt-2">{stats.fulfilledOrders}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Total Revenue</p>
          <p className="text-3xl font-bold text-indigo-500 mt-2">${stats.totalRevenue.toFixed(2)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-4">Top Selling Products</h2>
          {topProducts.length > 0 ? (
            <div className="space-y-3">
              {topProducts.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-center justify-between py-2 border-b border-gray-700 last:border-0"
                >
                  <div>
                    <p className="text-white font-medium">{item.product.name}</p>
                    <p className="text-sm text-gray-400">${item.product.price.toFixed(2)}</p>
                  </div>
                  <span className="text-indigo-400 font-medium">{item.orderCount} orders</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400">No orders yet</p>
          )}
        </div>

        {/* Quick Stats */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-4">Quick Stats</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Active Products</span>
              <span className="text-white font-medium">{stats.totalProducts}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Registered Vendors</span>
              <span className="text-white font-medium">{stats.totalVendors}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Bot Status</span>
              <span className="text-green-400 font-medium">Active</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Payment Method</span>
              <span className="text-white font-medium">Manual</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bot Settings Preview */}
      <div className="mt-6 bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4">Bot Configuration</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {settings.slice(0, 4).map((setting) => (
            <div key={setting.id} className="text-sm">
              <span className="text-gray-400">{setting.key}:</span>
              <span className="text-white ml-2">{setting.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
