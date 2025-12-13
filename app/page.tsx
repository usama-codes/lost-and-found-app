import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-4 py-16">
      <div className="text-center space-y-12 p-8 max-w-4xl">
        {/* Hero Icon */}
        <div className="flex justify-center mb-8">
          <div className="bg-primary rounded-full p-8 shadow-lg">
            <svg
              className="w-16 h-16 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold text-gray-900 leading-tight tracking-tight">
          Lost & Found Hub
        </h1>

        <p className="text-xl md:text-2xl text-gray-600 max-w-2xl mx-auto font-light leading-relaxed">
          Connect lost items with their owners. A community-driven platform
          where university members help each other reunite with their
          belongings.
        </p>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 mb-12">
          <div className="bg-secondary rounded-lg p-8 hover:shadow-md transition-shadow border border-gray-100">
            <div className="text-primary mb-4">
              <svg
                className="w-14 h-14 mx-auto"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-lg mb-3 text-gray-900">
              Secure Verification
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Optional verification questions ensure items reach their rightful
              owners
            </p>
          </div>

          <div className="bg-secondary rounded-lg p-8 hover:shadow-md transition-shadow border border-gray-100">
            <div className="text-primary mb-4">
              <svg
                className="w-14 h-14 mx-auto"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-lg mb-3 text-gray-900">
              Community Rewards
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Earn badges and points for helping your university community
            </p>
          </div>

          <div className="bg-secondary rounded-lg p-8 hover:shadow-md transition-shadow border border-gray-100">
            <div className="text-primary mb-4">
              <svg
                className="w-14 h-14 mx-auto"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-lg mb-3 text-gray-900">
              Easy Reporting
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Upload images, add details, and help items find their way home
            </p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-8">
          <Link href="/register" className="btn-primary text-lg px-10 py-4">
            Get Started
          </Link>
          <Link href="/login" className="btn-secondary text-lg px-10 py-4">
            Login
          </Link>
        </div>

        {/* Stats Preview */}
        <div className="mt-20 pt-12 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-8 font-light">
            Trusted by university students
          </p>
          <div className="flex justify-center gap-12 flex-wrap">
            <div className="text-center">
              <div className="text-4xl font-bold text-primary mb-2">Secure</div>
              <div className="text-sm text-gray-600 font-light">
                Verification
              </div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-primary mb-2">Fast</div>
              <div className="text-sm text-gray-600 font-light">Matching</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-primary mb-2">
                Community
              </div>
              <div className="text-sm text-gray-600 font-light">Driven</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
