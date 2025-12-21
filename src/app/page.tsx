"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Navbar } from "@/components/layout/navbar";
import { useAuth } from "@/lib/auth-context";

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />
      {/* Hero Section */}
      <section
        className="relative overflow-hidden"
        style={{ background: "var(--gradient-primary)" }}
      >
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-30" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 animate-fade-in text-white drop-shadow-lg">
              NUST Lost & Found Hub
            </h1>
            <p className="text-xl sm:text-2xl text-white/90 max-w-2xl mx-auto mb-10 animate-slide-up font-medium">
              Helping the NUST community reunite with their lost belongings
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up stagger-2">
              <Link href="/items">
                <Button
                  size="lg"
                  variant="secondary"
                  className="w-full sm:w-auto border-2 border-white text-white bg-transparent hover:bg-[var(--accent)]/10 backdrop-blur-sm"
                >
                  Browse Found Items
                </Button>
              </Link>
              {isAuthenticated ? (
                <Link href="/items/new">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full sm:w-auto border-2 border-white text-white bg-transparent hover:bg-[var(--accent)]/10 backdrop-blur-sm"
                  >
                    Report Found Item
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/auth?mode=login">
                    <Button
                      size="lg"
                      variant="secondary"
                      className="w-full sm:w-auto border-2 border-white text-white bg-transparent hover:bg-[var(--accent)]/10 backdrop-blur-sm"
                    >
                      Login
                    </Button>
                  </Link>
                  <Link href="/auth?mode=signup">
                    <Button
                      size="lg"
                      variant="secondary"
                      className="w-full sm:w-auto border-2 border-white text-white bg-transparent hover:bg-[var(--accent)]/10 backdrop-blur-sm"
                    >
                      Register
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg
            viewBox="0 0 1440 120"
            fill="none"
            className="w-full h-16 sm:h-24"
          >
            <path
              fill="var(--background)"
              d="M0,64L48,69.3C96,75,192,85,288,90.7C384,96,480,96,576,85.3C672,75,768,53,864,48C960,43,1056,53,1152,58.7C1248,64,1344,64,1392,64L1440,64L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z"
            />
          </svg>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 bg-[var(--surface)]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold text-center mb-4 gradient-text">
            How It Works
          </h2>
          <p className="text-center text-[var(--text-secondary)] mb-12 max-w-2xl mx-auto">
            Simple steps to reunite lost items with their owners
          </p>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                ),
                title: "Find an Item",
                description:
                  "Found something on campus? Report it here so the owner can find it.",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                ),
                title: "Security Question",
                description:
                  "Set a verification question only the true owner would know the answer to.",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"
                    />
                  </svg>
                ),
                title: "Connect & Return",
                description:
                  "Correct answer reveals contact info. Arrange pickup and reunite!",
              },
            ].map((step, index) => (
              <Card
                key={index}
                hover
                className="text-center p-6 animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="pt-6">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--primary)]/20 to-[var(--primary-light)]/20 text-[var(--primary)] flex items-center justify-center mx-auto mb-6 shadow-lg">
                    {step.icon}
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section
        className="py-20 px-4"
        style={{ background: "var(--gradient-surface)" }}
      >
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-[var(--text-primary)]">
            Lost something on campus?
          </h2>
          <p className="text-[var(--text-secondary)] mb-10 text-lg">
            Browse our database of found items or sign in to report something
            you&apos;ve found.
          </p>
          <Link href="/items">
            <Button size="lg" className="shadow-xl">
              Start Searching
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[var(--card)] border-t border-[var(--divider)] py-12 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-[var(--text-primary)] font-semibold text-lg mb-2">
            NUST Lost & Found Hub
          </p>
          <p className="text-[var(--text-tertiary)] text-sm">
            National University of Sciences and Technology
          </p>
        </div>
      </footer>
    </div>
  );
}
