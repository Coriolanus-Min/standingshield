"use client";

import { motion } from "framer-motion";

const platformsTop = [
  { name: "Amazon", logo: "/images/logos/amazon.svg" },
  { name: "Temu", logo: "/images/logos/temu.svg" },
  { name: "AliExpress", logo: "/images/logos/aliexpress.svg" },
  { name: "Shopee", logo: "/images/logos/shopee.svg" },
  { name: "Lazada", logo: "/images/logos/lazada.svg" },
  { name: "Wish", logo: "/images/logos/wish.svg" },
];

const platformsBottom = [
  { name: "SHEIN", logo: "/images/logos/shein.svg" },
  { name: "eBay", logo: "/images/logos/ebay.svg" },
  { name: "DHgate", logo: "/images/logos/dhgate.svg" },
  { name: "Alibaba", logo: "/images/logos/alibaba.svg" },
  { name: "Global Sources", logo: "/images/logos/global_sources.svg" },
  { name: "Walmart", logo: "/images/logos/walmart.svg" },
];

export default function Partners() {
  return (
    <section className="w-full max-w-[100vw] py-20 md:py-24 bg-background overflow-hidden border-t border-white/[0.08]">
      <div className="mb-12 md:mb-14 text-center px-4">
        <h2 className="text-2xl sm:text-3xl md:text-5xl font-serif text-white uppercase tracking-wider mb-4">
          Global Distribution
        </h2>
        <p className="text-gray-400 max-w-2xl mx-auto text-sm sm:text-base">
          Supplying drinkware at scale for retail buyers and distributors across major global e-commerce and wholesale marketplaces.
        </p>
      </div>

      {/* Top Row - Moving Left */}
      <div className="relative w-full max-w-full flex overflow-hidden mb-5 sm:mb-6">
        <motion.div
          className="flex w-max items-center whitespace-nowrap gap-4 sm:gap-6 pr-4 sm:pr-6"
          style={{ touchAction: "pan-y" }}
          animate={{ x: ["0%", "-50%"] }}
          transition={{ ease: "linear", duration: 28, repeat: Infinity }}
        >
          {[...platformsTop, ...platformsTop, ...platformsTop, ...platformsTop].map((platform, i) => (
            <div
              key={`top-${i}`}
              className="flex-shrink-0 flex items-center justify-center w-36 sm:w-44 h-14 sm:h-16 px-6 rounded-xl bg-[#181c23] border border-white/[0.07]"
              title={platform.name}
            >
              <img
                src={platform.logo}
                alt={platform.name}
                className={
                  platform.name === "Temu"
                    ? "max-h-7 sm:max-h-8 w-auto rounded-md object-contain opacity-90"
                    : "max-h-6 sm:max-h-7 w-auto object-contain brightness-0 invert opacity-65"
                }
              />
            </div>
          ))}
        </motion.div>
      </div>

      {/* Bottom Row - Moving Right */}
      <div className="relative w-full max-w-full flex overflow-hidden">
        <motion.div
          className="flex w-max items-center whitespace-nowrap gap-4 sm:gap-6 pr-4 sm:pr-6"
          style={{ touchAction: "pan-y" }}
          animate={{ x: ["-50%", "0%"] }}
          transition={{ ease: "linear", duration: 32, repeat: Infinity }}
        >
          {[...platformsBottom, ...platformsBottom, ...platformsBottom, ...platformsBottom].map((platform, i) => (
            <div
              key={`bottom-${i}`}
              className="flex-shrink-0 flex items-center justify-center w-36 sm:w-44 h-14 sm:h-16 px-6 rounded-xl bg-[#181c23] border border-white/[0.07]"
              title={platform.name}
            >
              <img
                src={platform.logo}
                alt={platform.name}
                className={
                  platform.name === "Temu"
                    ? "max-h-7 sm:max-h-8 w-auto rounded-md object-contain opacity-90"
                    : "max-h-6 sm:max-h-7 w-auto object-contain brightness-0 invert opacity-65"
                }
              />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
