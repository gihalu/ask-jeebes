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

/**
 * Shown while Jeebes is thinking. The message gets more apologetic the longer
 * a reply takes: tier 1 at once, tier 2 after 10-15s, tier 3 after another
 * 30-45s. It mounts fresh for every request, so it always starts at tier 1.
 */
export function TieredLoadingIndicator() {
  const [currentMessage, setCurrentMessage] = useState(() =>
    getRandomItem(TIER_1_MESSAGES),
  );

  useEffect(() => {
    let tier3Timer: ReturnType<typeof setTimeout> | undefined;

    const tier2Timer = setTimeout(
      () => {
        setCurrentMessage(getRandomItem(TIER_2_MESSAGES));
        tier3Timer = setTimeout(
          () => setCurrentMessage(getRandomItem(TIER_3_MESSAGES)),
          getRandomDuration(30, 45),
        );
      },
      getRandomDuration(10, 15),
    );

    return () => {
      clearTimeout(tier2Timer);
      clearTimeout(tier3Timer);
    };
  }, []);

  return (
    <div className="ml-11 flex max-w-[85%] items-center gap-2.5 rounded-lg border border-amber-400/60 bg-amber-400/10 p-3 font-serif text-sm italic text-amber-100 shadow-sm">
      <Loader2
        aria-hidden
        className="w-4 h-4 motion-safe:animate-spin text-amber-400 shrink-0"
      />
      <AnimatePresence mode="wait">
        <motion.span
          key={currentMessage}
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
