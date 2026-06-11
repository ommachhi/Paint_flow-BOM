import { Schema, model, type InferSchemaType } from 'mongoose';

const analyticsSchema = new Schema(
  {
    metric: { type: String, required: true },
    value: { type: Number, required: true },
    note: { type: String, required: true },
  },
  { timestamps: true },
);

export type AnalyticsDocument = InferSchemaType<typeof analyticsSchema>;
export const AnalyticsModel = model('Analytics', analyticsSchema);
