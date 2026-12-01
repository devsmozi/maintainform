import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    authorized: { type: Boolean, default: true },
    passwordHash: { type: String, required: true },
    mobile: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    avatarUrl: { type: String, default: '' },
    joinedDate: { type: String, default: '' }
  },
  {
    collection: 'users',
    timestamps: true,
    versionKey: false
  }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export default UserModel;
