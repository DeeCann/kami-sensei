import { useQuery } from "@tanstack/react-query";
import { Leaf, Moon, Sprout, type LucideIcon } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/Motion";
import { api, type PostSummary } from "@/lib/api";
import SectionLabel from "./SectionLabel";

const iconMap: Record<string, LucideIcon> = {
  leaf: Leaf,
  moon: Moon,
  sprout: Sprout,
};

const fallbackPosts: PostSummary[] = [
  {
    id: "fallback-1",
    slug: "how-often-should-you-wash-your-scalp",
    category: "Trichology",
    title: "How often should you wash your scalp?",
    excerpt: null,
    iconName: "leaf",
    coverImage: null,
    readTimeMinutes: 4,
    publishedAt: null,
  },
  {
    id: "fallback-2",
    slug: "evening-kansa-massage-step-by-step",
    category: "Rituals",
    title: "The evening kansa massage, step by step",
    excerpt: null,
    iconName: "moon",
    coverImage: null,
    readTimeMinutes: 6,
    publishedAt: null,
  },
  {
    id: "fallback-3",
    slug: "why-japanese-women-rinse-their-hair-with-rice",
    category: "Ingredients",
    title: "Why Japanese women rinse their hair with rice",
    excerpt: null,
    iconName: "sprout",
    coverImage: null,
    readTimeMinutes: 5,
    publishedAt: null,
  },
];

const Journal = () => {
  const { data } = useQuery({
    queryKey: ["posts", 3],
    queryFn: () => api.getPosts(3),
  });

  const posts = data && data.length > 0 ? data : fallbackPosts;

  return (
    <section id="dziennik" className="py-28 lg:py-36">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="flex items-end justify-between mb-16">
          <Reveal>
            <SectionLabel num="07" title="Journal" jp="（にっき）" className="mb-6" />
            <h2 className="font-serif text-4xl lg:text-5xl">Knowledge at a calm pace</h2>
          </Reveal>
          <Reveal delay={0.12}>
            <a href="#" className="hidden md:inline text-sm tracking-widest uppercase border-b border-walnut pb-1 hover:text-wood hover:border-wood transition-colors duration-300">
              All articles
            </a>
          </Reveal>
        </div>
        <Stagger className="grid md:grid-cols-3 gap-10" stagger={0.1}>
          {posts.map((post, i) => {
            const Icon = iconMap[post.iconName] ?? Leaf;
            return (
              <StaggerItem key={post.id} id={`post-${i + 1}`} as="article" className="group cursor-pointer">
                <div className="aspect-[4/3] bg-oat flex items-center justify-center mb-6 overflow-hidden">
                  {post.coverImage ? (
                    <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                  ) : (
                    <Icon className="w-8 h-8 text-sand transition-transform duration-500 ease-out group-hover:scale-110 group-hover:text-wood" />
                  )}
                </div>
                <p className="text-xs tracking-widest uppercase text-hanko mb-3">{post.category}</p>
                <h3 className="font-serif text-2xl leading-snug mb-3 group-hover:text-wood transition-colors duration-300">{post.title}</h3>
                <p className="text-walnut/70 text-sm">{post.readTimeMinutes} min read</p>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
};

export default Journal;
