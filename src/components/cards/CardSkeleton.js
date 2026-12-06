import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import {
  card,
  skeleton,
  skeletonColors,
  skeletonList,
  skeletonMotion as MOTION,
} from "../../styles/style";

/**
 * Loading placeholder for an OrgCard: the same shell as the real card, grey
 * shapes where the content will go, and a light band sweeping across. The sweep
 * is skipped when the phone's "reduce motion" setting is on.
 *
 *  - variant: "featured" (default) copies OrgCard variant="featured";
 *             "list" copies the default list card (full width, same height)
 *  - fill:    featured only. true makes it fill whatever it sits in (used inside
 *             CardStack, where it stands in for the card)
 *  - pill:    list only. true adds a placeholder for the status pill
 *  - style:   one-off override, applied last
 */
export default function CardSkeleton({
  variant = "featured",
  fill = false,
  pill = false,
  style,
}) {
  const isList = variant === "list";
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((value) => alive && setReduceMotion(value))
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener?.(
      "reduceMotionChanged",
      setReduceMotion,
    );
    return () => {
      alive = false;
      subscription?.remove?.();
    };
  }, []);

  // One looping value drives the whole sweep (transform only, so it runs natively).
  useEffect(() => {
    if (reduceMotion || width === 0) return undefined;
    progress.setValue(0);
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: MOTION.shimmerMs,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, width, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-MOTION.shimmerWidth, width],
  });

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={
        isList
          ? [card.base, card.default, style]
          : [card.base, card.featured, fill ? skeleton.fill : null, style]
      }
    >
      {isList ? <ListShapes pill={pill} /> : <FeaturedShapes />}

      {!reduceMotion && width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[skeleton.shimmer, { transform: [{ translateX }] }]}
        >
          <Svg width={MOTION.shimmerWidth} height="100%">
            <Defs>
              <LinearGradient id="skeleton-shimmer" x1="0" y1="0" x2="1" y2="0">
                <Stop
                  offset="0"
                  stopColor={skeletonColors.shimmer}
                  stopOpacity="0"
                />
                <Stop
                  offset="0.5"
                  stopColor={skeletonColors.shimmer}
                  stopOpacity="0.14"
                />
                <Stop
                  offset="1"
                  stopColor={skeletonColors.shimmer}
                  stopOpacity="0"
                />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#skeleton-shimmer)" />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

/**
 * Several list skeletons in a row, for a list that is still loading. It adds no
 * wrapper, so the spacing between them is whatever your list container uses.
 *
 *  - count: how many (default 3)
 *  - pill:  show the status-pill placeholder on each
 */
export function CardSkeletonList({ count = 3, pill = false }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} variant="list" pill={pill} />
      ))}
    </>
  );
}

// The grey shapes of OrgCard variant="featured".
function FeaturedShapes() {
  return (
    <>
      <View style={card.header}>
        <View style={[skeleton.block, skeleton.avatar]} />
        <View style={card.headerText}>
          <View style={skeleton.titleRow}>
            <View style={[skeleton.block, skeleton.title]} />
          </View>
          <View style={skeleton.tagsRow}>
            <View style={[skeleton.block, skeleton.tag]} />
            <View style={[skeleton.block, skeleton.tag]} />
          </View>
        </View>
        <View style={[skeleton.block, skeleton.pill]} />
      </View>

      <View>
        <View style={skeleton.descRow}>
          <View style={[skeleton.block, skeleton.descBar]} />
        </View>
        <View style={skeleton.descRow}>
          <View
            style={[skeleton.block, skeleton.descBar, skeleton.descBarShort]}
          />
        </View>
      </View>

      <View style={[card.footer, card.featuredFooter]}>
        <View style={skeleton.stat}>
          <View style={[skeleton.block, skeleton.statIcon]} />
          <View style={[skeleton.block, skeleton.statBar]} />
        </View>
        <View style={[skeleton.block, skeleton.button]} />
      </View>
    </>
  );
}

// The grey shapes of the default list card (OrgCard).
function ListShapes({ pill }) {
  const block = skeletonList.block;
  return (
    <>
      <View style={card.header}>
        <View style={[block, skeletonList.avatar]} />
        <View style={card.headerText}>
          <View style={skeletonList.titleRow}>
            <View style={[block, skeletonList.title]} />
          </View>
          <View style={skeletonList.tagsRow}>
            <View style={[block, skeletonList.tag]} />
            <View style={[block, skeletonList.tag]} />
          </View>
        </View>
        {pill ? <View style={[block, skeletonList.pill]} /> : null}
      </View>

      <View>
        <View style={skeletonList.descRow}>
          <View style={[block, skeletonList.descBar]} />
        </View>
        <View style={skeletonList.descRow}>
          <View
            style={[block, skeletonList.descBar, skeletonList.descBarShort]}
          />
        </View>
      </View>

      <View style={card.footer}>
        <View style={skeleton.stat}>
          <View style={[block, skeletonList.statIcon]} />
          <View style={[block, skeletonList.statBar]} />
        </View>
        <View style={[block, skeletonList.moreBar]} />
      </View>
    </>
  );
}
