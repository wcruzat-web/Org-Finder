import { useEffect, useState } from "react";

import {
  getSemesters,
  createSemester,
  updateSemester,
} from "../services/semesterService";
import { Plus, Calendar, Loader2, Save, X, Edit2 } from "lucide-react";

const emptyForm = {
  name: "",
  starts_on: "",
  ends_on: "",
};

const getSemesterStatus = (semester) => {
  const today = new Date().toISOString().slice(0, 10);

  if (today < semester.starts_on) return "Upcoming";
  if (today > semester.ends_on) return "Ended";
  return "Active";
};

const statusStyles = {
  Active: "badge-emerald",
  Upcoming: "badge-info",
  Ended: "badge-neutral",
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

  const fetchSemesters = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getSemesters();
      setSemesters(response.semesters || []);
    } catch (err) {
      setError(err.message || "Failed to load semesters.");
    } finally {
      setLoading(false);
    }
  };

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
    setSuccess("");
  };

  const handleEdit = (semester) => {
    setForm({
      name: semester.name,
      starts_on: semester.starts_on,
      ends_on: semester.ends_on,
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

    if (form.starts_on > form.ends_on) {
      setError("The start date cannot be after the end date.");
      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        await updateSemester(editingId, form);
        setSuccess("Semester updated successfully.");
      } else {
        await createSemester(form);
        setSuccess("Semester created successfully.");
      }

      resetForm();
      await fetchSemesters();
    } catch (err) {
      setError(err.message || "Failed to save semester.");
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const inputStyles = "input input-lg";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-muted uppercase">
            Data Management
          </p>
          <h1 className="font-display font-bold text-3xl text-primary mt-1">
            Semesters
          </h1>
          <p className="mt-2 text-sm text-tertiary">
            Manage academic semester schedules.
          </p>
        </div>

        <button
          onClick={() => {
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(true);
            setError("");
            setSuccess("");
          }}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={18} strokeWidth={2} />
          Add Semester
        </button>
      </div>

      {error && (
        <div className="card border-error-border bg-error-bg p-4 flex items-start gap-3 animate-slideUp">
          <svg className="w-5 h-5 text-error flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-error font-medium">{error}</p>
        </div>
      )}

      {success && (
        <div className="card border-success-border bg-success-bg p-4 flex items-start gap-3 animate-slideUp">
          <svg className="w-5 h-5 text-success flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <p className="text-success font-medium">{success}</p>
        </div>
      )}

      {/* Add/Edit Semester Modal */}
      {showForm && (
        <div className="modal-backdrop" onClick={resetForm}>
          <div className="modal max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingId ? "Edit Semester" : "Add Semester"}</h3>
              <button
                onClick={resetForm}
                disabled={saving}
                className="modal-close"
                aria-label="Close modal"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-body space-y-4" id="semester-form">
              <div className="form-group">
                <label htmlFor="semester-name" className="label">Semester Name</label>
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
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="form-group">
                  <label htmlFor="semester-start" className="label">Start Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" strokeWidth={2} />
                    <input
                      id="semester-start"
                      type="date"
                      name="starts_on"
                      value={form.starts_on}
                      onChange={handleChange}
                      required
                      className="input input-lg pl-10"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="semester-end" className="label">End Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" strokeWidth={2} />
                    <input
                      id="semester-end"
                      type="date"
                      name="ends_on"
                      value={form.ends_on}
                      onChange={handleChange}
                      min={form.starts_on || undefined}
                      required
                      className="input input-lg pl-10"
                    />
                  </div>
                </div>
              </div>
            </form>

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
                className="btn btn-primary flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                    Saving...
                  </>
                ) : editingId ? (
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
        <div className="table-container">
          <table className="table" role="grid">
            <thead>
              <tr>
                <th scope="col" className="w-[56px] text-center"></th>
                <th scope="col">Semester</th>
                <th scope="col">Start Date</th>
                <th scope="col">End Date</th>
                <th scope="col">Status</th>
                <th scope="col" className="w-[100px] text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted">
                      <Loader2 className="w-8 h-8 animate-spin text-accent" strokeWidth={2} />
                      <p>Loading semesters...</p>
                    </div>
                  </td>
                </tr>
              ) : semesters.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted">
                      <Calendar className="w-12 h-12 opacity-30" strokeWidth={1} />
                      <p className="font-medium text-secondary">No semesters found</p>
                      <p className="text-sm">Create your first semester to get started</p>
                    </div>
                  </td>
                </tr>
              ) : (
                semesters.map((semester, index) => {
                  const status = getSemesterStatus(semester);

                  return (
                    <tr
                      key={semester.id}
                      className="animate-slideUp"
                      style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
                    >
                      <td className="w-[56px] text-center">
                        <div className="w-10 h-10 rounded-xl bg-accent-bg flex items-center justify-center mx-auto">
                          <Calendar size={18} className="text-accent" strokeWidth={2} />
                        </div>
                      </td>

                      <td>
                        <p className="font-medium text-primary">{semester.name}</p>
                      </td>

                      <td className="whitespace-nowrap text-tertiary">
                        {formatDate(semester.starts_on)}
                      </td>

                      <td className="whitespace-nowrap text-tertiary">
                        {formatDate(semester.ends_on)}
                      </td>

                      <td className="text-center">
                        <span className={statusStyles[status]}>
                          {status}
                        </span>
                      </td>

                      <td className="w-[100px] text-center">
                        <button
                          onClick={() => handleEdit(semester)}
                          className="btn btn-secondary btn-sm mx-auto"
                          aria-label={`Edit ${semester.name}`}
                        >
                          <Edit2 size={14} strokeWidth={2} />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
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