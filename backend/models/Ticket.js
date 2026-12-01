import mongoose from 'mongoose';

const ticketItemSchema = new mongoose.Schema(
  {
    sn: { type: Number },
    particulars: { type: String, default: '' },
    issue: { type: String, default: '' },
    location: { type: String, default: '' },
    qty: { type: String, default: '1' },
    remarks: { type: String, default: '' }
  },
  { _id: false }
);

const ticketAttachmentSchema = new mongoose.Schema(
  {
    name: { type: String, default: 'Issue Photo' },
    dataUrl: { type: String, default: '' }
  },
  { _id: false }
);

const timelineEntrySchema = new mongoose.Schema(
  {
    at: { type: String, default: '' },
    isoAt: { type: String, default: '' },
    by: { type: String, default: '' },
    role: { type: String, default: '' },
    action: { type: String, default: '' },
    notes: { type: String, default: '' }
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    refNo: { type: String, default: '' },
    date: { type: String, default: '' },
    raisedAt: { type: String, default: '' },
    createdAtIso: { type: String, default: '' },
    department: { type: String, required: true },
    category: { type: String, default: '' },
    priority: { type: String, default: 'Normal' },
    requesterId: { type: String, required: true },
    requesterName: { type: String, required: true },
    requesterSignature: { type: String, default: '' },
    requesterMobile: { type: String, default: '' },
    items: { type: [ticketItemSchema], default: [] },
    attachments: { type: [ticketAttachmentSchema], default: [] },
    status: { type: String, required: true },
    hodAction: { type: mongoose.Schema.Types.Mixed, default: null },
    principalAction: { type: mongoose.Schema.Types.Mixed, default: null },
    facilityAction: { type: mongoose.Schema.Types.Mixed, default: null },
    verificationAction: { type: mongoose.Schema.Types.Mixed, default: null },
    accountsAction: { type: mongoose.Schema.Types.Mixed, default: null },
    disbursementAction: { type: mongoose.Schema.Types.Mixed, default: null },
    timeline: { type: [timelineEntrySchema], default: [] }
  },
  {
    collection: 'tickets',
    timestamps: true,
    versionKey: false
  }
);

ticketSchema.index({ createdAtIso: -1 });
ticketSchema.index({ department: 1, status: 1 });

export const TicketModel = mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);
export default TicketModel;
