import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            minlength: [2, 'Name must be at least 2 characters'],
            maxlength: [80, 'Name cannot exceed 80 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
        },
        passwordHash: {
            type: String,
            required: [true, 'Password hash is required'],
            select: false,
        },
        role: {
            type: String,
            enum: ['user', 'admin'],
            default: 'user',
        },
        profileImageUrl: {
            type: String,
            default: null,
        },
        accountStatus: {
            type: String,
            enum: ['active', 'suspended'],
            default: 'active',
        },
    },
    {
        timestamps: true,
    }
);

userSchema.methods.toSafeObject = function toSafeObject() {
    return {
        id: this._id.toString(),
        name: this.name,
        email: this.email,
        role: this.role,
        profileImageUrl: this.profileImageUrl,
        accountStatus: this.accountStatus,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt,
    };
};

const User = mongoose.model('User', userSchema);

export default User;
