// src/models/Product.ts
import mongoose, { Document, Schema } from 'mongoose';

export interface IProduct extends Document {
  code: string;
  name: string;
  image: string;           // e.g. "products/abc123.jpg" — relative to uploads/
  price: number;
  stock: number;
  embedding: number[];     // Float32Array serialised as number[], length 1024
  brand: string;
  category: string;
  description: string;
  gst: number;
  lowStockThreshold: number;
  color: string;
  size: string;
  paintType: string;
  finishType: string;
  imageUrl: string;
  barcode: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    code:      { type: String, required: true, unique: true, trim: true },
    name:      { type: String, required: true, trim: true },
    image:     { type: String, required: true },
    price:     { type: Number, required: true, min: 0 },
    stock:     { type: Number, required: true, min: 0, default: 0 },
    embedding: { type: [Number], default: [] },
    brand:     { type: String, default: '' },
    category:  { type: String, default: 'Interior' },
    description: { type: String, default: '' },
    gst:       { type: Number, default: 18 },
    lowStockThreshold: { type: Number, default: 10 },
    color:     { type: String, default: '' },
    size:      { type: String, default: 'Other' },
    paintType: { type: String, default: '' },
    finishType: { type: String, default: 'Other' },
    imageUrl:  { type: String, default: '' },
    barcode:   { type: String, default: '' },
  },
  { timestamps: true }
);

ProductSchema.index({ code: 1 }, { unique: true });
ProductSchema.index({ barcode: 1 });

export const ProductModel = mongoose.model<IProduct>('Product', ProductSchema);
export default ProductModel;
