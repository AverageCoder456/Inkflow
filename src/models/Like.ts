import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILike extends Document {
  user: mongoose.Types.ObjectId;
  targetId: mongoose.Types.ObjectId;
  targetModel: 'Post' | 'Comment';
  createdAt: Date;
}

const LikeSchema: Schema<ILike> = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetId: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: 'targetModel',
      index: true,
    },
    targetModel: {
      type: String,
      required: true,
      enum: ['Post', 'Comment'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Prevent duplicate likes from the same user on the same item
LikeSchema.index({ user: 1, targetId: 1 }, { unique: true });

// Auto increment likesCount on Post or Comment after saving a Like
LikeSchema.post('save', async function (doc) {
  try {
    const targetModelName = doc.targetModel;
    const targetId = doc.targetId;
    const TargetModel = mongoose.model(targetModelName);
    await TargetModel.findByIdAndUpdate(targetId, { $inc: { likesCount: 1 } });
  } catch (error) {
    console.error('Error incrementing likesCount:', error);
  }
});

// Auto decrement likesCount on Post or Comment after deleting a Like
LikeSchema.post('findOneAndDelete', async function (doc) {
  try {
    if (doc) {
      const targetModelName = doc.targetModel;
      const targetId = doc.targetId;
      const TargetModel = mongoose.model(targetModelName);
      await TargetModel.findByIdAndUpdate(targetId, { $inc: { likesCount: -1 } });
    }
  } catch (error) {
    console.error('Error decrementing likesCount:', error);
  }
});

const Like: Model<ILike> = mongoose.models.Like || mongoose.model<ILike>('Like', LikeSchema);

export default Like;
