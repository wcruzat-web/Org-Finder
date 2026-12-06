import { useState, useEffect, useRef } from "react";
import { View, Image, ActivityIndicator } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { useNavigation } from "@react-navigation/native";
import supabase from "../../library/supabase";
import { changePassword } from "../../library/services/authService";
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
import ChangePasswordSheet from "../components/cards/ChangePasswordSheet";

const BACKEND_URL = "https://org-finder-backend.onrender.com";

// polling interval: one second
const POLLING_INTERVAL = 1000;

export default function ProfileScreen() {
  const changePasswordRef = useRef(null);
  const [profile, setProfile] = useState({
    full_name: "",
    course: "",
    profile_image_url: null,
  });

  const [officerOrganizations, setOfficerOrganizations] = useState([]);
  const [organizationError, setOrganizationError] = useState(null);
  const [loadingOrganizations, setLoadingOrganizations] = useState(true);

  const previewImageRef = useRef(null);
  const previewBannerRef = useRef(null);

  // prevents multiple polling requests from running simultaneously
  const pollingRef = useRef(false);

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

  const handleChangePassword = async (credentials) => {
    await changePassword(credentials);

    showModal("Success", "Your password has been changed successfully.");
  };

  const closeModal = () => {
    setModal((prev) => ({ ...prev, visible: false }));
  };

  // upload profile picture to imagekit and save its url in supabase
  const uploadProfileImage = async (image) => {
    if (!image?.uri) {
      throw new Error("Please select an image first.");
    }

    if (!BACKEND_URL) {
      throw new Error(
        "The backend URL is missing. Set EXPO_PUBLIC_BACKEND_URL in your Expo environment.",
      );
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session?.access_token || !session.user) {
      throw new Error("Your session has expired. Please log in again.");
    }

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
      `profile-${Date.now()}.${image.mimeType?.split("/")[1] || "jpg"}`;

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

    // save the uploaded image url to the authenticated user's account
    const { error: updateError } = await supabase
      .from("accounts")
      .update({
        profile_image_url: uploadResult.url,
        updated_at: new Date().toISOString(),
      })
      .eq("auth_user_id", session.user.id);

    if (updateError) throw updateError;

    // immediately update the local profile after a successful upload
    setProfile((currentProfile) => ({
      ...currentProfile,
      profile_image_url: uploadResult.url,
    }));

    setSelectedImage({ uri: uploadResult.url });

    return uploadResult.url;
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
          imageToUpload.uri === profile.profile_image_url
        ) {
          showModal(
            "No New Image",
            "Please select a new profile picture first.",
          );
          return;
        }

        try {
          await uploadProfileImage(imageToUpload);
          showModal("Success", "Your profile picture has been updated.");
        } catch (error) {
          showModal(
            "Upload Failed",
            error.message || "Unable to update your profile picture.",
          );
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

  // fetch profile information and officer organizations
  const fetchOfficerOrganizations = async ({ silent = false } = {}) => {
    // skip this request if another fetch is still running
    if (pollingRef.current) return;

    pollingRef.current = true;

    // only show the loading indicator during the initial fetch
    if (!silent) {
      setLoadingOrganizations(true);
      setOrganizationError(null);
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("No authenticated user found.");

      // fetch the latest account information
      const { data: account, error: accountError } = await supabase
        .from("accounts")
        .select("id, auth_user_id, full_name, course, profile_image_url")
        .eq("auth_user_id", user.id)
        .single();

      if (accountError) throw accountError;

      // update profile information silently
      setProfile({
        full_name: account.full_name || "",
        course: account.course || "",
        profile_image_url: account.profile_image_url || null,
      });

      setSelectedImage(
        account.profile_image_url ? { uri: account.profile_image_url } : null,
      );

      // retrieve the active semester
      const { data: semesterId, error: semesterError } = await supabase.rpc(
        "get_active_semester_id",
      );

      if (semesterError) throw semesterError;

      if (!semesterId) {
        setOfficerOrganizations([]);
        return;
      }

      // fetch the latest officer memberships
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
      description,
      profile_image_url
    )
  `,
        )
        .eq("student_id", account.id)
        .eq("semester_id", semesterId)
        .eq("role", "officer")
        .is("left_at", null);

      console.log("membership error:", membershipError);
      console.log("membership data:", JSON.stringify(memberships, null, 2));

      if (membershipError) throw membershipError;

      // update the organization list without interrupting the user
      setOfficerOrganizations(
        (memberships || [])
          .map((membership) => membership.organizations)
          .filter(Boolean),
      );
    } catch (error) {
      // only display an error during the initial fetch
      if (!silent) {
        setOrganizationError(
          error.message ||
            "An error occurred while fetching profile information.",
        );
      }
    } finally {
      // stop the loading indicator after the initial fetch
      if (!silent) {
        setLoadingOrganizations(false);
      }

      // allow the next polling request
      pollingRef.current = false;
    }
  };

  // start initial fetch and continuous silent polling
  useEffect(() => {
    console.log("PROFILE SCREEN MOUNTED");

    // fetch the latest data when the screen first opens
    fetchOfficerOrganizations();

    // refresh profile and organization data every second
    const pollingInterval = setInterval(() => {
      fetchOfficerOrganizations({ silent: true });
    }, POLLING_INTERVAL);

    // stop polling when the screen unmounts
    return () => {
      clearInterval(pollingInterval);
      console.log("PROFILE SCREEN UNMOUNTED");
    };
  }, []);

  const navigation = useNavigation();

  // log out the authenticated user
  const handleLogout = async () => {
    try {
      await logoutUser();

      showModal("Logged Out", "You have successfully logged out.");
    } catch (error) {
      showModal("Logout Failed", error.message);
      return;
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
      <TabScroll useNavPadding={false}>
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
              name={null}
              image={profile.profile_image_url}
              size="profile"
            />
          </View>
        </View>

        <View style={[layout.content, layout.stack]}>
          {/* name and course */}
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

          {/* additional information */}
          <View style={layout.stack}>
            <View style={[card.base, card.default, layout.stackInside]}>
              <AppText variant="bodySmall">Edit Info</AppText>

              <ActionCard title="Edit Profile Picture" onPress={editProfile} />

              <ActionCard title="Edit Background" onPress={editBackground} />

              <ActionCard
                title="Change Password"
                onPress={() => changePasswordRef?.current?.open()}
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
                      profile={org.profile_image_url}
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
              Your profile picture will be uploaded and saved when you confirm.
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
      <ChangePasswordSheet
        ref={changePasswordRef}
        onSubmit={handleChangePassword}
      />
    </>
  );
}
