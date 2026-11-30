
import { useCallback, useEffect, useState } from "react";
import {
  getSemesters,
  createSemester,
  updateSemester,
} from "../services/semesterService";
import {
  Plus,
  Calendar,
  Loader2,
  Save,
  X,
  Edit2,
  Clock,
  CheckCircle2,
  CalendarClock,
} from "lucide-react";

const emptyForm = {
  name: "",
  starts_on: "",
  ends_on: "",
};

// Use local date instead of UTC to avoid timezone-related status errors.
const getLocalDateString = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getSemesterStatus = (semester) => {
  if (!semester.starts_on || !semester.ends_on) {
    return "Unknown";
  }

  const today = getLocalDateString();

  if (today < semester.starts_on) {
    return "Upcoming";
  }

  if (today > semester.ends_on) {
    return "Ended";
  }

  return "Active";
};

const statusConfig = {
  Active: {
    label: "Active",
    className:
      "bg-emerald-50 text-emerald-700 border border-emerald-200",
    icon: CheckCircle2,
  },
  Upcoming: {
    label: "Upcoming",
    className:
      "bg-blue-50 text-blue-700 border border-blue-200",
    icon: CalendarClock,
  },
  Ended: {
    label: "Ended",
    className:
      "bg-slate-100 text-slate-600 border border-slate-200",
    icon: Clock,
  },
  Unknown: {
    label: "Unknown",
    className:
      "bg-amber-50 text-amber-700 border border-amber-200",
    icon: Clock,
  },
};

