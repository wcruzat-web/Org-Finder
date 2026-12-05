import React, {
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    Animated,
    PanResponder,
    Pressable,
    View,
    useWindowDimensions,
} from "react-native";

import { cardStack, cardStackMotion as M } from "../../styles/style";

// Slot 3 is "hidden, just behind the stack". Cards start there when they enter.
const HIDDEN = M.rotate.length - 1;
const SLOTS = M.rotate.map((_, i) => i);
const NO_DRAG = new Animated.Value(0);

// One card in the stack. Its pose comes from two animated numbers that belong
// to the card itself: `slot` (which place in the stack it is heading to) and
// `pan` (how far it has been dragged sideways). Nothing else feeds into the
// pose, so no change on screen ever depends on two updates landing together.
function StackCard({ depth, slot, pan, reveal, skeleton, onLayout, children }) {
    const previousDepth = useRef(depth);
    const isFront = depth === 0;
    // Without a skeleton there is nothing to show instead, so content stays visible.
    const crossfade = reveal && Boolean(skeleton);

    // Runs before the screen is painted.
    useLayoutEffect(() => {
        if (previousDepth.current === 0 && depth > 0) {
            // The card that just left the front slides in again from behind.
            slot.setValue(HIDDEN);
        }
        previousDepth.current = depth;
        Animated.spring(slot, {
            toValue: depth,
            friction: M.spring.friction,
            tension: M.spring.tension,
            overshootClamping: M.spring.overshootClamping,
            useNativeDriver: false,
        }).start();
    }, [depth, slot]);

    const pose = useMemo(() => {
        const at = (outputRange) =>
            slot.interpolate({
                inputRange: SLOTS,
                outputRange,
                extrapolate: "clamp",
            });
        // With a skeleton, a card's real content stays hidden until the card is
        // close to the front, then cross-fades in over the skeleton.
        const fade = (outputRange) =>
            slot.interpolate({
                inputRange: [0, M.reveal, HIDDEN],
                outputRange,
                extrapolate: "clamp",
            });
        const tilt = pan.interpolate({
            inputRange: [-M.dragRange, 0, M.dragRange],
            outputRange: [`-${M.dragRotation}deg`, "0deg", `${M.dragRotation}deg`],
            extrapolate: "clamp",
        });

        return {
            content: crossfade ? fade([1, 0, 0]) : 1,
            skeleton: crossfade ? fade([0, 1, 1]) : 0,
            style: {
                opacity: at(M.opacity),
                transform: [
                    { translateX: pan },
                    { translateX: at(M.x) },
                    { translateY: at(M.y) },
                    { rotate: at(M.rotate) },
                    { rotate: tilt },
                    { scale: at(M.scale) },
                ],
            },
            overlay: at(M.overlay),
        };
    }, [slot, pan, crossfade]);

    return (
        <Animated.View
            pointerEvents={isFront ? "box-none" : "none"}
            onLayout={onLayout}
            style={[cardStack.card, pose.style]}
        >
            {/* Hugs the card, so the darkening layer covers the card and nothing else. */}
            <View>
                <Animated.View style={{ opacity: pose.content }}>{children}</Animated.View>
                {skeleton && !isFront ? (
                    <Animated.View
                        pointerEvents="none"
                        importantForAccessibility="no-hide-descendants"
                        accessibilityElementsHidden
                        style={[cardStack.placeholder, { opacity: pose.skeleton }]}
                    >
                        {skeleton}
                    </Animated.View>
                ) : null}
                <Animated.View
                    pointerEvents="none"
                    style={[cardStack.overlay, { opacity: pose.overlay }]}
                />
            </View>
        </Animated.View>
    );
}

/**
 * A deck of cards. Swipe the front card left or right and it flies off, the
 * next card moves up, and the sent-away card goes to the back, so it loops
 * through every item forever. Dots underneath show where you are.
 *
 *  - data:          the items
 *  - renderItem:    ({ item, index }) => element. The card needs a fixed width
 *                   (OrgCard variant="featured" has one: 300)
 *  - keyExtractor:  (item, index) => string. Defaults to item.id, item.key or index
 *  - initialIndex:  which item starts at the front (default 0)
 *  - onIndexChange: called with the new front index
 *  - renderSkeleton: ({ fill }) => element, e.g. <CardSkeleton fill={fill} />.
 *                   Optional. With it, cards behind show the skeleton and the real
 *                   card fades in as it reaches the front, and `loading` works
 *  - loading:       true shows a stack of skeletons (no swiping, no dots) while
 *                   the data is still being fetched. Needs renderSkeleton
 *  - revealContent: with a skeleton, false shows the real cards at all times
 *                   (default true: cross-fade from the skeleton)
 *  - maxVisible:    how many cards show in the stack (default 3)
 *  - maxDots:       most dots to show; more items than this scrolls a window of dots
 *  - style:         one-off override for the whole component
 *
 * Tapping a dot jumps to that item. Vertical drags are left alone, so a
 * parent ScrollView still scrolls.
 */
