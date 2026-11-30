import { useState, useEffect, useRef } from "react";
import { View, Image, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import supabase from "../../library/supabase";
import {
  AppText,
  AppButton,
  AppModal,
  TabScroll,
  Avatar,
  Pill,
} from "../components/ui";
import { layout, card } from "../styles/style";
import DefaultBanner from "../../assets/banner-placeholder.png";
import { logoutUser } from "../../library/services/authService";
import { SwitchCard, ActionCard } from "../components/cards";
import { ImageIcon } from "lucide-react-native";
import PlusIcon from "../../assets/icons/PlusIcon";

export default function ProfileScreen() {
  const [profile, setProfile] = useState({
    full_name: "",
    course: "",
  });

  const [officerOrganizations, setOfficerOrganizations] = useState([]);
  const [organizationError, setOrganizationError] = useState(null);
  const [loadingOrganizations, setLoadingOrganizations] = useState(true);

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

  const fetchOfficerOrganizations = async () => {
    try {
      setLoadingOrganizations(true);
      setOrganizationError(null);

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("No authenticated user found.");

      const { data: account, error: accountError } = await supabase
        .from("accounts")
        .select("id, auth_user_id, full_name, course")
        .eq("auth_user_id", user.id)
        .single();

      if (accountError) throw accountError;

      setProfile({
        full_name: account.full_name || "",
        course: account.course || "",
      });

      console.log("[PROFILE] PROFILE:", {
        full_name: account.full_name,
        course: account.course,
      });

      const { data: semesterId, error: semesterError } = await supabase.rpc(
        "get_active_semester_id",
      );

      if (semesterError) throw semesterError;

      if (!semesterId) {
        setOfficerOrganizations([]);
        return;
      }

      const { data: memberships, error: membershipError } = await supabase
        .from("organization_members")
        .select(
          `
          id,
          student_id,
          organization_id,
          semester_id,
          role,
          left_at,
          organizations!organization_members_organization_id_fkey (
            id,
            name,
            category,
            description
          )
        `,
        )
        .eq("student_id", account.id)
        .eq("semester_id", semesterId)
        .eq("role", "officer")
        .is("left_at", null);

      console.log("[PROFILE] MEMBERSHIPS:", memberships);
      console.log("[PROFILE] MEMBERSHIP ERROR:", membershipError);

      if (membershipError) throw membershipError;

      setOfficerOrganizations(
        (memberships || [])
          .map((membership) => membership.organizations)
          .filter(Boolean),
      );

      console.log("[PROFILE] FETCH COMPLETED");
    } catch (error) {
      console.error("[PROFILE] FETCH ERROR:", error);

      setOrganizationError(
        error.message ||
          "An error occurred while fetching profile information.",
      );
    } finally {
      setLoadingOrganizations(false);
      console.log("[PROFILE] LOADING FINISHED");
    }
  };

  useEffect(() => {
    console.log("PROFILE SCREEN MOUNTED");
    fetchOfficerOrganizations();
  }, []);

  const navigation = useNavigation();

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
      <TabScroll useNavPadding={false}>
        {/* Banner */}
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
              name={null}
              image={selectedImage?.uri ?? null}
              size="profile"
            />
          </View>
        </View>

        <View style={[layout.content, layout.stack]}>
          {/* Name and course */}
          <View style={layout.columnCenter}>
            <AppText variant="headline" align="center">
              {profile.full_name || "Student Name"}
            </AppText>

            {profile.course ? (
              <Pill label={profile.course} tone="muted" dot />
            ) : (
              <AppText variant="tag">Course not available</AppText>
            )}
          </View>

          {/* Additional information */}
          <View style={layout.stack}>
            <View style={[card.base, card.default, layout.stackInside]}>
              <AppText variant="bodySmall">Edit Info</AppText>
              <ActionCard title="Edit Profile Picture" onPress={editProfile} />

              <ActionCard title="Edit Background" onPress={editBackground} />

              <ActionCard
                title="Change Password"
                onPress={console.log("change password pressed.")}
              />
            </View>

            {loadingOrganizations ? (
              <ActivityIndicator />
            ) : organizationError ? (
              <AppText variant="bodySmall">{organizationError}</AppText>
            ) : officerOrganizations.length === 0 ? null : (
              <View style={[card.base, card.default, layout.stackInside]}>
                <View style={layout.stackInside}>
                  <AppText variant="bodySmall">Switch Account</AppText>
                  {officerOrganizations.map((org) => (
                    <SwitchCard
                      key={org.id}
                      name={org.name}
                      onPress={() =>
                        navigation.navigate("OrgView", {
                          organization: org,
                        })
                      }
                    />
                  ))}
                </View>
              </View>
            )}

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
