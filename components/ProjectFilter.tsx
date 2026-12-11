"use client";
import { useState } from "react";
import type { Project } from "@/lib/store";
export default function ProjectFilter({ projects }: { projects: Project[] }) {
  const cats = ["All", ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))];
  const [cat, setCat] = useState("All");
  const list = cat === "All" ? projects : projects.filter((p) => p.category === cat);
  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2 mb-8">
        {cats.map((c) => (<button key={c} onClick={() => setCat(c)} className={`px-4 py-2 rounded-full text-sm ${cat === c ? "bg-accent text-darkBg font-bold" : "glass text-gray-300"}`}>{c}</button>))}
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {list.map((p) => (
          <article key={p.id} className="glass rounded-3xl overflow-hidden flex flex-col">
            {p.image && <img src={p.image} alt={p.title} loading="lazy" className="h-52 w-full object-cover" />}
            <div className="p-6 flex flex-col flex-grow">
              <div className="flex flex-wrap gap-2 mb-3">{p.technologies.map((t) => <span key={t} className="text-[10px] px-2.5 py-1 rounded-md bg-white/10 text-accent border border-accent/20">{t}</span>)}</div>
              <h4 className="text-xl font-bold text-white mb-2">{p.title} {p.featured && <span className="text-xs text-accent">★ Featured</span>}</h4>
              <p className="text-sm text-gray-400 leading-relaxed mb-6 flex-grow">{p.description}</p>
              <div className="flex gap-3 pt-4 border-t border-white/10">
                {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer" className="flex-1 py-2.5 rounded-xl bg-accent/10 border border-accent/30 text-accent font-semibold text-xs text-center">Live Preview</a>}
                {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl glass text-white text-xs">GitHub</a>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {list.length === 0 && <p className="text-center text-gray-400">No projects in this category yet.</p>}
    </div>
  );
}
