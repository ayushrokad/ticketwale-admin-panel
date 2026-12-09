import type {
  ComplimentaryAllocationRecord,
  EventZoneRecord,
  OrganizationProfile,
  OrganizerAnalyticsSummary,
  OrganizerEventRecord,
  OrganizerTeamMember,
  OrganizerTicketRecord,
  StaffAssignmentRecord,
} from '../../../types/organizer';

let devOrg: OrganizationProfile | null = {
  id: 'org-dev-1',
  name: 'Spacebound Live Showcase',
  contactPerson: 'Arjun Mehta',
  phone: '9876543210',
  termsAccepted: true,
  notes: 'Sample development organization profile (dev-local preview only).',
};

let devEvents: OrganizerEventRecord[] = [
  {
    id: 'evt-dev-101',
    name: 'Sunburn Arena: Martin Garrix',
    description: 'Flagship outdoor electronic showcase.',
    category: 'Music',
    status: 'ongoing',
    isPublic: true,
    startDate: '2026-12-18',
    endDate: '2026-12-18',
    bookingStartDate: '2026-11-01',
    bookingEndDate: '2026-12-18',
    venueName: 'Mahalaxmi Racecourse, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    refundable: false,
    zoneCount: 2,
    ticketsSold: 1840,
    totalCapacity: 2500,
    revenue: 2760000,
  },
  {
    id: 'evt-dev-102',
    name: 'Echoes of Earth: Goa Edition',
    description: 'Sustainable multi-stage festival.',
    category: 'Festival',
    status: 'draft',
    isPublic: false,
    startDate: '2026-12-26',
    endDate: '2026-12-27',
    bookingStartDate: '2027-01-01',
    bookingEndDate: '2027-01-10',
    venueName: 'Vagator Hilltop, Goa',
    city: 'Goa',
    state: 'Goa',
    refundable: true,
    zoneCount: 1,
    ticketsSold: 0,
    totalCapacity: 800,
    revenue: 0,
  },
];

let devZones: EventZoneRecord[] = [
  {
    id: 'zn-dev-1',
    eventId: 'evt-dev-101',
    name: 'VIP Deck',
    description: 'Elevated viewing + hospitality',
    status: 'active',
    totalCapacity: 500,
    ticketsSold: 420,
    availableTickets: 65,
    ticketsOnHold: 15,
    categories: [
      { name: 'VIP Early Bird', ticketType: 'VIP', price: 3500, personsPerTicket: 1, totalQuantity: 500, soldQuantity: 420, status: 'active' },
    ],
  },
  {
    id: 'zn-dev-2',
    eventId: 'evt-dev-101',
    name: 'GA Arena',
    description: 'Main floor standing access',
    status: 'active',
    totalCapacity: 2000,
    ticketsSold: 1420,
    availableTickets: 540,
    ticketsOnHold: 40,
    categories: [
      { name: 'GA Phase 2', ticketType: 'General', price: 1200, personsPerTicket: 1, totalQuantity: 2000, soldQuantity: 1420, status: 'active' },
    ],
  },
  {
    id: 'zn-dev-3',
    eventId: 'evt-dev-102',
    name: 'Forest Stage Pass',
    description: 'General festival access',
    status: 'active',
    totalCapacity: 800,
    ticketsSold: 0,
    availableTickets: 800,
    ticketsOnHold: 0,
    categories: [
      { name: 'Weekend Pass', ticketType: 'Pass', price: 2499, personsPerTicket: 1, totalQuantity: 800, soldQuantity: 0, status: 'active' },
    ],
  },
];

let devMembers: OrganizerTeamMember[] = [
  { id: 'mem-1', name: 'Riya Kapoor', email: 'admin@ticketwale.com', phone: '9820112233', role: 'admin', status: 'active' },
  { id: 'mem-2', name: 'Kabir Shah', email: 'sub_admin@ticketwale.com', phone: '9820445566', role: 'sub_admin', status: 'active' },
  { id: 'mem-3', name: 'Devika Nair', email: 'staff@ticketwale.com', phone: '9820778899', role: 'gate_staff', status: 'active' },
];

let devAssignments: StaffAssignmentRecord[] = [
  { assignmentId: 'asg-1', eventId: 'evt-dev-101', eventName: 'Sunburn Arena: Martin Garrix', staffId: 'mem-3', staffName: 'Devika Nair', role: 'gate_staff' },
];

