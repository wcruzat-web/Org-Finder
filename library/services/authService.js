import supabase from "../supabase.js";

//* validation ng email
export const validateEmail = (email) => {
  const normalizedEmail = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@cvsu\.edu\.ph$/;

  if (!emailRegex.test(normalizedEmail)) {
    throw new Error(
      "Invalid email format. Please use a valid CVSU email address.",
    );
  }

  return normalizedEmail;
};

//? register user
export const registerUser = async (email, password) => {
  const validatedEmail = validateEmail(email);

  if (!password) {
    throw new Error("Password is required.");
  }

  const { data, error } = await supabase.auth.signUp({
    email: validatedEmail,
    password: password,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data.user && data.user.identities?.length === 0)
    throw new Error(
      "An account with this email already exists. Please log in instead.",
    );

  return data;
};

//! do not touch by touch

export const createStudentAccount = async (fullName, course) => {
  const normalizedFullName = fullName.trim();
  const normalizedCourse = course.trim();

  if (!normalizedFullName || !normalizedCourse) {
    throw new Error("Full name and course are required.");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw new Error(userError.message);

  if (!user || !user.email) {
    throw new Error("User not found!");
  }

  const validatedEmail = validateEmail(user.email);

  const { data, error } = await supabase
    .from("accounts")
    .insert({
      auth_user_id: user.id,
      email: validatedEmail,
      full_name: normalizedFullName,
      course: normalizedCourse,
    })
    .select()
    .single();

  if (error) {
    console.log("Account Insert Error:", error);

    if (error.code === "23505") {
      throw new Error(
        "An account with this email already exists. Please log in instead.",
      );
    }

    throw new Error(error.message);
  }

  return data;
};

//? verification
export const verification = async (email, otp) => {
  const validatedEmail = validateEmail(email);

  const { data, error } = await supabase.auth.verifyOtp({
    email: validatedEmail,
    token: otp,
    type: "email",
  });

  if (error) throw new Error(error.message);

  return data;
};

//? login hey
export const loginUser = async (email, password) => {
  const validatedEmail = validateEmail(email);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: validatedEmail,
    password,
    createUser: false,
  });

  if (error) throw new Error(error.message);

  return data;
};

//? logout user
export const logoutUser = async () => {
  const { error } = await supabase.auth.signOut({
    session: null,
  });

  if (error) throw new Error(error.message);

  return true;
};

export const changePassword = async ({ currentPassword, newPassword }) => {
  if (!currentPassword || !newPassword) {
    throw new Error("Current password and new password are required.");
  }

  if (newPassword.length < 8) {
    throw new Error("Your new password must be at least 8 characters.");
  }

  if (currentPassword === newPassword) {
    throw new Error(
      "Your new password must be different from your current password.",
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw new Error(userError.message);

  if (!user?.email) {
    throw new Error("No authenticated user found.");
  }

  // verify the current password
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (verifyError) {
    throw new Error("Your current password is incorrect.");
  }

  // update the authenticated user's password
  const { data, error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
    current_password: currentPassword,
  });

  if (updateError) {
    throw new Error(updateError.message);
  }

  console.log(newPassword)

  return {
    success: true,
    message: "Password changed successfully.",
    user: data.user,
  };
};

//? reset password
export const resetPassword = async (email) => {
  const validatedEmail = validateEmail(email);

  const { data, error } = await supabase.auth.resetPasswordForEmail(
    validatedEmail,
    {
      redirectTo: "https://gwenabelenedogelio-star.vercel.app/",
    },
  );

  if (error) throw new Error(error.message);

  return data;
};
