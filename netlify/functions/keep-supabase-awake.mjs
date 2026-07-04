const SUPABASE_URL = process.env.SUPABASE_URL || 'https://bbognozxounylykzhgux.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY
  || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  || 'sb_publishable_eie1RAyFPieG5iaw8ABwYw_KgHNWaqs';

export default async () => {
  if (!SUPABASE_KEY) {
    return Response.json({ ok: false, error: 'Missing SUPABASE_PUBLISHABLE_KEY' }, { status: 500 });
  }

  const response = await fetch(`${SUPABASE_URL}/rest/v1/trades?select=id&limit=1`, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`
    }
  });

  const body = await response.text();

  if (!response.ok) {
    return Response.json({
      ok: false,
      status: response.status,
      body
    }, { status: 502 });
  }

  return Response.json({
    ok: true,
    checkedAt: new Date().toISOString()
  });
};
