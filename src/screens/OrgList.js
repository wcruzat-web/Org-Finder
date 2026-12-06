import { useState, useEffect, useCallback, useRef } from "react";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  OrgCard,
  ApplicationCard,
  CardSkeletonList,
} from "../components/cards";
import {
  TabScroll,
  AppInput,
  SegmentedTabs,
  AppText,
  AppModal,
} from "../components/ui";

import { layout } from "../styles/style.js";

import supabase from "../../library/supabase.js";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "applications", label: "Applications" },
];

export default function OrgList() {
  const navigation = useNavigation();

  const [organizations, setOrganizations] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [modal, setModal] = useState({
    visible: false,
    title: "",
    message: "",
    children: null,
    type: "alert",
    confirmText: "OK",
    cancelText: "Cancel",
    onConfirm: null,
  });

  const studentRef = useRef(null);
  const requestRef = useRef(0);
  const mountedRef = useRef(true);

  const showModal = (title, message, options = {}) => {
    setModal({
      visible: true,
      title,
      message,
      children: options.children ?? null,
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
    }));
  };

  const fetchOrganizations = useCallback(async (course) => {
    const { data: orgData, error: orgError } = await supabase
      .from("organizations")
      .select("*")
      .or(`course_eligibility.eq.all,eligible_courses.cs.{${course}}`);

    if (orgError) throw orgError;

    const { data: countData, error: countError } = await supabase.rpc(
      "get_organization_member_counts",
    );

    if (countError) throw countError;

    const organizationWithCounts = orgData.map((org) => {
      const count = countData.find((c) => c.organization_id === org.id);

      return {
        ...org,
        memberCount: count?.member_count ?? 0,
      };
    });

    return organizationWithCounts;
  }, []);

  const fetchApplications = useCallback(async (studentId) => {
    const { data: applicationData, error: applicationError } = await supabase
      .from("applications")
      .select("*")
      .eq("student_id", studentId)
      .order("submitted_at", { ascending: false });

    if (applicationError) throw applicationError;

    if (!applicationData || applicationData.length === 0) {
      return [];
    }

    const organizationIds = [
      ...new Set(applicationData.map((app) => app.organization_id)),
    ];

    const { data: organizationData, error: organizationError } = await supabase
      .from("organizations")
      .select("id, name, category, profile_image_url")
      .in("id", organizationIds);

    if (organizationError) throw organizationError;

    return applicationData.map((app) => {
      const organization = organizationData.find(
        (org) => org.id === app.organization_id,
      );

      return {
        ...app,
        organization_name: organization?.name ?? "Unknown Organization",
        category: organization?.category,
        profile_image_url: organization?.profile_image_url,
      };
    });
  }, []);

  const getStudentAccount = useCallback(async () => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) throw error;
    if (!user) throw new Error("No user found");

    const { data: account, error: accountError } = await supabase
      .from("accounts")
      .select("id, course")
      .eq("auth_user_id", user.id)
      .single();

    if (accountError) throw accountError;

    return account;
  }, []);

  const refreshCurrentTab = useCallback(async () => {
    const requestId = ++requestRef.current;

    try {
      const student = studentRef.current;

      if (!student) return;

      if (filter === "all") {
        const freshOrganizations = await fetchOrganizations(student.course);

        if (!mountedRef.current || requestId !== requestRef.current) return;

        setOrganizations(freshOrganizations);
      } else if (filter === "applications") {
        const freshApplications = await fetchApplications(student.id);

        if (!mountedRef.current || requestId !== requestRef.current) return;

        setApplications(freshApplications);
      }

      if (mountedRef.current && requestId === requestRef.current) {
        setErrorMessage("");
      }
    } catch (error) {
      if (!mountedRef.current || requestId !== requestRef.current) return;

      console.error("Error refreshing data:", error);
      setErrorMessage("Unable to refresh data. Please try again.");
    }
  }, [filter, fetchOrganizations, fetchApplications]);

  useEffect(() => {
    mountedRef.current = true;

    const initialize = async () => {
      try {
        const student = await getStudentAccount();

        if (!mountedRef.current) return;

        studentRef.current = student;

        const [orgData, applicationData] = await Promise.all([
          fetchOrganizations(student.course),
          fetchApplications(student.id),
        ]);

        if (!mountedRef.current) return;

        setOrganizations(orgData);
        setApplications(applicationData);
        setErrorMessage("");
      } catch (error) {
        if (!mountedRef.current) return;

        setErrorMessage("Error fetching student data: " + error.message);
        console.error("Error fetching student data:", error);
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    initialize();

    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, [getStudentAccount, fetchOrganizations, fetchApplications]);

  // Refresh the selected tab when the student switches tabs.
  useEffect(() => {
    if (loading || !studentRef.current) return;

    refreshCurrentTab();
  }, [filter, loading, refreshCurrentTab]);

  // Search organizations by name.
  const filteredOrganizations = organizations.filter((org) =>
    org.name?.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  // Search applications by organization name.
  const filteredApplications = applications.filter((application) =>
    application.organization_name
      ?.toLowerCase()
      .includes(searchQuery.trim().toLowerCase()),
  );

  // Cancel application.
  const cancelApplication = async (applicationId) => {
    try {
      const studentId = studentRef.current?.id;

      if (!studentId) {
        throw new Error("Student account not found.");
      }

      const { data, error } = await supabase
        .from("applications")
        .delete()
        .eq("id", applicationId)
        .eq("student_id", studentId)
        .select("id");

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error(
          "Application was not deleted. Check your permissions or whether the application still exists.",
        );
      }

      // Invalidate pending refresh requests.
      requestRef.current += 1;

      setApplications((prev) =>
        prev.filter((application) => application.id !== applicationId),
      );

      showModal("Success", "Application cancelled successfully.");
    } catch (error) {
      console.error("Error cancelling application:", error);

      showModal("Cancellation Failed", error.message);
    }
  };

  const confirmCancelApplication = (application) => {
    showModal(
      "Cancel Application",
      `Are you sure you want to cancel your application to ${application.organization_name}?`,
      {
        type: "confirmCancel",
        confirmText: "Cancel Application",
        cancelText: "Keep Application",
        onConfirm: () => cancelApplication(application.id),
      },
    );
  };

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
            <CardSkeletonList count={4} />
          ) : errorMessage && !organizations.length && !applications.length ? (
            <AppText variant="caption" tone="disabled">
              {errorMessage}
            </AppText>
          ) : filter === "all" ? (
            filteredOrganizations.length > 0 ? (
              filteredOrganizations.map((org) => (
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
            ) : (
              <AppText variant="caption" tone="disabled">
                No Organizations found.
              </AppText>
            )
          ) : filter === "applications" ? (
            filteredApplications.length > 0 ? (
              filteredApplications.map((application) => (
                <ApplicationCard
                  key={application.id}
                  name={application.organization_name}
                  profile={application.profile_image_url}
                  tags={[application.category].filter(Boolean)}
                  status={application.status}
                  date={new Date(application.submitted_at).toLocaleDateString()}
                  onPress={
                    application.status === "pending"
                      ? () => confirmCancelApplication(application)
                      : undefined
                  }
                  showCancel={application.status === "pending"}
                />
              ))
            ) : (
              <AppText variant="caption" tone="disabled">
                No Applications found.
              </AppText>
            )
          ) : null}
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
      >
        {modal.children}
      </AppModal>
    </>
  );
}