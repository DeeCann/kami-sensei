import { DrawLine } from "@/components/Motion";

type Props = { num?: string; hanko?: string; title: string; jp: string; dark?: boolean; className?: string };

const SectionLabel = ({ num, hanko, title, jp, dark, className = "mb-8" }: Props) => (
  <div className={`flex items-center gap-5 ${className}`}>
    {hanko ? (
      <span className="w-11 h-11 bg-hanko text-washi font-serif text-xl flex items-center justify-center rounded-[3px]">{hanko}</span>
    ) : (
      <span className={`font-serif text-5xl lg:text-6xl leading-none ${dark ? "text-sand" : "text-hanko"}`}>{num}</span>
    )}
    <DrawLine direction="horizontal" className={`block w-10 lg:w-14 h-px ${dark ? "bg-washi/40" : "bg-walnut/30"}`} />
    <div>
      <p className={`font-serif text-lg lg:text-xl tracking-[0.22em] uppercase leading-none ${dark ? "text-washi" : "text-walnut"}`}>{title}</p>
      <p className={`font-serif text-sm mt-2 tracking-[0.2em] ${dark ? "text-sand" : "text-walnut/55"}`}>{jp}</p>
    </div>
  </div>
);

export default SectionLabel;
