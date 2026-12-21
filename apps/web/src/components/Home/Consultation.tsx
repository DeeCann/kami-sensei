import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ParallaxImage, Reveal } from "@/components/Motion";
import { api } from "@/lib/api";
import SectionLabel from "./SectionLabel";

const Consultation = () => {
  const [email, setEmail] = useState("");

  const mutation = useMutation({
    mutationFn: (value: string) =>
      api.createConsultation({ email: value, source: "home-consultation" }),
    onSuccess: () => {
      setEmail("");
      toast.success("Thank you. Your consultation request has been received.");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Could not submit your request. Please try again.");
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter your email address.");
      return;
    }
    mutation.mutate(email.trim());
  };

  return (
    <section id="konsultacja" className="relative bg-washi py-28 lg:py-36">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 grid md:grid-cols-5 gap-12 items-center">
        <div className="md:col-span-3">
          <Reveal>
            <SectionLabel num="07" title="Consultation" jp="（そうだん）" />
            <h2 className="font-serif text-4xl lg:text-5xl leading-tight mb-6">
              Reserve a moment
              <br />
              for your scalp
            </h2>
            <p className="text-walnut/70 leading-relaxed max-w-md mb-10">
              Trichoscopy, a conversation and a personalised ritual for the next 8 weeks.
            </p>
          </Reveal>
          <Reveal delay={0.14}>
            <form className="flex flex-col sm:flex-row gap-3 max-w-md" onSubmit={handleSubmit}>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={mutation.isPending}
                placeholder="Your email address"
                className="flex-1 bg-oat/50 border border-sand px-5 py-4 text-sm focus:outline-none focus:border-wood placeholder:text-walnut/40 disabled:opacity-60 transition-colors duration-300"
              />
              <button
                type="submit"
                disabled={mutation.isPending}
                className="bg-walnut text-washi px-8 py-4 text-sm tracking-widest uppercase hover:bg-wood transition-colors duration-300 disabled:opacity-60"
              >
                {mutation.isPending ? "Sending..." : "Reserve"}
              </button>
            </form>
          </Reveal>
        </div>
        <div className="md:col-span-2 relative hidden md:block">
          <ParallaxImage
            src="https://storage.googleapis.com/uxpilot-auth.appspot.com/gen_f726752188_5114a9124e2d0f62.png"
            alt="A calm studio interior with wood and washi paper"
            strength={38}
            className="w-full aspect-[3/4]"
          />
          <span className="absolute -top-4 -left-4 z-10 w-14 h-14 bg-hanko text-washi font-serif text-2xl flex items-center justify-center rounded-[3px]">
            髪
          </span>
        </div>
      </div>
    </section>
  );
};

export default Consultation;
