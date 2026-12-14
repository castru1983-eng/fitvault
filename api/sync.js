export default async function handler(req, res) {
  const restUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const restToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!restUrl || !restToken) {
    return res.status(503).json({
      error: '尚未連結雲端資料庫。請到 Vercel 專案的 Storage 分頁建立免費 Upstash Redis 後重新部署。'
    });
  }

  const rawKey = req.method === 'GET' ? req.query?.key : req.body?.key;
  const syncKey = typeof rawKey === 'string' ? rawKey.trim() : '';

  if (!syncKey || syncKey.length < 4) {
    return res.status(400).json({ error: '同步密碼至少需要 4 個字元' });
  }

  const redisKey = `fitvault:${syncKey}`;
  const baseUrl = restUrl.replace(/\/+$/, '');

  try {
    if (req.method === 'GET') {
      const r = await fetch(`${baseUrl}/get/${encodeURIComponent(redisKey)}`, {
        headers: { Authorization: `Bearer ${restToken}` }
      });
      if (!r.ok) {
        return res.status(502).json({ error: `資料庫讀取失敗 (${r.status})` });
      }
      const json = await r.json();
      if (!json.result) {
        return res.status(404).json({ error: '雲端尚無此同步密碼的資料' });
      }
      const data = typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
      return res.status(200).json({ data });
    }

    if (req.method === 'POST') {
      const data = req.body?.data;
      if (!data || !Array.isArray(data.videos)) {
        return res.status(400).json({ error: '無效的同步資料格式' });
      }

      const r = await fetch(`${baseUrl}/set/${encodeURIComponent(redisKey)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${restToken}`,
          'Content-Type': 'text/plain'
        },
        body: JSON.stringify(data)
      });
      if (!r.ok) {
        return res.status(502).json({ error: `資料庫寫入失敗 (${r.status})` });
      }
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message || '伺服器錯誤' });
  }
}
