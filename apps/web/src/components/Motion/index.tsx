import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type HTMLMotionProps,
  type Variants,
} from "framer-motion";
import { useRef, type ReactNode } from "react";

export const ZEN_EASE = [0.22, 1, 0.36, 1] as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.12,
} as const;

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
  x?: number;
  immediate?: boolean;
};

export const Reveal = ({
  children,
  className,
  delay = 0,
  duration = 0.78,
  y = 22,
  x = 0,
  immediate = false,
}: RevealProps) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const target = { opacity: 1, y: 0, x: 0 };

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, x }}
      animate={immediate ? target : undefined}
      whileInView={immediate ? undefined : target}
      viewport={immediate ? undefined : VIEWPORT_ONCE}
      transition={{ duration, delay, ease: ZEN_EASE }}
    >
      {children}
    </motion.div>
  );
};

type StampRevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  title?: string;
};

export const StampReveal = ({
  children,
  className,
  delay = 0.34,
  title,
}: StampRevealProps) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <span title={title} className={className}>
        {children}
      </span>
    );
  }

  return (
    <motion.span
      title={title}
      className={className}
      initial={{ opacity: 0, scale: 0.86, y: 8 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.65, delay, ease: ZEN_EASE }}
    >
      {children}
    </motion.span>
  );
};

const createStaggerVariants = (stagger: number, delayChildren: number): Variants => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren: stagger,
      delayChildren,
    },
  },
});

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.72,
      ease: ZEN_EASE,
    },
  },
};

type StaggerProps = {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
  as?: "div" | "ul" | "ol";
  immediate?: boolean;
};

export const Stagger = ({
  children,
  className,
  stagger = 0.09,
  delay = 0,
  as = "div",
  immediate = false,
}: StaggerProps) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }

  const MotionTag = as === "ul" ? motion.ul : as === "ol" ? motion.ol : motion.div;

  return (
    <MotionTag
      className={className}
      variants={createStaggerVariants(stagger, delay)}
      initial="hidden"
      animate={immediate ? "visible" : undefined}
      whileInView={immediate ? undefined : "visible"}
      viewport={immediate ? undefined : VIEWPORT_ONCE}
    >
      {children}
    </MotionTag>
  );
};

type StaggerItemProps = {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "div" | "li" | "article";
};

export const StaggerItem = ({
  children,
  className,
  id,
  as = "div",
}: StaggerItemProps) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    const Tag = as;
    return (
      <Tag id={id} className={className}>
        {children}
      </Tag>
    );
  }

  const MotionTag = as === "li" ? motion.li : as === "article" ? motion.article : motion.div;

  return (
    <MotionTag id={id} className={className} variants={itemVariants}>
      {children}
    </MotionTag>
  );
};

type DrawLineProps = {
  className?: string;
  direction?: "horizontal" | "vertical";
  delay?: number;
};

export const DrawLine = ({
  className = "",
  direction = "horizontal",
  delay = 0.1,
}: DrawLineProps) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <span className={className} />;
  }

  const isVertical = direction === "vertical";

  return (
    <motion.span
      className={className}
      style={{ transformOrigin: isVertical ? "top" : "left" }}
      initial={isVertical ? { scaleY: 0, opacity: 0.4 } : { scaleX: 0, opacity: 0.4 }}
      whileInView={isVertical ? { scaleY: 1, opacity: 1 } : { scaleX: 1, opacity: 1 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.85, delay, ease: ZEN_EASE }}
    />
  );
};

type ParallaxImageProps = {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  /** Vertical parallax travel in pixels (half up, half down). Default: 44 */
  strength?: number;
  /** Hero mode starts anchored at top of page and drifts gently downward as user scrolls */
  hero?: boolean;
  eager?: boolean;
  revealDelay?: number;
  children?: ReactNode;
};

export const ParallaxImage = ({
  src,
  alt,
  className = "",
  imgClassName = "",
  strength = 44,
  hero = false,
  eager = false,
  revealDelay = 0.1,
  children,
}: ParallaxImageProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: hero ? ["start start", "end start"] : ["start end", "end start"],
  });

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReduced ? [0, 0] : hero ? [0, strength * 1.4] : [-strength, strength],
  );

  const imgMotionProps: HTMLMotionProps<"img"> = prefersReduced
    ? {}
    : hero
      ? {
          style: { y, scale: 1.08 },
          initial: { scale: 1.13, opacity: 0.85 },
          animate: { scale: 1.08, opacity: 1 },
          transition: { duration: 1.2, ease: ZEN_EASE },
        }
      : {
          style: { y, scale: 1.14 },
          initial: { opacity: 0 },
          whileInView: { opacity: 1 },
          viewport: VIEWPORT_ONCE,
          transition: { duration: 0.95, delay: revealDelay, ease: ZEN_EASE },
        };

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        {...(eager ? { fetchpriority: "high" } : {})}
        className={`w-full h-full object-cover will-change-transform ${imgClassName}`}
        {...imgMotionProps}
      />
      {children}
    </div>
  );
};
