
import { useState, useEffect } from "react";
import { View, ActivityIndicator, Alert } from "react-native";
import { useRoute } from "@react-navigation/native";

import { TabScroll, AppInput, SegmentedTabs, AppText } from "../components/ui";
import { MemberCard } from "../components/cards";
import { layout } from "../styles/style";

import supabase from "../../library/supabase.js";

const FILTERS = [
  { key: "members", label: "Members" },
  { key: "officers", label: "Officers" },
];

export default function ViewMembers() {
  const route = useRoute();
  const { org } = route.params;
  const organizationId = org.id;

  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("members");
  const [members, setMembers] = useState([]);
  const [studentId, setStudentId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // fetch logged-in student's account id
  const fetchStudentId = async () => {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) throw new Error("User not authenticated.");

    const { data, error } = await supabase
      .from("accounts")
      .select("id")
      .eq("auth_user_id", user.id)
      .single();

    if (error) throw error;

    setStudentId(data.id);
    return data.id;
  };

  // fetch active organization members
  const fetchMembers = async () => {
    try {
      setErrorMessage("");

      const currentStudentId = await fetchStudentId();

      const { data, error } = await supabase
        .from("organization_members")
        .select(`
          id,
          student_id,
          role,
          joined_at,
          left_at,
          accounts (
            id,
            full_name,
            course
          )
        `)
        .eq("organization_id", organizationId)
        .is("left_at", null);

      if (error) throw error;

      const formattedMembers = data.map((member) => ({
        id: member.id,
        studentId: member.student_id,
        name: member.accounts?.full_name ?? "Unknown Student",
        course: member.accounts?.course ?? "Course not available",
        role: member.role,
        isOfficer: member.role?.toLowerCase() !== "member",
        isSelf: member.student_id === currentStudentId,
      }));

      setMembers(formattedMembers);
    } catch (error) {
      setErrorMessage("Error fetching members: " + error.message);
      console.error("Error fetching members:", error);
    } finally {
      setLoading(false);
    }
  };

  // leave organization
  const leaveOrganization = (memberId) => {
    Alert.alert(
      "Leave Organization",
      "Are you sure you want to leave this organization?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            try {
              if (!studentId) {
                throw new Error("Student account not found.");
              }

              const { data, error } = await supabase
                .from("organization_members")
                .update({ left_at: new Date().toISOString() })
                .eq("id", memberId)
                .eq("student_id", studentId)
                .eq("organization_id", organizationId)
                .is("left_at", null)
                .select("id");

              if (error) throw error;

              if (!data || data.length === 0) {
                throw new Error(
                  "Membership was not updated. Check your permissions or membership record."
                );
              }

              setMembers((prev) =>
                prev.filter((member) => member.id !== memberId)
              );

              Alert.alert("Success", "You have left the organization.");
            } catch (error) {
              console.error("Error leaving organization:", error);
              Alert.alert("Error", error.message);
            }
          },
        },
      ]
    );
  };

  useEffect(() => {
    fetchMembers();
  }, [organizationId]);

  const filteredMembers = members.filter((member) => {
    const matchesSearch = member.name
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());

    const matchesFilter =
      filter === "members" ? !member.isOfficer : member.isOfficer;

    return matchesSearch && matchesFilter;
  });

  return (
    <TabScroll>
      <View style={layout.content}>
        <AppInput
          variant="search"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onFilterPress={() => {}}
        />

        <SegmentedTabs
          tabs={FILTERS}
          activeKey={filter}
          onChange={setFilter}
        />
      </View>

      <View style={layout.content}>
        {loading ? (
          <ActivityIndicator />
        ) : errorMessage ? (
          <AppText variant="caption" tone="disabled">
            {errorMessage}
          </AppText>
        ) : filteredMembers.length > 0 ? (
          filteredMembers.map((member) => (
            <MemberCard
              key={member.id}
              name={member.name}
              course={member.course}
              isOfficer={member.isOfficer}
              isSelf={member.isSelf}
              onLeave={() => leaveOrganization(member.id)}
            />
          ))
        ) : (
          <AppText variant="caption" tone="disabled">
            No {filter === "members" ? "members" : "officers"} found.
          </AppText>
        )}
      </View>
    </TabScroll>
  );
}
