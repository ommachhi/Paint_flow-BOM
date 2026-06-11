import { Schema, model, type InferSchemaType } from 'mongoose';

const ScannerSessionSchema = new Schema(
  {
    sessionId: { type: String, required: true, unique: true },
    status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending' },
    imageUrl: { type: String, default: '' },
    ocrResult: { type: Schema.Types.Mixed, default: null },
    matchResult: { type: Schema.Types.Mixed, default: null },
    expiresAt: { type: Date, default: () => new Date(Date.now() + 30 * 60 * 1000) },
  },
  { timestamps: true },
);

ScannerSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type ScannerSessionDocument = InferSchemaType<typeof ScannerSessionSchema>;
export const ScannerSessionModel = model('ScannerSession', ScannerSessionSchema);
