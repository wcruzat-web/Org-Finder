import { Pressable, View } from "react-native";
import { ChevronRight } from "lucide-react-native";

import { AppText } from "../ui";
import { card, cardColors } from "../../styles/style";

/**
 * A SwitchCard-style row used as a button (Settings, Edit info, ...).
 *  - title, subtitle: subtitle is optional
 *  - icon:        optional element shown in a small rounded badge on the left
 *                 e.g. icon={<Settings size={20} color={cardColors.icon} />}
 *  - variant:     "filled" (default, own background) | "plain" (no background,
 *                 for rows inside a grouped card like Switch Account)
 *  - showChevron: right chevron, default true
 *  - disabled, onPress, style
 */
export default function ActionCard({
  title,
  subtitle,
  icon,
  onPress,
  variant = "filled",
  showChevron = true,
  disabled = false,
  style,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        card.switch,
        variant === "filled" ? card.actionFilled : null,
        pressed && card.switchPressed,
        disabled && card.actionDisabled,
        style,
      ]}
    >
      <View style={card.switchInfo}>
        {icon ? <View style={card.actionBadge}>{icon}</View> : null}

        <View style={card.actionText}>
          <AppText variant="body" numberOfLines={1}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      </View>

      {showChevron ? (
        <ChevronRight size={24} color={cardColors.accent} />
      ) : null}
    </Pressable>
  );
}