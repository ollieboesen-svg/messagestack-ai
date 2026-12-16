import { supabase, isSupabaseConfigured } from './supabase';

// Helper to check if Supabase is set up
function ensureSupabaseConfigured() {
  if (!isSupabaseConfigured()) {
    throw new Error(
      '❌ Supabase is not configured yet!\n\n' +
      'Please follow these steps:\n' +
      '1. Create a Supabase project at https://supabase.com\n' +
      '2. Run the database schema (see supabase-schema.sql)\n' +
      '3. Update .env.local with your credentials\n' +
      '4. Restart the dev server\n\n' +
      'See QUICKSTART_AUTH.md for detailed instructions.'
    );
  }
}

export interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  company: string;
  jobTitle: string;
  phone?: string;
  companySize?: string;
  industry?: string;
  userType?: 'client' | 'consultant';
}

export interface SignInData {
  email: string;
  password: string;
}

// Sign up new user
export async function signUp(data: SignUpData) {
  ensureSupabaseConfigured();

  const { email, password, fullName, company, jobTitle, phone, companySize, industry, userType } = data;

  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (authError) {
    throw authError;
  }

  // Update profile with additional details
  if (authData.user) {
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        company,
        job_title: jobTitle,
        phone: phone || null,
        company_size: companySize || null,
        industry: industry || null,
        user_type: userType || 'client',
      })
      .eq('id', authData.user.id);

    if (profileError) {
      console.error('Profile update error:', profileError);
    }
  }

  return authData;
}

// Sign in existing user
export async function signIn(data: SignInData) {
  ensureSupabaseConfigured();

  const { email, password } = data;

  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  return authData;
}

// Resend the email confirmation link for a signup
export async function resendConfirmation(email: string) {
  ensureSupabaseConfigured();

  const { data, error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: {
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });

  if (error) {
    throw error;
  }

  return data;
}

// Send a password reset email (link lands on /reset-password)
export async function sendPasswordReset(email: string) {
  ensureSupabaseConfigured();

  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });

  if (error) {
    throw error;
  }

  return data;
}

// Update the signed-in user's password (used on the reset-password screen)
export async function updatePassword(newPassword: string) {
  ensureSupabaseConfigured();

  const { data, error } = await supabase.auth.updateUser({ password: newPassword });

  if (error) {
    throw error;
  }

  return data;
}

// Sign out
export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}

// Get current session
export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return session;
}

// Get current user
export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  return user;
}

// Get user profile
export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// Update user profile
export async function updateUserProfile(userId: string, updates: Partial<SignUpData>) {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.fullName,
      company: updates.company,
      job_title: updates.jobTitle,
      phone: updates.phone,
      company_size: updates.companySize,
      industry: updates.industry,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// Social auth providers
export async function signInWithProvider(provider: 'google' | 'github') {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/dashboard/client`,
    },
  });

  if (error) {
    throw error;
  }

  return data;
}
