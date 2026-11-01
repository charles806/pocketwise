import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Header from "../../components/Layout/Header";
import Footer from "../../components/Layout/Footer";

export const metadata: Metadata = {
  title: "Meet our team | Pocketwise",
  description: "Meet the people building Pocketwise.",
};

// TODO: Replace every field below (photo, name, role, bio, LinkedIn URL) with real
// information before launch. Do not ship placeholders. The photo currently uses a
// neutral placeholder avatar.
const teamMembers = [
  {
    name: "[TODO: full name]",
    role: "[TODO: role]",
    bio: "[TODO: one-line bio]",
    linkedin: "https://www.linkedin.com/", // TODO: replace with the real LinkedIn profile URL
  },
  {
    name: "[TODO: full name]",
    role: "[TODO: role]",
    bio: "[TODO: one-line bio]",
    linkedin: "https://www.linkedin.com/", // TODO: replace with the real LinkedIn profile URL
  },
];

// Neutral avatar placeholder — swap for a real <Image> photo per member.
function AvatarPlaceholder({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      aria-hidden="true"
      role="img"
    >
      <rect width="96" height="96" rx="24" fill="#EEF2FF" />
      <circle cx="48" cy="36" r="16" fill="#C7D2FE" />
      <path d="M14 96c0-19 15-30 34-30s34 11 34 30H14z" fill="#C7D2FE" />
    </svg>
  );
}

export default function TeamPage() {
  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#F8FAFC]">
        <section className="pt-32 pb-24 sm:pt-36 sm:pb-28 px-5 sm:px-8">
          <div className="max-w-5xl mx-auto">
            {/* Intro */}
            <div className="text-center mb-12 sm:mb-16">
              <span className="inline-flex items-center gap-2 text-xs font-semibold font-jakarta uppercase tracking-widest px-4 py-1.5 rounded-full mb-4 bg-indigo-50 text-indigo-700 border border-indigo-200">
                Our Team
              </span>
              <h1
                className="font-jakarta font-extrabold text-gray-900"
                style={{
                  fontSize: "clamp(30px, 4.5vw, 48px)",
                  letterSpacing: "-1px",
                  lineHeight: 1.08,
                }}
              >
                Meet our team
              </h1>
              {/* TODO: Replace this line with a real mission line. */}
              <p
                className="text-gray-500 mt-4"
                style={{ fontSize: "18px", lineHeight: 1.6 }}
              >
                The people building Pocketwise.
              </p>
            </div>

            {/* Team grid — 1 column on mobile, 2–3 on desktop */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {teamMembers.map((member) => (
                <div
                  key={member.name}
                  className="flex flex-col bg-white rounded-3xl border border-gray-100 shadow-card p-6 sm:p-7"
                >
                  <AvatarPlaceholder className="size-20 sm:size-24 rounded-2xl" />
                  <h2 className="font-jakarta font-bold text-foreground text-lg mt-5">
                    {member.name}
                  </h2>
                  <p className="text-[#4f46e5] text-sm font-medium mt-1">
                    {member.role}
                  </p>
                  <p className="text-secondary text-sm leading-relaxed mt-3">
                    {member.bio}
                  </p>
                  <a
                    href={member.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#4f46e5] hover:text-[#4338ca] transition-colors w-fit"
                  >
                    LinkedIn
                    <ArrowUpRight size={16} />
                  </a>
                </div>
              ))}
            </div>

            {/* Contact note */}
            <p className="text-center text-sm text-gray-500 mt-14 pt-10 border-t border-gray-100">
              Questions? Reach us at{" "}
              <a
                href="mailto:support@pocketwise.xyz"
                className="text-[#4f46e5] hover:text-[#4338ca] transition-colors font-medium"
              >
                support@pocketwise.xyz
              </a>
            </p>
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
