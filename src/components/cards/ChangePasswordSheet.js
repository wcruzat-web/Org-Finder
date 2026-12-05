import {
  forwardRef,
  useMemo,
  useRef,
  useState,
  useImperativeHandle,
} from "react";
import { View, Keyboard, TextInput, Platform } from "react-native";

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
  const [loading, setLoading] = useState(false);

  const snapPoints = useMemo(() => [], []);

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
  };

  const validateConfirmPassword = (value) => {
    if (!value) {
      setConfirmPasswordError("");
      return;
    }

    if (value !== newPassword) {
      setConfirmPasswordError("Passwords do not match.");
    } else {
      setConfirmPasswordError("");
    }
  };

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return;
    }

    if (newPassword !== confirmPassword) {
      return;
    }

    if (newPassword.length < 8) {
      return;
    }

    try {
      setLoading(true);

      await onSubmit?.({
        currentPassword,
        newPassword,
      });

      resetFields();
      Keyboard.dismiss();
      sheetRef.current?.close();
    } catch (error) {
      // Errors are handled by the password form.
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Keyboard.dismiss();
    sheetRef.current?.close();
  };

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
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
          pressBehavior="close"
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
          onChangeText={setCurrentPassword}
          placeholder="Enter your current password"
          secureTextEntry
        />

        <AppInput
          as={BottomSheetTextInput}
          label="New Password"
          value={newPassword}
          onChangeText={(value) => {
            setNewPassword(value);

            if (confirmPassword) {
              setConfirmPasswordError(
                value !== confirmPassword ? "Passwords do not match." : "",
              );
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
            validateConfirmPassword(value);
          }}
          placeholder="Confirm your new password"
          secureTextEntry
          error={confirmPasswordError}
        />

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
              loading || !currentPassword || !newPassword || !confirmPassword
            }
          />
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
});

export default ChangePasswordSheet;
