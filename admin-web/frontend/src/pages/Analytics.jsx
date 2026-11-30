import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Building2,
  Download,
  FileText,
  RefreshCw,
  Users,
  ClipboardList,
  Filter,
  TrendingUp,
} from "lucide-react";
import supabase from "../lib/supabase";

function Analytics() {
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("all");

  const [organizations, setOrganizations] = useState([]);
  const [applications, setApplications] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [semesters, setSemesters] = useState([]);

  const fetchAnalytics = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      setError("");

      const [
        { data: organizationData, error: organizationError },
        { data: applicationData, error: applicationError },
        { data: membershipData, error: membershipError },
        { data: semesterData, error: semesterError },
      ] = await Promise.all([
        supabase.from("organizations").select("id, name, category, created_at"),

        supabase
          .from("applications")
          .select("id, organization_id, student_id, status, submitted_at"),

        supabase
          .from("organization_members")
          .select(
            "id, organization_id, semester_id, student_id, role, joined_at, left_at",
          ),

        supabase
          .from("semesters")
          .select("id, name, starts_on, ends_on")
          .order("starts_on", { ascending: false }),
      ]);

      if (organizationError) throw organizationError;
      if (applicationError) throw applicationError;
      if (membershipError) throw membershipError;
      if (semesterError) throw semesterError;

      setOrganizations(organizationData || []);
      setApplications(applicationData || []);
      setMemberships(membershipData || []);
      setSemesters(semesterData || []);
    } catch (err) {
      console.error("analytics fetch error:", err);
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchAnalytics(false);
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [fetchAnalytics]);

  const currentSemester = useMemo(() => {
    const today = new Date().toLocaleDateString("en-CA");

    return semesters.find(
      (semester) => today >= semester.starts_on && today <= semester.ends_on,
    );
  }, [semesters]);

  const filteredApplications = useMemo(() => {
    if (selectedSemester === "all") return applications;

    const semester = semesters.find(
      (item) => String(item.id) === selectedSemester,
    );

    if (!semester) return [];

    return applications.filter((application) => {
      if (!application.submitted_at) return false;

      const date = application.submitted_at.slice(0, 10);

      return date >= semester.starts_on && date <= semester.ends_on;
    });
  }, [applications, semesters, selectedSemester]);

  const filteredMemberships = useMemo(() => {
    if (selectedSemester === "all") return memberships;

    return memberships.filter(
      (membership) => String(membership.semester_id) === selectedSemester,
    );
  }, [memberships, selectedSemester]);

  const activeMemberships = useMemo(() => {
    return filteredMemberships.filter(
      (membership) => membership.left_at === null,
    );
  }, [filteredMemberships]);

  const organizationCategoryData = useMemo(() => {
    const counts = {};

    organizations.forEach((organization) => {
      const category = organization.category || "Uncategorized";
      counts[category] = (counts[category] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [organizations]);

  const applicationStatusData = useMemo(() => {
    const counts = {};

    filteredApplications.forEach((application) => {
      const status = application.status || "Unknown";
      counts[status] = (counts[status] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredApplications]);

  const organizationMembershipData = useMemo(() => {
    return organizations
      .map((organization) => {
        const count = activeMemberships.filter(
          (membership) =>
            String(membership.organization_id) === String(organization.id),
        ).length;

        return {
          organization: organization.name,
          category: organization.category || "Uncategorized",
          member_count: count,
        };
      })
      .sort((a, b) => b.member_count - a.member_count);
  }, [organizations, activeMemberships]);

  const semesterComparison = useMemo(() => {
    return [...semesters].reverse().map((semester) => {
      const applicationCount = applications.filter((application) => {
        if (!application.submitted_at) return false;

        const date = application.submitted_at.slice(0, 10);

        return date >= semester.starts_on && date <= semester.ends_on;
      }).length;

      const memberCount = memberships.filter(
        (membership) =>
          String(membership.semester_id) === String(semester.id) &&
          membership.left_at === null,
      ).length;

      return {
        semester: semester.name,
        applications: applicationCount,
        members: memberCount,
      };
    });
  }, [semesters, applications, memberships]);

  const statistics = [
    {
      label: "Total organizations",
      value: organizations.length,
      icon: Building2,
      color: "accent",
    },
    {
      label: "Applications",
      value: filteredApplications.length,
      icon: FileText,
      color: "info",
    },
    {
      label: "Current members",
      value: activeMemberships.length,
      icon: Users,
      color: "emerald",
    },
    {
      label: "Org categories",
      value: organizationCategoryData.length,
      icon: ClipboardList,
      color: "success",
    },
  ];

  const escapeCsv = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const downloadCsv = (filename, headers, rows) => {
    const csv = [
      headers.map(escapeCsv).join(","),
      ...rows.map((row) => row.map(escapeCsv).join(",")),
    ].join("\r\n");

    const blob = new Blob(["﻿" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const exportOrganizations = () => {
    downloadCsv(
      "organizations-report.csv",
      ["Organization ID", "Organization", "Category", "Created At"],
      organizations.map((organization) => [
        organization.id,
        organization.name,
        organization.category,
        organization.created_at,
      ]),
    );
  };

  const exportApplications = () => {
    downloadCsv(
      "applications-report.csv",
      [
        "Application ID",
        "Organization ID",
        "Student ID",
        "Status",
        "Submitted At",
      ],
      filteredApplications.map((application) => [
        application.id,
        application.organization_id,
        application.student_id,
        application.status,
        application.submitted_at,
      ]),
    );
  };

  const exportMemberships = () => {
    downloadCsv(
      "membership-report.csv",
      [
        "Membership ID",
        "Organization",
        "Semester",
        "Student ID",
        "Role",
        "Joined At",
        "Left At",
        "Status",
      ],
      filteredMemberships.map((membership) => {
        const organization = organizations.find(
          (item) => item.id === membership.organization_id,
        );

        const semester = semesters.find(
          (item) => item.id === membership.semester_id,
        );

        return [
          membership.id,
          organization?.name || "Unknown",
          semester?.name || "Unknown",
          membership.student_id,
          membership.role,
          membership.joined_at,
          membership.left_at,
          membership.left_at ? "Inactive" : "Active",
        ];
      }),
    );
  };

  const exportSemesterComparison = () => {
    downloadCsv(
      "semester-comparison-report.csv",
      ["Semester", "Applications", "Active Members"],
      semesterComparison.map((item) => [
        item.semester,
        item.applications,
        item.members,
      ]),
    );
  };

  const exportAllReports = () => {
    setExporting(true);

    try {
      exportOrganizations();
      exportApplications();
      exportMemberships();
      exportSemesterComparison();
    } finally {
      setExporting(false);
    }
  };

  const maximumSemesterValue = Math.max(
    ...semesterComparison.map((item) => item.applications),
    1,
  );

  const maximumOrganizationMembers = Math.max(
    ...organizationMembershipData.map((item) => item.member_count),
    1,
  );

  const colorStyles = {
    accent: { bg: "bg-accent-bg", text: "text-accent", border: "border-accent-border", iconBg: "bg-accent-bg", iconText: "text-accent" },
    info: { bg: "bg-info-bg", text: "text-info", border: "border-info-border", iconBg: "bg-info-bg", iconText: "text-info" },
    emerald: { bg: "bg-emerald-bg", text: "text-emerald", border: "border-emerald-border", iconBg: "bg-emerald-bg", iconText: "text-emerald" },
    success: { bg: "bg-success-bg", text: "text-success", border: "border-success-border", iconBg: "bg-success-bg", iconText: "text-success" },
    warning: { bg: "bg-warning-bg", text: "text-warning", border: "border-warning-border", iconBg: "bg-warning-bg", iconText: "text-warning" },
    error: { bg: "bg-error-bg", text: "text-error", border: "border-error-border", iconBg: "bg-error-bg", iconText: "text-error" },
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-muted uppercase">
            Analytics
          </p>
          <h1 className="font-display font-bold text-3xl text-primary mt-1">
            Analytics & Reports
          </h1>
          <p className="mt-2 text-sm text-tertiary">
            Monitor organization activity, applications, and memberships.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchAnalytics}
            disabled={loading}
            className="btn btn-secondary flex items-center gap-2"
          >
            <RefreshCw size={16} strokeWidth={2} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={exportAllReports}
            disabled={loading || exporting}
            className="btn btn-primary flex items-center gap-2"
          >
            <Download size={16} strokeWidth={2} />
            Export All Reports
          </button>
        </div>
      </div>

      {error && (
        <div className="card border-error-border bg-error-bg p-4 flex items-start gap-3 animate-slideUp">
          <svg className="w-5 h-5 text-error flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-error font-medium">{error}</p>
        </div>
      )}

      {/* Period Selector */}
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
            Report Period
          </p>
          <p className="mt-1 text-sm text-tertiary">
            {selectedSemester === "all"
              ? "Showing all available semesters"
              : semesters.find((item) => String(item.id) === selectedSemester)
                  ?.name}
          </p>
        </div>

        <div className="relative flex-1 sm:w-auto">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" strokeWidth={2} />
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="input pl-10 pr-10 appearance-none"
            disabled={loading}
          >
            <option value="all">All Semesters</option>
            {semesters.map((semester) => (
              <option key={semester.id} value={semester.id}>
                {semester.name}
              </option>
            ))}
          </select>
          <TrendingUp className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" strokeWidth={2} />
        </div>
      </div>

      {/* Key Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Key statistics">
        {statistics.map((stat, index) => {
          const Icon = stat.icon;
          const colors = colorStyles[stat.color] || colorStyles.accent;

          return (
            <div
              key={stat.label}
              className={`card card-interactive relative overflow-hidden group ${colors.bg} border ${colors.border} animate-slideUp delay-${index + 1}`}
            >
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent" />

              <div className="p-5 relative">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      {stat.label}
                    </p>
                    <div className="mt-3">
                      <h3 className="font-display font-bold text-3xl text-primary">
                        {loading ? (
                          <span className="skeleton h-8 w-24" />
                        ) : (
                          stat.value.toLocaleString()
                        )}
                      </h3>
                    </div>
                  </div>

                  <div className={`flex-shrink-0 w-12 h-12 rounded-xl ${colors.iconBg} flex items-center justify-center`}>
                    <Icon size={24} className={colors.iconText} strokeWidth={1.5} />
                  </div>
                </div>

                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-accent-bg/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4" aria-label="Analytics charts">
        {/* Applications by Status */}
        <div className="card card-elevated overflow-hidden">
          <div className="p-5 border-b border-subtle">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-info-bg flex items-center justify-center">
                  <BarChart3 size={18} className="text-info" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-primary">Applications by Status</h3>
                  <p className="text-xs text-muted">Distribution for the selected period</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-sm text-muted">Loading report...</p>
                </div>
              </div>
            ) : applicationStatusData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <FileText className="w-12 h-12 text-muted opacity-30 mb-3" strokeWidth={1} />
                <p className="font-medium text-secondary mb-1">No application records</p>
                <p className="text-sm text-muted">No applications found for the selected period</p>
              </div>
            ) : (
              <div className="space-y-5">
                {applicationStatusData.map((item) => (
                  <div key={item.status}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="capitalize text-secondary">
                        {item.status.replaceAll("_", " ")}
                      </span>
                      <span className="font-semibold text-primary">{item.count}</span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-tertiary relative">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-accent to-accent-muted transition-all duration-700 ease-out"
                        style={{
                          width: `${
                            (item.count /
                              Math.max(filteredApplications.length, 1)) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Organizations by Category */}
        <div className="card card-elevated overflow-hidden">
          <div className="p-5 border-b border-subtle">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-bg flex items-center justify-center">
                  <Building2 size={18} className="text-emerald" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-semibold text-primary">Organizations by Category</h3>
                  <p className="text-xs text-muted">Distribution of registered organizations</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-sm text-muted">Loading report...</p>
                </div>
              </div>
            ) : organizationCategoryData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Building2 className="w-12 h-12 text-muted opacity-30 mb-3" strokeWidth={1} />
                <p className="font-medium text-secondary mb-1">No organization records</p>
                <p className="text-sm text-muted">No organizations found in the database</p>
              </div>
            ) : (
              <div className="space-y-5">
                {organizationCategoryData.map((item) => (
                  <div key={item.category}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-secondary capitalize">{item.category.replaceAll("_", " ")}</span>
                      <span className="font-semibold text-primary">{item.count}</span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-tertiary relative">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald to-emerald/70 transition-all duration-700 ease-out"
                        style={{
                          width: `${
                            (item.count / Math.max(organizations.length, 1)) * 100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Semester Comparison */}
      <section className="card card-elevated overflow-hidden" aria-label="Semester comparison">
        <div className="p-5 border-b border-subtle">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-success-bg flex items-center justify-center">
              <TrendingUp size={18} className="text-success" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="font-semibold text-primary">Semester Comparison</h3>
              <p className="text-xs text-muted">Application submissions across academic semesters</p>
            </div>
          </div>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm text-muted">Loading semester data...</p>
              </div>
            </div>
          ) : semesterComparison.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <BarChart3 className="w-12 h-12 text-muted opacity-30 mb-3" strokeWidth={1} />
              <p className="font-medium text-secondary mb-1">No semester records</p>
              <p className="text-sm text-muted">No semester data available for comparison</p>
            </div>
          ) : (
            <div className="space-y-5">
              {semesterComparison.map((item) => (
                <div key={item.semester}>
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="text-secondary">{item.semester}</span>
                    <span className="text-tertiary">
                      {item.applications} applications
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-tertiary relative">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-accent to-accent-muted transition-all duration-700 ease-out"
                      style={{
                        width: `${
                          (item.applications / maximumSemesterValue) * 100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Organization Membership Report */}
      <section className="card card-elevated overflow-hidden" aria-label="Organization membership report">
        <div className="p-5 border-b border-subtle">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent-bg flex items-center justify-center">
              <Users size={18} className="text-accent" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="font-semibold text-primary">Organization Membership Report</h3>
              <p className="text-xs text-muted">Active memberships for the selected semester</p>
            </div>
          </div>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm text-muted">Loading membership data...</p>
              </div>
            </div>
          ) : organizationMembershipData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Users className="w-12 h-12 text-muted opacity-30 mb-3" strokeWidth={1} />
              <p className="font-medium text-secondary mb-1">No organization records</p>
              <p className="text-sm text-muted">No membership data available</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table w-full min-w-[600px]">
                <thead>
                  <tr>
                    <th scope="col">Organization</th>
                    <th scope="col">Category</th>
                    <th scope="col" className="text-center">Members</th>
                    <th scope="col">Distribution</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-subtle">
                  {organizationMembershipData.map((item) => (
                    <tr key={item.organization} className="hover:bg-tertiary/50 transition-colors">
                      <td className="font-medium text-primary">{item.organization}</td>
                      <td className="text-tertiary capitalize">{item.category.replaceAll("_", " ")}</td>
                      <td className="text-center font-semibold text-primary">
                        {item.member_count}
                      </td>
                      <td>
                        <div className="h-2 overflow-hidden rounded-full bg-tertiary max-w-xs">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-accent to-accent-muted transition-all duration-700 ease-out"
                            style={{
                              width: `${
                                (item.member_count / maximumOrganizationMembers) *
                                100
                              }%`,
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Export Center */}
      <section className="card card-elevated overflow-hidden" aria-label="Export center">
        <div className="p-5 border-b border-subtle">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-warning-bg flex items-center justify-center">
              <Download size={18} className="text-warning" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="font-semibold text-primary">Export Center</h3>
              <p className="text-xs text-muted">Download reports as CSV files for spreadsheet applications</p>
            </div>
          </div>
        </div>

        <div className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                title: "Organizations",
                description: "Organization details and categories",
                action: exportOrganizations,
                icon: Building2,
                color: "accent",
              },
              {
                title: "Applications",
                description: "Application records and statuses",
                action: exportApplications,
                icon: FileText,
                color: "info",
              },
              {
                title: "Memberships",
                description: "Organization membership records",
                action: exportMemberships,
                icon: Users,
                color: "emerald",
              },
              {
                title: "Semester Comparison",
                description: "Application and membership summaries",
                action: exportSemesterComparison,
                icon: TrendingUp,
                color: "success",
              },
            ].map((report) => {
              const Icon = report.icon;
              const colors = colorStyles[report.color] || colorStyles.accent;

              return (
                <button
                  key={report.title}
                  onClick={report.action}
                  disabled={loading}
                  className={`card card-interactive group p-4 flex items-start gap-3 ${colors.bg} border ${colors.border} transition-all duration-200`}
                >
                  <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${colors.iconBg} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                    <Icon size={20} className={colors.iconText} strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-semibold text-primary group-hover:text-accent transition-colors">
                      {report.title}
                    </span>
                    <span className="mt-1 block text-xs text-tertiary">
                      {report.description}
                    </span>
                    <span className="mt-3 flex items-center gap-1 text-xs text-accent">
                      <Download size={12} strokeWidth={2} />
                      Download CSV
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <p className="text-xs text-muted text-center">
        Current semester: {currentSemester?.name || "No active semester"}. Data
        retrieved from your Supabase database.
      </p>
    </div>
  );
}

export default Analytics;