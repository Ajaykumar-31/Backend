import mongoose from "mongoose";

const foodSchema = new mongoose.Schema({
  name: String,
  description: String,
  price: Number,
  category: String,
  image: String,
  isPopular: Boolean,
  rating: Number
});

export default mongoose.model("Food", foodSchema);