const devTickets: OrganizerTicketRecord[] = [
  { ticketNumber: 'TW-DEV-9001', eventName: 'Sunburn Arena: Martin Garrix', zoneName: 'VIP Deck', categoryName: 'VIP Early Bird', holderName: 'Ananya Verma', price: 3500, entryStatus: 'valid', bookingRef: 'ORD-DEV-101' },
  { ticketNumber: 'TW-DEV-9002', eventName: 'Sunburn Arena: Martin Garrix', zoneName: 'GA Arena', categoryName: 'GA Phase 2', holderName: 'Rohan Joshi', price: 1200, entryStatus: 'used', bookingRef: 'ORD-DEV-102' },
];

let devComplimentaryAllocations: ComplimentaryAllocationRecord[] = [
  {
    id: 'comp-dev-1',
    eventId: 'evt-dev-101',
    eventName: 'Sunburn Arena: Martin Garrix',
    zoneId: 'zn-dev-1',
    zoneName: 'VIP Deck',
    categoryName: 'VIP Early Bird',
    recipientEmail: 'sub_admin@ticketwale.com',
    recipientName: 'Kabir Shah',
    recipientRole: 'sub_admin',
    allocatedBy: 'organizer@ticketwale.com',
    notes: 'Artist hospitality & VIP gate backup passes',
    quantity: 25,
    returnedQuantity: 0,
    status: 'assigned',
    createdAt: new Date().toISOString(),
  },
];

function computeAnalytics(): OrganizerAnalyticsSummary {
  const totalSold = devZones.reduce((a, z) => a + z.ticketsSold, 0);
  const totalCap = devZones.reduce((a, z) => a + z.totalCapacity, 0);
  const totalAvail = devZones.reduce((a, z) => a + z.availableTickets, 0);
  const totalHold = devZones.reduce((a, z) => a + z.ticketsOnHold, 0);
  const totalFree = devComplimentaryAllocations.reduce(
    (a, c) => a + Math.max(0, c.quantity - c.returnedQuantity),
    0
  );
  return {
    totalEvents: devEvents.length,
    totalZones: devZones.length,
    capacity: totalCap,
    ticketsSold: totalSold,
    availableTickets: totalAvail,
    holdTickets: totalHold,
    freeTickets: totalFree,
    events: devEvents.map((ev) => {
      const zList = devZones.filter((z) => z.eventId === ev.id);
      const evFree = devComplimentaryAllocations
        .filter((c) => c.eventId === ev.id)
        .reduce((a, c) => a + Math.max(0, c.quantity - c.returnedQuantity), 0);
      return {
        eventId: ev.id,
        eventName: ev.name,
        zonesCount: zList.length,
        capacity: zList.reduce((a, z) => a + z.totalCapacity, 0),
        sold: zList.reduce((a, z) => a + z.ticketsSold, 0),
        available: zList.reduce((a, z) => a + z.availableTickets, 0),
        hold: zList.reduce((a, z) => a + z.ticketsOnHold, 0),
        free: evFree,
      };
    }),
  };
}

