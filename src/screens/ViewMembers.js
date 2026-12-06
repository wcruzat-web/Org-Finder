import { useState, useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useRoute } from "@react-navigation/native";

import {
  TabScroll,
  AppInput,
  SegmentedTabs,
  AppText,
  AppModal,
} from "../components/ui";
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

  const [modal, setModal] = useState({
    visible: false,
    title: "",
    message: "",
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
      type: options.type || "alert",
      confirmText: options.confirmText || "OK",
      cancelText: options.cancelText || "Cancel",
      onConfirm: options.onConfirm || null,
    });
  };

  const closeModal = () => {
    setModal((prev) => ({
      ...prev,
      visible: false,
      onConfirm: null,
    }));
  };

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

  // Fetch active organization members and their account profiles
  const fetchMembers = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const currentStudentId = await fetchStudentId();

      // Fetch active organization memberships
      const { data: membershipData, error: membershipError } = await supabase
        .from("organization_members")
        .select(
          `
        id,
        student_id,
        role,
        joined_at
      `,
        )
        .eq("organization_id", organizationId)
        .is("left_at", null);

      if (membershipError) throw membershipError;

      if (!membershipData || membershipData.length === 0) {
        setMembers([]);
        return;
      }

      // Get account IDs of organization members
      const studentIds = [
        ...new Set(membershipData.map((member) => member.student_id)),
      ];

      // Fetch actual student profiles
      const { data: accountsData, error: accountsError } = await supabase
        .from("accounts")
        .select(
          `
        id,
        full_name,
        course,
        profile_image_url
      `,
        )
        .in("id", studentIds);

      if (accountsError) throw accountsError;

      // Map profiles by account ID
      const accountsById = new Map(
        (accountsData || []).map((account) => [String(account.id), account]),
      );

      // Combine membership records with account profiles
      const formattedMembers = membershipData
        .map((member) => {
          const profile = accountsById.get(String(member.student_id));

          // Skip members whose profile cannot be fetched
          if (!profile) return null;

          return {
            id: member.id,
            studentId: member.student_id,
            name: profile.full_name || "Unknown Student",
            course: profile.course || "Course not available",
            profileImageUrl: profile.profile_image_url,
            role: member.role,
            isOfficer: member.role?.toLowerCase() === "officer",
            isSelf: String(member.student_id) === String(currentStudentId),
          };
        })
        .filter(Boolean);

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
    showModal(
      "Leave Organization",
      "Are you sure you want to leave this organization?",
      {
        type: "confirmCancel",
        confirmText: "Leave",
        cancelText: "Cancel",
        onConfirm: async () => {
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
                "Membership was not updated. Check your permissions or membership record.",
              );
            }

            setMembers((prev) =>
              prev.filter((member) => member.id !== memberId),
            );

            showModal("Success", "You have left the organization.");
          } catch (error) {
            console.error("Error leaving organization:", error);
            showModal("Error", error.message);
          }
        },
      },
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
    <>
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
                image={member.profileImageUrl}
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
      />
    </>
  );
}
