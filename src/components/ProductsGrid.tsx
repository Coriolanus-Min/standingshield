"use client";

import { motion } from "framer-motion";
import { products } from "@/data/products";
import ProductCard from "./ProductCard";

export default function ProductsGrid() {
  const featuredProducts = products.slice(0, 3);

  return (
    <section className="w-full max-w-[100vw] overflow-x-clip bg-background pt-20 md:pt-28 pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <p className="text-orange-500 tracking-widest uppercase text-sm font-semibold mb-3">
            The Collection
          </p>
          <h2 className="text-2xl sm:text-4xl md:text-6xl font-serif text-white uppercase tracking-wider mb-4">
            Choose Your Shield
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto">
            Purpose-built silhouettes for commute, trail and café rituals — all sharing one uncompromising 316L standard.
          </p>
        </motion.div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {featuredProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>

        {/* B2B CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-16 text-center"
        >
          <p className="text-gray-400 text-sm mb-4">
            Custom logo printing from 100 units · Laser engraving &amp; Pantone OEM from 500 units · Volume pricing on 1,000+.
          </p>
          <a
            href="/contact"
            className="inline-flex items-center gap-2 px-8 py-3 border border-white/20 text-white rounded-full hover:bg-white/5 transition-colors text-sm tracking-wide"
          >
            Request Custom Quote
          </a>
        </motion.div>
      </div>
    </section>
  );
}
