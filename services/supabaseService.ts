import { createClient } from '@supabase/supabase-js';
import { InspectionRecord, User, FinalReport, BusinessInfo, InspectionStep } from '../types';

// Supabase Configuration from Environment Variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ CRITICAL: Supabase credentials missing. Check .env.local file.');
  throw new Error('Supabase configuration not found. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local');
}

// Initialize Supabase client
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const SESSION_KEY = 'auditor_sanji_user_session'; // Changed key to force logout one last time to be safe

export const supabaseService = {
  // AUTH - STRICT LOGIN (Must exist)
  async login(email: string): Promise<User> {
    console.log(`🔐 Attempting strict login for ${email}...`);
    
    // UX Delay to simulate verification
    await new Promise(resolve => setTimeout(resolve, 800));

    // Check if user exists in the 'users' table using maybeSingle()
    // This returns data: null if no row is found, instead of an error
    const { data: existingUser, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (error) {
      console.error("❌ Supabase login error:", error);
      throw new Error("Unable to verify account. Please check your connection.");
    }

    if (!existingUser) {
      console.warn("❌ Login failed: User email not found in DB");
      throw new Error("Account not found. Please check your email or create an account.");
    }

    const user: User = {
      email: existingUser.email,
      name: existingUser.name,
    };
    
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    console.log('✅ User logged in successfully');
    return user;
  },

  // AUTH - SIGNUP (Must be new)
  async signup(email: string, name: string): Promise<User> {
    console.log(`📝 Attempting signup for ${email}...`);

    // 1. Check if already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('email')
      .eq('email', email)
      .maybeSingle();

    if (existingUser) {
      throw new Error("Account already exists with this email. Please sign in.");
    }

    // 2. Create new user
    const newUser = {
      email,
      name: name,
      created_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('users')
      .insert([newUser])
      .select()
      .single();

    if (error) {
      console.error('❌ Supabase insert error:', error);
      throw new Error(`Failed to create account: ${error.message}`);
    }

    const user: User = {
      email: data.email,
      name: data.name,
    };
    
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    console.log('✅ New user registered');
    return user;
  },

  logout() {
    localStorage.removeItem(SESSION_KEY);
    console.log('👋 User logged out');
  },

  getCurrentUser(): User | null {
    const stored = localStorage.getItem(SESSION_KEY);
    return stored ? JSON.parse(stored) : null;
  },

  // INSPECTIONS - Get user's inspection history
  async getHistory(): Promise<InspectionRecord[]> {
    const user = this.getCurrentUser();
    if (!user) {
      console.log('⚠️ No user logged in');
      return [];
    }

    console.log(`📊 Fetching inspections for ${user.email}...`);

    const { data, error } = await supabase
      .from('inspections')
      .select('*')
      .eq('user_email', user.email)
      .order('date', { ascending: false });

    if (error) {
      console.error('❌ Supabase fetch error:', error);
      return [];
    }

    // Map database fields to InspectionRecord type
    const records: InspectionRecord[] = (data || []).map((record: any) => ({
      id: record.id,
      date: record.date,
      businessName: record.business_name,
      location: record.location,
      score: record.score,
      status: record.status,
    }));

    console.log(`✅ Loaded ${records.length} inspections from Supabase`);
    return records;
  },

  // SAVE INSPECTION - Store inspection results
  async saveInspection(report: FinalReport, businessInfo: BusinessInfo, inspectionSteps: InspectionStep[]): Promise<void> {
    const user = this.getCurrentUser();
    if (!user) {
      console.error('❌ No user logged in, cannot save');
      return;
    }

    const newRecord = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      business_name: businessInfo.name,
      location: businessInfo.location,
      score: report.overallScore,
      status: report.overallScore >= 90 ? 'Pass' : report.overallScore >= 70 ? 'Warning' : 'Fail',
      user_email: user.email,
      report_data: JSON.stringify(report),
      business_data: JSON.stringify(businessInfo),
      steps_data: JSON.stringify(inspectionSteps),
    };

    console.log('💾 Saving inspection to Supabase...');

    const { error } = await supabase
      .from('inspections')
      .insert([newRecord]);

    if (error) {
      console.error('❌ Failed to save inspection:', error);
      throw new Error(`Failed to save inspection: ${error.message}`);
    }

    console.log('✅ Inspection saved to Supabase successfully');
  },

  // GET SINGLE INSPECTION - Load full report
  async getInspection(id: string): Promise<{ report: FinalReport; businessInfo: BusinessInfo; steps: InspectionStep[] } | null> {
    const user = this.getCurrentUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('inspections')
      .select('*')
      .eq('id', id)
      .eq('user_email', user.email)
      .maybeSingle();

    if (error || !data) {
      console.error('❌ Failed to load inspection:', error);
      return null;
    }

    return {
      report: JSON.parse(data.report_data),
      businessInfo: JSON.parse(data.business_data),
      steps: JSON.parse(data.steps_data),
    };
  },
};