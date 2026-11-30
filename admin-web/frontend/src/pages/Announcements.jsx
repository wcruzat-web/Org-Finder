import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Trash2, X, AlertTriangle } from "lucide-react";
import supabase from "../lib/supabase";

const REMOVAL_REASONS = [
  "Spam",
  "Inappropriate content",
  "Misleading information",
  "Violation of organization guidelines",
  "Duplicate announcement",
  "Other",
];

function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [selectedReason, setSelectedReason] = useState("");
  const [customReason, setCustomReason] = useState("");

  const fetchAnnouncements = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("announcements")
        .select(
          `
          id,
          organization_id,
          author_id,
          audience,
          title,
          body,
          removed_at,
          created_at,
          organization:organizations!announcements_organization_id_fkey (
            name
          )
        `,
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      setAnnouncements(data ?? []);
      setErrorMessage("");
    } catch (error) {
      console.error("error fetching announcements:", error);
      setErrorMessage(error.message || "Unable to fetch announcements.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAnnouncements();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchAnnouncements]);

  const openDeleteModal = (announcement) => {
    setSelectedAnnouncement(announcement);
    setSelectedReason("");
    setCustomReason("");
    setErrorMessage("");
  };

  const closeDeleteModal = () => {
    if (deletingId !== null) return;

    setSelectedAnnouncement(null);
    setSelectedReason("");
    setCustomReason("");
  };

  const handleDelete = async () => {
    if (!selectedAnnouncement || !selectedReason) {
      setErrorMessage("Please select a removal reason.");
      return;
    }

    const finalReason =
      selectedReason === "Other" ? customReason.trim() : selectedReason;

    if (!finalReason) {
      setErrorMessage("Please provide a custom removal reason.");
      return;
    }

    try {
      setDeletingId(selectedAnnouncement.id);
      setErrorMessage("");

      const { error } = await supabase.rpc("admin_remove_announcement", {
        p_announcement_id: selectedAnnouncement.id,
        p_removal_reason: finalReason,
      });

      if (error) throw error;

      setAnnouncements((current) =>
        current.filter((item) => item.id !== selectedAnnouncement.id),
      );

      setSelectedAnnouncement(null);
      setSelectedReason("");
      setCustomReason("");
    } catch (error) {
      console.error("error deleting announcement:", error);
      setErrorMessage(error.message || "Unable to delete announcement.");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Unknown date";

    return new Date(date).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };
  const getAudienceBadge = (audience) => {
    const badge = {
      all: { class: "badge-primary", label: "All Students" },
      officers: { class: "badge-emerald", label: "Officers Only" },
    };

    return (
      badge[audience?.toLowerCase()] || {
        class: "badge-neutral",
        label: audience,
      }
    );
  };
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-muted uppercase">
            Data Management
          </p>
          <h1 className="font-display font-bold text-3xl text-primary mt-1">
            Announcements
          </h1>
          <p className="mt-2 text-sm text-tertiary">
            Manage announcements published by organizations.
          </p>
        </div>

        <button
          onClick={() => {
            setLoading(true);
            fetchAnnouncements();
          }}
          disabled={loading}
          className="btn btn-secondary flex items-center gap-2"
        >
          <RefreshCw
            size={16}
            strokeWidth={2}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Announcements List */}
      <div className="card card-elevated overflow-hidden">
        <div className="p-5 border-b border-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-semibold text-primary">
              Organization Announcements
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {announcements.length} announcement
              {announcements.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {errorMessage && !selectedAnnouncement && (
          <div className="mx-4 mt-4 card border-error-border bg-error-bg p-3 flex items-start gap-3 animate-slideUp">
            <AlertTriangle
              className="w-5 h-5 text-error flex-shrink-0 mt-0.5"
              strokeWidth={2}
            />
            <p className="text-error text-sm">{errorMessage}</p>
          </div>
        )}

        <div className="divide-y divide-subtle">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2
                className="w-8 h-8 animate-spin text-accent mb-3"
                strokeWidth={2}
              />
              <p className="text-muted">Loading announcements...</p>
            </div>
          ) : announcements.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <svg
                className="w-16 h-16 text-muted opacity-30 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              <p className="font-medium text-secondary mb-1">
                No announcements found
              </p>
              <p className="text-sm text-muted">
                Announcements from organizations will appear here
              </p>
            </div>
          ) : (
            announcements.map((announcement, index) => (
              <div
                key={announcement.id}
                className="p-5 hover:bg-tertiary/50 transition-colors animate-slideUp"
                style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="badge badge-primary">
                        {announcement.organization?.name ??
                          "Unknown organization"}
                      </span>

                      {announcement.audience?.toLowerCase() !== "members" &&
                        (() => {
                          const b = getAudienceBadge(announcement.audience);
                          return <span className={b.class}>{b.label}</span>;
                        })()}
                    </div>

                    <h4 className="font-semibold text-lg text-primary mb-2">
                      {announcement.title}
                    </h4>

                    <p className="text-sm leading-relaxed text-tertiary whitespace-pre-wrap break-words">
                      {announcement.body}
                    </p>

                    <p className="mt-3 text-xs text-muted flex items-center gap-1">
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      Published: {formatDate(announcement.created_at)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-center">
                    <button
                      onClick={() => openDeleteModal(announcement)}
                      className="btn btn-danger btn-sm"
                      aria-label={`Delete announcement: ${announcement.title}`}
                    >
                      <Trash2 size={14} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {selectedAnnouncement && (
        <div className="modal-backdrop" onClick={closeDeleteModal}>
          <div
            className="modal max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-error-bg flex items-center justify-center">
                  <AlertTriangle
                    size={20}
                    className="text-error"
                    strokeWidth={2}
                  />
                </div>
                <h3 className="modal-title">Remove Announcement</h3>
              </div>
              <button
                onClick={closeDeleteModal}
                disabled={deletingId !== null}
                className="modal-close"
                aria-label="Close modal"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="modal-body space-y-4">
              <p className="text-sm text-tertiary">
                You are about to permanently delete this announcement:
              </p>

              <div className="card p-4">
                <p className="font-semibold text-primary">
                  {selectedAnnouncement.title}
                </p>
                <p className="mt-1 text-xs text-tertiary">
                  From:{" "}
                  {selectedAnnouncement.organization?.name ??
                    "Unknown organization"}
                </p>
              </div>

              <div>
                <label htmlFor="removal-reason" className="label">
                  Reason for Removal
                </label>
                <select
                  id="removal-reason"
                  value={selectedReason}
                  onChange={(event) => {
                    setSelectedReason(event.target.value);
                    setErrorMessage("");
                  }}
                  className="input"
                  disabled={deletingId !== null}
                >
                  <option value="" disabled>
                    Select a reason
                  </option>

                  {REMOVAL_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>

              {selectedReason === "Other" && (
                <div>
                  <label htmlFor="custom-reason" className="label">
                    Custom Reason
                  </label>
                  <textarea
                    id="custom-reason"
                    value={customReason}
                    onChange={(event) => setCustomReason(event.target.value)}
                    placeholder="Enter the reason for removal..."
                    rows={3}
                    className="input resize-none"
                    disabled={deletingId !== null}
                  />
                </div>
              )}

              {errorMessage && (
                <div className="card border-error-border bg-error-bg p-3 flex items-start gap-3">
                  <AlertTriangle
                    className="w-5 h-5 text-error flex-shrink-0 mt-0.5"
                    strokeWidth={2}
                  />
                  <p className="text-error text-sm">{errorMessage}</p>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                onClick={closeDeleteModal}
                disabled={deletingId !== null}
                className="btn btn-secondary"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={
                  deletingId !== null ||
                  !selectedReason ||
                  (selectedReason === "Other" && !customReason.trim())
                }
                className="btn btn-danger flex items-center gap-2"
              >
                {deletingId !== null ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} strokeWidth={2} />
                    Confirm Deletion
                  </>
                )}
              </button>
            </div>

            <p className="px-6 pb-4 text-xs text-muted text-center">
              This action is permanent. The organization will receive a
              notification explaining the removal.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Announcements;
