
const express = require("express");
const router = express.Router();

const supabase = require("../services/supabaseService");
const {
  generateImageKitAuth,
} = require("../services/imagekitService");

router.post("/auth", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Missing or invalid authorization header.",
      });
    }

    const accessToken = authHeader.split(" ")[1];

    // verify the authenticated supabase user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
    }

    // generate short-lived imagekit upload credentials
    const credentials = generateImageKitAuth();

    return res.status(200).json({
      success: true,
      data: credentials,
    });
  } catch (error) {
    console.error("[IMAGEKIT] Authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate ImageKit authentication.",
    });
  }
});

module.exports = router;
