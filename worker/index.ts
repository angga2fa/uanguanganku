import { onRequestGet as onHealthGet } from '../functions/api/health.ts';
import {
  onRequestOptions as onScanOptions,
  onRequestPost as onScanPost,
} from '../functions/api/scan-receipt.ts';

interface WorkerAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv {
  GEMINI_API_KEY?: string;
  ASSETS: WorkerAssetsBinding;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === '/api/health') {
      if (request.method === 'GET' || request.method === 'HEAD') {
        const res = await onHealthGet();
        if (request.method === 'HEAD') {
          return new Response(null, { status: res.status, headers: res.headers });
        }
        return res;
      }
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    if (pathname === '/api/scan-receipt') {
      if (request.method === 'OPTIONS') {
        return onScanOptions();
      }
      if (request.method === 'POST') {
        return onScanPost({ request, env });
      }
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
