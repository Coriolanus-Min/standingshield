"use client";

import { useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade, Pagination } from "swiper/modules";
import { motion, AnimatePresence } from "framer-motion";

// Import Swiper styles
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/pagination";

const slides = [
  {
    id: "active",
    image: "/images/standing_shield_active_life.png",
    mobilePosition: "object-[64%_center] sm:object-center",
    subtitle: "Active Life",
    title: "Stand Firm,\nStay Cool.",
    description:
      "Your Standing Shield tumbler, finished with our signature camel rider emblem, standing by your side at the gym.",
  },
  {
    id: "outdoor",
    image: "/images/standing_shield_outdoor_escape.png",
    mobilePosition: "object-[42%_center] sm:object-center",
    subtitle: "Outdoor Escape",
    title: "Built for\nthe Wild.",
    description:
      "Rugged durability with a crisp, durable camel rider emblem. Your all-scene shield for any adventure.",
  },
  {
    id: "urban",
    image: "/images/standing_shield_urban_rush.png",
    mobilePosition: "object-[55%_center] sm:object-center",
    subtitle: "Urban Rush",
    title: "Shield Your\nMorning.",
    description:
      "Clean lines and a warm sand finish with our signature camel emblem — sized for bike cages and weekday commutes.",
  },
  {
    id: "deep_work",
    image: "/images/standing_shield_deep_work.png",
    mobilePosition: "object-[45%_center] sm:object-center",
    subtitle: "Deep Work",
    title: "Focus.\nWe Guard the Rest.",
    description:
      "Keep your coffee hot and your focus sharp with our custom-branded tumblers on your desk.",
  },
  {
    id: "road_trip",
    image: "/images/scene_road_trip.png",
    mobilePosition: "object-[55%_center] sm:object-center",
    subtitle: "Road Trip",
    title: "Shield Your\nJourney.",
    description:
      "Perfectly fits your car cup holder. Travel in style with our signature camel rider logo.",
  },
];

export default function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section className="relative h-screen w-full max-w-[100vw] bg-background overflow-hidden">
      <Swiper
        modules={[Autoplay, EffectFade, Pagination]}
        effect="fade"
        speed={700}
        autoplay={{ delay: 6500, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
        className="w-full h-full"
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={slide.id} className="relative w-full h-full">
            {/* Background Image with Parallax & Overlay */}
            <div className="absolute inset-0">
              <motion.img
                src={slide.image}
                alt={slide.title.replace("\n", " ")}
                className={`object-cover w-full h-full ${slide.mobilePosition}`}
                initial={{ scale: 1.1 }}
                animate={{ scale: activeIndex === index ? 1 : 1.1 }}
                transition={{ duration: 6, ease: "easeOut" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/60 to-black/15 sm:from-black/80 sm:via-black/30 sm:to-transparent" />
              <div className="absolute top-0 left-0 right-0 h-44 sm:h-40 bg-gradient-to-b from-black/75 via-black/35 to-transparent pointer-events-none" />
            </div>

            {/* Text Overlay */}
            <div className="absolute inset-0 flex flex-col justify-end pb-24 sm:pb-32 px-6 md:px-24">
              <AnimatePresence initial={false}>
                {activeIndex === index && (
                  <motion.div
                    key={`text-${slide.id}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.25, delay: 0 } }}
                    transition={{ duration: 0.3, ease: "easeOut", delay: 0 }}
                    className="max-w-2xl text-white"
                  >
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: 0.12 }}
                      className="text-orange-400 uppercase tracking-widest font-semibold text-xs sm:text-sm mb-3 sm:mb-4 [text-shadow:0_2px_10px_rgba(0,0,0,0.8)]"
                    >
                      {slide.subtitle}
                    </motion.p>

                    <motion.h1
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.18 }}
                      className="text-3xl sm:text-5xl md:text-7xl font-semibold leading-tight mb-4 sm:mb-6 whitespace-pre-line font-serif [text-shadow:0_4px_24px_rgba(0,0,0,0.6)]"
                    >
                      {slide.title}
                    </motion.h1>

                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.4, delay: 0.26 }}
                      className="text-gray-200 text-sm sm:text-lg md:text-xl font-normal mb-6 sm:mb-8 max-w-md [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]"
                    >
                      {slide.description}
                    </motion.p>

                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ duration: 0.35, delay: 0.34 }}
                      className="inline-block"
                    >
                      <Link
                        href="/products"
                        className="inline-block px-6 py-3 sm:px-8 sm:py-4 bg-white text-black font-medium tracking-wide rounded-full hover:bg-orange-400 transition-colors text-sm sm:text-base"
                      >
                        Explore Collection
                      </Link>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
