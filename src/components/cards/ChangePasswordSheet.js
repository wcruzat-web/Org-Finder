
import {
  forwardRef,
  useMemo,
  useRef,
  useState,
  useImperativeHandle,
} from "react";
import { View, Keyboard } from "react-native";

import BottomSheet, {
  BottomSheetView,
  BottomSheetBackdrop,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";

import { AppText, AppInput, AppButton } from "../ui";
import { layout, sheets } from "../../styles/style";

const ChangePasswordSheet = forwardRef(({ onSubmit }, ref) => {
  const sheetRef = useRef(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);

  const snapPoints = useMemo(() => ["60%"], []);

  useImperativeHandle(ref, () => ({
    open: () => sheetRef.current?.snapToIndex(0),
    close: () => {
      Keyboard.dismiss();
      sheetRef.current?.close();
    },
  }));

  const resetFields = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setConfirmPasswordError("");
    setSubmitError("");
  };

  const validateConfirmPassword = (value, password = newPassword) => {
    if (!value) {
      setConfirmPasswordError("");
      return false;
    }

    if (value !== password) {
      setConfirmPasswordError("Passwords do not match.");
      return false;
    }

    setConfirmPasswordError("");
    return true;
  };

  const handleSubmit = async () => {
    setSubmitError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setSubmitError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setSubmitError("Your new password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match.");
      setSubmitError("Please confirm that your passwords match.");
      return;
    }

    if (currentPassword === newPassword) {
      setSubmitError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    try {
      setLoading(true);

      await onSubmit({
        currentPassword,
        newPassword,
      });

      resetFields();
      Keyboard.dismiss();
      sheetRef.current?.close();
    } catch (error) {
      setSubmitError(
        error?.message || "Unable to change your password.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (loading) return;

    Keyboard.dismiss();
    sheetRef.current?.close();
  };

  const handlePasswordChange = (setter, value) => {
    setter(value);
    setSubmitError("");

    if (confirmPassword) {
      validateConfirmPassword(
        value,
        setter === setNewPassword ? value : newPassword,
      );
    }
  };

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose={!loading}
      onChange={(index) => {
        if (index === -1) {
          Keyboard.dismiss();
        }
      }}
      backdropComponent={(props) => (
        <BottomSheetBackdrop
          {...props}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          pressBehavior={loading ? "none" : "close"}
        />
      )}
      handleStyle={sheets.container}
      backgroundStyle={sheets.container}
      handleIndicatorStyle={sheets.handle}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
    >
      <BottomSheetView style={sheets.content}>
        <AppText variant="heading">Change Password</AppText>

        <AppInput
          as={BottomSheetTextInput}
          label="Current Password"
          value={currentPassword}
          onChangeText={(value) =>
            handlePasswordChange(setCurrentPassword, value)
          }
          placeholder="Enter your current password"
          secureTextEntry
        />

        <AppInput
          as={BottomSheetTextInput}
          label="New Password"
          value={newPassword}
          onChangeText={(value) => {
            setNewPassword(value);
            setSubmitError("");

            if (confirmPassword) {
              validateConfirmPassword(confirmPassword, value);
            }
          }}
          placeholder="Enter your new password"
          secureTextEntry
        />

        <AppInput
          as={BottomSheetTextInput}
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            setSubmitError("");
            validateConfirmPassword(value);
          }}
          placeholder="Confirm your new password"
          secureTextEntry
          error={confirmPasswordError}
        />

        {submitError ? (
          <AppText variant="bodySmall" style={{ color: "#D32F2F" }}>
            {submitError}
          </AppText>
        ) : null}

        <View style={layout.buttonContainer}>
          <AppButton
            title="Cancel"
            variant="secondary"
            size="sm"
            fullWidth={false}
            onPress={handleCancel}
            disabled={loading}
          />

          <AppButton
            title={loading ? "Changing..." : "Change Password"}
            size="sm"
            fullWidth={false}
            onPress={handleSubmit}
            disabled={
              loading ||
              !currentPassword ||
              !newPassword ||
              !confirmPassword
            }
          />
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
});

export default ChangePasswordSheet;
