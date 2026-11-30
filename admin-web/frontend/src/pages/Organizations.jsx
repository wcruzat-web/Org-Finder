import { useEffect, useState, useCallback } from "react";
import {
  getOrganizations,
  createOrganization,
} from "../services/organizationService";
import {
  getOrganizationOfficers,
  searchStudentAccounts,
  assignOrganizationOfficer,
  removeOrganizationOfficer,
} from "../services/organizationOfficerService";
import { uploadOrganizationImage } from "../services/imagekitService";
import supabase from "../lib/supabase";
import {
  Plus,
  Search,
  Filter,
  X,
  UserPlus,
  UserMinus,
  ChevronDown,
  Building2,
  Loader2,
  ImagePlus,
} from "lucide-react";

const courses = [
  {
    label: "BS Agricultural and Biosystems Engineering",
    value: "BS Agricultural and Biosystems Engineering",
  },
  { label: "BS Architecture", value: "BS Architecture" },
  { label: "BS Civil Engineering", value: "BS Civil Engineering" },
  { label: "BS Computer Engineering", value: "BS Computer Engineering" },
  { label: "BS Computer Science", value: "BS Computer Science" },
  { label: "BS Electrical Engineering", value: "BS Electrical Engineering" },
  { label: "BS Electronics Engineering", value: "BS Electronics Engineering" },
  { label: "BS Industrial Engineering", value: "BS Industrial Engineering" },
  { label: "BS Industrial Technology", value: "BS Industrial Technology" },
  { label: "BS Information Technology", value: "BS Information Technology" },
];