export default function CardStack({
    data = [],
    renderItem,
    keyExtractor,
    initialIndex = 0,
    onIndexChange,
    revealContent = true,
    renderSkeleton,
    loading = false,
    maxVisible = 3,
    maxDots = 7,
    style,
}) {
    const count = data.length;
    const { width } = useWindowDimensions();

    const [index, setIndex] = useState(initialIndex);
    const current = count > 0 ? ((index % count) + count) % count : 0;
    const [cardHeight, setCardHeight] = useState(0);

    const busy = useRef(false); // true while a card is flying away
    const dragging = useRef(false);
    const leavingKey = useRef(null); // the card that was just swiped away
    const mounted = useRef(false);
    const currentRef = useRef(current);
    currentRef.current = current;
    const latest = useRef({});

    // Every card owns its animated numbers, kept here by key so they survive
    // the cards changing place.
    const store = useRef(new Map()).current;
    const valuesFor = (key, depth, startHidden) => {
        let v = store.get(key);
        if (!v) {
            v = {
                slot: new Animated.Value(startHidden ? HIDDEN : depth),
                pan: new Animated.Value(0),
            };
            store.set(key, v);
        }
        return v;
    };

    useEffect(() => {
        mounted.current = true;
    }, []);

    // After the new front card is on screen: the swiped card, if it is still in
    // the stack, is already hidden (its own layout effect did that first), so
    // it is now safe to bring its drag offset back to the middle.
    useLayoutEffect(() => {
        busy.current = false;
        if (leavingKey.current !== null) {
            store.get(leavingKey.current)?.pan.setValue(0);
            leavingKey.current = null;
        }
    }, [current, store]);

    const goTo = (next) => {
        if (next === currentRef.current) return;
        currentRef.current = next;
        setIndex(next);
        onIndexChange?.(next);
    };
    const advance = () => goTo((currentRef.current + 1) % latest.current.count);

    const frontOf = () => latest.current.entries.find((e) => e.depth === 0);

    // While dragging, the cards behind are moved up directly (their own slot
    // number), one slot's worth by the time the card is dragged far enough.
    const drag = (dx) => {
        const { entries } = latest.current;
        const front = frontOf();
        if (!front) return;
        if (!dragging.current) {
            dragging.current = true;
            entries.forEach((e) => e.depth > 0 && e.values.slot.stopAnimation());
        }
        front.values.pan.setValue(dx);
        const progress = Math.min(Math.abs(dx) / M.swipeDistance, 1);
        entries.forEach((e) => {
            if (e.depth > 0) e.values.slot.setValue(e.depth - progress);
        });
    };

    const springBack = () => {
        dragging.current = false;
        const { entries } = latest.current;
        const front = frontOf();
        if (!front) return;
        const moves = [
            Animated.spring(front.values.pan, {
                toValue: 0,
                friction: 7,
                tension: 80,
                useNativeDriver: false,
            }),
        ];
        entries.forEach((e) => {
            if (e.depth > 0) {
                moves.push(
                    Animated.spring(e.values.slot, {
                        toValue: e.depth,
                        friction: M.spring.friction,
                        tension: M.spring.tension,
                        useNativeDriver: false,
                    }),
                );
            }
        });
        Animated.parallel(moves).start();
    };

    const settle = (dx, vx) => {
        const farEnough = Math.abs(dx) >= M.swipeDistance;
        const fastEnough = Math.abs(vx) >= M.flingVelocity;
        if (!farEnough && !fastEnough) {
            springBack();
            return;
        }
        dragging.current = false;
        busy.current = true;
        const { entries } = latest.current;
        const front = frontOf();
        const direction = Math.sign(dx || vx) || 1;
        leavingKey.current = front.key;

        // The front card flies off while the cards behind finish moving up, all
        // on the same clock. When it ends, every card already sits exactly where
        // it will be after the change, so the change itself moves nothing.
        const moves = [
            Animated.timing(front.values.pan, {
                toValue: direction * latest.current.width,
                duration: M.dismissMs,
                useNativeDriver: false,
            }),
        ];
        entries.forEach((e) => {
            if (e.depth > 0) {
                moves.push(
                    Animated.timing(e.values.slot, {
                        toValue: e.depth - 1,
                        duration: M.dismissMs,
                        useNativeDriver: false,
                    }),
                );
            }
        });
        Animated.parallel(moves).start(({ finished }) => {
            if (finished) latest.current.advance();
        });
    };

    // Front card first in the list; the stack draws them back to front.
    const visible = Math.min(count, maxVisible);
    const entries = [];
    if (count > 0) {
        for (let depth = 0; depth < visible; depth += 1) {
            const itemIndex = (current + depth) % count;
            const item = data[itemIndex];
            const key = keyExtractor
                ? keyExtractor(item, itemIndex)
                : String(item?.id ?? item?.key ?? itemIndex);
            entries.push({
                key,
                depth,
                item,
                itemIndex,
                values: valuesFor(key, depth, mounted.current),
            });
        }
    }

    // The responder is created once; it reads the newest values through `latest`.
    latest.current = { count, width, entries, advance, settle, springBack, drag };
    const responder = useRef(
        PanResponder.create({
            // Only horizontal drags: vertical ones belong to the page scroll.
            onMoveShouldSetPanResponder: (_, g) =>
                latest.current.count > 1 &&
                !busy.current &&
                Math.abs(g.dx) > 8 &&
                Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
            onPanResponderTerminationRequest: () => false,
            onPanResponderMove: (_, g) => latest.current.drag(g.dx),
            onPanResponderRelease: (_, g) => latest.current.settle(g.dx, g.vx),
            onPanResponderTerminate: () => latest.current.springBack(),
        }),
    ).current;

    // Forget the numbers of cards that are no longer in the stack.
    useEffect(() => {
        const live = new Set(entries.map((e) => e.key));
        [...store.keys()].forEach((key) => {
            if (!String(key).startsWith("skeleton-") && !live.has(key)) store.delete(key);
        });
    });

    const measure = (e) =>
        setCardHeight((h) => Math.max(h, Math.ceil(e.nativeEvent.layout.height)));

    // Still fetching: a static stack of skeletons in the same poses as the real cards.
    if (loading && renderSkeleton) {
        return (
            <View style={style}>
                <View
                    style={[
                        cardStack.stage,
                        cardHeight > 0 ? { height: cardHeight + M.extraHeight } : null,
                    ]}
                >
                    {[2, 1, 0].map((depth) => {
                        const key = `skeleton-${depth}`;
                        const v = valuesFor(key, depth, false);
                        return (
                            <StackCard
                                key={key}
                                depth={depth}
                                slot={v.slot}
                                pan={v.pan}
                                reveal={false}
                                skeleton={null}
                                onLayout={measure}
                            >
                                {renderSkeleton({ fill: false })}
                            </StackCard>
                        );
                    })}
                </View>
            </View>
        );
    }

    if (count === 0) return null;

    // Dots: all of them, or a window around the current one if there are many.
    const dotCount = Math.min(count, maxDots);
    const firstDot = Math.min(
        Math.max(current - Math.floor(dotCount / 2), 0),
        count - dotCount,
    );
    const dots = [];
    for (let i = firstDot; i < firstDot + dotCount; i += 1) {
        dots.push(
            <Pressable
                key={i}
                hitSlop={8}
                onPress={() => goTo(i)}
                accessibilityRole="button"
                accessibilityLabel={`Show card ${i + 1} of ${count}`}
                accessibilityState={{ selected: i === current }}
                style={[
                    cardStack.dot,
                    i === current ? cardStack.dotActive : cardStack.dotInactive,
                ]}
            />,
        );
    }

    return (
        <View style={style}>
            <View
                {...responder.panHandlers}
                style={[
                    cardStack.stage,
                    cardHeight > 0 ? { height: cardHeight + M.extraHeight } : null,
                ]}
            >
                {[...entries].reverse().map((e) => (
                    <StackCard
                        key={e.key}
                        depth={e.depth}
                        slot={e.values.slot}
                        pan={e.values.pan}
                        reveal={revealContent}
                        skeleton={renderSkeleton ? renderSkeleton({ fill: true }) : null}
                        onLayout={measure}
                    >
                        {renderItem({ item: e.item, index: e.itemIndex })}
                    </StackCard>
                ))}
            </View>
            {count > 1 ? <View style={cardStack.dots}>{dots}</View> : null}
        </View>
    );
}