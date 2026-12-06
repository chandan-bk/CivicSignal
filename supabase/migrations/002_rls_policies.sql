-- CivicSignal Row Level Security (RLS) Policies
-- Migration 002: Enforce role-based access control at the database layer

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.duplicate_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Helper function to check user role safely without recursion
CREATE OR REPLACE FUNCTION public.get_user_role(uid UUID)
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = uid;
$$;

CREATE OR REPLACE FUNCTION public.is_authority(uid UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = uid AND role IN ('administrator', 'department_officer')
  );
$$;

-- Departments: readable by all authenticated users, writable only by administrators
CREATE POLICY "Departments readable by authenticated users"
  ON public.departments FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Departments manageable by administrators"
  ON public.departments FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) = 'administrator')
  WITH CHECK (public.get_user_role(auth.uid()) = 'administrator');

-- Profiles: users read/update own profile (role cannot be self-elevated), authorities read profiles
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_authority(auth.uid()));

CREATE POLICY "Users can update own name"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Administrators can manage profiles"
  ON public.profiles FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) = 'administrator')
  WITH CHECK (public.get_user_role(auth.uid()) = 'administrator');

-- Complaints:
-- Citizens can read their own complaints (plus public demo complaints marked is_demo = true)
-- Authorities can read all complaints
CREATE POLICY "Citizens view own complaints and authorities view all"
  ON public.complaints FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR is_demo = TRUE
    OR public.is_authority(auth.uid())
  );

CREATE POLICY "Authenticated users can submit complaints"
  ON public.complaints FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Authorities can update complaints"
  ON public.complaints FOR UPDATE
  TO authenticated
  USING (public.is_authority(auth.uid()))
  WITH CHECK (public.is_authority(auth.uid()));

-- Complaint Media
CREATE POLICY "Media readable by complaint owner or authorities"
  ON public.complaint_media FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id
      AND (c.user_id = auth.uid() OR c.is_demo = TRUE OR public.is_authority(auth.uid()))
    )
  );

CREATE POLICY "Users can attach media to own complaints"
  ON public.complaint_media FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id AND c.user_id = auth.uid()
    )
  );

-- AI Analyses: visible to complaint owner and authorities; writable by authorities (or service role)
CREATE POLICY "AI analyses readable by complaint owner or authorities"
  ON public.ai_analyses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id
      AND (c.user_id = auth.uid() OR c.is_demo = TRUE OR public.is_authority(auth.uid()))
    )
  );

CREATE POLICY "Authorities can insert or override AI analyses"
  ON public.ai_analyses FOR ALL
  TO authenticated
  USING (public.is_authority(auth.uid()))
  WITH CHECK (public.is_authority(auth.uid()));

-- Complaint Assignments: authorities only for writes; readable by owner and authorities
CREATE POLICY "Assignments readable by owner or authorities"
  ON public.complaint_assignments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id
      AND (c.user_id = auth.uid() OR public.is_authority(auth.uid()))
    )
  );

CREATE POLICY "Authorities manage complaint assignments"
  ON public.complaint_assignments FOR ALL
  TO authenticated
  USING (public.is_authority(auth.uid()))
  WITH CHECK (public.is_authority(auth.uid()));

-- Duplicate Links: authorities manage, owners can view linked IDs
CREATE POLICY "Duplicate links readable by owner or authorities"
  ON public.duplicate_links FOR SELECT
  TO authenticated
  USING (
    public.is_authority(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Authorities manage duplicate links"
  ON public.duplicate_links FOR ALL
  TO authenticated
  USING (public.is_authority(auth.uid()))
  WITH CHECK (public.is_authority(auth.uid()));

-- Status History: readable by complaint owner or authorities; authorities can append
CREATE POLICY "Status history readable by owner or authorities"
  ON public.status_history FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id
      AND (c.user_id = auth.uid() OR c.is_demo = TRUE OR public.is_authority(auth.uid()))
    )
  );

CREATE POLICY "Authorities and submitters can insert initial status history"
  ON public.status_history FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_authority(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id AND c.user_id = auth.uid() AND new_status = 'submitted'
    )
  );

-- Notifications: strict user-private access
CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Authorities can create notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_authority(auth.uid()) OR user_id = auth.uid());