function Organizations() {
  const [organizations, setOrganizations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const [showOfficerModal, setShowOfficerModal] = useState(false);
  const [selectedOrganization, setSelectedOrganization] = useState(null);
  const [officers, setOfficers] = useState([]);
  const [officerLoading, setOfficerLoading] = useState(false);
  const [officerError, setOfficerError] = useState("");
  const [officerActionLoading, setOfficerActionLoading] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentResults, setStudentResults] = useState([]);
  const [studentSearchLoading, setStudentSearchLoading] = useState(false);

  const initialForm = {
    name: "",
    category: "",
    description: "",
    course_eligibility: "all",
    eligible_courses: [],
  };

  const [form, setForm] = useState(initialForm);

  const fetchOrganizations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getOrganizations();
      setOrganizations(response.organizations || []);
    } catch (err) {
      console.error("fetch organizations error:", err);
      setError(err.message || "Unable to load organizations.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    const { data, error: categoryError } = await supabase
      .from("organizations")
      .select("category");

    if (categoryError) {
      console.error("fetch categories error:", categoryError);
      return;
    }

    const uniqueCategories = [
      ...new Set(data.map((item) => item.category).filter(Boolean)),
    ];

    setCategories(uniqueCategories);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadPageData = async () => {
      try {
        const response = await getOrganizations();

        if (!isMounted) return;
        setOrganizations(response.organizations || []);

        const { data, error: categoryError } = await supabase
          .from("organizations")
          .select("category");

        if (!isMounted) return;

        if (categoryError) {
          console.error("fetch categories error:", categoryError);
          return;
        }

        setCategories([
          ...new Set(data.map((item) => item.category).filter(Boolean)),
        ]);
      } catch (err) {
        if (!isMounted) return;
        console.error("load organizations page error:", err);
        setError(err.message || "Unable to load organizations.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadPageData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      e.target.value = "";
      return;
    }

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setError("");
  };

  const resetOrganizationImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setSelectedImage(null);
    setImagePreview("");

    const input = document.getElementById("organization-image");
    if (input) input.value = "";
  };

  const closeOrganizationModal = () => {
    setShowModal(false);
    setForm(initialForm);
    resetOrganizationImage();
    setError("");
  };

  const handleEligibilityChange = (e) => {
    const value = e.target.value;

    setForm((prev) => ({
      ...prev,
      course_eligibility: value,
      eligible_courses: value === "all" ? [] : prev.eligible_courses,
    }));
  };

  const handleCourseSelection = (e) => {
    const selectedCourses = Array.from(
      e.target.selectedOptions,
      (option) => option.value,
    );

    setForm((prev) => ({
      ...prev,
      eligible_courses: selectedCourses,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");

      if (
        form.course_eligibility === "specific" &&
        form.eligible_courses.length === 0
      ) {
        setError("Please select at least one eligible course.");
        return;
      }

      setUploadingImage(true);

      let profileImageUrl = null;

      if (selectedImage) {
        profileImageUrl = await uploadOrganizationImage(selectedImage);
      }

      await createOrganization({
        ...form,
        profile_image_url: profileImageUrl,
        eligible_courses:
          form.course_eligibility === "all" ? [] : form.eligible_courses,
      });

      setForm(initialForm);
      resetOrganizationImage();
      setShowModal(false);

      await fetchOrganizations();
      await fetchCategories();
    } catch (err) {
      console.error("create organization error:", err);
      setError(err.message || "Unable to create organization.");
    } finally {
      setUploadingImage(false);
    }
  };

  const openOfficerModal = async (organization) => {
    setSelectedOrganization(organization);
    setShowOfficerModal(true);
    setStudentSearch("");
    setStudentResults([]);
    setOfficers([]);
    setOfficerError("");

    await fetchOrganizationOfficers(organization.id);
  };

  const closeOfficerModal = () => {
    setShowOfficerModal(false);
    setSelectedOrganization(null);
    setOfficers([]);
    setStudentSearch("");
    setStudentResults([]);
    setOfficerError("");
  };

  const fetchOrganizationOfficers = async (organizationId) => {
    try {
      setOfficerLoading(true);
      setOfficerError("");

      const response = await getOrganizationOfficers(organizationId);
      setOfficers(response.officers || []);
    } catch (err) {
      console.error("fetch organization officers error:", err);
      setOfficerError(
        err.message || "Unable to retrieve organization officers.",
      );
    } finally {
      setOfficerLoading(false);
    }
  };

  const handleStudentSearch = async (e) => {
    const query = e.target.value;
    setStudentSearch(query);
    setStudentResults([]);

    if (query.trim().length < 2) {
      setStudentSearchLoading(false);
      return;
    }

    try {
      setStudentSearchLoading(true);

      const response = await searchStudentAccounts(query.trim());
      setStudentResults(response.students || []);
    } catch (err) {
      console.error("student search error:", err);
      setOfficerError(err.message || "Unable to search student accounts.");
    } finally {
      setStudentSearchLoading(false);
    }
  };

  const handleAssignOfficer = async (studentId) => {
    if (!selectedOrganization) return;

    try {
      setOfficerActionLoading(true);
      setOfficerError("");

      await assignOrganizationOfficer(selectedOrganization.id, studentId);

      await fetchOrganizationOfficers(selectedOrganization.id);

      setStudentResults((prev) =>
        prev.map((student) =>
          student.id === studentId
            ? { ...student, alreadyAssigned: true }
            : student,
        ),
      );
    } catch (err) {
      console.error("assign officer error:", err);
      setOfficerError(err.message || "Unable to assign officer.");
    } finally {
      setOfficerActionLoading(false);
    }
  };

  const handleRemoveOfficer = async (studentId) => {
    if (!selectedOrganization) return;

    try {
      setOfficerActionLoading(true);
      setOfficerError("");

      await removeOrganizationOfficer(selectedOrganization.id, studentId);

      await fetchOrganizationOfficers(selectedOrganization.id);
    } catch (err) {
      console.error("remove officer error:", err);
      setOfficerError(err.message || "Unable to remove officer.");
    } finally {
      setOfficerActionLoading(false);
    }
  };

  const filteredOrganizations = organizations.filter((organization) => {
    const matchesSearch = (organization.name || "")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      categoryFilter === "All" || organization.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const formatCategory = (category) => (category || "").replaceAll("_", " ");

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-muted uppercase">
            Data Management
          </p>
          <h1 className="font-display font-bold text-3xl text-primary mt-1">
            Organizations
          </h1>
          <p className="mt-2 text-sm text-tertiary">
            Manage registered student organizations and their officers.
          </p>
        </div>

        <button
          onClick={() => {
            setError("");
            setShowModal(true);
          }}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={18} strokeWidth={2} />
          Add Organization
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="card p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted"
            strokeWidth={2}
          />
          <input
            type="text"
            placeholder="Search organizations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10 pr-4"
          />
        </div>

        <div className="relative">
          <Filter
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted"
            strokeWidth={2}
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input pl-10 pr-10 appearance-none min-w-[180px]"
          >
            <option value="All">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {formatCategory(category)}
              </option>
            ))}
          </select>
          <ChevronDown
            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none"
            strokeWidth={2}
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-muted">
          <span>
            {filteredOrganizations.length} of {organizations.length}{" "}
            organizations
          </span>
        </div>
      </div>

      {error && (
        <div className="card border-error-border bg-error-bg p-4 flex items-start gap-3 animate-slideUp">
          <svg
            className="w-5 h-5 text-error flex-shrink-0"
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
          <p className="text-error font-medium">{error}</p>
        </div>
      )}

      {/* Organizations Table */}
      <div className="card card-elevated overflow-hidden">
        <div className="table-container">
          <table className="table" role="grid">
            <thead>
              <tr>
                <th scope="col" className="w-[56px] text-center"></th>
                <th scope="col">Organization</th>
                <th scope="col">Category</th>
                <th scope="col" className="text-center">
                  Members
                </th>
                <th scope="col" className="w-[120px] text-center">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted">
                      <Loader2
                        className="w-8 h-8 animate-spin text-accent"
                        strokeWidth={2}
                      />
                      <p>Loading organizations...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredOrganizations.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted">
                      <Building2
                        className="w-12 h-12 opacity-30"
                        strokeWidth={1}
                      />
                      <p className="font-medium text-secondary">
                        No organizations found
                      </p>
                      <p className="text-sm">
                        Try adjusting your search or filters
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredOrganizations.map((organization, index) => (
                  <tr
                    key={organization.id}
                    className="animate-slideUp"
                    style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
                  >
                    <td className="w-[56px] text-center">
                      <div className="w-10 h-10 rounded-xl bg-accent-bg flex items-center justify-center mx-auto overflow-hidden">
                        {organization.profile_image_url ? (
                          <img
                            src={organization.profile_image_url}
                            alt={`${organization.name} profile`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Building2
                            size={18}
                            className="text-accent"
                            strokeWidth={2}
                          />
                        )}
                      </div>
                    </td>

                    <td>
                      <p className="font-medium text-primary">
                        {organization.name}
                      </p>
                      <p className="mt-0.5 text-xs text-tertiary truncate max-w-xs">
                        {organization.description || "No description provided"}
                      </p>
                    </td>

                    <td className="capitalize">
                      <span className="badge badge-neutral">
                        {formatCategory(organization.category)}
                      </span>
                    </td>

                    <td className="text-center">
                      <span className="inline-flex items-center justify-center min-w-[44px] h-7 rounded-full bg-tertiary px-3 text-sm font-semibold text-accent">
                        {organization.member_count ?? 0}
                      </span>
                    </td>

                    <td className="w-[120px] text-center">
                      <button
                        onClick={() => openOfficerModal(organization)}
                        className="btn btn-secondary btn-sm mx-auto"
                        aria-label={`Manage officers for ${organization.name}`}
                      >
                        <UserPlus size={14} strokeWidth={2} />
                        <span className="hidden sm:inline">Manage</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Organization Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={closeOrganizationModal}>
          <div
            className="modal max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">Add Organization</h3>
              <button
                onClick={closeOrganizationModal}
                className="modal-close"
                aria-label="Close modal"
                disabled={uploadingImage}
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="modal-body space-y-4"
              id="org-form"
            >
              <div className="form-group">
                <label htmlFor="org-name" className="label">
                  Organization Name
                </label>
                <input
                  id="org-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="input input-lg"
                  placeholder="Enter organization name"
                  autoFocus
                />
              </div>

              {/* Organization Profile Image */}
              <div className="form-group">
                <label className="label">Organization Profile Image</label>

                <div className="flex items-center gap-4">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Organization preview"
                      className="w-20 h-20 rounded-xl object-cover border border-subtle"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl border border-dashed border-subtle bg-tertiary flex items-center justify-center">
                      <ImagePlus
                        size={28}
                        className="text-muted"
                        strokeWidth={1.5}
                      />
                    </div>
                  )}

                  <div className="flex flex-col items-start gap-2">
                    <label
                      htmlFor="organization-image"
                      className="btn btn-secondary btn-sm cursor-pointer"
                    >
                      <ImagePlus size={14} />
                      Choose Image
                    </label>

                    <input
                      id="organization-image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />

                    {selectedImage && (
                      <>
                        <p className="text-xs text-muted max-w-[200px] truncate">
                          {selectedImage.name}
                        </p>

                        <button
                          type="button"
                          onClick={resetOrganizationImage}
                          className="text-xs text-error hover:underline"
                        >
                          Remove Image
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="org-category" className="label">
                  Category
                </label>
                <select
                  id="org-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className="input input-lg"
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {formatCategory(category)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="org-description" className="label">
                  Description
                </label>
                <textarea
                  id="org-description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="3"
                  className="input resize-none"
                  placeholder="Enter organization description"
                />
              </div>

              <div className="form-group">
                <label htmlFor="org-eligibility" className="label">
                  Course Eligibility
                </label>
                <select
                  id="org-eligibility"
                  name="course_eligibility"
                  value={form.course_eligibility}
                  onChange={handleEligibilityChange}
                  className="input input-lg"
                >
                  <option value="all">All Courses</option>
                  <option value="specific">Specific Courses</option>
                </select>
              </div>

              {form.course_eligibility === "specific" && (
                <div className="form-group">
                  <label htmlFor="org-courses" className="label">
                    Eligible Programs
                  </label>
                  <select
                    id="org-courses"
                    multiple
                    value={form.eligible_courses}
                    onChange={handleCourseSelection}
                    required
                    className="input h-48"
                  >
                    {courses.map((course) => (
                      <option key={course.value} value={course.value}>
                        {course.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-muted">
                    Hold Ctrl (Windows) or Command (Mac) to select multiple
                    programs.
                  </p>
                </div>
              )}
            </form>

            <div className="modal-footer">
              <button
                type="button"
                onClick={closeOrganizationModal}
                className="btn btn-secondary"
                disabled={uploadingImage}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="org-form"
                className="btn btn-primary"
                disabled={uploadingImage}
              >
                {uploadingImage ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Uploading...
                  </>
                ) : (
                  "Save Organization"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Officers Modal */}
      {showOfficerModal && selectedOrganization && (
        <div className="modal-backdrop" onClick={closeOfficerModal}>
          <div
            className="modal max-w-2xl w-full max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Manage Officers</h3>
                <p className="mt-0.5 text-sm text-tertiary">
                  {selectedOrganization.name}
                </p>
              </div>
              <button
                onClick={closeOfficerModal}
                className="modal-close"
                aria-label="Close modal"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="modal-body space-y-6">
              {officerError && (
                <div className="card border-error-border bg-error-bg p-3 flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-error flex-shrink-0 mt-0.5"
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
                  <p className="text-error text-sm">{officerError}</p>
                </div>
              )}

              {/* Search Students */}
              <div>
                <label htmlFor="student-search" className="label">
                  Search Student Accounts
                </label>
                <div className="relative">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted"
                    strokeWidth={2}
                  />
                  <input
                    id="student-search"
                    type="text"
                    value={studentSearch}
                    onChange={handleStudentSearch}
                    placeholder="Search by student name or email..."
                    className="input pl-10"
                  />
                </div>

                {studentSearchLoading && (
                  <p className="mt-2 text-xs text-muted flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" strokeWidth={2} />
                    Searching students...
                  </p>
                )}

                {studentResults.length > 0 && (
                  <div className="mt-2 max-h-48 overflow-y-auto card p-1">
                    {studentResults.map((student) => {
                      const isAssigned =
                        officers.some(
                          (officer) => officer.student?.id === student.id,
                        ) || student.alreadyAssigned;

                      return (
                        <div
                          key={student.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-tertiary rounded-lg transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-primary truncate">
                              {student.full_name}
                            </p>
                            <p className="text-xs text-tertiary truncate">
                              {student.email}
                              {student.course ? ` • ${student.course}` : ""}
                            </p>
                          </div>

                          <button
                            onClick={() => handleAssignOfficer(student.id)}
                            disabled={officerActionLoading || isAssigned}
                            className={`btn btn-sm flex-shrink-0 ${
                              isAssigned ? "btn-secondary" : "btn-primary"
                            }`}
                          >
                            {isAssigned ? (
                              <>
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
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                                Assigned
                              </>
                            ) : (
                              <>
                                <UserPlus size={14} strokeWidth={2} />
                                Assign
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {!studentSearchLoading &&
                  studentSearch.trim().length >= 2 &&
                  studentResults.length === 0 && (
                    <p className="mt-2 text-xs text-muted text-center py-4">
                      No matching students found.
                    </p>
                  )}
              </div>

              {/* Current Officers */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-primary">
                    Assigned Officers ({officers.length})
                  </h4>
                </div>

                {officerLoading ? (
                  <div className="flex items-center justify-center py-8 text-muted">
                    <Loader2
                      className="w-6 h-6 animate-spin mr-2 text-accent"
                      strokeWidth={2}
                    />
                    Loading officers...
                  </div>
                ) : officers.length === 0 ? (
                  <div className="card p-8 text-center">
                    <UserMinus
                      className="w-12 h-12 mx-auto mb-3 text-muted opacity-30"
                      strokeWidth={1}
                    />
                    <p className="text-tertiary">
                      No officers assigned to this organization.
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Search and assign students above.
                    </p>
                  </div>
                ) : (
                  <div className="card max-h-64 overflow-y-auto">
                    {officers.map((officer) => (
                      <div
                        key={officer.membership_id}
                        className="flex items-center justify-between gap-3 px-4 py-3 border-b border-subtle last:border-b-0 hover:bg-tertiary/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-primary truncate">
                            {officer.student?.full_name || "Unknown Student"}
                          </p>
                          <p className="text-xs text-tertiary truncate">
                            {officer.student?.email}
                          </p>
                          {officer.student?.course && (
                            <p className="mt-0.5 text-xs text-muted">
                              {officer.student.course}
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() =>
                            handleRemoveOfficer(officer.student?.id)
                          }
                          disabled={
                            officerActionLoading || !officer.student?.id
                          }
                          className="btn btn-danger btn-sm flex-shrink-0"
                        >
                          <UserMinus size={14} strokeWidth={2} />
                          <span className="hidden sm:inline">Remove</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button onClick={closeOfficerModal} className="btn btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Organizations;