function Semesters() {
  const [semesters, setSemesters] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchSemesters = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      setError("");

      const response = await getSemesters();

      setSemesters(response.semesters || []);
    } catch (err) {
      setError(err.message || "Failed to load semesters.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadSemesters = async () => {
      try {
        const response = await getSemesters();

        if (isMounted) {
          setSemesters(response.semesters || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load semesters.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadSemesters();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
    setError("");
  };

  const handleAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleEdit = (semester) => {
    setForm({
      name: semester.name || "",
      starts_on: semester.starts_on || "",
      ends_on: semester.ends_on || "",
    });

    setEditingId(semester.id);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter a semester name.");
      return;
    }

    if (!form.starts_on || !form.ends_on) {
      setError("Please select both the start and end dates.");
      return;
    }

    if (form.starts_on > form.ends_on) {
      setError("The start date cannot be after the end date.");
      return;
    }

    const isEditing = editingId !== null;

    try {
      setSaving(true);

      const payload = {
        ...form,
        name: form.name.trim(),
      };

      if (isEditing) {
        await updateSemester(editingId, payload);
      } else {
        await createSemester(payload);
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await fetchSemesters(false);

      setSuccess(
        isEditing
          ? "Semester updated successfully."
          : "Semester created successfully."
      );
    } catch (err) {
      setError(err.message || "Failed to save semester.");
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const inputStyles = "input input-lg";

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            Data Management
          </p>

          <h1 className="mt-1 font-display text-3xl font-bold text-primary">
            Semesters
          </h1>

          <p className="mt-2 text-sm text-tertiary">
            Manage academic semester schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="btn btn-primary inline-flex items-center justify-center gap-2 self-start"
        >
          <Plus size={18} strokeWidth={2} />
          Add Semester
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="card flex items-start gap-3 border border-error-border bg-error-bg p-4 animate-slideUp">
          <svg
            className="h-5 w-5 flex-shrink-0 text-error"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>

          <p className="text-sm font-medium text-error">{error}</p>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="card flex items-start gap-3 border border-success-border bg-success-bg p-4 animate-slideUp">
          <CheckCircle2
            className="h-5 w-5 flex-shrink-0 text-success"
            strokeWidth={2}
          />

          <p className="text-sm font-medium text-success">{success}</p>
        </div>
      )}

      {/* Add/Edit Semester Modal */}
      {showForm && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!saving) {
              resetForm();
            }
          }}
        >
          <div
            className="modal w-full max-w-md"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header">
              <div>
                <h3 className="modal-title">
                  {editingId !== null ? "Edit Semester" : "Add Semester"}
                </h3>

                <p className="mt-1 text-xs text-muted">
                  Enter the semester name and schedule.
                </p>
              </div>

              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="modal-close"
                aria-label="Close modal"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleSubmit}
              className="modal-body space-y-5"
              id="semester-form"
            >
              {/* Semester Name */}
              <div className="form-group">
                <label htmlFor="semester-name" className="label">
                  Semester Name
                </label>

                <input
                  id="semester-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. First Semester 2026-2027"
                  required
                  className={inputStyles}
                  autoFocus
                  disabled={saving}
                />
              </div>

              {/* Semester Dates */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="form-group">
                  <label htmlFor="semester-start" className="label">
                    Start Date
                  </label>

                  <div className="relative">
                    <Calendar
                      className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                      strokeWidth={2}
                    />

                    <input
                      id="semester-start"
                      type="date"
                      name="starts_on"
                      value={form.starts_on}
                      onChange={handleChange}
                      required
                      className="input input-lg pl-10"
                      disabled={saving}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="semester-end" className="label">
                    End Date
                  </label>

                  <div className="relative">
                    <Calendar
                      className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                      strokeWidth={2}
                    />

                    <input
                      id="semester-end"
                      type="date"
                      name="ends_on"
                      value={form.ends_on}
                      onChange={handleChange}
                      min={form.starts_on || undefined}
                      required
                      className="input input-lg pl-10"
                      disabled={saving}
                    />
                  </div>
                </div>
              </div>
            </form>

            {/* Modal Footer */}
            <div className="modal-footer">
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="btn btn-secondary"
              >
                Cancel
              </button>

              <button
                type="submit"
                form="semester-form"
                disabled={saving}
                className="btn btn-primary inline-flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={2}
                    />
                    Saving...
                  </>
                ) : editingId !== null ? (
                  <>
                    <Save size={16} strokeWidth={2} />
                    Save Changes
                  </>
                ) : (
                  <>
                    <Save size={16} strokeWidth={2} />
                    Save Semester
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Semesters Table */}
      <div className="card card-elevated overflow-hidden">
        <div className="border-b border-subtle px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-primary">
                Semester Records
              </h2>

              <p className="mt-1 text-xs text-muted">
                {loading
                  ? "Loading semester records..."
                  : `${semesters.length} ${
                      semesters.length === 1 ? "semester" : "semesters"
                    }`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => fetchSemesters(true)}
              disabled={loading}
              className="btn btn-secondary btn-sm inline-flex items-center justify-center gap-2"
            >
              <Loader2
                size={14}
                className={loading ? "animate-spin" : "hidden"}
              />
              <Calendar
                size={14}
                className={loading ? "hidden" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="table-container">
          <table className="table w-full min-w-[760px]">
            <thead>
              <tr>
                <th scope="col" className="w-14 text-center">
                  #
                </th>

                <th scope="col" className="text-left">
                  Semester
                </th>

                <th scope="col" className="w-40 text-left">
                  Start Date
                </th>

                <th scope="col" className="w-40 text-left">
                  End Date
                </th>

                <th scope="col" className="w-32 text-center">
                  Status
                </th>

                <th scope="col" className="w-32 text-center">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted">
                      <Loader2
                        className="h-8 w-8 animate-spin text-accent"
                        strokeWidth={2}
                      />

                      <p className="text-sm">Loading semesters...</p>
                    </div>
                  </td>
                </tr>
              ) : semesters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted">
                      <Calendar
                        className="h-12 w-12 opacity-30"
                        strokeWidth={1}
                      />

                      <p className="font-medium text-secondary">
                        No semesters found
                      </p>

                      <p className="text-sm">
                        Create your first semester to get started.
                      </p>

                      <button
                        type="button"
                        onClick={handleAdd}
                        className="btn btn-primary btn-sm mt-2 inline-flex items-center gap-2"
                      >
                        <Plus size={14} />
                        Add Semester
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                semesters.map((semester, index) => {
                  const status = getSemesterStatus(semester);
                  const config = statusConfig[status] || statusConfig.Unknown;
                  const StatusIcon = config.icon;

                  return (
                    <tr
                      key={semester.id}
                      className="animate-slideUp transition-colors hover:bg-tertiary/30"
                      style={{
                        animationDelay: `${Math.min(index * 30, 300)}ms`,
                      }}
                    >
                      {/* Row Number */}
                      <td className="w-14 text-center">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-tertiary text-xs font-semibold text-muted">
                          {index + 1}
                        </span>
                      </td>

                      {/* Semester */}
                      <td className="text-left">
                        <div className="flex items-center gap-3">
                          <div className="hidden h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-accent-bg sm:flex">
                            <Calendar
                              size={17}
                              className="text-accent"
                              strokeWidth={1.8}
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="font-semibold text-primary">
                              {semester.name}
                            </p>

                            <p className="mt-0.5 text-xs text-muted">
                              Academic schedule
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Start Date */}
                      <td className="whitespace-nowrap text-left text-sm text-secondary">
                        {formatDate(semester.starts_on)}
                      </td>

                      {/* End Date */}
                      <td className="whitespace-nowrap text-left text-sm text-secondary">
                        {formatDate(semester.ends_on)}
                      </td>

                      {/* Status */}
                      <td className="text-center">
                        <span
                          className={`inline-flex min-w-[92px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${config.className}`}
                        >
                          <StatusIcon size={13} strokeWidth={2} />
                          {config.label}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="text-center">
                        <div className="flex items-center justify-center">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              handleEdit(semester);
                            }}
                            className="btn btn-secondary btn-sm inline-flex min-w-[76px] items-center justify-center gap-2"
                            aria-label={`Edit ${semester.name}`}
                            title={`Edit ${semester.name}`}
                          >
                            <Edit2 size={14} strokeWidth={2} />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Semesters;
