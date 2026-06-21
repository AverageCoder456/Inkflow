'use client';

import React, { useState, useEffect } from 'react';
import { Quote, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

interface QuoteType {
  text: string;
  author: string;
}

const QUOTES: QuoteType[] = [
  { text: "The sky above the port was the color of television, tuned to a dead channel.", author: "William Gibson, Neuromancer" },
  { text: "The future is already here – it's just not very evenly distributed.", author: "William Gibson" },
  { text: "I've seen things you people wouldn't believe. Attack ships on fire off the shoulder of Orion...", author: "Roy Batty, Blade Runner" },
  { text: "There is no ghost in the machine, only the complexity of the neural network.", author: "Ghost in the Shell" },
  { text: "Don't write to be understood. Write to understand yourself.", author: "InkFlow Chronicles" },
  { text: "In a world of hackers and neon grids, words are the ultimate currency.", author: "System Architect" },
  { text: "The code is the law. The prose is the soul.", author: "Cyber Runner" },
  { text: "Reality is that which, when you stop believing in it, doesn't go away.", author: "Philip K. Dick" },
  { text: "Cyberpunk is not just neon blurs; it is low-life meeting high tech at a terminal.", author: "Neon Chronicler" }
];

export default function QuoteWidget() {
  const [quote, setQuote] = useState<QuoteType>(QUOTES[0]);

  useEffect(() => {
    // Select quote based on the day of the year to make it persistent for the day
    const day = new Date().getDate();
    const index = day % QUOTES.length;
    setQuote(QUOTES[index]);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      className="glass-card rounded-2xl p-5 border border-neon-fuchsia/20 hover:border-neon-fuchsia/40 shadow-[0_0_15px_rgba(255,0,127,0.05)] text-left flex flex-col justify-between relative overflow-hidden"
    >
      {/* Decorative pulse blur */}
      <div className="absolute -top-10 -right-10 w-24 h-24 rounded-full bg-neon-fuchsia/10 blur-2xl animate-pulse" />

      <div className="flex items-center space-x-1.5 text-neon-fuchsia text-xs font-bold uppercase tracking-wider mb-3">
        <Sparkles className="w-3.5 h-3.5 animate-pulse" />
        <span>Daily System Quote</span>
      </div>

      <div className="relative">
        <Quote className="w-8 h-8 text-white/5 absolute -top-4 -left-3 rotate-180 shrink-0" />
        <p className="text-gray-300 text-xs italic leading-relaxed pl-4 font-medium relative z-10">
          "{quote.text}"
        </p>
      </div>

      <div className="text-right text-[10px] text-gray-500 font-mono mt-4 pt-2 border-t border-white/5">
        — {quote.author}
      </div>
    </motion.div>
  );
}
