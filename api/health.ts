export async function GET(): Promise<Response> {
  return Response.json(
    { ok: true, platform: 'vercel' },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
