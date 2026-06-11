// src/utils/embedding.ts
import * as tf from '@tensorflow/tfjs-node';
import * as mobilenet from '@tensorflow-models/mobilenet';

let modelInstance: mobilenet.MobileNet | null = null;

async function getModel(): Promise<mobilenet.MobileNet> {
  if (!modelInstance) {
    modelInstance = await mobilenet.load({ version: 2, alpha: 1.0 });
  }
  return modelInstance;
}

export async function generateEmbedding(imageBuffer: Buffer): Promise<number[]> {
  try {
    const model = await getModel();
    const embedding = tf.tidy(() => {
      const decoded = tf.node.decodeImage(imageBuffer, 3) as tf.Tensor3D;
      const resized  = tf.image.resizeBilinear(decoded, [224, 224]);
      const batched  = resized.expandDims(0);
      const normalised = batched.div(127.5).sub(1);
      return model.infer(normalised as any, true) as any;
    });
    const data = await embedding.data();
    embedding.dispose();
    return Array.from(data);
  } catch (err: any) {
    throw new Error(`EMBEDDING_FAILED: ${err.message}`);
  }
}

export async function warmupModel(): Promise<void> {
  await getModel();
}
