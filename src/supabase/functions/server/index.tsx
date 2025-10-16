import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Supabase client for auth
const getSupabaseClient = () => {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );
};

// Helper to verify authentication
const verifyAuth = async (authHeader: string | null) => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
  );
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    return null;
  }
  return user;
};

// Health check endpoint
app.get("/make-server-804b8711/health", (c) => {
  return c.json({ status: "ok" });
});

// ============= AUTH ENDPOINTS =============

// Donor Signup
app.post("/make-server-804b8711/auth/donor/signup", async (c) => {
  try {
    const { email, password, name, phone, bloodGroup, city, age } = await c.req.json();
    
    const supabase = getSupabaseClient();
    
    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm since email server not configured
      user_metadata: { role: 'donor', name }
    });

    if (authError) {
      console.log(`Error creating donor auth user: ${authError.message}`);
      return c.json({ error: authError.message }, 400);
    }

    // Store donor details
    const donorData = {
      id: authData.user.id,
      email,
      name,
      phone,
      blood_group: bloodGroup,
      city,
      age,
      availability: true,
      created_at: new Date().toISOString()
    };

    await kv.set(`donor:${authData.user.id}`, donorData);
    
    return c.json({ message: 'Donor registered successfully', userId: authData.user.id });
  } catch (error: unknown) {
    console.log(`Error in donor signup: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Registration failed' }, 500);
  }
});

// Hospital Signup
app.post("/make-server-804b8711/auth/hospital/signup", async (c) => {
  try {
    const { email, password, name, regNo, city, phone, address } = await c.req.json();
    
    const supabase = getSupabaseClient();
    
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: 'hospital', name }
    });

    if (authError) {
      console.log(`Error creating hospital auth user: ${authError.message}`);
      return c.json({ error: authError.message }, 400);
    }

    const hospitalData = {
      id: authData.user.id,
      email,
      name,
      reg_no: regNo,
      city,
      phone,
      address,
      verified: false, // Needs admin approval
      created_at: new Date().toISOString()
    };

    await kv.set(`hospital:${authData.user.id}`, hospitalData);
    
    return c.json({ message: 'Hospital registered successfully. Awaiting admin approval.', userId: authData.user.id });
  } catch (error: unknown) {
    console.log(`Error in hospital signup: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Registration failed' }, 500);
  }
});

// Admin Signup (restricted - can be protected by env variable check)
app.post("/make-server-804b8711/auth/admin/signup", async (c) => {
  try {
    const { email, password, name, secretKey } = await c.req.json();
    
    // Simple secret key check (in production, use proper admin creation flow)
    if (secretKey !== 'BLOODBRIDGE_ADMIN_SECRET_2025') {
      return c.json({ error: 'Invalid admin secret key' }, 403);
    }
    
    const supabase = getSupabaseClient();
    
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: 'admin', name }
    });

    if (authError) {
      console.log(`Error creating admin auth user: ${authError.message}`);
      return c.json({ error: authError.message }, 400);
    }

    const adminData = {
      id: authData.user.id,
      email,
      name,
      created_at: new Date().toISOString()
    };

    await kv.set(`admin:${authData.user.id}`, adminData);
    
    return c.json({ message: 'Admin registered successfully', userId: authData.user.id });
  } catch (error: unknown) {
    console.log(`Error in admin signup: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Registration failed' }, 500);
  }
});

// ============= DONOR ENDPOINTS =============

// Get donor profile
app.get("/make-server-804b8711/donor/profile", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const donor = await kv.get(`donor:${user.id}`);
    if (!donor) {
      return c.json({ error: 'Donor not found' }, 404);
    }
    return c.json(donor);
  } catch (error: unknown) {
    console.log(`Error fetching donor profile: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to fetch profile' }, 500);
  }
});

