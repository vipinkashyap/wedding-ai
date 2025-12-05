import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-cream/80 backdrop-blur-md border-b border-champagne">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-display text-2xl text-wine">
            Album AI
          </Link>
          <div className="flex items-center gap-6">
            <Link href="#how-it-works" className="text-charcoal/70 hover:text-charcoal transition-colors">
              How it Works
            </Link>
            <Link href="#pricing" className="text-charcoal/70 hover:text-charcoal transition-colors">
              Pricing
            </Link>
            <Link
              href="/create"
              className="px-5 py-2.5 bg-wine text-cream rounded-full hover:bg-wine/90 transition-colors"
            >
              Create Album
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="font-display text-5xl md:text-7xl text-charcoal leading-tight mb-6 animate-fade-in">
            Your Perfect Wedding Album,
            <br />
            <span className="text-wine italic">Crafted in Minutes</span>
          </h1>
          <p className="text-xl text-charcoal/70 mb-10 max-w-2xl mx-auto animate-slide-up">
            Thousands of photos transformed into a stunning, emotional story 
            by next-generation AI. No more endless scrolling.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up">
            <Link
              href="/create"
              className="px-8 py-4 bg-wine text-cream text-lg rounded-full hover:bg-wine/90 transition-all hover:scale-105 shadow-lg shadow-wine/20"
            >
              Create My Album
            </Link>
            <Link
              href="#sample"
              className="px-8 py-4 border-2 border-rose text-charcoal rounded-full hover:bg-rose/10 transition-colors"
            >
              See a Sample
            </Link>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="py-12 bg-champagne/30 border-y border-champagne">
        <div className="max-w-5xl mx-auto px-6">
          <p className="text-center text-charcoal/60 mb-6">
            Built with multiple expert AI models — not just one
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-charcoal/50">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-wine"></span>
              Face & Expression Detection
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-wine"></span>
              Technical Quality Scoring
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-wine"></span>
              Duplicate Detection
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-wine"></span>
              Moment Recognition
            </span>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-display text-4xl text-center text-charcoal mb-16">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-12">
            {[
              {
                step: '01',
                title: 'Upload Your Photos',
                description: 'Drag and drop up to 2,000 photos. We accept JPG, PNG, and HEIC.',
              },
              {
                step: '02',
                title: 'AI Curates',
                description: 'Our multi-model AI analyzes quality, emotion, and diversity to select the best.',
              },
              {
                step: '03',
                title: 'Download Your Album',
                description: 'Get your perfectly curated album in minutes. Adjust if needed.',
              },
            ].map((item, i) => (
              <div key={i} className="text-center">
                <span className="font-display text-6xl text-champagne">{item.step}</span>
                <h3 className="font-display text-2xl text-charcoal mt-4 mb-3">{item.title}</h3>
                <p className="text-charcoal/60">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-24 px-6 bg-charcoal text-cream">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-display text-4xl text-center mb-16">
            Why Choose Album AI
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {[
              { icon: '⏱', title: 'Save 3-6 Hours', desc: 'No more manual sorting through thousands of photos' },
              { icon: '✨', title: 'Professional Quality', desc: 'Album that looks intentional, not random' },
              { icon: '🧠', title: 'Smart Selection', desc: 'AI understands composition, emotion, and moments' },
              { icon: '⚡', title: 'Ready in Minutes', desc: 'Not days. Your curated album, fast.' },
            ].map((item, i) => (
              <div key={i} className="flex gap-4 p-6 rounded-xl bg-white/5">
                <span className="text-3xl">{item.icon}</span>
                <div>
                  <h3 className="font-display text-xl mb-2">{item.title}</h3>
                  <p className="text-cream/60">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-display text-4xl text-center text-charcoal mb-4">
            Simple Pricing
          </h2>
          <p className="text-center text-charcoal/60 mb-16">
            Pay per album. No subscriptions required.
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Basic',
                price: '$19',
                features: ['Up to 500 photos', 'Top 50 selections', 'Standard AI models', 'Download in 24 hours'],
                popular: false,
              },
              {
                name: 'Premium',
                price: '$29',
                features: ['Up to 1,500 photos', 'Top 80 selections', 'Advanced AI models', 'Download in 1 hour', 'Alternate picks'],
                popular: true,
              },
              {
                name: 'Cinematic',
                price: '$39',
                features: ['Up to 2,000 photos', 'Top 120 selections', 'Story-driven sequencing', 'Priority processing', 'Unlimited revisions'],
                popular: false,
              },
            ].map((tier, i) => (
              <div
                key={i}
                className={`p-8 rounded-2xl border-2 ${
                  tier.popular
                    ? 'border-wine bg-wine/5 scale-105'
                    : 'border-champagne bg-white'
                }`}
              >
                {tier.popular && (
                  <span className="text-xs font-semibold text-wine uppercase tracking-wider">
                    Most Popular
                  </span>
                )}
                <h3 className="font-display text-2xl text-charcoal mt-2">{tier.name}</h3>
                <p className="font-display text-5xl text-wine my-4">{tier.price}</p>
                <ul className="space-y-3 mb-8">
                  {tier.features.map((f, j) => (
                    <li key={j} className="text-charcoal/70 flex items-center gap-2">
                      <span className="text-wine">✓</span> {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/create"
                  className={`block text-center py-3 rounded-full transition-colors ${
                    tier.popular
                      ? 'bg-wine text-cream hover:bg-wine/90'
                      : 'border-2 border-wine text-wine hover:bg-wine/10'
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-champagne">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <span className="font-display text-2xl text-wine">Album AI</span>
            <p className="text-sm text-charcoal/50 mt-1">
              Built independently, with care for your memories.
            </p>
          </div>
          <div className="flex items-center gap-6 text-sm text-charcoal/50">
            <Link href="/privacy" className="hover:text-charcoal">Privacy</Link>
            <Link href="/terms" className="hover:text-charcoal">Terms</Link>
            <Link href="mailto:hello@albumai.com" className="hover:text-charcoal">Contact</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
