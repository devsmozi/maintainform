import { readStore } from '../store/db.js';

export function getAnalytics(_req, res) {
  const { tickets, users, settings } = readStore();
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

  const departments = settings.departments.map((dept) => {
    const deptTickets = tickets.filter((t) => t.department === dept);
    return {
      department: dept,
      total: deptTickets.length,
      resolved: deptTickets.filter((t) => t.status === 'Resolved').length,
      active: deptTickets.filter(
        (t) => t.status !== 'Resolved' && !String(t.status || '').startsWith('Rejected')
      ).length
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