// Update donor availability
app.put("/make-server-804b8711/donor/availability", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const { availability } = await c.req.json();
    const donor = await kv.get(`donor:${user.id}`);
    
    if (!donor) {
      return c.json({ error: 'Donor not found' }, 404);
    }

    donor.availability = availability;
    await kv.set(`donor:${user.id}`, donor);
    
    return c.json({ message: 'Availability updated', availability });
  } catch (error: unknown) {
    console.log(`Error updating availability: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to update availability' }, 500);
  }
});

// Get blood requests for donor (matching blood group)
app.get("/make-server-804b8711/donor/requests", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const donor = await kv.get(`donor:${user.id}`);
    if (!donor) {
      return c.json({ error: 'Donor not found' }, 404);
    }

    const allRequests = await kv.getByPrefix('request:');
    const matchingRequests = allRequests
      .filter((req: any) => req.blood_group === donor.blood_group && req.status === 'active')
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Enrich with hospital details
    const enrichedRequests = await Promise.all(
      matchingRequests.map(async (req: any) => {
        const hospital = await kv.get(`hospital:${req.hospital_id}`);
        return {
          ...req,
          hospital_name: hospital?.name || 'Unknown Hospital',
          hospital_city: hospital?.city || 'Unknown'
        };
      })
    );

    return c.json(enrichedRequests);
  } catch (error: unknown) {
    console.log(`Error fetching donor requests: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to fetch requests' }, 500);
  }
});

// Accept blood request
app.post("/make-server-804b8711/donor/accept-request", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const { requestId } = await c.req.json();
    
    const donor = await kv.get(`donor:${user.id}`);
    if (!donor) {
      return c.json({ error: 'Donor not found' }, 404);
    }

    const request = await kv.get(`request:${requestId}`);
    if (!request) {
      return c.json({ error: 'Request not found' }, 404);
    }

    // Create donation record
    const donationId = `${user.id}_${requestId}_${Date.now()}`;
    const donation = {
      id: donationId,
      donor_id: user.id,
      request_id: requestId,
      donor_name: donor.name,
      donor_phone: donor.phone,
      date: new Date().toISOString(),
      status: 'accepted'
    };

    await kv.set(`donation:${donationId}`, donation);

    // Add notification for hospital
    const notificationId = `notif_${Date.now()}_${Math.random()}`;
    await kv.set(`notification:${notificationId}`, {
      id: notificationId,
      user_id: request.hospital_id,
      message: `${donor.name} has accepted your blood request for ${request.blood_group}`,
      read: false,
      created_at: new Date().toISOString()
    });

    return c.json({ message: 'Request accepted successfully', donation });
  } catch (error: unknown) {
    console.log(`Error accepting request: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to accept request' }, 500);
  }
});

// ============= HOSPITAL ENDPOINTS =============

// Get hospital profile
app.get("/make-server-804b8711/hospital/profile", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const hospital = await kv.get(`hospital:${user.id}`);
    if (!hospital) {
      return c.json({ error: 'Hospital not found' }, 404);
    }
    return c.json(hospital);
  } catch (error: unknown) {
    console.log(`Error fetching hospital profile: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to fetch profile' }, 500);
  }
});

// Create blood request
app.post("/make-server-804b8711/hospital/create-request", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const hospital = await kv.get(`hospital:${user.id}`);
    if (!hospital) {
      return c.json({ error: 'Hospital not found' }, 404);
    }

    if (!hospital.verified) {
      return c.json({ error: 'Hospital not verified by admin' }, 403);
    }

    const { bloodGroup, units, urgency, notes } = await c.req.json();
    
    const requestId = `req_${Date.now()}_${Math.random()}`;
    const requestData = {
      id: requestId,
      hospital_id: user.id,
      blood_group: bloodGroup,
      units: units || 1,
      urgency: urgency || 'normal',
      notes: notes || '',
      status: 'active',
      created_at: new Date().toISOString()
    };

    await kv.set(`request:${requestId}`, requestData);
    
    return c.json({ message: 'Blood request created successfully', request: requestData });
  } catch (error: unknown) {
    console.log(`Error creating blood request: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to create request' }, 500);
  }
});

// Get hospital's requests
app.get("/make-server-804b8711/hospital/requests", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const allRequests = await kv.getByPrefix('request:');
    const hospitalRequests = allRequests
      .filter((req: any) => req.hospital_id === user.id)
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Get donations for each request
    const enrichedRequests = await Promise.all(
      hospitalRequests.map(async (req: any) => {
        const allDonations = await kv.getByPrefix('donation:');
        const requestDonations = allDonations.filter((d: any) => d.request_id === req.id);
        return {
          ...req,
          donations: requestDonations
        };
      })
    );

    return c.json(enrichedRequests);
  } catch (error: unknown) {
    console.log(`Error fetching hospital requests: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to fetch requests' }, 500);
  }
});

