import { useRef, useState } from "react";
import { View, Image, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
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

import DefaultBanner from "../../../assets/banner-placeholder.png";
import { useNavigation } from "@react-navigation/native";
import { ImageIcon } from "lucide-react-native";
import PlusIcon from "../../../assets/icons/PlusIcon";

export default function OrgProfile() {
  const navigation = useNavigation();

  const previewImageRef = useRef(null);
  const previewBannerRef = useRef(null);

  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const [selectedBanner, setSelectedBanner] = useState(null);
  const [previewBanner, setPreviewBanner] = useState(null);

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

  // Profile picture picker
  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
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
      Alert.alert("Error", "Unable to select image.");
    }
  };

  // Background image picker
  const pickBanner = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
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
      console.error("Banner picker error:", error);
      Alert.alert("Error", "Unable to select background image.");
    }
  };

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
      onConfirm: () => {
        setSelectedImage(previewImageRef.current);
      },
    });
  };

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

  const handleLogout = async () => {
    try {
      await logoutUser();

      showModal("Logged Out", "You have successfully logged out.");
    } catch (error) {
      showModal("Logout Failed", error.message);
      return;
    }
  };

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
        {/* Banner kontiner */}
        <View style={layout.banner}>
          {/* Ba is nner picshur */}
          <Image
            source={
              selectedBanner
                ? { uri: selectedBanner.uri }
                : DefaultBanner
            }
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />

          {/* Frufayl */}
          <View style={layout.profileSection}>
            <Avatar
              name={null}
              image={selectedImage?.uri ?? null}
              size="profile"
            />
          </View>
        </View>

        <View style={[layout.content, layout.stack]}>
          {/* Name and filter tag continer */}
          <View style={layout.columnCenter}>
            <AppText variant="headline" align="center">
              Organization Name
            </AppText>
            <Pill label="Non-Academic" tone="muted" />
          </View>

          {/* Description */}
          <View style={layout.stackInside}>
            <AppText variant="label">About</AppText>
            <AppText variant="caption" style={card.description}>
              Org description goes here.
            </AppText>
          </View>

          {/* Settings and Switch Account */}
          <View style={layout.stack}>
            <View style={[card.base, card.default, layout.stackInside]}>
              <AppText variant="bodySmall">Edit Info</AppText>

              <ActionCard
                title="Edit Profile Picture"
                onPress={editProfile}
              />

              <ActionCard
                title="Edit Background"
                onPress={editBackground}
              />
            </View>

            <View style={[card.base, card.default, layout.stackInside]}>
              <View style={layout.stackInside}>
                <AppText variant="bodySmall">Switch Account</AppText>
                <SwitchCard
                  name="Back to Account" // Replace with user's name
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
        confirmText={modal.confirmText}
        cancelText={modal.cancelText}
        onConfirm={() => {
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

            <AppText variant="caption">
              Image preview only. Nothing will be uploaded or saved.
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
                previewBanner
                  ? { uri: previewBanner.uri }
                  : DefaultBanner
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