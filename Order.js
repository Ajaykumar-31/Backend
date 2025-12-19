import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  user: String,        // email or "Guest"
  items: Array,       // cart items
  total: Number,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model("Order", orderSchema);
