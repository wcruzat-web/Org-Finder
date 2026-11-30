
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// existing recommendation route
const recommendations = require("./routes/recommendationRoutes");

// imagekit route
const imagekit = require("./routes/imagekitRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "OrgFinder API is running",
  });
});

// existing ai recommendations
app.use("/api/recommendations", recommendations);

// imagekit authentication
app.use("/api/imagekit", imagekit);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
