import mongoose, { Schema, model, type InferSchemaType } from 'mongoose';

const BillItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    brand: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    gstPercent: { type: Number, required: true },
    gstAmount: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false },
);

const BillSchema = new Schema(
  {
    billNumber: { type: String, unique: true },
    items: { type: [BillItemSchema], required: true },
    customerName: { type: String, default: 'Walk-in Customer' },
    customerPhone: { type: String, default: '' },
    paymentMethod: { type: String, enum: ['Cash', 'Card', 'UPI', 'Bank Transfer'], default: 'Cash' },
    subtotal: { type: Number, required: true },
    totalGST: { type: Number, required: true },
    totalDiscount: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    status: { type: String, enum: ['paid', 'pending', 'cancelled'], default: 'paid' },
  },
  { timestamps: true },
);

BillSchema.pre('save', async function (next) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: any = this;
  if (!doc.billNumber) {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const dateStr = `${year}${month}${day}`;
    
    const prefix = `BILL-${dateStr}-`;
    const lastBill = await mongoose.model('Bill').findOne(
      { billNumber: { $regex: `^${prefix}` } },
      { billNumber: 1 }
    ).sort({ billNumber: -1 });

    let nextSequence = 1;
    if (lastBill && lastBill.billNumber) {
      const lastSequence = parseInt(lastBill.billNumber.replace(prefix, ''), 10);
      if (!isNaN(lastSequence)) {
        nextSequence = lastSequence + 1;
      }
    }
    
    doc.billNumber = `${prefix}${String(nextSequence).padStart(3, '0')}`;
  }
  next();
});

export type BillDocument = InferSchemaType<typeof BillSchema>;
export const BillModel = model('Bill', BillSchema);
