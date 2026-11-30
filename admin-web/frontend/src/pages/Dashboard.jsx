import { useEffect, useState } from "react";
import { Building2, FileText, Users, TrendingUp, BarChart2, ArrowUpRight } from "lucide-react";
import supabase from "../lib/supabase";

function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statistics, setStatistics] = useState({
    activeOrganizations: 0,
    totalOrganizations: 0,
    applicationsThisSemester: 0,
  });
  const [semesters, setSemesters] = useState([]);
  const [organizations, setOrganizations] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    setLoading(true);
    setError("");

    try {
      const [
        { data: organizationData, error: organizationError },
        { data: monitoringData, error: monitoringError },
        { data: semesterData, error: semesterError },
        { data: applicationData, error: applicationError },
      ] = await Promise.all([
        supabase.from("organizations").select("id, category"),

        supabase
          .from("org_monitoring")
          .select("organization_id, last_posted_at"),

        supabase
          .from("semesters")
          .select("id, name, starts_on, ends_on")
          .order("starts_on", { ascending: true }),

        supabase.from("applications").select("submitted_at"),
      ]);

      if (organizationError) throw organizationError;
      if (monitoringError) throw monitoringError;
      if (semesterError) throw semesterError;
      if (applicationError) throw applicationError;

      const now = new Date();

      const monitoringMap = new Map(
        (monitoringData || []).map((record) => [
          record.organization_id,
          new Date(record.last_posted_at),
        ]),
      );

      const activeOrganizations = (organizationData || []).filter(
        (organization) => {
          const lastPosted = monitoringMap.get(organization.id);

          return (
            lastPosted &&
            now.getTime() - lastPosted.getTime() <= 30 * 24 * 60 * 60 * 1000 &&
            lastPosted <= now
          );
        },
      ).length;

      const currentSemester = (semesterData || []).find((semester) => {
        const today = now.toISOString().slice(0, 10);

        return today >= semester.starts_on && today <= semester.ends_on;
      });

      const applications = applicationData || [];

      const applicationsThisSemester = currentSemester
        ? applications.filter((application) => {
            const submittedDate = new Date(application.submitted_at)
              .toISOString()
              .slice(0, 10);

            return (
              submittedDate >= currentSemester.starts_on &&
              submittedDate <= currentSemester.ends_on
            );
          }).length
        : 0;

      const semesterStatistics = (semesterData || []).map((semester) => {
        const count = applications.filter((application) => {
          const submittedDate = new Date(application.submitted_at)
            .toISOString()
            .slice(0, 10);

          return (
            submittedDate >= semester.starts_on &&
            submittedDate <= semester.ends_on
          );
        }).length;

        return {
          label: semester.name,
          value: count,
          isCurrent: semester.id === currentSemester?.id,
        };
      });

      const categoryCounts = (organizationData || []).reduce(
        (counts, organization) => {
          const category = organization.category || "Uncategorized";

          counts[category] = (counts[category] || 0) + 1;

          return counts;
        },
        {},
      );

      const organizationOverview = Object.entries(categoryCounts)
        .map(([name, count]) => ({
          name,
          count,
          percentage:
            organizationData.length > 0
              ? (count / organizationData.length) * 100
              : 0,
        }))
        .sort((a, b) => b.count - a.count);

      setStatistics({
        activeOrganizations,
        totalOrganizations: organizationData.length,
        applicationsThisSemester,
      });

      setSemesters(semesterStatistics.slice(-6));
      setOrganizations(organizationOverview);
    } catch (err) {
      console.error("dashboard data error:", err);
      setError("Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  const statisticCards = [
    {
      label: "Active organizations",
      value: statistics.activeOrganizations,
      change: "Posted within the last 30 days",
      icon: Building2,
      color: "accent",
      trend: "+12%",
      trendPositive: true,
    },
    {
      label: "Applications this semester",
      value: statistics.applicationsThisSemester,
      change: "Applications submitted this semester",
      icon: FileText,
      color: "info",
      trend: "+8%",
      trendPositive: true,
    },
    {
      label: "Total organizations",
      value: statistics.totalOrganizations,
      change: "Registered organizations",
      icon: Users,
      color: "emerald",
      trend: "+5%",
      trendPositive: true,
    },
  ];

  const maximumApplications = Math.max(
    ...semesters.map((semester) => semester.value),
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
      {/* Error Banner */}
      {error && (
        <div className="card border-error-border bg-error-bg p-4 flex items-start gap-3 animate-slideUp">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-error-bg flex items-center justify-center">
            <svg className="w-5 h-5 text-error" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-error">{error}</p>
            <button
              onClick={fetchDashboardData}
              className="mt-2 text-sm font-medium text-accent hover:underline"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-muted uppercase">
            Welcome back
          </p>
          <h1 className="font-display font-bold text-3xl md:text-4xl text-primary mt-1">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-tertiary">
            Here's what's happening with your organizations this semester.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary btn-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Export
          </button>
          <button className="btn btn-primary btn-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Report
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Key statistics">
        {statisticCards.map((stat, index) => {
          const Icon = stat.icon;
          const colors = colorStyles[stat.color] || colorStyles.accent;

          return (
            <div
              key={stat.label}
              className={`card card-interactive relative overflow-hidden group ${colors.bg} border ${colors.border} animate-slideUp delay-${index + 1}`}
            >
              {/* Accent indicator */}
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent" />

              <div className="p-5 relative">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      {stat.label}
                    </p>
                    <div className="mt-3 flex items-baseline gap-2">
                      <h3 className="font-display font-bold text-3xl text-primary">
                        {loading ? (
                          <span className="skeleton h-8 w-24" />
                        ) : (
                          stat.value.toLocaleString()
                        )}
                      </h3>
                      <span className={`font-medium text-xs ${stat.trendPositive ? "text-success" : "text-error"} flex items-center gap-1`}>
                        <ArrowUpRight size={12} strokeWidth={2.5} />
                        {stat.trend}
                      </span>
                    </div>
                  </div>

                  <div className={`flex-shrink-0 w-12 h-12 rounded-xl ${colors.iconBg} flex items-center justify-center`}>
                    <Icon size={24} className={colors.iconText} strokeWidth={1.5} />
                  </div>
                </div>

                <p className="mt-4 text-xs text-tertiary">{stat.change}</p>

                {/* Subtle hover effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-accent-bg/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4" aria-label="Charts and analytics">
        {/* Applications Chart */}
        <div className="lg:col-span-7 card card-elevated overflow-hidden">
          <div className="p-5 border-b border-subtle">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 rounded-lg bg-accent-bg flex items-center justify-center">
                    <BarChart2 size={16} className="text-accent" strokeWidth={2} />
                  </div>
                  <h3 className="font-display font-semibold text-lg text-primary">
                    Applications per Semester
                  </h3>
                </div>
                <p className="text-xs text-muted">
                  Submitted throughout the academic year
                </p>
              </div>

              <div className="flex items-center gap-3 text-[11px] text-tertiary">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-accent" />
                  Current semester
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-tertiary" />
                  Previous semesters
                </span>
              </div>
            </div>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="flex h-[220px] items-center justify-center">
                <div className="text-center">
                  <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-sm text-muted">Loading applications...</p>
                </div>
              </div>
            ) : semesters.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center">
                <div className="text-center">
                  <BarChart2 size={48} className="text-muted mx-auto mb-3 opacity-30" strokeWidth={1} />
                  <p className="text-sm text-muted">No semester data available.</p>
                </div>
              </div>
            ) : (
              <div className="flex h-[220px] items-end justify-around gap-2.5 px-2">
                {semesters.map((semester, index) => (
                  <div
                    key={semester.label}
                    className="flex h-full flex-1 flex-col items-center justify-end transition-all duration-500"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <span className="mb-2 text-xs font-medium text-secondary opacity-0 group-hover:opacity-100 transition-opacity">
                      {semester.value.toLocaleString()}
                    </span>

                    <div
                      className={`w-full max-w-[40px] rounded-t-lg transition-all duration-500 ease-out ${
                        semester.isCurrent
                          ? "bg-gradient-to-t from-accent to-accent-muted"
                          : "bg-tertiary"
                      }`}
                      style={{
                        height: `${
                          (semester.value / maximumApplications) * 150
                        }px`,
                      }}
                    />

                    <span className="mt-2.5 whitespace-nowrap text-[10px] font-medium text-muted">
                      {semester.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Organization Overview */}
        <div className="lg:col-span-5 card card-elevated overflow-hidden">
          <div className="p-5 border-b border-subtle">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 rounded-lg bg-emerald-bg flex items-center justify-center">
                    <Building2 size={16} className="text-emerald" strokeWidth={2} />
                  </div>
                  <h3 className="font-display font-semibold text-lg text-primary">
                    Organization Overview
                  </h3>
                </div>
                <p className="text-xs text-muted">
                  Distribution by category
                </p>
              </div>

              <span className="badge badge-primary">
                {loading
                  ? "Loading..."
                  : `${statistics.totalOrganizations} organizations`}
              </span>
            </div>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-12 skeleton rounded-lg" />
                ))}
              </div>
            ) : organizations.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center">
                <div className="text-center">
                  <Building2 size={48} className="text-muted mx-auto mb-3 opacity-30" strokeWidth={1} />
                  <p className="text-sm text-muted">No organizations available.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                {organizations.map((organization, index) => (
                  <div
                    key={organization.name}
                    className="group transition-all duration-200"
                    style={{ animationDelay: `${index * 40}ms` }}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-secondary truncate pr-2">{organization.name}</span>
                      <span className="font-semibold text-primary flex-shrink-0 ml-2">
                        {organization.count}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-tertiary relative">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-accent to-accent-muted transition-all duration-700 ease-out"
                        style={{
                          width: `${organization.percentage}%`,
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

      {/* Quick Actions */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Quick actions">
        {[
          {
            title: "Add Organization",
            description: "Register a new student organization",
            icon: Building2,
            color: "accent",
            href: "/admin/organizations",
          },
          {
            title: "Create Announcement",
            description: "Publish a campus-wide announcement",
            icon: FileText,
            color: "info",
            href: "/admin/announcements",
          },
          {
            title: "Manage Semesters",
            description: "Configure academic calendar dates",
            icon: TrendingUp,
            color: "emerald",
            href: "/admin/semesters",
          },
          {
            title: "View Analytics",
            description: "Detailed reports and insights",
            icon: BarChart2,
            color: "success",
            href: "/admin/analytics",
          },
        ].map((action, index) => {
          const Icon = action.icon;
          const colors = colorStyles[action.color] || colorStyles.accent;

          return (
            <a
              key={action.title}
              href={action.href}
              className={`card card-interactive group p-5 flex items-start gap-4 ${colors.bg} border ${colors.border} animate-slideUp delay-${index + 1}`}
            >
              <div className={`flex-shrink-0 w-11 h-11 rounded-xl ${colors.iconBg} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                <Icon size={22} className={colors.iconText} strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <h4 className="font-semibold text-primary group-hover:text-accent transition-colors">
                  {action.title}
                </h4>
                <p className="mt-1 text-sm text-tertiary">{action.description}</p>
              </div>
              <svg
                className="flex-shrink-0 ml-auto w-5 h-5 text-muted group-hover:text-accent transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </a>
          );
        })}
      </section>
    </div>
  );
}

export default Dashboard;