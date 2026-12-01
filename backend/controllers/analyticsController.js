import { readStore } from '../store/db.js';

function parseAmount(val) {
  const num = parseFloat(String(val || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

export async function getAnalytics(_req, res) {
  const { tickets, users, settings } = await readStore();
  const now = Date.now();
  const total = tickets.length;
  const underHod = tickets.filter((t) => t.status === 'Submitted to HOD').length;
  const withPrincipal = tickets.filter((t) => t.status === 'HOD Approved - Sent to Principal').length;
  const sentFacility = tickets.filter(
    (t) =>
      t.status === 'HOD Approved - Sent to Facility' ||
      t.status === 'Direct Request to Facility'
  ).length;
  const inProgress = tickets.filter((t) => t.status === 'Work in Progress').length;
  const resolved = tickets.filter((t) => t.status === 'Resolved').length;
  const rejected = tickets.filter((t) => String(t.status || '').startsWith('Rejected')).length;

  const totalApproxCost = tickets.reduce(
    (sum, t) => sum + parseAmount(t.facilityAction?.approximateCost),
    0
  );
  const totalDisbursed = tickets.reduce(
    (sum, t) => sum + parseAmount(t.disbursementAction?.amount),
    0
  );
  const slaOverdueCount = tickets.filter((t) => {
    if (t.status === 'Resolved' || String(t.status || '').startsWith('Rejected')) return false;
    const ts = Date.parse(t.createdAtIso || t.date);
    if (Number.isNaN(ts)) return false;
    return now - ts > 48 * 60 * 60 * 1000;
  }).length;
  const satisfactoryCount = tickets.filter(
    (t) => t.verificationAction?.rating === 'Satisfactory'
  ).length;
  const verifiedTotal = tickets.filter((t) => Boolean(t.verificationAction?.rating)).length;

  const departments = settings.departments.map((dept) => {
    const deptTickets = tickets.filter((t) => t.department === dept);
    return {
      department: dept,
      total: deptTickets.length,
      resolved: deptTickets.filter((t) => t.status === 'Resolved').length,
      active: deptTickets.filter(
        (t) => t.status !== 'Resolved' && !String(t.status || '').startsWith('Rejected')
      ).length,
      approxCost: deptTickets.reduce((s, t) => s + parseAmount(t.facilityAction?.approximateCost), 0),
      disbursed: deptTickets.reduce((s, t) => s + parseAmount(t.disbursementAction?.amount), 0)
    };
  }).sort((a, b) => b.total - a.total);

  const categories = settings.categories.map((cat) => {
    const catTickets = tickets.filter((t) => t.category === cat);
    return {
      category: cat,
      total: catTickets.length,
      resolved: catTickets.filter((t) => t.status === 'Resolved').length
    };
  }).sort((a, b) => b.total - a.total);

  return res.json({
    success: true,
    analytics: {
      total,
      underHod,
      withPrincipal,
      sentFacility,
      inProgress,
      resolved,
      rejected,
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      userCount: users.length,
      totalApproxCost,
      totalDisbursed,
      slaOverdueCount,
      satisfactionRate: verifiedTotal > 0 ? Math.round((satisfactoryCount / verifiedTotal) * 100) : null,
      departments,
      categories,
      priority: {
        Urgency: tickets.filter((t) => t.priority === 'Urgency').length,
        Priority: tickets.filter((t) => t.priority === 'Priority').length,
        Normal: tickets.filter((t) => t.priority === 'Normal').length
      }
    }
  });
}
