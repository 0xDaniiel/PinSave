import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// Rate limiting: track requests per IP
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10; // max requests per window
const RATE_WINDOW_MS = 60_000; // 1 minute

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT;
}

// Strict URL validation
function isValidPinterestUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    // Only allow HTTPS
    if (parsed.protocol !== 'https:') return false;
    // Only allow Pinterest domains
    const validDomains = [
      'pinterest.com', 'www.pinterest.com',
      'pin.it',
      'pinterest.ca', 'www.pinterest.ca',
      'pinterest.co.uk', 'www.pinterest.co.uk',
      'pinterest.fr', 'www.pinterest.fr',
      'pinterest.de', 'www.pinterest.de',
      'pinterest.it', 'www.pinterest.it',
      'pinterest.es', 'www.pinterest.es',
      'pinterest.jp', 'www.pinterest.jp',
      'pinterest.kr', 'www.pinterest.kr',
      'pinterest.at', 'www.pinterest.at',
      'pinterest.ch', 'www.pinterest.ch',
      'pinterest.au', 'www.pinterest.au',
      'pinterest.nz', 'www.pinterest.nz',
    ];
    return validDomains.includes(parsed.hostname);
  } catch {
    return false;
  }
}

// Validate extracted video URL points to Pinterest CDN only
function isValidPinterestCdnUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && /\.pinimg\.com$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

// Max video size: 50MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Only allow POST
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Rate limiting
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (isRateLimited(clientIp)) {
    return new Response(JSON.stringify({ error: 'Too many requests. Please wait a moment.' }), {
      status: 429,
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': '60' },
    });
  }

  try {
    // Limit request body size
    const contentLength = parseInt(req.headers.get('content-length') || '0');
    if (contentLength > 2048) {
      return new Response(JSON.stringify({ error: 'Request too large' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const url = typeof body?.url === 'string' ? body.url.trim() : '';

    if (!url) {
      return new Response(JSON.stringify({ error: 'URL is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Max URL length
    if (url.length > 500) {
      return new Response(JSON.stringify({ error: 'URL too long' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Strict Pinterest URL validation
    if (!isValidPinterestUrl(url)) {
      return new Response(JSON.stringify({ error: 'Invalid Pinterest URL' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Step 1: Resolve short URLs
    let finalUrl = url;
    if (url.includes('pin.it')) {
      const redirectRes = await fetch(url, { redirect: 'follow' });
      finalUrl = redirectRes.url;
      // Re-validate after redirect
      if (!isValidPinterestUrl(finalUrl)) {
        return new Response(JSON.stringify({ error: 'Redirect led to non-Pinterest URL' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Step 2: Fetch the Pinterest page
    const pageRes = await fetch(finalUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    const html = await pageRes.text();

    // Step 3: Extract video URL
    let videoUrl: string | null = null;
    const patterns = [
      /"video_list":\s*\{[^}]*"V_720P":\s*\{[^}]*"url":\s*"([^"]+)"/,
      /"video_list":\s*\{[^}]*"V_EXP7":\s*\{[^}]*"url":\s*"([^"]+)"/,
      /"video_list":\s*\{[^}]*"V_HLSV3_MOBILE":\s*\{[^}]*"url":\s*"([^"]+)"/,
      /"url":\s*"(https:\/\/v1?\.pinimg\.com\/videos\/[^"]+\.mp4[^"]*)"/,
      /"url":\s*"(https:\/\/[^"]*pinimg[^"]*\.mp4[^"]*)"/,
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        videoUrl = match[1].replace(/\\u002F/g, '/').replace(/\\\//g, '/');
        break;
      }
    }

    if (!videoUrl) {
      return new Response(JSON.stringify({ error: 'No video found at this Pinterest URL. Make sure the link points to a video pin.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Validate extracted URL points to Pinterest CDN
    if (!isValidPinterestCdnUrl(videoUrl)) {
      return new Response(JSON.stringify({ error: 'Extracted URL does not point to Pinterest CDN' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Step 4: Fetch the video with size check
    const videoRes = await fetch(videoUrl);
    if (!videoRes.ok) {
      return new Response(JSON.stringify({ error: 'Failed to fetch video file' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const videoSize = parseInt(videoRes.headers.get('content-length') || '0');
    if (videoSize > MAX_VIDEO_SIZE) {
      return new Response(JSON.stringify({ error: 'Video file too large (max 50MB)' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const videoData = await videoRes.arrayBuffer();

    return new Response(videoData, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="pinterest-video.mp4"',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    // Never leak internal error details
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: 'Failed to process the request' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
