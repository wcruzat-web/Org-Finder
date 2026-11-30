import { Pressable, View } from "react-native";
import { ChevronRight, Users } from "lucide-react-native";

import { AppButton, AppText, Avatar, Pill } from "../ui";
import HalftoneCorner from "./HalftoneCorner";
import { card, cardColors } from "../../styles/style";

export default function ApplicationCard({
  name,
  profile,
  tags = [],
  date,
  status,
  onPress,
  style,
  showCancel = true,
}) {
  return (
    <View style={[card.base, card.default, style]}>
      <HalftoneCorner />
      <View style={card.header}>
        {profile ? (
          <Avatar name={name} image={profile} size="lg" />
        ) : (
          <Avatar name={name} showPlaceholder={false} size="lg" />
        )}
        <View style={card.headerText}>
          <AppText variant="body" numberOfLines={1}>
            {name}
          </AppText>
          {tags.length > 0 ? (
            <View style={card.tags}>
              {tags.map((label, i) => (
                <AppText key={`${label}-${i}`} variant="tag">
                  {label}
                </AppText>
              ))}
            </View>
          ) : null}
        </View>
        {status &&
          (status === "accepted" ? (
            <Pill label="Accepted" tone="success" />
          ) : status === "pending" ? (
            <Pill label="Pending" tone="info" />
          ) : status === "rejected" ? (
            <Pill label="Rejected" tone="error" />
          ) : (
            console.log('Invalid status "' + status + '" for ' + name)
          ))}
      </View>
      <View style={[card.footer, card.featuredFooter]}>
        <View style={card.stat}>
          <AppText variant="caption" tone="primary">
            Applied: {date}
          </AppText>
        </View>
        {showCancel && (
          <AppButton
            title="Cancel Application"
            size="sm"
            variant="leave"
            fullWidth={false}
            onPress={onPress}
          />
        )}
      </View>
    </View>
  );
}
