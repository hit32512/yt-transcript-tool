import { YoutubeTranscript } from 'youtube-transcript';

export default async function handler(req, res) {
  // 允許跨域請求（方便本機或不同網域測試）
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { videoId, lang } = req.query;

  if (!videoId) {
    return res.status(400).json({ error: '缺少 videoId 參數' });
  }

  try {
    // 優先抓取指定語言，若沒指定或抓不到則自動抓取預設字幕
    const options = lang ? { lang } : undefined;
    let transcript;
    try {
      transcript = await YoutubeTranscript.fetchTranscript(videoId, options);
    } catch {
      transcript = await YoutubeTranscript.fetchTranscript(videoId);
    }

    if (!transcript || transcript.length === 0) {
      return res.status(404).json({ error: '此影片沒有可用的 CC 字幕或自動字幕' });
    }

    // 整理資料格式並解碼常見 HTML 實體字元
    const formatted = transcript.map((item) => ({
      start: Number(item.offset / 1000).toFixed(2), // 轉為秒數
      duration: Number(item.duration / 1000).toFixed(2),
      text: item.text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\n/g, ' ')
        .trim(),
    }));

    return res.status(200).json({ videoId, transcript: formatted });
  } catch (error) {
    return res.status(500).json({
      error: '無法取得字幕（可能影片設為私人、無字幕，或暫時受 YouTube 存取限制）',
      detail: error.message,
    });
  }
}