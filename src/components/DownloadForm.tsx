import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Clipboard, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

type Status = "idle" | "loading" | "success" | "error";

const DownloadForm = () => {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const isValidPinterestUrl = (input: string) => {
    return /pinterest\.(com|ca|co\.uk|fr|de|it|es|jp|kr|at|ch|au|nz)|pin\.it/i.test(input);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
    } catch {
      // clipboard access denied
    }
  };

  const handleDownload = async () => {
    if (!url.trim()) {
      setStatus("error");
      setErrorMsg("Please paste a Pinterest video link");
      return;
    }

    if (!isValidPinterestUrl(url)) {
      setStatus("error");
      setErrorMsg("That doesn't look like a Pinterest link");
      return;
    }

    setStatus("loading");

    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/download-pinterest`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": anonKey,
          },
          body: JSON.stringify({ url: url.trim() }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Download failed" }));
        throw new Error(errorData.error || "Download failed");
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = "pinterest-video.mp4";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);

      setStatus("success");
      setTimeout(() => setStatus("idle"), 3000);
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err.message || "Failed to download video");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleDownload();
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      <div
        className="relative rounded-2xl bg-card p-1.5"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (status === "error") setStatus("idle");
              }}
              onKeyDown={handleKeyDown}
              placeholder="Paste Pinterest video link here..."
              className="w-full rounded-xl bg-secondary/50 px-4 py-3.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-shadow focus:shadow-[var(--shadow-input-focus)]"
            />
            <button
              onClick={handlePaste}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              title="Paste from clipboard"
            >
              <Clipboard className="w-4 h-4" />
            </button>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleDownload}
            disabled={status === "loading"}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70 shrink-0"
          >
            <AnimatePresence mode="wait">
              {status === "loading" ? (
                <motion.span key="loader" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}>
                  <Loader2 className="w-4 h-4 animate-spin" />
                </motion.span>
              ) : status === "success" ? (
                <motion.span key="check" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}>
                  <CheckCircle2 className="w-4 h-4" />
                </motion.span>
              ) : (
                <motion.span key="download" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}>
                  <Download className="w-4 h-4" />
                </motion.span>
              )}
            </AnimatePresence>
            {status === "success" ? "Done!" : "Download"}
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {status === "error" && (
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-3 flex items-center gap-1.5 text-sm text-destructive justify-center"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            {errorMsg}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DownloadForm;
