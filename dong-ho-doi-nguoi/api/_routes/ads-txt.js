// Google AdSense requires /ads.txt listing the publisher id. Set ADSENSE_CLIENT=ca-pub-XXXX on Vercel.
export default function adsTxt(req, res) {
  const client = String(process.env.ADSENSE_CLIENT || '');
  const pub = client.replace(/^ca-/, '');
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.end(pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '# ads not configured\n');
}
