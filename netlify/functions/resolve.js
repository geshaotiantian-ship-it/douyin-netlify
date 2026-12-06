// 抖音号查询 - Netlify Function
exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const q = ((event.queryStringParameters || {}).q || '').trim();
  if (!q) {
    return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: '缺少 q 参数' }) };
  }

  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const target = `https://www.iesdouyin.com/web/api/v2/user/info/?unique_id=${encodeURIComponent(q)}`;

  // 先直连
  const tryFetch = async (url, extraHeaders) => {
    const res = await fetch(url, {
      headers: {
        'User-Agent': ua,
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'Referer': 'https://www.iesdouyin.com/',
        ...extraHeaders,
      },
    });
    const text = await res.text();
    if (text.trim().startsWith('error code') || res.status === 403) {
      throw new Error('blocked:' + text.slice(0, 40));
    }
    return JSON.parse(text);
  };

  let data = null;
  let lastErr = '';

  // 尝试1：直连
  try {
    data = await tryFetch(target, {});
  } catch (e) {
    lastErr = String(e.message || e);
  }

  // 尝试2：走 allorigins 代理
  if (!data) {
    try {
      data = await tryFetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(target), {});
    } catch (e) {
      lastErr += ' | proxy:' + String(e.message || e);
    }
  }

  if (!data) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: false, error: '查询失败（可能被限流）', detail: lastErr.slice(0, 120), q })
    };
  }

  const u = data.user_info || {};
  if (data.status_code !== 0 || !u.nickname) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: false, error: '抖音号不存在', q })
    };
  }

  const avatar = ((u.avatar_larger || u.avatar_medium || u.avatar_thumb || {}).url_list || [])[0] || '';
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      ok: true,
      q,
      nickname: u.nickname,
      unique_id: u.unique_id || u.short_id || q,
      sec_uid: u.sec_uid || '',
      follower: u.follower_count || u.mplatform_followers_count || 0,
      following: u.following_count || 0,
      aweme: u.aweme_count || 0,
      like: u.total_favorited || 0,
      signature: u.signature || '',
      avatar,
      home: u.sec_uid ? `https://www.douyin.com/user/${u.sec_uid}` : '',
    }),
  };
};
