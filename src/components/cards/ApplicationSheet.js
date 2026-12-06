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

const ApplicationSheet = forwardRef(({ onSubmit }, ref) => {
  const sheetRef = useRef(null);
  const [message, setMessage] = useState("");

  // dismiss the keyboard first, then force the sheet closed so the
  // "restore" keyboard behavior can't reopen it
  const closeSheet = () => {
    Keyboard.dismiss();
    setTimeout(() => sheetRef.current?.forceClose(), 100);
  };

  useImperativeHandle(ref, () => ({
    open: () => sheetRef.current?.snapToIndex(0),
    close: closeSheet,
  }));

  const handleSubmit = async () => {
    if (!message.trim()) return;

    try {
      await onSubmit?.(message.trim());

      setMessage("");
      closeSheet();
    } catch (error) {
      console.error("application submission failed:", error);
    }
  };

  const handleCancel = () => {
    closeSheet();
  };

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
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
        <AppText variant="heading">Apply for Membership</AppText>

        <AppInput
          as={BottomSheetTextInput}
          label="Why would you like to join our organization?"
          value={message}
          onChangeText={setMessage}
          placeholder="Please state your reason for applying"
          multiline
          textAlignVertical="top"
          inputStyle={{ minHeight: 72 }}
        />

        <View style={layout.buttonContainer}>
          <AppButton
            title="Cancel"
            variant="secondary"
            size="sm"
            fullWidth={false}
            onPress={handleCancel}
          />

          <AppButton
            title="Submit Application"
            size="sm"
            fullWidth={false}
            onPress={handleSubmit}
            disabled={!message.trim()}
          />
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
});

export default ApplicationSheet;