// Update request status
app.put("/make-server-804b8711/hospital/request/:id/status", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const requestId = c.req.param('id');
    const { status } = await c.req.json();
    
    const request = await kv.get(`request:${requestId}`);
    if (!request) {
      return c.json({ error: 'Request not found' }, 404);
    }

    if (request.hospital_id !== user.id) {
      return c.json({ error: 'Unauthorized to modify this request' }, 403);
    }

    request.status = status;
    await kv.set(`request:${requestId}`, request);
    
    return c.json({ message: 'Request status updated', request });
  } catch (error: unknown) {
    console.log(`Error updating request status: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to update request' }, 500);
  }
});

// ============= ADMIN ENDPOINTS =============

// Get all hospitals (pending verification)
app.get("/make-server-804b8711/admin/hospitals", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const admin = await kv.get(`admin:${user.id}`);
    if (!admin) {
      return c.json({ error: 'Admin access required' }, 403);
    }

    const allHospitals = await kv.getByPrefix('hospital:');
    return c.json(allHospitals);
  } catch (error: unknown) {
    console.log(`Error fetching hospitals: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to fetch hospitals' }, 500);
  }
});

// Approve hospital
app.put("/make-server-804b8711/admin/hospital/:id/approve", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const admin = await kv.get(`admin:${user.id}`);
    if (!admin) {
      return c.json({ error: 'Admin access required' }, 403);
    }

    const hospitalId = c.req.param('id');
    const hospital = await kv.get(`hospital:${hospitalId}`);
    
    if (!hospital) {
      return c.json({ error: 'Hospital not found' }, 404);
    }

    hospital.verified = true;
    await kv.set(`hospital:${hospitalId}`, hospital);

    // Add notification for hospital
    const notificationId = `notif_${Date.now()}_${Math.random()}`;
    await kv.set(`notification:${notificationId}`, {
      id: notificationId,
      user_id: hospitalId,
      message: `Your hospital has been verified and approved by the admin!`,
      read: false,
      created_at: new Date().toISOString()
    });
    
    return c.json({ message: 'Hospital approved successfully', hospital });
  } catch (error: unknown) {
    console.log(`Error approving hospital: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to approve hospital' }, 500);
  }
});

// Get system statistics
app.get("/make-server-804b8711/admin/stats", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const admin = await kv.get(`admin:${user.id}`);
    if (!admin) {
      return c.json({ error: 'Admin access required' }, 403);
    }

    const donors = await kv.getByPrefix('donor:');
    const hospitals = await kv.getByPrefix('hospital:');
    const requests = await kv.getByPrefix('request:');
    const donations = await kv.getByPrefix('donation:');

    const stats = {
      total_donors: donors.length,
      active_donors: donors.filter((d: any) => d.availability).length,
      total_hospitals: hospitals.length,
      verified_hospitals: hospitals.filter((h: any) => h.verified).length,
      pending_hospitals: hospitals.filter((h: any) => !h.verified).length,
      total_requests: requests.length,
      active_requests: requests.filter((r: any) => r.status === 'active').length,
      total_donations: donations.length
    };

    return c.json(stats);
  } catch (error: unknown) {
    console.log(`Error fetching stats: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to fetch statistics' }, 500);
  }
});

// ============= NOTIFICATION ENDPOINTS =============

// Get user notifications
app.get("/make-server-804b8711/notifications", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const allNotifications = await kv.getByPrefix('notification:');
    const userNotifications = allNotifications
      .filter((n: any) => n.user_id === user.id)
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return c.json(userNotifications);
  } catch (error: unknown) {
    console.log(`Error fetching notifications: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to fetch notifications' }, 500);
  }
});

// Mark notification as read
app.put("/make-server-804b8711/notifications/:id/read", async (c) => {
  const user = await verifyAuth(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const notificationId = c.req.param('id');
    const notification = await kv.get(`notification:${notificationId}`);
    
    if (!notification) {
      return c.json({ error: 'Notification not found' }, 404);
    }

    if (notification.user_id !== user.id) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    notification.read = true;
    await kv.set(`notification:${notificationId}`, notification);
    
    return c.json({ message: 'Notification marked as read' });
  } catch (error: unknown) {
    console.log(`Error marking notification as read: ${error instanceof Error ? error.message : String(error)}`);
    return c.json({ error: 'Failed to update notification' }, 500);
  }
});

Deno.serve(app.fetch);