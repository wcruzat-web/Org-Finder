import React, { useState, useEffect, useCallback } from "react";
import { TouchableOpacity, View, useWindowDimensions } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { AppText, CardStack } from "../components/ui";
import { OrgCard, CardSkeleton, CardSkeletonList } from "../components/cards";
import { layout } from "../styles/style";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ParallaxHeaderScrollView from "../components/ParallaxHeaderScrollView";
import HEADER_LAYERS from "../../assets/header/HeaderLayers.js";

import supabase from "../../library/supabase.js";

const GREETINGS = [
  "Hello",
  "Hi",
  "Hey",
  "Greetings",
  "Welcome Back",
  "Good to see you",
  "Merry Christmas",
];

const SUBTITLE = [
  "What would you like to do today?",
  "What's the constellation today?",
  "How have you been?",
  "Feeling fancy today?",
  "Nothing beats a morning with a cup of coffee.",
  "Friendly Reminder, You matter.",
];

export default function HomeScreen() {
  const navigation = useNavigation();

  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const headerHeight = width * (219.071 / 390) + insets.top;

  const [fullName, setFullName] = React.useState("");
  const [greeting, setGreeting] = React.useState("");
  const [subtitle, setSubtitle] = React.useState("");
  const [browseOrganizations, setBrowseOrganizations] = useState([]);

  // para sa ai huhu
  const [loading, setLoading] = React.useState(true);
  const [browseLoading, setBrowseLoading] = React.useState(true);
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationError, setRecommendationError] = useState(null);

  // track requests to prevent outdated responses from updating the screen
  const browseRequestRef = React.useRef(0);
  const recommendationRequestRef = React.useRef(0);

  // generate random greeting and subtitle
  useEffect(() => {
    const randomGreeting =
      GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    setGreeting(randomGreeting);

    const randomSubtitle =
      SUBTITLE[Math.floor(Math.random() * SUBTITLE.length)];
    setSubtitle(randomSubtitle);
  }, []);

  // fetch logged-in user's name
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!user) throw new Error("No user found");

        const { data, error } = await supabase
          .from("accounts")
          .select("full_name")
          .eq("auth_user_id", user.id)
          .single();

        if (error) throw error;

        setFullName(data.full_name);
      } catch (error) {
        console.error("Error fetching user data:", error.message);
      }
    };

    fetchUser();
  }, []);

  // fetch recommendations from the backend
  const fetchRecommendations = async () => {
    const requestId = ++recommendationRequestRef.current;

    try {
      setRecommendationError(null);

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;
      if (!session) throw new Error("No active session found");

      const response = await fetch(
        "https://org-finder-backend.onrender.com/api/recommendations",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch recommendations");
      }

      // update recommendations only if this is the latest request
      if (requestId === recommendationRequestRef.current) {
        setRecommendations(result.data.recommendations);
      }
    } catch (error) {
      if (requestId === recommendationRequestRef.current) {
        console.error("Error fetching recommendations:", error.message);
        setRecommendationError(error.message);
      }
    } finally {
      if (requestId === recommendationRequestRef.current) {
        setLoading(false);
      }
    }
  };

  // fetch eligible organizations for the browse section
  const fetchBrowsedOrganizations = async () => {
    const requestId = ++browseRequestRef.current;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("No user found");

      // fetch student's course
      const { data: account, error: accountError } = await supabase
        .from("accounts")
        .select("course")
        .eq("auth_user_id", user.id)
        .single();

      if (accountError) throw accountError;

      if (!account.course) {
        if (requestId === browseRequestRef.current) {
          setBrowseOrganizations([]);
        }
        return;
      }

      // fetch organizations eligible for the student's course
      const { data: eligibleOrganizations, error: organizationsError } =
        await supabase
          .from("organizations")
          .select("*")
          .or(
            `course_eligibility.eq.all,and(course_eligibility.eq.specific,eligible_courses.cs.{${account.course}})`,
          );

      if (organizationsError) throw organizationsError;

      // get current member counts
      const { data: countData, error: countError } = await supabase.rpc(
        "get_organization_member_counts",
      );

      if (countError) throw countError;

      const organizationWithCounts = eligibleOrganizations.map((org) => {
        const count = countData.find(
          (item) => String(item.organization_id) === String(org.id),
        );

        return {
          ...org,
          memberCount: Number(count?.member_count ?? 0),
        };
      });

      // shuffle organizations randomly
      for (let i = organizationWithCounts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [organizationWithCounts[i], organizationWithCounts[j]] = [
          organizationWithCounts[j],
          organizationWithCounts[i],
        ];
      }

      // randomly select 4 or 5 organizations
      const randomCount = Math.floor(Math.random() * 2) + 4;

      // update browse organizations only if this is the latest request
      if (requestId === browseRequestRef.current) {
        setBrowseOrganizations(
          organizationWithCounts.slice(0, randomCount),
        );
      }
    } catch (error) {
      if (requestId === browseRequestRef.current) {
        console.error("Error fetching browsed organizations:", error.message);
        setBrowseOrganizations([]);
      }
    } finally {
      if (requestId === browseRequestRef.current) {
        setBrowseLoading(false);
      }
    }
  };

  // silently refresh discover data whenever the screen gains focus
  useFocusEffect(
    useCallback(() => {
      // show recommendation loading state only when no recommendations exist
      if (recommendations.length === 0) {
        setLoading(true);
      }
      if (browseOrganizations.length === 0) setBrowseLoading(true);

      fetchRecommendations();
      fetchBrowsedOrganizations();

      // invalidate pending requests when leaving the screen
      return () => {
        recommendationRequestRef.current += 1;
        browseRequestRef.current += 1;
      };
    }, [recommendations.length, browseOrganizations.length]),
  );

  return (
    <ParallaxHeaderScrollView
      layers={HEADER_LAYERS}
      headerHeight={headerHeight}
      headerContent={
        <>
          <View style={layout.gutter}>
            <AppText variant="headline">
              {greeting}, {fullName ? fullName.trim().split(/\s+/)[0] : "User"}!
            </AppText>
            <AppText variant="subtitle">{subtitle}</AppText>
          </View>
        </>
      }
    >
      <View style={layout.content}>
        <AppText variant="heading">Recommended for you</AppText>

        {loading || Array.isArray(recommendations) && recommendations.length > 0 ? (
          <CardStack
            loading={loading}
            renderSkeleton={({ fill }) => <CardSkeleton fill={fill} />}
            data={recommendations}
            keyExtractor={(org) => String(org.id)}
            renderItem={({ item: org }) => (
              <OrgCard
                variant="featured"
                name={org.name}
                profile={org.profile_image_url}
                tags={[org.category]}
                description={org.reason}
                tag="Recommended"
                memberCount={org.memberCount}
                onPress={() => navigation.navigate("OrgDetail", { org })}
              />
            )}
          />
        ) : (
          <AppText variant="caption">No recommendation available.</AppText>
        )}
      </View>

      <View style={layout.content}>
        <View style={layout.row}>
          <AppText variant="heading">Browse organizations</AppText>

          {/* add onClick function to 'See All' and redirect to Org Lists Tabs */}
          <TouchableOpacity>
            <AppText variant="link">See All</AppText>
          </TouchableOpacity>
        </View>

        {browseLoading ? (
          <CardSkeletonList count={4} />
        ) : (
          browseOrganizations.map((org) => (
            <OrgCard
              key={org.id}
              name={org.name}
              profile={org.profile_image_url}
              tags={[org.category, org.subcategory].filter(Boolean)}
              description={org.description}
              memberCount={org.memberCount}
              onPress={() => navigation.navigate("OrgDetail", { org })}
            />
          ))
        )}
      </View>
    </ParallaxHeaderScrollView>
  );
}