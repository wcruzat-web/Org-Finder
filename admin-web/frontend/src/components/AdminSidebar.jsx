import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Megaphone,
  CalendarDays,
  BarChart3,
  LogOut,
  ChevronRight,
} from "lucide-react";
import appIcon from "../assets/app-icon.jpg";
import supabase from "../lib/supabase";

const sections = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "DATA MANAGEMENT",
    items: [
      { label: "Organizations", path: "/admin/organizations", icon: Building2 },
      { label: "Announcements", path: "/admin/announcements", icon: Megaphone },
      { label: "Semesters", path: "/admin/semesters", icon: CalendarDays },
    ],
  },
  {
    title: "ANALYTICS",
    items: [
      {
        label: "Analytics & Reports",
        path: "/admin/analytics",
        icon: BarChart3,
      },
    ],
  },
];

function AdminSidebar() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("Admin");

  useEffect(() => {
    const fetchAdminName = async () => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) return;

      const { data, error } = await supabase
        .from("accounts")
        .select("full_name")
        .eq("auth_user_id", user.id)
        .single();

      if (!error && data?.full_name) {
        setFullName(data.full_name);
      }
    };

    fetchAdminName();
  }, []);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error.message);
      return;
    }

    navigate("/login", { replace: true });
  };

  const initials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <aside className="flex h-full flex-col border-r border-subtle bg-secondary w-64 lg:w-72">
      {/* Logo Section */}
      <div className="flex-shrink-0 px-4 py-5 border-b border-subtle">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-accent-primary flex items-center justify-center overflow-hidden">
            <img
              src={appIcon}
              alt="OrgApp icon"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 overflow-hidden">
            <h1 className="font-display font-bold text-xl text-primary truncate">
              OrgApp
            </h1>
            <p className="text-xs text-muted mt-0.5 truncate">Admin Console</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="px-2 mb-2 text-[10px] font-semibold tracking-widest text-muted uppercase">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? "bg-accent-bg text-accent-primary border border-accent-border"
                          : "text-tertiary hover:bg-tertiary hover:text-primary"
                      } group`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                          <Icon size={18} strokeWidth={2} className="transition-transform duration-200 group-hover:scale-110" />
                        </div>
                        <span className="truncate block">{item.label}</span>
                        {isActive && (
                          <ChevronRight
                            size={14}
                            strokeWidth={2.5}
                            className="ml-auto text-accent-primary transition-transform duration-200"
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Section & Logout */}
      <div className="flex-shrink-0 border-t border-subtle p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-accent-primary flex items-center justify-center">
            <span className="font-display font-bold text-sm text-on-accent">
              {initials}
            </span>
          </div>
          <div className="min-w-0 flex-1 overflow-hidden">
            <p className="font-medium text-sm text-primary truncate">
              {fullName}
            </p>
            <p className="text-xs text-muted truncate">Administrator</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 text-tertiary hover:bg-tertiary hover:text-primary"
        >
          <LogOut size={18} strokeWidth={2} className="flex-shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default AdminSidebar;