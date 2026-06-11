import { Schema, model, type InferSchemaType } from 'mongoose';

const InventoryLogSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    transactionType: { type: String, enum: ['IN', 'OUT', 'ADJUSTMENT'], required: true },
    quantity: { type: Number, required: true },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: { type: String, default: '' },
    referenceId: { type: Schema.Types.ObjectId, default: null },
  },
  { timestamps: true },
);

export type InventoryDocument = InferSchemaType<typeof InventoryLogSchema>;
export const InventoryModel = model('InventoryLog', InventoryLogSchema);
