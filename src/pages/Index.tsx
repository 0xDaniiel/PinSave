import { motion } from "framer-motion";
import DownloadForm from "@/components/DownloadForm";
import HowItWorks from "@/components/HowItWorks";
import { Pin } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col items-center px-5 py-12 sm:py-20">
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center gap-2 mb-16"
      >
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary text-primary-foreground">
          <Pin className="w-4 h-4" />
        </div>
        <span className="text-xl font-bold tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
          PinSave
        </span>
      </motion.div>

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="text-center mb-10 max-w-lg"
      >
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
          Download Pinterest
          <br />
          <span className="text-primary">Videos</span> Instantly
        </h1>
        <p className="mt-4 text-muted-foreground text-sm sm:text-base leading-relaxed">
          Paste the link. Hit download. That's it.
        </p>
      </motion.div>

      {/* Download Form */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.25 }}
        className="w-full"
      >
        <DownloadForm />
      </motion.div>

      {/* How it works */}
      <HowItWorks />

      {/* Footer */}
      <footer className="mt-auto pt-16 pb-6 text-center">
        <p className="text-xs text-muted-foreground">
          Free &amp; open. Not affiliated with Pinterest.
        </p>
      </footer>
    </div>
  );
};

export default Index;
