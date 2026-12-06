import { useCallback, useEffect, useRef, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import {
  TabScroll,
  AppInput,
  SegmentedTabs,
  AppText,
} from "../../components/ui";
import { MemberCard } from "../../components/cards";
import { layout } from "../../styles/style";
import supabase from "../../../library/supabase";

const FILTERS = [
  { key: "members", label: "Members" },
  { key: "applicants", label: "Applicants" },
];

function formatAppliedAt(date) {
  if (!date) return "";

  const elapsed = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(elapsed / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  return `${Math.floor(days / 30)}mo ago`;
}

export default function MemberList({ organization }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("members");
  const [members, setMembers] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const isFetchingRef = useRef(false);

  const fetchOrganizationPeople = useCallback(
    async (showLoading = false) => {
      if (!organization?.id || isFetchingRef.current) return;

      isFetchingRef.current = true;

      if (showLoading) setLoading(true);

      try {
        const [membersResult, applicationsResult] = await Promise.all([
          supabase
            .from("organization_members")
            .select(
              `
              id,
              role,
              student:accounts!organization_members_student_id_fkey (
                id,
                full_name,
                course,
                profile_image_url
              )
            `,
            )
            .eq("organization_id", organization.id)
            .is("left_at", null),

          supabase
            .from("applications")
            .select("id, student_id, message, submitted_at")
            .eq("organization_id", organization.id)
            .eq("status", "pending")
            .order("submitted_at", { ascending: false }),
        ]);

        if (membersResult.error) throw membersResult.error;
        if (applicationsResult.error) throw applicationsResult.error;

        const applicationRows = applicationsResult.data ?? [];

        console.log("Pending applications found:", applicationRows.length);

        const studentIds = [
          ...new Set(applicationRows.map((item) => item.student_id)),
        ];

        let accountsById = {};

        if (studentIds.length > 0) {
          const { data: accounts, error: accountsError } = await supabase
            .from("accounts")
            .select("id, full_name, course, profile_image_url")
            .in("id", studentIds);

          if (accountsError) {
            throw accountsError;
          }

          accountsById = Object.fromEntries(
            (accounts ?? []).map((account) => [String(account.id), account]),
          );
        }

        const mappedApplicants = applicationRows
          .map((application) => ({
            ...application,
            student: accountsById[String(application.student_id)],
          }))
          .filter((application) => application.student);

        console.log(
          "Applicant profiles loaded:",
          Object.keys(accountsById).length,
        );

        setMembers((membersResult.data ?? []).filter((item) => item.student));
        setApplicants(mappedApplicants);
        setFetchError("");
      } catch (error) {
        console.error("Error fetching organization people:", error);
        setFetchError(error.message || "Unable to fetch organization people.");
      } finally {
        isFetchingRef.current = false;

        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [organization?.id],
  );

  useEffect(() => {
    if (!organization?.id) return;

    let isMounted = true;

    const initialFetch = async () => {
      if (isMounted) {
        await fetchOrganizationPeople(true);
      }
    };

    initialFetch();

    const pollingInterval = setInterval(() => {
      if (isMounted) {
        fetchOrganizationPeople(false);
      }
    }, 30000);

    return () => {
      isMounted = false;
      clearInterval(pollingInterval);
    };
  }, [fetchOrganizationPeople, organization?.id]);

  const filteredMembers = members.filter((item) =>
    item.student.full_name?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const filteredApplicants = applicants.filter((item) =>
    item.student.full_name?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleApplicationUpdate = async (applicationId, status) => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw userError ?? new Error("Unable to identify the logged-in user.");
      }

      const { data: account, error: accountError } = await supabase
        .from("accounts")
        .select("id")
        .eq("auth_user_id", user.id)
        .single();

      if (accountError || !account) {
        throw accountError ?? new Error("Unable to identify the account.");
      }

      const { error } = await supabase
        .from("applications")
        .update({
          status,
          status_updated_by: account.id,
          status_updated_at: new Date().toISOString(),
        })
        .eq("id", applicationId)
        .eq("status", "pending");

      if (error) throw error;

      setApplicants((current) =>
        current.filter((item) => item.id !== applicationId),
      );

      await fetchOrganizationPeople(false);
    } catch (error) {
      console.error(`Error ${status}ing application:`, error);
    }
  };

  return (
    <TabScroll>
      <View style={layout.content}>
        <AppInput
          variant="search"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onFilterPress={() => {}}
        />

        <SegmentedTabs tabs={FILTERS} activeKey={filter} onChange={setFilter} />
      </View>

      <View style={layout.content}>
        {loading ? (
          <ActivityIndicator />
        ) : fetchError ? (
          <AppText variant="caption" tone="disabled">
            {fetchError}
          </AppText>
        ) : filter === "members" ? (
          filteredMembers.length > 0 ? (
            filteredMembers.map((item) => (
              <MemberCard
                key={item.id}
                name={item.student.full_name}
                course={item.student.course}
                image={item.student.profile_image_url}
                isOfficer={item.role === "officer"}
              />
            ))
          ) : (
            <AppText variant="caption" tone="disabled">
              No members found.
            </AppText>
          )
        ) : filteredApplicants.length > 0 ? (
          filteredApplicants.map((item) => (
            <MemberCard
              key={item.id}
              variant="applicant"
              name={item.student.full_name}
              course={item.student.course}
              image={item.student.profile_image_url}
              appliedAt={formatAppliedAt(item.submitted_at)}
              response={item.message}
              onConfirm={() => handleApplicationUpdate(item.id, "accepted")}
              onReject={() => handleApplicationUpdate(item.id, "rejected")}
            />
          ))
        ) : (
          <AppText variant="caption" tone="disabled">
            No pending applicants found.
          </AppText>
        )}
      </View>
    </TabScroll>
  );
}
