import { useLocation } from "react-router-dom";
import { Bell, Search, ChevronDown } from "lucide-react";
import { useState, useRef, useEffect } from "react";

const pageInfo = {
  "/admin/dashboard": {
    title: "Dashboard",
    description: "Overview of OrgApp activity this semester",
  },
  "/admin/accounts": {
    title: "Accounts",
    description: "Manage organization accounts",
  },
  "/admin/organizations": {
    title: "Organizations",
    description: "Manage registered organizations",
  },
  "/admin/announcements": {
    title: "Announcements",
    description: "Manage announcements",
  },
  "/admin/semesters": {
    title: "Semesters",
    description: "Manage academic semesters",
  },
  "/admin/analytics": {
    title: "Analytics & Reports",
    description: "View application and organization statistics",
  },
};

function AdminHeader() {
  const location = useLocation();
  const currentPage = pageInfo[location.pathname] || pageInfo["/admin/dashboard"];
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const notificationsRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="flex h-16 min-h-[64px] items-center justify-between gap-4 border-b border-subtle bg-secondary/80 backdrop-blur-sm px-4 md:px-6 sticky top-0 z-sticky">
      {/* Left: Page Title & Search */}
      <div className="flex flex-1 items-center gap-4 min-w-0">
        <div className="min-w-0">
          <h2 className="font-display font-semibold text-xl md:text-2xl text-primary truncate">
            {currentPage.title}
          </h2>
          <p className="mt-0.5 text-xs text-muted md:text-sm truncate">
            {currentPage.description}
          </p>
        </div>

        {/* Global Search */}
        <div className="relative hidden md:block w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" strokeWidth={2} />
          <input
            type="search"
            placeholder="Search organizations, announcements..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10 pr-4 bg-tertiary border-subtle placeholder:text-disabled focus:bg-secondary"
            aria-label="Global search"
          />
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Notifications */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            className="btn btn-ghost btn-icon relative"
          >
            <Bell size={20} strokeWidth={1.8} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error animate-pulse" />
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 card-elevated overflow-hidden animate-slideDown">
              <div className="p-4 border-b border-subtle">
                <h3 className="font-semibold text-primary">Notifications</h3>
              </div>
              <div className="py-2">
                <p className="px-4 py-8 text-center text-sm text-muted">
                  No new notifications
                </p>
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="btn btn-ghost btn-icon"
            aria-label="User menu"
          >
            <div className="w-8 h-8 rounded-xl bg-accent-primary flex items-center justify-center">
              <span className="font-display font-bold text-sm text-on-accent">AD</span>
            </div>
            <ChevronDown size={16} strokeWidth={2} className="text-muted" />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 card-elevated overflow-hidden animate-slideDown">
              <div className="px-4 py-3 border-b border-subtle">
                <p className="font-medium text-primary text-sm">Admin User</p>
                <p className="text-xs text-muted">Administrator</p>
              </div>
              <button className="w-full px-4 py-2 text-left text-sm text-tertiary hover:bg-tertiary hover:text-primary transition-colors">
                Profile Settings
              </button>
              <button className="w-full px-4 py-2 text-left text-sm text-tertiary hover:bg-tertiary hover:text-primary transition-colors">
                Preferences
              </button>
              <hr className="border-subtle my-1" />
              <button className="w-full px-4 py-2 text-left text-sm text-error hover:bg-error-bg hover:text-error transition-colors">
                Sign Out
              </button>
            </div>
          )}
        </div>

        {/* Mobile search toggle */}
        <button className="btn btn-ghost btn-icon md:hidden" aria-label="Search">
          <Search size={20} strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}

export default AdminHeader;