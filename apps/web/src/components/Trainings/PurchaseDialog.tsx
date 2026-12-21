import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  api,
  formatPricePln,
  type OnlineTrainingSummary,
} from "@/lib/api";

interface PurchaseDialogProps {
  training: OnlineTrainingSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const FORMAT_LABELS: Record<OnlineTrainingSummary["format"], string> = {
  VIDEO: "Video Materials",
  MIXED: "Complete Training (Video + PDF)",
  PDF: "Literature & PDF",
};

export const PurchaseDialog = ({
  training,
  open,
  onOpenChange,
}: PurchaseDialogProps) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: () => {
      if (!training) throw new Error("No training selected");
      const summary = [
        `Training order: ${training.title}`,
        `Format: ${FORMAT_LABELS[training.format]}`,
        `Price: ${formatPricePln(training.pricePln)}`,
        `Slug: ${training.slug}`,
        notes.trim() ? `Notes / Invoice: ${notes.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      return api.createConsultation({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        message: summary,
        source: `training-order:${training.slug}`.slice(0, 80),
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Order request received. We will send payment & access details shortly.");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Could not submit your order. Please try again.");
    },
  });

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setTimeout(() => {
        setSubmitted(false);
        setName("");
        setEmail("");
        setPhone("");
        setNotes("");
      }, 200);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Please enter your full name and email address.");
      return;
    }
    mutation.mutate();
  };

  if (!training) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-washi border-sand text-walnut sm:max-w-lg rounded-none p-8">
        {submitted ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-moss mx-auto" />
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl text-center">
                Order request received
              </DialogTitle>
              <DialogDescription className="text-walnut/70 text-center leading-relaxed pt-2">
                Thank you, <strong>{name}</strong>. We have registered your order for{" "}
                <strong>{training.title}</strong> ({formatPricePln(training.pricePln)}).
                We will send payment instructions and your Academy access link to{" "}
                <strong>{email}</strong>.
              </DialogDescription>
            </DialogHeader>
            <div className="pt-4">
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="bg-walnut text-washi px-8 py-3 text-xs tracking-widest uppercase hover:bg-wood transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <p className="text-[11px] tracking-[0.3em] uppercase text-hanko mb-1">
                Kami Sensei Academy · Access Order
              </p>
              <DialogTitle className="font-serif text-2xl leading-snug">
                {training.title}
              </DialogTitle>
              <DialogDescription className="text-walnut/70 text-sm pt-1">
                {training.category.name} · {FORMAT_LABELS[training.format]}
              </DialogDescription>
            </DialogHeader>

            <div className="bg-oat border border-sand px-5 py-4 flex items-center justify-between my-2">
              <span className="text-xs tracking-widest uppercase text-walnut/70">
                Total access price
              </span>
              <span className="font-serif text-2xl text-walnut">
                {formatPricePln(training.pricePln)}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div>
                <label className="block text-xs tracking-widest uppercase text-walnut/70 mb-1.5">
                  Full name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={mutation.isPending}
                  placeholder="Your name"
                  className="w-full bg-white/70 border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood placeholder:text-walnut/40"
                />
              </div>

              <div>
                <label className="block text-xs tracking-widest uppercase text-walnut/70 mb-1.5">
                  Email address (for access delivery) *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={mutation.isPending}
                  placeholder="you@example.com"
                  className="w-full bg-white/70 border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood placeholder:text-walnut/40"
                />
              </div>

              <div>
                <label className="block text-xs tracking-widest uppercase text-walnut/70 mb-1.5">
                  Phone (optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={mutation.isPending}
                  placeholder="+48 ..."
                  className="w-full bg-white/70 border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood placeholder:text-walnut/40"
                />
              </div>

              <div>
                <label className="block text-xs tracking-widest uppercase text-walnut/70 mb-1.5">
                  Invoice / company details (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={mutation.isPending}
                  placeholder="Company name, VAT / NIP number or additional questions"
                  className="w-full bg-white/70 border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood placeholder:text-walnut/40 resize-none"
                />
              </div>

              <div className="pt-2 flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="w-full bg-walnut text-washi py-4 text-xs tracking-widest uppercase hover:bg-wood transition-colors disabled:opacity-60"
                >
                  {mutation.isPending
                    ? "Submitting order..."
                    : `Order access · ${formatPricePln(training.pricePln)}`}
                </button>
                <p className="text-[11px] text-walnut/55 flex items-center justify-center gap-1.5">
                  <Lock className="w-3 h-3" />
                  Access to videos and PDFs is activated for your email right after confirmation.
                </p>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
