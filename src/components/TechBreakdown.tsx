"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";

const mobileItems = [
  {
    code: "T-01",
    title: "Damped Leak-Proof Lid",
    description: "Engineered precision seal and damped hinge. Toss it in your bag with zero hesitation.",
    specs: ["1.2BAR PRESSURE", "DAMPED HINGE", "BPA-FREE TRITAN"],
  },
  {
    code: "T-02",
    title: "Double-Wall Vacuum",
    description: "Advanced copper-lined thermal lockdown keeps drinks ice-cold 24h and piping hot 12h.",
    specs: ["0.001PA VACUUM", "COPPER LAYER", "GETTER MATERIAL"],
  },
  {
    code: "T-03",
    title: "Med-Grade 316L & Ceramic",
    description: "Resists corrosion, acids, and flavor transfer for pure taste in every sip.",
    specs: ["316L REINFORCED", "ELECTRO-POLISHED", "ION-NEUTRAL"],
  },
  {
    code: "T-04",
    title: "Anti-Slip Cushioned Base",
    description: "Stands firm on any surface with silent landing and impact-resistant rim protection.",
    specs: ["85 SHORE-A", "IMPACT-RESISTANT", "MODULAR BASE"],
  },
];

export default function TechBreakdown() {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cupRef = useRef<HTMLDivElement>(null);

  const [coords, setCoords] = useState<{
    centerX: number;
    centerY: number;
    imgWidth: number;
    cupHeight: number;
  } | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const shouldReduceMotion = useReducedMotion();
  const slideOffset = shouldReduceMotion ? 0 : 24;

  const cupScale = useTransform(scrollYProgress, [0, 0.06, 0.94, 1], [0.92, 1, 1, 0.92]);

  const lidOpacity = useTransform(scrollYProgress, [0.03, 0.07, 0.21, 0.25], [0, 1, 1, 0]);
  const lidX = useTransform(scrollYProgress, [0.03, 0.07, 0.21, 0.25], [slideOffset, 0, 0, slideOffset]);

  const vacuumOpacity = useTransform(scrollYProgress, [0.25, 0.29, 0.43, 0.47], [0, 1, 1, 0]);
  const vacuumX = useTransform(scrollYProgress, [0.25, 0.29, 0.43, 0.47], [-slideOffset, 0, 0, -slideOffset]);

  const innerOpacity = useTransform(scrollYProgress, [0.47, 0.51, 0.65, 0.69], [0, 1, 1, 0]);
  const innerX = useTransform(scrollYProgress, [0.47, 0.51, 0.65, 0.69], [slideOffset, 0, 0, slideOffset]);

  const baseOpacity = useTransform(scrollYProgress, [0.69, 0.73, 0.89, 0.95], [0, 1, 1, 0]);
  const baseX = useTransform(scrollYProgress, [0.69, 0.73, 0.89, 0.95], [-slideOffset, 0, 0, -slideOffset]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateCoords = () => {
      if (!wrapperRef.current || !cupRef.current) return;
      const parentWidth = wrapperRef.current.offsetWidth;
      const parentHeight = wrapperRef.current.offsetHeight;
      const cupImg = cupRef.current.querySelector("img");
      const imgWidth = cupImg ? cupImg.offsetWidth : cupRef.current.offsetHeight;
      const cupHeight = cupRef.current.offsetHeight;

      setCoords({
        centerX: parentWidth / 2,
        centerY: parentHeight / 2,
        imgWidth,
        cupHeight,
      });
    };

    updateCoords();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        updateCoords();
      });
      if (wrapperRef.current) resizeObserver.observe(wrapperRef.current);
      if (cupRef.current) resizeObserver.observe(cupRef.current);
    }

    window.addEventListener("resize", updateCoords);

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      window.removeEventListener("resize", updateCoords);
    };
  }, []);

  return (
    <div className="w-full max-w-[100vw] overflow-x-clip bg-black">
      {/* MOBILE / TABLET NATIVE LAYOUT (< lg): crisp cards, zero clipped callouts */}
      <section className="lg:hidden py-20 px-4 sm:px-6 bg-black">
        <div className="text-center mb-10">
          <p className="text-orange-500 tracking-widest uppercase text-xs font-semibold mb-2">
            The Anatomy
          </p>
          <h2 className="text-2xl sm:text-4xl font-serif text-white font-bold uppercase tracking-wider">
            The Shield Tech
          </h2>
        </div>

        <div className="flex justify-center items-center h-[320px] sm:h-[380px] mb-10">
          <img
            src="/images/tech_tumbler_v2.webp"
            alt="Standing Shield Anatomy"
            className="object-contain h-full max-w-full mix-blend-lighten drop-shadow-2xl"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
          {mobileItems.map((item) => (
            <div
              key={item.code}
              className="bg-[#15181d] border border-white/10 rounded-2xl p-5"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <span className="shrink-0 text-[10px] leading-none border border-orange-500/50 text-orange-400 px-2 py-1 font-mono rounded">
                  {item.code}
                </span>
                <h3 className="text-base text-white font-bold uppercase tracking-tight">
                  {item.title}
                </h3>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed mb-3">
                {item.description}
              </p>
              <div className="flex flex-wrap gap-2">
                {item.specs.map((spec) => (
                  <span
                    key={spec}
                    className="text-[11px] text-orange-300 font-mono bg-orange-500/10 px-2 py-0.5 rounded"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DESKTOP STICKY SCROLL LAYOUT (lg and up) */}
      <section
        ref={containerRef}
        className="hidden lg:block relative h-[360vh] bg-black"
      >
        <div className="sticky top-0 h-screen w-full flex flex-col items-center justify-center overflow-hidden">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="absolute top-[104px] left-0 right-0 text-center z-30 pointer-events-none"
          >
            <p className="text-orange-400 tracking-widest uppercase text-xs font-semibold mb-2">
              The Anatomy
            </p>
            <h2 className="text-4xl xl:text-5xl font-serif text-white font-semibold uppercase tracking-wider leading-tight">
              The Shield Tech
            </h2>
          </motion.div>

          <div
            ref={wrapperRef}
            className="relative w-full max-w-7xl h-full flex items-center justify-center overflow-hidden"
          >
            {/* 1. Lid — right side */}
            <motion.div
              style={{
                opacity: coords ? lidOpacity : 0,
                x: lidX,
                y: "-50%",
                left: coords ? `${coords.centerX + coords.imgWidth * 0.187 + 64}px` : undefined,
                top: coords ? `${coords.centerY - coords.cupHeight * 0.29}px` : undefined,
              }}
              className="absolute w-[240px] xl:w-[270px] text-left z-40"
            >
              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 right-full w-[64px] h-px bg-orange-500/45" />
              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 -left-[66px] w-1.5 h-1.5 rounded-full bg-orange-500" />
              <div className="flex items-center gap-2.5 mb-2">
                <span className="shrink-0 px-2 py-1 rounded-sm text-[10px] leading-none border border-orange-500/60 text-orange-400 font-mono">
                  T-01
                </span>
                <h3 className="text-base xl:text-lg text-white font-semibold uppercase tracking-tight leading-snug">
                  Damped Leak-Proof Lid
                </h3>
              </div>
              <p className="text-gray-300 text-sm mb-3 leading-relaxed">
                Engineered precision seal. Toss it in your bag with zero hesitation.
              </p>
              <ul className="text-[11px] text-orange-300/90 font-mono space-y-1 border-l border-orange-500/35 pl-3 uppercase tracking-wide">
                <li>&gt; 1.2BAR PRESSURE</li>
                <li>&gt; DAMPED HINGE</li>
                <li>&gt; BPA-FREE TRITAN</li>
              </ul>
            </motion.div>

            {/* 2. Vacuum — left side */}
            <motion.div
              style={{
                opacity: coords ? vacuumOpacity : 0,
                x: vacuumX,
                y: "-50%",
                right: coords ? `${coords.centerX + coords.imgWidth * 0.179 + 64}px` : undefined,
                top: coords ? `${coords.centerY - coords.cupHeight * 0.05}px` : undefined,
              }}
              className="absolute w-[240px] xl:w-[270px] text-right z-40"
            >
              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-full w-[64px] h-px bg-orange-500/45" />
              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 -right-[66px] w-1.5 h-1.5 rounded-full bg-orange-500" />
              <div className="flex items-center justify-end gap-2.5 mb-2">
                <h3 className="text-base xl:text-lg text-white font-semibold uppercase tracking-tight leading-snug">
                  Double-Wall Vacuum
                </h3>
                <span className="shrink-0 px-2 py-1 rounded-sm text-[10px] leading-none border border-orange-500/60 text-orange-400 font-mono">
                  T-02
                </span>
              </div>
              <p className="text-gray-300 text-sm mb-3 leading-relaxed">
                Advanced thermal lockdown. 24h cold, 12h piping hot.
              </p>
              <ul className="text-[11px] text-orange-300/90 font-mono space-y-1 border-r border-orange-500/35 pr-3 uppercase tracking-wide">
                <li>&gt; 0.001PA VACUUM</li>
                <li>&gt; COPPER LAYER</li>
                <li>&gt; GETTER MATERIAL</li>
              </ul>
            </motion.div>

            {/* 3. Inner Wall — right side */}
            <motion.div
              style={{
                opacity: coords ? innerOpacity : 0,
                x: innerX,
                y: "-50%",
                left: coords ? `${coords.centerX + coords.imgWidth * 0.168 + 64}px` : undefined,
                top: coords ? `${coords.centerY + coords.cupHeight * 0.12}px` : undefined,
              }}
              className="absolute w-[240px] xl:w-[270px] text-left z-40"
            >
              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 right-full w-[64px] h-px bg-orange-500/45" />
              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 -left-[66px] w-1.5 h-1.5 rounded-full bg-orange-500" />
              <div className="flex items-center gap-2.5 mb-2">
                <span className="shrink-0 px-2 py-1 rounded-sm text-[10px] leading-none border border-orange-500/60 text-orange-400 font-mono">
                  T-03
                </span>
                <h3 className="text-base xl:text-lg text-white font-semibold uppercase tracking-tight leading-snug">
                  Med-Grade 316L
                </h3>
              </div>
              <p className="text-gray-300 text-sm mb-3 leading-relaxed">
                Resists corrosion and flavor transfer. Pure taste, always.
              </p>
              <ul className="text-[11px] text-orange-300/90 font-mono space-y-1 border-l border-orange-500/35 pl-3 uppercase tracking-wide">
                <li>&gt; 316L REINFORCED</li>
                <li>&gt; ELECTRO-POLISHED</li>
                <li>&gt; ION-NEUTRAL</li>
              </ul>
            </motion.div>

            {/* 4. Base — left side */}
            <motion.div
              style={{
                opacity: coords ? baseOpacity : 0,
                x: baseX,
                y: "-50%",
                right: coords ? `${coords.centerX + coords.imgWidth * 0.15 + 64}px` : undefined,
                top: coords ? `${coords.centerY + coords.cupHeight * 0.35}px` : undefined,
              }}
              className="absolute w-[240px] xl:w-[270px] text-right z-40"
            >
              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-full w-[64px] h-px bg-orange-500/45" />
              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 -right-[66px] w-1.5 h-1.5 rounded-full bg-orange-500" />
              <div className="flex items-center justify-end gap-2.5 mb-2">
                <h3 className="text-base xl:text-lg text-white font-semibold uppercase tracking-tight leading-snug">
                  Anti-Slip Silicone
                </h3>
                <span className="shrink-0 px-2 py-1 rounded-sm text-[10px] leading-none border border-orange-500/60 text-orange-400 font-mono">
                  T-04
                </span>
              </div>
              <p className="text-gray-300 text-sm mb-3 leading-relaxed">
                Stands firm on any surface. Silent landing, zero sliding.
              </p>
              <ul className="text-[11px] text-orange-300/90 font-mono space-y-1 border-r border-orange-500/35 pr-3 uppercase tracking-wide">
                <li>&gt; 85 SHORE-A</li>
                <li>&gt; IMPACT-RESISTANT</li>
                <li>&gt; MODULAR BASE</li>
              </ul>
            </motion.div>

            {/* Central Tumbler Image */}
            <motion.div
              ref={cupRef}
              style={{ scale: cupScale }}
              className="w-full max-w-md h-[55vh] z-10 flex justify-center items-center pointer-events-none"
            >
              <img
                src="/images/tech_tumbler_v2.webp"
                alt="Standing Shield Anatomy"
                className="object-contain h-full mix-blend-lighten drop-shadow-2xl"
              />
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
