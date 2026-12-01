import mongoose from 'mongoose';

const systemConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'primary' },
    settings: { type: mongoose.Schema.Types.Mixed, default: {} },
    adminProfile: { type: mongoose.Schema.Types.Mixed, default: {} },
    security: { type: mongoose.Schema.Types.Mixed, default: { adminPortalPinHash: '' } }
  },
  {
    collection: 'system_configs',
    timestamps: true,
    versionKey: false
  }
);

export const SystemConfigModel =
  mongoose.models.SystemConfig || mongoose.model('SystemConfig', systemConfigSchema);
export default SystemConfigModel;
