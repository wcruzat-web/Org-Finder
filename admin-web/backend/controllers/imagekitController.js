import { generateImageKitAuth } from "../services/imagekitService.js";

export const getImageKitAuth = async (req, res) => {
  try {
    const credentials = generateImageKitAuth();

    return res.status(200).json({
      success: true,
      data: credentials,
    });
  } catch (error) {
    console.error("imagekit authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate ImageKit authentication.",
    });
  }
};