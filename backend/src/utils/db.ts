import mongoose from 'mongoose';

export async function checkReplicaSet(): Promise<boolean> {
  try {
    const admin = mongoose.connection.db?.admin();
    if (!admin) return false;
    const status = await admin.command({ isMaster: 1 });
    return !!status.setName;
  } catch (err) {
    console.warn('Failed to check replica set status:', err);
    return false;
  }
}
