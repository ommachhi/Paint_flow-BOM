import mongoose from 'mongoose';
import { ScannerSessionModel } from './src/models/ScannerSession.js';

mongoose.connect('mongodb://127.0.0.1:27017/paintflow_ai').then(async () => {
  const sessions = await ScannerSessionModel.find({});
  console.log(sessions);
  process.exit(0);
});
