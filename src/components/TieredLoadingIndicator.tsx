"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Loader2 } from "lucide-react";

const TIER_1_MESSAGES = [
  "One moment kindly, let me fetch those records from the parlor drawer...",
  "Bless your heart for asking—just pullin' up the ledger right quick...",
  "Right away, sir or madam! Dusting off the reference volumes as we speak...",
  "Conferring with the parlor files to fetch you the finest answer...",
  "Allow me just a quick spell to thumb through our credentials...",
  "Pardon me while I step into the library and retrieve the dossier...",
];

const TIER_2_MESSAGES = [
  "I do declare, these archives run deeper than a Georgia pine—siftin' through the annals now...",
  "Hold your horses just a spell longer, I'm rummagin' through the county records for the good stuff...",
  "My stars, this inquiry calls for a little extra elbow grease. Sweepin' the library high and low...",
  "Pardon the delay—I'm pourin' over the fine print while the sweet tea brews on the porch...",
  "Gracious me, I'm cross-referencin' every single ledger from here to Charleston...",
  "Don't you fret none, I'm polishin' up the details so it's fit as a fiddle when it arrives...",
];

const TIER_3_MESSAGES = [
  "Well butter my biscuits and call me an LLM, I am scourin' the deepest vaults in the county for you...",
  "Lord have mercy, I'm workin' up a full lather trackin' this down—do sit tight on the veranda...",
  "I ain't given up yet! Crawlin' under the floorboards of the knowledge base to bring you the goods...",
  "Bless my suspenders, this engine is runnin' hotter than asphalt in August, but I'll fetch your answer or die tryin'...",
  "I reckon the carrier pigeon got caught in a summer squall, but old Jeebes will see this through...",
  "Well hush my mouth, this here query is a real humdinger. Rest assured, I won't rest till the job is done...",
];

function getRandomItem(array: string[]): string {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomDuration(minSeconds: number, maxSeconds: number): number {
  return (
    Math.floor(Math.random() * (maxSeconds - minSeconds + 1) + minSeconds) *
    1000
  );
}

export function TieredLoadingIndicator() {
  const [currentMessage, setCurrentMessage] = useState<string>(() =>
    getRandomItem(TIER_1_MESSAGES),
  );
  const [tier, setTier] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    let active = true;
    let t2Timer: ReturnType<typeof setTimeout> | null = null;

    // Reset to Tier 1 on mount
    const t1Msg = getRandomItem(TIER_1_MESSAGES);
    setCurrentMessage(t1Msg);
    setTier(1);

    // Tier 1 Timer: 10 - 15 seconds
    const t1Duration = getRandomDuration(10, 15);
    const t1Timer = setTimeout(() => {
      if (!active) return;
      const t2Msg = getRandomItem(TIER_2_MESSAGES);
      setCurrentMessage(t2Msg);
      setTier(2);

      // Tier 2 Timer: 30 - 45 seconds
      const t2Duration = getRandomDuration(30, 45);
      t2Timer = setTimeout(() => {
        if (!active) return;
        const t3Msg = getRandomItem(TIER_3_MESSAGES);
        setCurrentMessage(t3Msg);
        setTier(3);
        // Tier 3 has no further timer and persists until unmounted
      }, t2Duration);
    }, t1Duration);

    return () => {
      active = false;
      clearTimeout(t1Timer);
      if (t2Timer) clearTimeout(t2Timer);
    };
  }, []);

  return (
    <div className="flex items-center gap-2.5 text-amber-300 text-xs italic font-serif p-2.5 rounded-lg bg-amber-500/5 border border-amber-400/20 shadow-sm max-w-[95%]">
      <Loader2 className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
      <AnimatePresence mode="wait">
        <motion.span
          key={`${tier}-${currentMessage}`}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="leading-snug"
        >
          {currentMessage}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
