import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();
    if (!url) {
      return new Response(JSON.stringify({ error: 'URL is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Step 1: Resolve the Pinterest URL to get the final page
    let finalUrl = url;
    if (url.includes('pin.it')) {
      const redirectRes = await fetch(url, { redirect: 'follow' });
      finalUrl = redirectRes.url;
    }

    // Step 2: Fetch the Pinterest page HTML
    const pageRes = await fetch(finalUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    const html = await pageRes.text();

    // Step 3: Extract video URL from the page data
    // Pinterest embeds video data in JSON within script tags
    let videoUrl: string | null = null;

    // Try to find video URL in various formats Pinterest uses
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

    // Step 4: Fetch the actual video
    const videoRes = await fetch(videoUrl);
    if (!videoRes.ok) {
      return new Response(JSON.stringify({ error: 'Failed to fetch video file' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const videoData = await videoRes.arrayBuffer();

    return new Response(videoData, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="pinterest-video.mp4"',
      },
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: 'Failed to process the Pinterest URL' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
