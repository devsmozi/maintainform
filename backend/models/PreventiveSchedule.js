import mongoose from 'mongoose';

const scheduleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true },
    department: { type: String, required: true },
    category: { type: String, default: '' },
    location: { type: String, required: true },
    cadenceDays: { type: Number, default: 30 },
    assignedTechnician: { type: String, default: '' },
    nextDueDate: { type: String, default: '' },
    lastRunAt: { type: String, default: '' },
    createdBy: { type: String, default: '' }
  },
  {
    collection: 'preventive_schedules',
    timestamps: true,
    versionKey: false
  }
);

export const PreventiveScheduleModel =
  mongoose.models.PreventiveSchedule || mongoose.model('PreventiveSchedule', scheduleSchema);
export default PreventiveScheduleModel;
