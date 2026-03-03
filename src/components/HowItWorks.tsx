import { motion } from "framer-motion";
import { Link2, ClipboardPaste, Download } from "lucide-react";

const steps = [
  { icon: Link2, title: "Copy the link", desc: "Find a video on Pinterest and copy its URL" },
  { icon: ClipboardPaste, title: "Paste it here", desc: "Paste the link into the input field above" },
  { icon: Download, title: "Download", desc: "Hit the download button and save your video" },
];

const HowItWorks = () => {
  return (
    <section className="mt-20 w-full max-w-2xl mx-auto">
      <h2 className="text-center text-lg font-semibold text-foreground mb-8">
        How it works
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {steps.map((step, i) => (
          <motion.div
            key={step.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.15, duration: 0.5 }}
            className="flex flex-col items-center text-center gap-3"
          >
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-accent text-accent-foreground">
              <step.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{step.title}</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{step.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default HowItWorks;
