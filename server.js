import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import connectDB from "./db.js";
import User from "./User.js";
import Food from "./Food.js";
import Order from "./Order.js";

dotenv.config();
connectDB();

// Seed database with sample food items
const seedDatabase = async () => {
  try {
    const count = await Food.countDocuments();
    if (count === 0) {
      const sampleFoods = [  
        {
           name: 'Margherita Pizza',
          description: 'Classic pizza with tomato sauce, mozzarella, and basil',
          price: 299,
          category: 'Main Course',
          image: 'https://via.placeholder.com/300x200?text=Margherita+Pizza',
          isPopular: true,
          rating: 4.5
        },
        {
          name: 'Chicken Burger',
          description: 'Juicy chicken patty with fresh vegetables and special sauce',
          price: 199,
          category: 'Main Course',
          image: 'https://via.placeholder.com/300x200?text=Chicken+Burger',
          isPopular: true,   
          rating: 4.3
        },
        {
          name: 'Caesar Salad',
          description: 'Fresh romaine lettuce with Caesar dressing, croutons, and parmesan',
          price: 249,
          category: 'Appetizers',
          image: 'https://via.placeholder.com/300x200?text=Caesar+Salad',
          rating: 4.2
        },
        {
          name: 'Pasta Alfredo',
          description: 'Creamy pasta with parmesan cheese and garlic',
          price: 279,
          category: 'Main Course',
          image: 'https://via.placeholder.com/300x200?text=Pasta+Alfredo',
          rating: 4.4
        },
        {
          name: 'Chocolate Brownie',
          description: 'Warm chocolate brownie with vanilla ice cream',
          price: 159,
          category: 'Desserts',
          image: 'https://via.placeholder.com/300x200?text=Chocolate+Brownie',
          rating: 4.7
        },
        {
          name: 'Mojito',
          description: 'Refreshing mint lime mojito',
          price: 199,
          category: 'Drinks',
          image: 'https://via.placeholder.com/300x200?text=Mojito',
          rating: 4.6
        }
      ];
      
      await Food.insertMany(sampleFoods);
      console.log('Database seeded with sample food items');
    }
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

// Call the seed function
seedDatabase();

const app = express();
app.use(cors());
app.use(express.json());

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  
  if (!token) return res.status(401).json({ message: 'No token provided' });

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    req.user = user;
    next();
  });
};

// Verify token endpoint
app.get('/api/verify-token', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, user });
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(500).json({ success: false, message: 'Server error during token verification' });
  }
});

// Routes
app.get("/", (req, res) => {
  res.send("Backend is working");
});

// Signup
app.post("/api/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide all required fields' 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email"
      });
    }

    // Create and save user (password will be hashed by pre-save hook)
    const user = new User({ name, email, password });
    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '1d' }
    );

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: userResponse
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during signup' 
    });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide email and password' 
      });
    }

    // Find user by email
    const user = await User.findOne({ email }).select('+password');
    
    // Check if user exists and password is correct
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });  
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '1d' }
    );

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: userResponse
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during login' 
    });
  }
});


/* ---------- FOOD ---------- */

// Get all foods (Home page)
app.get("/api/foods", async (req, res) => {
  const foods = await Food.find();
  res.json(foods);
});

// Add food (testing / admin)
app.post("/api/foods", async (req, res) => {
  const food = new Food(req.body);
  await food.save();
  res.json({ message: "Food added" });
});

/* ---------- ORDERS ---------- */

// Place order (Checkout)
app.post("/api/orders", async (req, res) => {
  const order = new Order(req.body);
  await order.save();
  res.json({ message: "Order placed successfully" });
});

// View orders (Orders page)
app.get("/api/orders", async (req, res) => {
  const orders = await Order.find();
  res.json(orders);
});

/* ---------- SERVER ---------- */

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
