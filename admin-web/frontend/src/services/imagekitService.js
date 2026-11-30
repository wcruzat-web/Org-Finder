
import { apiRequest } from "./api";
import supabase from "../lib/supabase";

//* get the logged-in admin access token
const getAccessToken = async () => {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw error;

  if (!session) {
    throw new Error("No active session. Please log in again.");
  }

  return session.access_token;
};

//* upload organization profile image to imagekit
export const uploadOrganizationImage = async (file) => {
  if (!file) {
    throw new Error("Please select an image.");
  }

  const token = await getAccessToken();

  //* request imagekit authentication from the admin backend
  const authResponse = await apiRequest(
    "/imagekit/auth",
    {
      method: "POST",
    },
    token
  );

  const { token: imagekitToken, expire, signature, publicKey } =
    authResponse.data;

  //* prepare imagekit upload request
  const formData = new FormData();

  formData.append("file", file);
  formData.append("fileName", file.name);
  formData.append("publicKey", publicKey);
  formData.append("token", imagekitToken);
  formData.append("expire", expire);
  formData.append("signature", signature);

  //* upload image directly to imagekit
  const response = await fetch(
    "https://upload.imagekit.io/api/v1/files/upload",
    {
      method: "POST",
      body: formData,
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Failed to upload organization image."
    );
  }

  return result.url;
};
