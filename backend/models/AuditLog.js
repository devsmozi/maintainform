import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    at: { type: String, default: '' },
    isoAt: { type: String, default: '' },
    actor: { type: String, default: 'System' },
    role: { type: String, default: 'SYSTEM' },
    action: { type: String, default: '' },
    target: { type: String, default: '' },
    detail: { type: String, default: '' }
  },
  {
    collection: 'audit_logs',
    timestamps: false,
    versionKey: false
  }
);

auditLogSchema.index({ isoAt: -1 });

export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
export default AuditLogModel;
