import type { Request, Response } from 'express';
import axios from 'axios';

type DescriptionPayload = {
  brand?: string;
  paintType?: string;
  color?: string;
  finishType?: string;
  category?: string;
};

function buildFallbackDescription(payload: DescriptionPayload) {
  const brand = payload.brand || 'Premium';
  const paintType = payload.paintType || 'paint';
  const color = payload.color || 'signature';
  const finishType = payload.finishType || 'durable';
  const category = payload.category || 'Interior';

  if (category === 'Exterior') {
    return `${brand} ${paintType} in ${color} shade with a ${finishType} finish. Built for exterior surfaces with dependable weather protection and long-lasting color retention.`;
  }

  if (category === 'Primer') {
    return `${brand} ${paintType} primer for consistent base coverage. It improves topcoat adhesion, smooths the surface, and helps the finish last longer.`;
  }

  return `${brand} ${paintType} in ${color} shade with a ${finishType} finish. Designed for clean application, strong coverage, and a polished result on everyday projects.`;
}

export async function generateDescription(req: Request, res: Response) {
  const payload = req.body as DescriptionPayload;
  const fallbackDescription = buildFallbackDescription(payload);

  try {
    const aiUrl = process.env.AI_SERVICE_URL ?? 'http://localhost:8000';
    const response = await axios.post(`${aiUrl}/description/generate`, payload, { timeout: 10000 });
    const description = response.data?.description || fallbackDescription;
    return res.json({ success: true, description });
  } catch {
    return res.json({ success: true, description: fallbackDescription });
  }
}
