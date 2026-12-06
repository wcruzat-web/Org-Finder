import { useRef, useState, useEffect } from "react";
import { View, Image, ActivityIndicator } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import {
  TabScroll,
  AppText,
  Avatar,
  AppButton,
  Pill,
  AppModal,
} from "../../components/ui";
import { SwitchCard, ActionCard } from "../../components/cards";
import { layout, card } from "../../styles/style";
import { logoutUser } from "../../../library/services/authService";
import supabase from "../../../library/supabase";

import DefaultBanner from "../../../assets/banner-placeholder.png";
import { useNavigation } from "@react-navigation/native";
import { ImageIcon } from "lucide-react-native";
import PlusIcon from "../../../assets/icons/PlusIcon";

const BACKEND_URL = "https://org-finder-backend.onrender.com";

export default function OrgProfile({ organization, loadingOrganization }) {
  const navigation = useNavigation();

  const previewImageRef = useRef(null);
  const previewBannerRef = useRef(null);

  const [organizationProfileImage, setOrganizationProfileImage] =
    useState(null);

  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const [selectedBanner, setSelectedBanner] = useState(null);
  const [previewBanner, setPreviewBanner] = useState(null);

  const [uploadingImage, setUploadingImage] = useState(false);

  const [modal, setModal] = useState({
    visible: false,
    title: "",
    message: "",
    children: null,
    type: "alert",
    confirmText: "OK",
    cancelText: "Cancel",
    onConfirm: null,
  });

  // synchronize the displayed image with the organization data
  useEffect(() => {
    const imageUrl = organization?.profile_image_url || null;

    setSelectedImage(imageUrl ? { uri: imageUrl } : null);
  }, [organization?.profile_image_url]);

  useEffect(() => {
    const testFetch = async () => {
      const { data, error } = await supabase
        .from("organizations")
        .select("id, name, profile_image_url")
        .eq("id", organization?.id)
        .maybeSingle();

      console.log("Organization fetch data:", data);
      console.log("Organization fetch error:", error);
    };

    if (organization?.id) {
      testFetch();
    }
  }, [organization?.id]);

  const showModal = (title, message, options = {}) => {
    setModal({
      visible: true,
      title,
      message,
      children: options.children ?? null,
      type: options.type || "alert",
      confirmText: options.confirmText || "OK",
      cancelText: options.cancelText || "Cancel",
      onConfirm: options.onConfirm || null,
    });
  };

  const closeModal = () => {
    setModal((prev) => ({ ...prev, visible: false }));
  };

  // upload organization profile picture to imagekit and save its url in supabase
  const uploadProfileImage = async (image) => {
    if (!organization?.id) {
      throw new Error("No organization selected.");
    }

    if (!image?.uri) {
      throw new Error("Please select an image first.");
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session?.access_token || !session.user) {
      throw new Error("Your session has expired. Please log in again.");
    }

    // request imagekit authentication from the existing backend
    const authResponse = await fetch(
      `${BACKEND_URL.replace(/\/$/, "")}/api/imagekit/auth`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
      },
    );

    const authText = await authResponse.text();

    let authResult;

    try {
      authResult = JSON.parse(authText);
    } catch {
      throw new Error(
        `Render returned an invalid response (${authResponse.status}): ${authText.slice(0, 300)}`,
      );
    }

    if (!authResponse.ok || !authResult.success) {
      throw new Error(
        authResult.message || "Unable to authenticate the image upload.",
      );
    }

    const { token, expire, signature, publicKey } = authResult.data || {};

    if (!token || !expire || !signature || !publicKey) {
      throw new Error("The backend returned incomplete ImageKit credentials.");
    }

    const fileName =
      image.fileName ||
      `organization-${organization.id}-${Date.now()}.${image.mimeType?.split("/")[1] || "jpg"}`;

    const mimeType = image.mimeType || "image/jpeg";

    // read the selected image as base64
    const base64Image = await FileSystem.readAsStringAsync(image.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    if (!base64Image) {
      throw new Error("Unable to read the selected image.");
    }

    // prepare imagekit upload form data
    const formData = new FormData();

    formData.append("file", `data:${mimeType};base64,${base64Image}`);
    formData.append("fileName", fileName);
    formData.append("publicKey", publicKey);
    formData.append("token", token);
    formData.append("expire", String(expire));
    formData.append("signature", signature);
    formData.append("folder", "/orgfinder/profiles");

    // upload image to imagekit
    const uploadResponse = await fetch(
      "https://upload.imagekit.io/api/v1/files/upload",
      {
        method: "POST",
        body: formData,
      },
    );

    const uploadText = await uploadResponse.text();

    let uploadResult;

    try {
      uploadResult = JSON.parse(uploadText);
    } catch {
      throw new Error(
        `ImageKit returned an invalid response (${uploadResponse.status}): ${uploadText.slice(0, 300)}`,
      );
    }

    if (!uploadResponse.ok || !uploadResult.url) {
      throw new Error(
        uploadResult.message || "ImageKit was unable to upload the image.",
      );
    }

    // save the uploaded image url to the selected organization
    const { data: updatedOrganization, error: updateError } = await supabase
      .from("organizations")
      .update({
        profile_image_url: uploadResult.url,
      })
      .eq("id", organization.id)
      .select("id, name, category, description, profile_image_url")
      .single();

    if (updateError) throw updateError;

    // immediately update the displayed profile image
    const imageUrl = updatedOrganization.profile_image_url;

    setSelectedImage({ uri: imageUrl });
    setOrganizationProfileImage(imageUrl);

    return updatedOrganization.profile_image_url;
  };

  // profile picture picker
  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        showModal(
          "Permission Required",
          "Please allow gallery access to select an image.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        previewImageRef.current = result.assets[0];
        setPreviewImage(result.assets[0]);
      }
    } catch (error) {
      console.error("Image picker error:", error);
      showModal("Error", "Unable to select image.");
    }
  };

  // background image picker
  const pickBanner = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        showModal(
          "Permission Required",
          "Please allow gallery access to select an image.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled) {
        previewBannerRef.current = result.assets[0];
        setPreviewBanner(result.assets[0]);
      }
    } catch (error) {
      console.error("Image picker error:", error);
      showModal("Error", "Unable to select background image.");
    }
  };

  // open the profile picture editor
  const editProfile = () => {
    previewImageRef.current = selectedImage;
    setPreviewImage(selectedImage);

    setModal({
      visible: true,
      title: "Change Profile Picture",
      message: "",
      children: null,
      type: "confirmCancel",
      confirmText: "Confirm",
      cancelText: "Cancel",
      onConfirm: async () => {
        const imageToUpload = previewImageRef.current;

        if (
          !imageToUpload?.uri ||
          imageToUpload.uri === organization?.profile_image_url
        ) {
          showModal(
            "No New Image",
            "Please select a new profile picture first.",
          );
          return;
        }

        try {
          setUploadingImage(true);

          await uploadProfileImage(imageToUpload);

          showModal(
            "Success",
            "Organization profile picture has been updated.",
          );
        } catch (error) {
          console.error("organization image upload error:", error);

          showModal(
            "Upload Failed",
            error.message ||
              "Unable to update the organization profile picture.",
          );
        } finally {
          setUploadingImage(false);
        }
      },
    });
  };

  // open the background editor
  const editBackground = () => {
    previewBannerRef.current = selectedBanner;
    setPreviewBanner(selectedBanner);

    setModal({
      visible: true,
      title: "Change Background",
      message: "",
      children: null,
      type: "confirmCancel",
      confirmText: "Confirm",
      cancelText: "Cancel",
      onConfirm: () => {
        setSelectedBanner(previewBannerRef.current);
      },
    });
  };

  // log out the authenticated user
  const handleLogout = async () => {
    try {
      await logoutUser();

      showModal("Logged Out", "You have successfully logged out.");
    } catch (error) {
      showModal("Logout Failed", error.message);
    }
  };

  // show the logout confirmation modal
  const confirmLogout = () => {
    showModal("Menu", "Log out of OrgFinder?", {
      type: "confirmCancel",
      confirmText: "Log out",
      cancelText: "Cancel",
      onConfirm: handleLogout,
    });
  };

  return (
    <>
      <TabScroll contentStyle={layout.screen} useNavPadding={false}>
        {/* banner */}
        <View style={layout.banner}>
          <Image
            source={
              selectedBanner ? { uri: selectedBanner.uri } : DefaultBanner
            }
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />

          <View style={layout.profileSection}>
            <Avatar
              name={organization?.name || null}
              image={selectedImage?.uri ?? null}
              size="profile"
            />
          </View>
        </View>

        <View style={[layout.content, layout.stack]}>
          {/* organization name and category */}
          <View style={layout.columnCenter}>
            <AppText variant="headline" align="center">
              {loadingOrganization
                ? "Loading organization..."
                : organization?.name || "Organization Name"}
            </AppText>

            <Pill
              label={organization?.category || "Category unavailable"}
              tone="muted"
            />
          </View>

          {/* organization description */}
          <View style={layout.stackInside}>
            <AppText variant="label">About</AppText>
            <AppText variant="caption" style={card.description}>
              {organization?.description || "No description available."}
            </AppText>
          </View>

          {/* settings and switch account */}
          <View style={layout.stack}>
            <View style={[card.base, card.default, layout.stackInside]}>
              <AppText variant="bodySmall">Edit Info</AppText>

              <ActionCard title="Edit Profile Picture" onPress={editProfile} />

              <ActionCard title="Edit Background" onPress={editBackground} />
            </View>

            <View style={[card.base, card.default, layout.stackInside]}>
              <View style={layout.stackInside}>
                <AppText variant="bodySmall">Switch Account</AppText>
                <SwitchCard
                  name="Back to Account"
                  onPress={() => navigation.navigate("MainTabs")}
                />
              </View>
            </View>

            <AppButton title="Log Out" onPress={confirmLogout} />
          </View>
        </View>
      </TabScroll>

      <AppModal
        visible={modal.visible}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        confirmText={uploadingImage ? "Uploading..." : modal.confirmText}
        cancelText={modal.cancelText}
        onConfirm={() => {
          if (uploadingImage) return;

          const callback = modal.onConfirm;
          closeModal();
          callback?.();
        }}
        onCancel={closeModal}
        onClose={closeModal}
      >
        {modal.title === "Change Profile Picture" ? (
          <View
            style={{
              alignItems: "center",
              gap: 16,
              width: "100%",
            }}
          >
            {previewImage ? (
              <Image
                source={{ uri: previewImage.uri }}
                style={{
                  width: 160,
                  height: 160,
                  borderRadius: 80,
                }}
                resizeMode="cover"
              />
            ) : (
              <View
                style={{
                  width: 160,
                  height: 160,
                  borderRadius: 80,
                  backgroundColor: "#EAEAEA",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <ImageIcon size={48} color="#888888" />
                <AppText variant="caption">No image selected</AppText>
              </View>
            )}

            <ActionCard
              title={previewImage ? "Change Image" : "Upload Image"}
              icon={<PlusIcon />}
              variant="filled"
              showChevron={false}
              onPress={pickImage}
            />

            {uploadingImage && <ActivityIndicator />}

            <AppText variant="caption">
              Your organization profile picture will be uploaded to ImageKit and
              saved when you confirm.
            </AppText>
          </View>
        ) : modal.title === "Change Background" ? (
          <View
            style={{
              alignItems: "center",
              gap: 16,
              width: "100%",
            }}
          >
            <Image
              source={
                previewBanner ? { uri: previewBanner.uri } : DefaultBanner
              }
              style={{
                width: "100%",
                height: 160,
                borderRadius: 12,
              }}
              resizeMode="cover"
            />

            <ActionCard
              title={previewBanner ? "Change Image" : "Upload Image"}
              icon={<PlusIcon />}
              variant="filled"
              showChevron={false}
              onPress={pickBanner}
            />

            <AppText variant="caption">
              Image preview only. Nothing will be uploaded or saved.
            </AppText>
          </View>
        ) : (
          modal.children
        )}
      </AppModal>
    </>
  );
}
