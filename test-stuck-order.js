const axios = require("axios");
const API_BASE = "http://localhost:3001";
const orderId = "6afb07d42d869114c2587b2e";

console.log(`Testing stuck order: ${orderId}`);

axios.get(`${API_BASE}/api/orders`)
  .then(res => {
    const order = res.data.data.find(o => o._id === orderId || o.id === orderId);
    if (!order) {
      console.log(`Order ${orderId} not found in database (may have been deleted)`);
      return;
    }
    console.log(`Found order: ${order.orderNumber}, status: ${order.status}, kitchen: ${order.assignedKitchen}`);
    
    // Try updating its status
    return axios.put(`${API_BASE}/api/orders/${orderId}`, { status: "preparing" })
      .then(() => {
        console.log("✅ Successfully updated order status to preparing");
        return axios.get(`${API_BASE}/api/orders`);
      })
      .then(res => {
        const updated = res.data.data.find(o => o._id === orderId || o.id === orderId);
        console.log(`Verified: status is now ${updated.status}`);
      });
  })
  .catch(err => {
    console.error("Error:", err.response ? err.response.data : err.message);
  });
