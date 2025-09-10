const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

const connectDB = async () => {
  try {
    console.log(" MongoDB URL:", process.env.MONGODB_URL); // Debug
    await mongoose.connect(process.env.MONGODB_URL, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(" Connected to MongoDB Atlas with Mongoose");
  } catch (error) {
    console.error(" MongoDB connection error:", error);
  }
};
// connected moongo

module.exports = connectDB;