export function handleDevOrganizerRequest(
  rawPath: string,
  init: RequestInit
): { ok: true; data: unknown } | { ok: false; status: number; message: string } {
  const [cleanPath, queryStr] = rawPath.split('?');
  const method = (init.method ?? 'GET').toUpperCase();
  const body = typeof init.body === 'string' && init.body ? (JSON.parse(init.body) as Record<string, unknown>) : {};
  const qs = new URLSearchParams(queryStr ?? '');

  if (cleanPath === '/organizer/dashboard' && method === 'GET') {
    const activeCount = devEvents.filter((e) => e.isPublic || e.status === 'ongoing' || e.status === 'published').length;
    const totalSold = devZones.reduce((a, z) => a + z.ticketsSold, 0);
    const totalRev = devEvents.reduce((a, e) => a + (e.revenue ?? 0), 0);
    return {
      ok: true,
      data: {
        revenue: totalRev,
        ticketsSold: totalSold,
        activeEvents: activeCount,
        todaysCheckIns: devTickets.filter((t) => t.entryStatus === 'used').length,
        organizationName: devOrg?.name ?? 'Unconfigured Organization',
      },
    };
  }

  if (cleanPath === '/organizer/getOne' && method === 'GET') {
    return { ok: true, data: { organization: devOrg } };
  }
  if (cleanPath === '/organizer/create' && method === 'POST') {
    devOrg = {
      id: `org-dev-${Date.now()}`,
      name: String(body.name ?? ''),
      contactPerson: String(body.contactPerson ?? ''),
      phone: String(body.phone ?? ''),
      termsAccepted: Boolean(body.termsAccepted),
      notes: body.notes ? String(body.notes) : undefined,
      logoUrl: body.logoUrl ? String(body.logoUrl) : undefined,
    };
    return { ok: true, data: devOrg };
  }
  if (cleanPath.startsWith('/upload/file/') && method === 'POST') {
    return { ok: true, data: { url: '/assets/brand/ticketwale-icon.png' } };
  }

  if (cleanPath === '/event/getAll' && method === 'GET') {
    const search = (qs.get('search') ?? '').toLowerCase();
    const list = devEvents
      .map((ev) => {
        const zList = devZones.filter((z) => z.eventId === ev.id);
        const cap = zList.reduce((acc, z) => acc + z.totalCapacity, 0);
        const sold = zList.reduce((acc, z) => acc + z.ticketsSold, 0);
        return {
          ...ev,
          zoneCount: zList.length,
          totalCapacity: zList.length > 0 ? cap : (ev.totalCapacity ?? 0),
          ticketsSold: zList.length > 0 ? sold : (ev.ticketsSold ?? 0),
        };
      })
      .filter((ev) => !search || ev.name.toLowerCase().includes(search) || ev.venueName.toLowerCase().includes(search));
    return { ok: true, data: { events: list, total: list.length } };
  }
  if (cleanPath.startsWith('/event/getOne/') && method === 'GET') {
    const id = decodeURIComponent(cleanPath.replace('/event/getOne/', ''));
    const ev = devEvents.find((e) => e.id === id);
    return ev ? { ok: true, data: { event: ev } } : { ok: false, status: 404, message: 'Event not found.' };
  }
  if (cleanPath === '/event/create' && method === 'POST') {
    const created: OrganizerEventRecord = {
      id: `evt-dev-${Date.now()}`,
      name: String(body.name ?? 'Untitled Event'),
      description: String(body.description ?? ''),
      category: String(body.category ?? 'Music'),
      status: 'draft',
      isPublic: false,
      startDate: String(body.startDate ?? ''),
      endDate: String(body.endDate ?? ''),
      bookingStartDate: body.bookingStartDate ? String(body.bookingStartDate) : undefined,
      bookingEndDate: body.bookingEndDate ? String(body.bookingEndDate) : undefined,
      venueName: String(body.venueName ?? ''),
      city: body.city ? String(body.city) : undefined,
      state: body.state ? String(body.state) : undefined,
      zoneCount: 0,
      ticketsSold: 0,
      revenue: 0,
    };
    devEvents = [created, ...devEvents];
    return { ok: true, data: { data: created } };
  }
  if (cleanPath.startsWith('/event/update/') && method === 'PUT') {
    const id = decodeURIComponent(cleanPath.replace('/event/update/', ''));
    devEvents = devEvents.map((e) => (e.id === id ? { ...e, ...(body as Partial<OrganizerEventRecord>) } : e));
    const updated = devEvents.find((e) => e.id === id);
    return updated ? { ok: true, data: { data: updated } } : { ok: false, status: 404, message: 'Event not found.' };
  }
  if (cleanPath.startsWith('/event/delete/') && method === 'DELETE') {
    const id = decodeURIComponent(cleanPath.replace('/event/delete/', ''));
    if (devZones.some((z) => z.eventId === id)) {
      return { ok: false, status: 400, message: 'Cannot delete event while zones still exist. Delete all zones first.' };
    }
    devEvents = devEvents.filter((e) => e.id !== id);
    return { ok: true, data: { ok: true } };
  }

  if (cleanPath.startsWith('/zone/getAll/') && method === 'GET') {
    const eventId = decodeURIComponent(cleanPath.replace('/zone/getAll/', ''));
    return { ok: true, data: { zones: devZones.filter((z) => z.eventId === eventId) } };
  }
  if (cleanPath.startsWith('/zone/getOne/') && method === 'GET') {
    const zoneId = decodeURIComponent(cleanPath.replace('/zone/getOne/', ''));
    const zn = devZones.find((z) => z.id === zoneId);
    return zn ? { ok: true, data: { zone: zn } } : { ok: false, status: 404, message: 'Zone not found.' };
  }
  if (cleanPath === '/zone/create' && method === 'POST') {
    const cap = Number(body.totalCapacity ?? 100);
    const created: EventZoneRecord = {
      id: `zn-dev-${Date.now()}`,
      eventId: String(body.eventId ?? ''),
      name: String(body.name ?? 'Zone'),
      description: String(body.description ?? ''),
      status: 'active',
      totalCapacity: cap,
      ticketsSold: 0,
      availableTickets: cap,
      ticketsOnHold: 0,
      categories: Array.isArray(body.categories) ? (body.categories as EventZoneRecord['categories']) : [],
    };
    devZones = [created, ...devZones];
    return { ok: true, data: { data: created } };
  }
  if (cleanPath.startsWith('/zone/update/') && method === 'PUT') {
    const zoneId = decodeURIComponent(cleanPath.replace('/zone/update/', ''));
    devZones = devZones.map((z) => {
      if (z.id !== zoneId) return z;
      const nextCap = Number(body.totalCapacity ?? z.totalCapacity);
      return {
        ...z,
        ...(body as Partial<EventZoneRecord>),
        totalCapacity: nextCap,
        availableTickets: nextCap - z.ticketsSold - z.ticketsOnHold,
      };
    });
    return { ok: true, data: { data: devZones.find((z) => z.id === zoneId) } };
  }
  if (cleanPath.startsWith('/zone/delete/') && method === 'DELETE') {
    const zoneId = decodeURIComponent(cleanPath.replace('/zone/delete/', ''));
    const zone = devZones.find((z) => z.id === zoneId);
    if (zone && zone.ticketsSold > 0) {
      return { ok: false, status: 400, message: 'Cannot delete zone after ticket bookings have started.' };
    }
    devZones = devZones.filter((z) => z.id !== zoneId);
    return { ok: true, data: { ok: true } };
  }

  if (cleanPath === '/auth/getAllSub' && method === 'GET') {
    return { ok: true, data: { users: devMembers } };
  }
  if (cleanPath.startsWith('/auth/getById/') && method === 'GET') {
    const id = decodeURIComponent(cleanPath.replace('/auth/getById/', ''));
    const mem = devMembers.find((m) => m.id === id);
    return mem ? { ok: true, data: { user: mem } } : { ok: false, status: 404, message: 'Member not found.' };
  }
  if (cleanPath === '/auth/createSub' && method === 'POST') {
    const nextEmail = String(body.email ?? '').trim().toLowerCase();
    if (devMembers.some((m) => m.email.toLowerCase() === nextEmail)) {
      return { ok: false, status: 409, message: 'A team member with this email already exists.' };
    }
    const created: OrganizerTeamMember = {
      id: `mem-${Date.now()}`,
      name: String(body.name ?? ''),
      email: String(body.email ?? ''),
      phone: String(body.phone ?? ''),
      role: (body.role as OrganizerTeamMember['role']) ?? 'gate_staff',
      status: 'active',
    };
    devMembers = [created, ...devMembers];
    return { ok: true, data: { data: created } };
  }
  if (cleanPath.startsWith('/auth/changePassword') && method === 'POST') {
    return { ok: true, data: { ok: true } };
  }
  if (cleanPath.startsWith('/auth/deleteSub/') && method === 'POST') {
    const id = decodeURIComponent(cleanPath.replace('/auth/deleteSub/', ''));
    devMembers = devMembers.filter((m) => m.id !== id);
    devAssignments = devAssignments.filter((a) => a.staffId !== id);
    return { ok: true, data: { ok: true } };
  }

  if (cleanPath === '/event/getAssign' && method === 'GET') {
    return { ok: true, data: { assignments: devAssignments } };
  }
  if (cleanPath.startsWith('/event/assign/') && method === 'POST') {
    const staffId = decodeURIComponent(cleanPath.replace('/event/assign/', ''));
    const eventId = String(body.eventId ?? '');
    if (devAssignments.some((a) => a.eventId === eventId && a.staffId === staffId)) {
      return { ok: false, status: 409, message: 'This Gate Staff member is already assigned to the selected event.' };
    }
    const staff = devMembers.find((m) => m.id === staffId);
    const ev = devEvents.find((e) => e.id === eventId);
    const created: StaffAssignmentRecord = {
      assignmentId: `asg-${Date.now()}`,
      eventId,
      eventName: ev?.name,
      staffId,
      staffName: staff?.name ?? 'Gate Staff',
      role: 'gate_staff',
    };
    devAssignments = [created, ...devAssignments];
    return { ok: true, data: { data: created } };
  }
  if (cleanPath.startsWith('/event/deleteAssign/') && method === 'POST') {
    const id = decodeURIComponent(cleanPath.replace('/event/deleteAssign/', ''));
    devAssignments = devAssignments.filter((a) => a.assignmentId !== id);
    return { ok: true, data: { ok: true } };
  }

  if (cleanPath === '/organizer/analytics' && method === 'GET') {
    return { ok: true, data: computeAnalytics() };
  }
  if (cleanPath.startsWith('/organizer/analyticsEvent/') && method === 'GET') {
    const eventId = decodeURIComponent(cleanPath.replace('/organizer/analyticsEvent/', ''));
    const ev = devEvents.find((e) => e.id === eventId);
    return {
      ok: true,
      data: {
        zones: devZones
          .filter((z) => z.eventId === eventId)
          .map((z) => ({
            zoneId: z.id,
            eventName: ev?.name ?? '',
            zoneName: z.name,
            status: z.status ?? 'active',
            capacity: z.totalCapacity,
            sold: z.ticketsSold,
            hold: z.ticketsOnHold,
            available: z.availableTickets,
          })),
      },
    };
  }
  if (cleanPath === '/organizer/allticket' && method === 'GET') {
    return { ok: true, data: { tickets: devTickets, total: devTickets.length } };
  }

  if (cleanPath === '/organizer/complimentary' && method === 'GET') {
    return { ok: true, data: { allocations: devComplimentaryAllocations } };
  }
  if (cleanPath.startsWith('/organizer/complimentary/') && method === 'GET' && !cleanPath.endsWith('/allocate') && !cleanPath.includes('/return/')) {
    const id = decodeURIComponent(cleanPath.replace('/organizer/complimentary/', ''));
    const rec = devComplimentaryAllocations.find((c) => c.id === id);
    return rec ? { ok: true, data: { allocation: rec } } : { ok: false, status: 404, message: 'Allocation not found.' };
  }
  if (cleanPath === '/organizer/complimentary/allocate' && method === 'POST') {
    const eventId = String(body.eventId ?? '');
    const zoneId = String(body.zoneId ?? '');
    const recipientEmail = String(body.recipientEmail ?? '').trim().toLowerCase();
    const qty = Number(body.quantity ?? 0);
    const zone = devZones.find((z) => z.id === zoneId && z.eventId === eventId);
    if (!zone) {
      return { ok: false, status: 404, message: 'Target zone not found for the selected event.' };
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, status: 400, message: 'Allocation quantity must be a positive whole number.' };
    }
    if (qty > zone.availableTickets) {
      return { ok: false, status: 400, message: `Requested quantity (${qty}) exceeds available zone inventory (${zone.availableTickets}).` };
    }
    zone.ticketsOnHold += qty;
    zone.availableTickets -= qty;
    const created: ComplimentaryAllocationRecord = {
      id: `comp-${Date.now()}`,
      eventId,
      eventName: String(body.eventName ?? devEvents.find((e) => e.id === eventId)?.name ?? ''),
      zoneId,
      zoneName: String(body.zoneName ?? zone.name),
      categoryName: body.categoryName ? String(body.categoryName) : undefined,
      recipientEmail,
      recipientName: String(body.recipientName ?? recipientEmail),
      recipientRole: (body.recipientRole as ComplimentaryAllocationRecord['recipientRole']) ?? 'sub_admin',
      allocatedBy: 'organizer@ticketwale.com',
      notes: body.notes ? String(body.notes) : undefined,
      quantity: qty,
      returnedQuantity: 0,
      status: 'assigned',
      createdAt: new Date().toISOString(),
    };
    devComplimentaryAllocations = [created, ...devComplimentaryAllocations];
    return { ok: true, data: { allocation: created } };
  }
  if (cleanPath.startsWith('/organizer/complimentary/return/') && method === 'POST') {
    const id = decodeURIComponent(cleanPath.replace('/organizer/complimentary/return/', ''));
    const rec = devComplimentaryAllocations.find((c) => c.id === id);
    if (!rec) {
      return { ok: false, status: 404, message: 'Complimentary allocation not found.' };
    }
    const remaining = Math.max(0, rec.quantity - rec.returnedQuantity);
    const reqQty = Number(body.quantity ?? remaining);
    const mode = body.mode === 'revert' ? 'revert' : 'return';
    if (!Number.isFinite(reqQty) || reqQty <= 0 || reqQty > remaining) {
      return { ok: false, status: 400, message: `Return quantity must be between 1 and ${remaining}.` };
    }
    const zone = devZones.find((z) => z.id === rec.zoneId);
    if (zone) {
      zone.ticketsOnHold = Math.max(0, zone.ticketsOnHold - reqQty);
      zone.availableTickets += reqQty;
    }
    rec.returnedQuantity += reqQty;
    rec.status =
      rec.returnedQuantity >= rec.quantity
        ? mode === 'revert'
          ? 'reverted'
          : 'returned'
        : 'partially_returned';
    return { ok: true, data: { allocation: { ...rec } } };
  }

  return { ok: false, status: 404, message: `Unsupported dev route: ${cleanPath}` };
}
