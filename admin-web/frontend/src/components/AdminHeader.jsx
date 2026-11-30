import { useLocation } from "react-router-dom";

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
  const currentPage =
    pageInfo[location.pathname] || pageInfo["/admin/dashboard"];

  return (
    <header className="sticky top-0 z-sticky flex h-16 min-h-[64px] items-center border-b border-subtle bg-secondary/80 px-4 backdrop-blur-sm md:px-6">
      <div className="min-w-0">
        <h2 className="truncate font-display text-xl font-semibold text-primary md:text-2xl">
          {currentPage.title}
        </h2>

        <p className="mt-0.5 truncate text-xs text-muted md:text-sm">
          {currentPage.description}
        </p>
      </div>
    </header>
  );
}

export default AdminHeader;
